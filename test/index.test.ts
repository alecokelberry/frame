import { env, exports } from "cloudflare:workers";
import { hc } from "hono/client";
import { beforeAll, expect, it, vi } from "vite-plus/test";

import type { AppType } from "../worker/index.ts";
import { signIn } from "./sign-in.ts";

let cookie = "";
beforeAll(async () => {
	({ cookie } = await signIn());
});

const client = hc<AppType>("http://localhost", {
	fetch: (input: RequestInfo | URL, init?: RequestInit) => {
		const request = new Request(input, init);
		request.headers.set("cookie", cookie);
		return exports.default.fetch(request);
	},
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
	const response = await exports.default.fetch("http://localhost/api/nope", {
		headers: { cookie },
	});
	expect(response.status).toBe(404);
	expect(await response.json()).toEqual({ error: "Not found" });
});

it("lists the seeded projects from D1, newest first", async () => {
	const response = await client.api.projects.$get();
	expect(response.status).toBe(200);
	const { projects } = await response.json();
	expect(projects).toHaveLength(8);
	expect(projects[0]).toEqual({
		id: "p06",
		name: "Holiday coverage rota",
		status: "on_track",
		owner: "Ava Okafor",
		updatedAt: "2026-12-19T17:55:00Z",
	});
	const times = projects.map((project) => Date.parse(project.updatedAt));
	expect(times).toEqual([...times].sort((a, b) => b - a));
});

it("refuses a row that breaks the schema instead of sending it", async () => {
	await env.DB.prepare(
		"INSERT INTO projects (id, name, status, owner, updated_at) VALUES ('bad', 'Bad', 'lost', 'X', '2026-12-20T00:00:00Z')",
	).run();
	vi.spyOn(console, "error").mockImplementation(() => {});
	const response = await client.api.projects.$get();
	expect(response.status).toBe(500);
	expect(await response.json()).toEqual({ error: "Something went wrong" });
});
