// Who is signed in. In production Cloudflare Access stands in front of the whole app and
// adds a signed JWT (Cf-Access-Jwt-Assertion) to every request it lets through; we check its
// signature against the team's public keys, plus its audience and issuer, and read the email.
// DEV_USER_EMAIL is the local-only bypass: the production config never sets it, and it is
// refused on any host but localhost, so a stray value can't open the live app.
import { createMiddleware } from "hono/factory";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { JWTVerifyGetKey } from "jose";

export type AuthEnv = {
	TEAM_DOMAIN: string;
	POLICY_AUD: string;
	DEV_USER_EMAIL?: string;
};

export type User = { email: string };

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const keySets = new Map<string, JWTVerifyGetKey>();

function teamKeys(teamDomain: string) {
	let keys = keySets.get(teamDomain);
	if (!keys) {
		keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", teamDomain));
		keySets.set(teamDomain, keys);
	}
	return keys;
}

export async function currentUser(
	request: Request,
	env: AuthEnv,
	keys: JWTVerifyGetKey = teamKeys(env.TEAM_DOMAIN),
): Promise<User | null> {
	const token = request.headers.get("cf-access-jwt-assertion");
	if (token) {
		try {
			const { payload } = await jwtVerify(token, keys, {
				issuer: env.TEAM_DOMAIN,
				audience: env.POLICY_AUD,
				algorithms: ["RS256"],
			});
			return typeof payload.email === "string" ? { email: payload.email } : null;
		} catch {
			return null;
		}
	}
	if (env.DEV_USER_EMAIL && localHosts.has(new URL(request.url).hostname)) {
		return { email: env.DEV_USER_EMAIL };
	}
	return null;
}

export const requireUser = createMiddleware<{
	Bindings: AuthEnv;
	Variables: { user: User };
}>(async (c, next) => {
	const user = await currentUser(c.req.raw, c.env);
	if (!user) {
		return c.json({ error: "Sign in required" }, 401);
	}
	c.set("user", user);
	await next();
});
