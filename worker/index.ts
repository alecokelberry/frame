// Frame's Worker: a Hono app. /api/* runs here first; any other path that isn't a page
// or asset still answers "Hello from Frame". The client imports AppType for its types.
import { Hono } from "hono";

const app = new Hono()
	.get("/api/status", (c) =>
		c.json({ message: "Hello from Frame", servedAt: new Date().toISOString() }, 200),
	)
	.all("/api/*", (c) => c.json({ error: "Not found" }, 404))
	.get("*", (c) => c.text("Hello from Frame"));

export type AppType = typeof app;

export default app;
