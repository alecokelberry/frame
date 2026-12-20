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

// /mcp is the one thing still behind Access. A bare GET gets past the sign-in check and
// reaches the MCP handler, which answers 405 (or 406) rather than 401.
function mcp(host: string, jwt?: string) {
	return exports.default.fetch(
		new Request(`${host}/mcp`, jwt ? { headers: { "cf-access-jwt-assertion": jwt } } : {}),
	);
}

const live = "https://frame.example.workers.dev";

afterEach(() => vi.restoreAllMocks());

describe("Cloudflare Access on /mcp", () => {
	it("lets a request with a valid Access token through as that user", async () => {
		serveTeamKeys();
		const response = await mcp(live, await token());
		expect(response.status).not.toBe(401);
	});

	it("refuses a request with no token", async () => {
		const response = await mcp(live);
		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({ error: "Sign in required" });
	});

	it("refuses a token signed with someone else's key", async () => {
		serveTeamKeys();
		vi.spyOn(console, "warn").mockImplementation(() => {});
		expect((await mcp(live, await token({}, otherKeys.privateKey))).status).toBe(401);
	});

	it("no longer guards /api, which signs in with Better Auth instead", async () => {
		const response = await exports.default.fetch(`${live}/api/projects`, {
			headers: { "cf-access-jwt-assertion": await token() },
		});
		expect(response.status).toBe(401);
	});
});

describe("the dev sign-in bypass", () => {
	it("lets /mcp through as the made-up dev user on localhost", async () => {
		for (const host of ["http://localhost:4173", "http://127.0.0.1:8787", "http://[::1]:5173"]) {
			expect((await mcp(host)).status).not.toBe(401);
		}
	});

	it("is refused on any other host, even when set", async () => {
		expect(env.DEV_USER_EMAIL).toBe("dev@frame.test");
		expect((await mcp(live)).status).toBe(401);
		expect((await mcp("https://localhost.example.com")).status).toBe(401);
	});

	it("is never set in the production config", () => {
		const production = config({ mode: "production", isPreview: false });
		expect(production.worker.env.DEV_USER_EMAIL).toBe(false);
		expect(config({ mode: "test", isPreview: false }).worker.env.DEV_USER_EMAIL).toBeTruthy();
	});
});
