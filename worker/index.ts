// Frame's Worker: a Hono app that answers /api for a signed-in user (Better Auth, see auth.ts)
// and the MCP server at /mcp for a user Cloudflare Access let through (see access.ts).
// Everything else is the single-page app, served by Workers Static Assets; AppType gives
// the app a typed client.
import type { AnyD1Database } from "drizzle-orm/d1";
import { Hono } from "hono";
import { validator } from "hono/validator";
import type { z } from "zod";

import { requireAccessUser } from "./access";
import type { AccessEnv } from "./access";
import { authFor, requireUser } from "./auth";
import type { AuthEnv } from "./auth";
import { issueChangeSchema, issueQuerySchema, newIssueSchema } from "./db/issue-schema";
import { createIssue, listIssues, updateIssue } from "./issues";
import { mcpHandler } from "./mcp";
import { listProjects } from "./projects";

// Checks a request's JSON body or query string against a Zod schema and hands the route the
// parsed result; anything else gets a 400 that says which fields are wrong.
const parse = <Target extends "json" | "query", Schema extends z.ZodType>(
	target: Target,
	schema: Schema,
) =>
	validator(target, (value, c) => {
		const result = schema.safeParse(value);
		if (!result.success) {
			const problems = result.error.issues.map((issue) => ({
				field: issue.path.join("."),
				message: issue.message,
			}));
			return c.json({ error: "Invalid request", problems }, 400);
		}
		return result.data;
	});

// Bindings are typed structurally so the app, which compiles without Workers types, can read AppType.
const app = new Hono<{ Bindings: AuthEnv & AccessEnv & { DB: AnyD1Database } }>()
	// Better Auth's own routes (sign in, sign out, passkeys, setup) come before the sign-in check.
	.all("/api/auth/*", (c) => authFor(c.env, c.req.raw).handler(c.req.raw))
	.use("/api/*", requireUser)
	.use("/mcp", requireAccessUser)
	.all("/mcp", (c) => mcpHandler(c.env.DB, c.var.user.email).fetch(c.req.raw))
	.get("/api/me", (c) => c.json(c.var.user, 200))
	.get("/api/projects", async (c) => c.json({ projects: await listProjects(c.env.DB) }, 200))
	.get("/api/issues", parse("query", issueQuerySchema), async (c) =>
		c.json(
			{ issues: await listIssues(c.env.DB, c.var.user.id, c.req.valid("query"), { seed: true }) },
			200,
		),
	)
	.post("/api/issues", parse("json", newIssueSchema), async (c) =>
		c.json({ issue: await createIssue(c.env.DB, c.var.user.id, c.req.valid("json")) }, 201),
	)
	.patch("/api/issues/:id", parse("json", issueChangeSchema), async (c) => {
		const issue = await updateIssue(
			c.env.DB,
			c.var.user.id,
			c.req.param("id"),
			c.req.valid("json"),
		);
		return issue ? c.json({ issue }, 200) : c.json({ error: "Issue not found" }, 404);
	})
	.all("/api/*", (c) => c.json({ error: "Not found" }, 404))
	// Log what broke for Workers Logs, and tell the caller nothing about it.
	.onError((error, c) => {
		console.error(error);
		return c.json({ error: "Something went wrong" }, 500);
	});

export type AppType = typeof app;
export default app;
