// The sign-in check on its own, in Node: a throwaway key pair stands in for the Access team's.
// test/auth.test.ts checks the same thing wired into the real Worker.
import * as fc from "fast-check";
import { Hono } from "hono";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import type { JWTPayload } from "jose";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { currentUser, requireAccessUser } from "./access";
import type { AccessUser } from "./access";

const team = "https://team.cloudflareaccess.com";
const env = { TEAM_DOMAIN: team, POLICY_AUD: "this-app" };
const devEnv = { ...env, DEV_USER_EMAIL: "dev@frame.test" };

const signingKeys = await generateKeyPair("RS256");
const otherKeys = await generateKeyPair("RS256");
const keys = createLocalJWKSet({
	keys: [{ ...(await exportJWK(signingKeys.publicKey)), kid: "k1", alg: "RS256" }],
});

const inFiveMinutes = () => Math.floor(Date.now() / 1000) + 300;

function sign(claims: JWTPayload = {}, key = signingKeys.privateKey) {
	return new SignJWT({
		email: "ada@example.com",
		iss: team,
		aud: env.POLICY_AUD,
		exp: inFiveMinutes(),
		...claims,
	})
		.setProtectedHeader({ alg: "RS256", kid: "k1" })
		.sign(key);
}

function request(token?: string, host = "frame.example.com") {
	const headers = token === undefined ? undefined : { "cf-access-jwt-assertion": token };
	return new Request(`https://${host}/api/me`, headers && { headers });
}

const userFor = (token: string) => currentUser(request(token), env, keys);

beforeEach(() => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("an Access token", () => {
	it("signs its user in", async () => {
		expect(await userFor(await sign())).toEqual({ email: "ada@example.com" });
	});

	it.each([
		["signed with another key", () => sign({}, otherKeys.privateKey)],
		["for another app", () => sign({ aud: "someone-else" })],
		["from another team", () => sign({ iss: "https://evil.cloudflareaccess.com" })],
		["that has expired", () => sign({ exp: Math.floor(Date.now() / 1000) - 60 })],
		["that never expires", () => sign({ exp: undefined })],
		["without an email", () => sign({ email: undefined })],
		["with an empty email", () => sign({ email: "" })],
		["whose email isn't text", () => sign({ email: 42 })],
		["that isn't a JWT", () => Promise.resolve("not-a-token")],
		["that is empty", () => Promise.resolve("")],
	])("is refused when it is one %s", async (_, make) => {
		expect(await userFor(await make())).toBeNull();
	});

	it("is refused after any one character of it changes", async () => {
		const token = await sign();
		// The last character of each part has spare bits, so changing it can leave the bytes alone.
		const parts = token.split(".");
		const spare = new Set(parts.map((_, i) => parts.slice(0, i + 1).join(".").length - 1));
		const positions = Array.from({ length: token.length }, (_, i) => i).filter(
			(i) => !spare.has(i),
		);
		await fc.assert(
			fc.asyncProperty(
				fc.constantFrom(...positions),
				fc.constantFrom("A", "b", "z", "0", "9", "-", "_", "."),
				async (at, char) => {
					fc.pre(token[at] !== char);
					expect(await userFor(token.slice(0, at) + char + token.slice(at + 1))).toBeNull();
				},
			),
		);
	});

	it("is never made out of random text", async () => {
		const part = fc.stringMatching(/^[\w-]{0,40}$/);
		await fc.assert(
			fc.asyncProperty(fc.array(part, { maxLength: 5 }), async (parts) => {
				expect(await userFor(parts.join("."))).toBeNull();
			}),
		);
	});

	it("logs why it was refused without logging the token or its claims", async () => {
		await userFor(await sign({ aud: "someone-else" }));
		expect(console.warn).toHaveBeenCalledExactlyOnceWith(
			"Access token refused:",
			'JWTClaimValidationFailed: unexpected "aud" claim value',
		);
	});

	it("is checked against the team's published keys, fetched once", async () => {
		const jwks = { keys: [{ ...(await exportJWK(signingKeys.publicKey)), kid: "k1" }] };
		const fetch = vi.fn((_url: string) => Promise.resolve(Response.json(jwks)));
		vi.stubGlobal("fetch", fetch);
		const token = await sign();
		for (const _ of [1, 2]) {
			expect(await currentUser(request(token), env)).toEqual({ email: "ada@example.com" });
		}
		expect(fetch).toHaveBeenCalledOnce();
		expect(String(fetch.mock.calls[0]?.[0])).toBe(`${team}/cdn-cgi/access/certs`);
		vi.unstubAllGlobals();
	});
});

describe("requireAccessUser", () => {
	const app = new Hono<{ Bindings: typeof devEnv; Variables: { user: AccessUser } }>()
		.use(requireAccessUser)
		.get("/", (c) => c.json(c.var.user));

	it("passes the signed-in user to the route", async () => {
		const response = await app.request("http://localhost/", {}, devEnv);
		expect(await response.json()).toEqual({ email: "dev@frame.test" });
	});

	it("answers 401 to anyone else", async () => {
		const response = await app.request("https://frame.example.com/", {}, devEnv);
		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({ error: "Sign in required" });
	});
});

describe("the dev sign-in bypass", () => {
	it.each(["localhost", "localhost:5173", "127.0.0.1:8787", "[::1]:4173"])(
		"signs in the dev user on %s",
		async (host) => {
			expect(await currentUser(request(undefined, host), devEnv, keys)).toEqual({
				email: "dev@frame.test",
			});
		},
	);

	it("works on no other host", async () => {
		const host = fc.oneof(
			fc.domain(),
			fc.ipV4().filter((ip) => ip !== "127.0.0.1"),
			fc.domain().map((domain) => `localhost.${domain}`),
		);
		await fc.assert(
			fc.asyncProperty(host, async (value) => {
				expect(await currentUser(request(undefined, value), devEnv, keys)).toBeNull();
			}),
		);
	});

	it("is off unless a dev user is set", async () => {
		expect(await currentUser(request(undefined, "localhost"), env, keys)).toBeNull();
	});

	it("doesn't rescue a bad token", async () => {
		expect(await currentUser(request("", "localhost"), devEnv, keys)).toBeNull();
	});
});
