// Frame's MCP server, for AI clients like Claude: read-only tools over the projects table,
// and tools to list and file the signed-in person's issues. The Agents SDK's createMcpHandler
// builds a fresh, stateless server per request at /mcp; the Hono app puts the Cloudflare
// Access check in front of it (see index.ts), and the issue tools act for the Frame account
// with the same email.
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import type { AnyD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { user } from "./db/auth-schema";
import { issueFilterSchema, issueSchema, newIssueSchema } from "./db/issue-schema";
import { projectSchema, projectStatuses } from "./db/schema";
import { createIssue, listIssues } from "./issues";
import { getProject, listProjects } from "./projects";

export const listProjectsInput = z.object({
	status: z.enum(projectStatuses).optional().describe("Only projects with this status"),
});
export const listProjectsOutput = z.object({ projects: z.array(projectSchema) });
export const getProjectInput = z.object({
	id: z.string().min(1).describe("The project id, e.g. p01"),
});
export const getProjectOutput = z.object({ project: projectSchema });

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
		"list_projects",
		{
			title: "List projects",
			description: "Lists the workspace's projects, newest first, optionally by status.",
			inputSchema: listProjectsInput,
			outputSchema: listProjectsOutput,
			annotations: { readOnlyHint: true },
		},
		async ({ status }) => result({ projects: await listProjects(db, status) }),
	);

	server.registerTool(
		"get_project",
		{
			title: "Get a project",
			description: "Gets one project by its id.",
			inputSchema: getProjectInput,
			outputSchema: getProjectOutput,
			annotations: { readOnlyHint: true },
		},
		async ({ id }) => {
			const project = await getProject(db, id);
			return project
				? result({ project })
				: { ...text({ error: `No project with id ${id}` }), isError: true };
		},
	);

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
