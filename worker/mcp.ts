// Frame's MCP server, for AI clients like Claude: tools to list and file the signed-in
// person's issues. The Agents SDK's createMcpHandler
// builds a fresh, stateless server per request at /mcp; the Hono app puts the Cloudflare
// Access check in front of it (see index.ts), and the issue tools act for the Frame account
// with the same email.
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { user } from "./db/auth-schema";
import { issueFilterSchema, issueSchema, newIssueSchema } from "./db/issue-schema";
import { createIssue, listIssues } from "./issues";

export const listIssuesInput = issueFilterSchema.extend({
	q: issueFilterSchema.shape.q.describe("Text to look for in the id, title or description"),
	since: issueFilterSchema.shape.since.describe("Only issues updated at or after this ISO time"),
	limit: issueFilterSchema.shape.limit.describe("The most issues to return"),
});
export const listIssuesOutput = z.object({ issues: z.array(issueSchema) });
export const createIssueInput = newIssueSchema;
export const createIssueOutput = z.object({ issue: issueSchema });

function text(value: object) {
	return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

// A tool result for clients that read structured output, and the same thing as text for the rest.
function result<T extends Record<string, unknown>>(value: T) {
	return { ...text(value), structuredContent: value };
}

// The Frame account behind the Access email. Better Auth stores emails in lower case.
async function accountId(db: AnyD1Database, email: string) {
	const [row] = await drizzle(db)
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email.toLowerCase()));
	return row?.id ?? null;
}

const noAccount = {
	...text({ error: "No Frame account has this email yet. Sign in to Frame once to create it." }),
	isError: true,
};

export function createFrameMcpServer(db: AnyD1Database, email: string) {
	const server = new McpServer({ name: "Frame", version: "1.0.0" });

	server.registerTool(
		"list_issues",
		{
			title: "List issues",
			description:
				"Lists your issues, most recently updated first by default. Narrow them by text, status, priority, pinned or last activity, and order them by activity, creation or priority.",
			inputSchema: listIssuesInput,
			outputSchema: listIssuesOutput,
			annotations: { readOnlyHint: true },
		},
		async (filter) => {
			const id = await accountId(db, email);
			return id ? result({ issues: await listIssues(db, id, filter) }) : noAccount;
		},
	);

	server.registerTool(
		"create_issue",
		{
			title: "Create an issue",
			description: "Files a new open issue in your list and returns it.",
			inputSchema: createIssueInput,
			outputSchema: createIssueOutput,
			annotations: { readOnlyHint: false, destructiveHint: false },
		},
		async (input) => {
			const id = await accountId(db, email);
			return id ? result({ issue: await createIssue(db, id, input) }) : noAccount;
		},
	);

	return server;
}

export function mcpHandler(db: AnyD1Database, email: string) {
	return createMcpHandler(() => createFrameMcpServer(db, email));
}
