import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { exports } from "cloudflare:workers";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";

import { createIssueOutput, listIssuesOutput } from "../worker/mcp.ts";
import { signIn } from "./sign-in.ts";

// The dev bypass signs /mcp in as dev@frame.test, so the issue tools need that account to exist.
beforeAll(async () => {
	await signIn("dev@frame.test");
});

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

it("offers the two issue tools, and only filing writes", async () => {
	const { tools } = await (await connect()).listTools();
	expect(tools.map((tool) => tool.name).sort()).toEqual(["create_issue", "list_issues"]);
	for (const tool of tools) {
		expect(tool.annotations?.readOnlyHint).toBe(tool.name !== "create_issue");
		expect(tool.inputSchema.type).toBe("object");
		expect(tool.outputSchema?.type).toBe("object");
	}
});

it("lists your issues, narrowed by what you ask for", async () => {
	const client = await connect();
	const all = await client.callTool({ name: "list_issues", arguments: {} });
	expect(listIssuesOutput.parse(all.structuredContent).issues).toHaveLength(8);

	const done = await client.callTool({
		name: "list_issues",
		arguments: { status: "done", q: "desk", sort: "priority" },
	});
	expect(listIssuesOutput.parse(done.structuredContent).issues.map((i) => i.id)).toEqual(["FRM-1"]);
});

it("files an issue, which then shows in the list", async () => {
	const client = await connect();
	const made = await client.callTool({
		name: "create_issue",
		arguments: { title: "Replace the lobby plant", priority: "low" },
	});
	const { issue } = createIssueOutput.parse(made.structuredContent);
	expect(issue).toMatchObject({
		title: "Replace the lobby plant",
		status: "open",
		priority: "low",
	});

	const listed = await client.callTool({ name: "list_issues", arguments: { limit: 1 } });
	expect(listIssuesOutput.parse(listed.structuredContent).issues[0]?.id).toBe(issue.id);
});

it("refuses an issue with no title", async () => {
	const client = await connect();
	const result = await client
		.callTool({ name: "create_issue", arguments: { title: "  " } })
		.catch((error: unknown) => ({ isError: true, error }));
	expect(result.isError).toBe(true);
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
