import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { exports } from "cloudflare:workers";
import { afterEach, expect, it } from "vite-plus/test";

import { getProjectOutput, listProjectsOutput } from "../worker/mcp.ts";

const clients: Array<Client> = [];

async function connect(base = "http://localhost") {
	const client = new Client({ name: "frame-test", version: "1.0.0" });
	await client.connect(
		new StreamableHTTPClientTransport(new URL("/mcp", base), {
			// Real requests carry Host, which the handler checks; a test Request doesn't by itself.
			fetch: (input, init) => {
				const request = new Request(input, init);
				request.headers.set("host", new URL(request.url).host);
				return exports.default.fetch(request);
			},
		}),
	);
	clients.push(client);
	return client;
}

afterEach(async () => {
	await Promise.all(clients.splice(0).map((client) => client.close()));
});

it("offers exactly two read-only tools", async () => {
	const { tools } = await (await connect()).listTools();
	expect(tools.map((tool) => tool.name).sort()).toEqual(["get_project", "list_projects"]);
	for (const tool of tools) {
		expect(tool.annotations?.readOnlyHint).toBe(true);
		expect(tool.inputSchema.type).toBe("object");
		expect(tool.outputSchema?.type).toBe("object");
	}
});

it("lists projects, and filters them by status", async () => {
	const client = await connect();
	const all = await client.callTool({ name: "list_projects", arguments: {} });
	expect(listProjectsOutput.parse(all.structuredContent).projects).toHaveLength(8);

	const blocked = await client.callTool({
		name: "list_projects",
		arguments: { status: "blocked" },
	});
	expect(listProjectsOutput.parse(blocked.structuredContent).projects.map((p) => p.name)).toEqual([
		"Laptop refresh",
	]);
});

it("refuses a status that doesn't exist", async () => {
	const client = await connect();
	const result = await client
		.callTool({ name: "list_projects", arguments: { status: "lost" } })
		.catch((error: unknown) => ({ isError: true, error }));
	expect(result.isError).toBe(true);
});

it("gets one project, and says so when there is none", async () => {
	const client = await connect();
	const found = await client.callTool({ name: "get_project", arguments: { id: "p03" } });
	expect(getProjectOutput.parse(found.structuredContent).project.name).toBe("Office move plan");

	const missing = await client.callTool({ name: "get_project", arguments: { id: "nope" } });
	expect(missing.isError).toBe(true);
});

it("needs the same sign-in as the app", async () => {
	const response = await exports.default.fetch(
		new Request("https://frame.example.workers.dev/mcp", {
			method: "POST",
			headers: {
				"content-type": "application/json",
				accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
		}),
	);
	expect(response.status).toBe(401);
});
