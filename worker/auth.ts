// Who is signed in, with Better Auth (https://better-auth.com): passkeys for sign-in, and
// users and sessions in D1 through Drizzle. There are no passwords and no public sign-up.
// The first account is made with a setup code (the SETUP_CODE secret): /api/auth/setup/claim
// checks it, creates the user and signs them in so they can add a passkey. Delete the secret
// afterwards and nobody can claim an account again.
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database } from "drizzle-orm/d1";
import { createMiddleware } from "hono/factory";
import { z } from "zod";

import { appOrigin, sameSecret } from "./auth-rules";
import { account, passkey as passkeyTable, session, user, verification } from "./db/auth-schema";

export type AuthEnv = {
	DB: AnyD1Database;
	// Signs session cookies. A secret in production (`cf workers secrets update`), a made-up value in dev.
	BETTER_AUTH_SECRET: string;
	// The live address, set in production only; dev and tests use the address of the request.
	APP_URL?: string;
	// Lets someone claim the first account. Set while setting up, then deleted. Never committed.
	SETUP_CODE?: string;
};

export type User = { id: string; email: string; name: string };

const instances = new Map<string, ReturnType<typeof createAuth>>();

// Makes the setup endpoint: with the right code, an email that has no account (or whose
// account has no passkey yet, so a setup that stopped half way can be redone) gets a session.
function setupPlugin(setupCode: string | undefined) {
	return {
		id: "frame-setup",
		endpoints: {
			claimSetup: createAuthEndpoint(
				"/setup/claim",
				{
					method: "POST",
					body: z.object({
						code: z.string().min(1).max(200),
						email: z.email().max(254),
						name: z.string().trim().min(1).max(100),
					}),
				},
				async (ctx) => {
					if (!setupCode || !(await sameSecret(ctx.body.code, setupCode))) {
						throw APIError.from("FORBIDDEN", {
							code: "INVALID_SETUP_CODE",
							message: "That setup code isn't right",
						});
					}
					const email = ctx.body.email.toLowerCase();
					const existing = await ctx.context.internalAdapter.findUserByEmail(email);
					let user = existing?.user;
					if (user) {
						const keys = await ctx.context.adapter.findMany({
							model: "passkey",
							where: [{ field: "userId", value: user.id }],
							limit: 1,
						});
						if (keys.length > 0) {
							throw APIError.from("FORBIDDEN", {
								code: "ALREADY_SET_UP",
								message: "This account is already set up. Sign in with its passkey.",
							});
						}
					} else {
						user = await ctx.context.internalAdapter.createUser(
							{ email, name: ctx.body.name, emailVerified: false },
							{ method: "frame-setup" },
						);
					}
					const session = await ctx.context.internalAdapter.createSession(user.id);
					await setSessionCookie(ctx, { session, user });
					return ctx.json({ user: { id: user.id, email: user.email, name: user.name } });
				},
			),
		},
	} as const;
}

function createAuth(env: AuthEnv, origin: string) {
	return betterAuth({
		baseURL: origin,
		secret: env.BETTER_AUTH_SECRET,
		database: drizzleAdapter(drizzle(env.DB), {
			provider: "sqlite",
			schema: { user, session, account, verification, passkey: passkeyTable },
		}),
		// Requests to a Worker carry the client address here, not in X-Forwarded-For.
		advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
		// Off locally, where tests and e2e sign in over and over; on in production (APP_URL is set there).
		rateLimit: {
			enabled: Boolean(env.APP_URL),
			customRules: { "/setup/claim": { window: 60, max: 5 } },
		},
		plugins: [
			passkey({ rpID: new URL(origin).hostname, rpName: "Frame", origin }),
			setupPlugin(env.SETUP_CODE),
		],
	});
}

// One instance per address and isolate: building it is the costly part, and a Worker on the
// free plan has about 10 ms of CPU for a whole request.
export function authFor(env: AuthEnv, request: Request) {
	const origin = appOrigin(env.APP_URL, request.url);
	// The setup code is part of the key because the instance keeps it.
	const key = `${origin} ${env.SETUP_CODE ?? ""}`;
	let auth = instances.get(key);
	if (!auth) {
		auth = createAuth(env, origin);
		instances.set(key, auth);
	}
	return auth;
}

export async function currentUser(request: Request, env: AuthEnv): Promise<User | null> {
	const session = await authFor(env, request).api.getSession({ headers: request.headers });
	if (!session) {
		return null;
	}
	const { id, email, name } = session.user;
	return { id, email, name };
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
	return next();
});
