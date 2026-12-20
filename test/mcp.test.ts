import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { exports } from "cloudflare:workers";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";

import {
	createIssueOutput,
	getProjectOutput,
	listIssuesOutput,
	listProjectsOutput,
} from "../worker/mcp.ts";
import { signIn } from "./sign-in.ts";

// The dev bypass signs /mcp in as dev@frame.test, so the issue tools need that account to exist.
let cookie = "";
beforeAll(async () => {
	({ cookie } = await signIn("dev@frame.test"));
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

it("offers the project tools, which only read, and the issue tools", async () => {
	const { tools } = await (await connect()).listTools();
	expect(tools.map((tool) => tool.name).sort()).toEqual([
		"create_issue",
		"get_project",
		"list_issues",
		"list_projects",
	]);
	for (const tool of tools) {
		expect(tool.annotations?.readOnlyHint).toBe(tool.name !== "create_issue");
		expect(tool.inputSchema.type).toBe("object");
		expect(tool.outputSchema?.type).toBe("object");
	}
});

it("lists your issues, narrowed by what you ask for", async () => {
	const client = await connect();
	// Reading over MCP never adds the sample issues; opening the app does.
	const empty = await client.callTool({ name: "list_issues", arguments: {} });
	expect(listIssuesOutput.parse(empty.structuredContent).issues).toEqual([]);
	await exports.default.fetch(new Request("http://localhost/api/issues", { headers: { cookie } }));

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
