// Frame's Worker: a Hono app that answers /api and the MCP server at /mcp, only for a
// signed-in user (see auth.ts).
// Everything else is the single-page app, served by Workers Static Assets; AppType gives
// the app a typed client.
import type { AnyD1Database } from "drizzle-orm/d1";
import { Hono } from "hono";

import { requireUser } from "./auth";
import type { AuthEnv } from "./auth";
import { mcpHandler } from "./mcp";
import { listProjects } from "./projects";

// Bindings are typed structurally so the app, which compiles without Workers types, can read AppType.
const app = new Hono<{ Bindings: AuthEnv & { DB: AnyD1Database } }>()
	.use("/api/*", requireUser)
	.use("/mcp", requireUser)
	.all("/mcp", (c) => mcpHandler(c.env.DB).fetch(c.req.raw))
	.get("/api/status", (c) =>
		c.json({ message: "Hello from Frame", servedAt: new Date().toISOString() }, 200),
	)
	.get("/api/me", (c) => c.json(c.var.user, 200))
	.get("/api/projects", async (c) => c.json({ projects: await listProjects(c.env.DB) }, 200))
	.all("/api/*", (c) => c.json({ error: "Not found" }, 404))
	// Log what broke for Workers Logs, and tell the caller nothing about it.
	.onError((error, c) => {
		console.error(error);
		return c.json({ error: "Something went wrong" }, 500);
	});

export type AppType = typeof app;
export default app;
