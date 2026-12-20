import { env, exports } from "cloudflare:workers";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import type { JWTPayload } from "jose";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import config from "../cloudflare.config.ts";

const team = env.TEAM_DOMAIN;
const keys = await generateKeyPair("RS256");
const otherKeys = await generateKeyPair("RS256");
const jwks = { keys: [{ ...(await exportJWK(keys.publicKey)), kid: "k1", alg: "RS256" }] };

function token(claims: JWTPayload = {}, signWith = keys.privateKey) {
	const now = Math.floor(Date.now() / 1000);
	return new SignJWT({
		email: "ada@example.com",
		iss: team,
		aud: env.POLICY_AUD,
		iat: now,
		exp: now + 300,
		...claims,
	})
		.setProtectedHeader({ alg: "RS256", kid: "k1" })
		.sign(signWith);
}

function serveTeamKeys() {
	const realFetch = globalThis.fetch;
	return vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
		const url = new Request(input).url;
		if (url === `${team}/cdn-cgi/access/certs`) {
			return Promise.resolve(Response.json(jwks));
		}
		return realFetch(input, init);
	});
}

function me(host: string, jwt?: string) {
	return exports.default.fetch(
		new Request(`${host}/api/me`, jwt ? { headers: { "cf-access-jwt-assertion": jwt } } : {}),
	);
}

const live = "https://frame.example.workers.dev";

afterEach(() => vi.restoreAllMocks());

describe("Cloudflare Access", () => {
	it("lets a request with a valid Access token through as that user", async () => {
		serveTeamKeys();
		const response = await me(live, await token());
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ email: "ada@example.com" });
	});

	it("refuses a request with no token", async () => {
		const response = await me(live);
		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({ error: "Sign in required" });
	});

	it.each([
		["signed with another key", () => token({}, otherKeys.privateKey)],
		["for another app", () => token({ aud: "someone-else" })],
		["from another team", () => token({ iss: "https://evil.cloudflareaccess.com" })],
		["expired", () => token({ exp: Math.floor(Date.now() / 1000) - 60 })],
		["without an email", () => token({ email: undefined })],
		["that isn't a JWT", () => Promise.resolve("not-a-token")],
	])("refuses a token %s", async (_, make) => {
		serveTeamKeys();
		expect((await me(live, await make())).status).toBe(401);
	});

	it("guards every /api route, not just /api/me", async () => {
		for (const path of ["/api/status", "/api/projects", "/api/nope"]) {
			expect((await exports.default.fetch(`${live}${path}`)).status).toBe(401);
		}
	});
});

describe("the dev sign-in bypass", () => {
	it("signs in the made-up dev user on localhost", async () => {
		for (const host of ["http://localhost:4173", "http://127.0.0.1:8787", "http://[::1]:5173"]) {
			const response = await me(host);
			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({ email: "dev@frame.test" });
		}
	});

	it("is refused on any other host, even when set", async () => {
		expect(env.DEV_USER_EMAIL).toBe("dev@frame.test");
		expect((await me(live)).status).toBe(401);
		expect((await me("https://localhost.example.com")).status).toBe(401);
	});

	it("is never set in the production config", () => {
		const production = config({ mode: "production", isPreview: false });
		expect(production.worker.env.DEV_USER_EMAIL).toBe(false);
		expect(config({ mode: "test", isPreview: false }).worker.env.DEV_USER_EMAIL).toBeTruthy();
	});
});
