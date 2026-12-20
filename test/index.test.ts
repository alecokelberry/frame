import { exports } from "cloudflare:workers";
import { hc } from "hono/client";
import { expect, it } from "vite-plus/test";

import type { AppType } from "../worker/index.ts";

const client = hc<AppType>("https://example.com", {
	fetch: (input: RequestInfo | URL, init?: RequestInit) =>
		exports.default.fetch(new Request(input, init)),
});

it("answers /api/status with a message and the time it was served", async () => {
	const before = Date.now();
	const response = await client.api.status.$get();
	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toMatch(/^application\/json/);
	const body = await response.json();
	expect(body.message).toBe("Hello from Frame");
	expect(Date.parse(body.servedAt)).toBeGreaterThanOrEqual(before - 1000);
});

it("answers unknown /api paths with a JSON 404", async () => {
	const response = await exports.default.fetch("https://example.com/api/nope");
	expect(response.status).toBe(404);
	expect(await response.json()).toEqual({ error: "Not found" });
});

it("still answers other paths with plain text", async () => {
	const response = await exports.default.fetch("https://example.com/hello");
	expect(response.status).toBe(200);
	expect(await response.text()).toBe("Hello from Frame");
});
