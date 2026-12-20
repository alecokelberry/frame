// The /mcp sign-in. The app itself signs in with Better Auth (auth.ts); /mcp stays behind
// Cloudflare Access, whose Managed OAuth is what lets MCP clients like Claude sign in. Access
// adds a signed JWT (Cf-Access-Jwt-Assertion) to every request it lets through; we check its
// signature against the team's public keys, plus its audience, issuer and expiry, and read
// the email. DEV_USER_EMAIL is the local-only bypass: the production config never sets it,
// and it is refused on any host but localhost, so a stray value can't open the live server.
import { createMiddleware } from "hono/factory";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { JWTVerifyGetKey } from "jose";

export type AccessEnv = {
	TEAM_DOMAIN: string;
	POLICY_AUD: string;
	DEV_USER_EMAIL?: string;
};

export type AccessUser = { email: string };

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const keySets = new Map<string, JWTVerifyGetKey>();

// One key set per team, so jose can cache the keys between requests.
function teamKeys(teamDomain: string) {
	let keys = keySets.get(teamDomain);
	if (!keys) {
		keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", teamDomain));
		keySets.set(teamDomain, keys);
	}
	return keys;
}

async function userFromToken(
	token: string,
	env: AccessEnv,
	keys: JWTVerifyGetKey,
): Promise<AccessUser | null> {
	try {
		const { payload } = await jwtVerify(token, keys, {
			issuer: env.TEAM_DOMAIN,
			audience: env.POLICY_AUD,
			algorithms: ["RS256"],
			requiredClaims: ["exp"],
		});
		return typeof payload.email === "string" && payload.email ? { email: payload.email } : null;
	} catch (error) {
		// The message only: a claim error also carries the token's payload, which has the email.
		console.warn("Access token refused:", String(error));
		return null;
	}
}

export async function currentUser(
	request: Request,
	env: AccessEnv,
	keys?: JWTVerifyGetKey,
): Promise<AccessUser | null> {
	const token = request.headers.get("cf-access-jwt-assertion");
	// A request that carries a token is judged by that token alone, even an empty one.
	if (token !== null) {
		return userFromToken(token, env, keys ?? teamKeys(env.TEAM_DOMAIN));
	}
	if (env.DEV_USER_EMAIL && localHosts.has(new URL(request.url).hostname)) {
		return { email: env.DEV_USER_EMAIL };
	}
	return null;
}

export const requireAccessUser = createMiddleware<{
	Bindings: AccessEnv;
	Variables: { user: AccessUser };
}>(async (c, next) => {
	const user = await currentUser(c.req.raw, c.env);
	if (!user) {
		return c.json({ error: "Sign in required" }, 401);
	}
	c.set("user", user);
	return next();
});
