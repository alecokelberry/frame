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

it("answers unknown /api paths with a JSON 404", async () => {
	const response = await exports.default.fetch("http://localhost/api/nope", {
		headers: { cookie },
	});
	expect(response.status).toBe(404);
	expect(await response.json()).toEqual({ error: "Not found" });
});

it("refuses a row that breaks the schema instead of sending it", async () => {
	await env.DB.prepare("UPDATE issues SET status = 'lost' WHERE number = 1").run();
	vi.spyOn(console, "error").mockImplementation(() => {});
	const response = await client.api.issues.$get();
	expect(response.status).toBe(500);
	expect(await response.json()).toEqual({ error: "Something went wrong" });
});
