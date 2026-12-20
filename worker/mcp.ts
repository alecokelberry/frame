// Frame's MCP server: read-only tools over the projects table, for AI clients like Claude.
// The Agents SDK's createMcpHandler builds a fresh, stateless server per request at /mcp;
// the Hono app puts the same Access check in front of it as /api (see index.ts).
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import type { AnyD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { projectSchema, projectStatuses } from "./db/schema";
import { getProject, listProjects } from "./projects";

export const listProjectsInput = z.object({
	status: z.enum(projectStatuses).optional().describe("Only projects with this status"),
});
export const listProjectsOutput = z.object({ projects: z.array(projectSchema) });
export const getProjectInput = z.object({
	id: z.string().min(1).describe("The project id, e.g. p01"),
});
export const getProjectOutput = z.object({ project: projectSchema });

function text(value: object) {
	return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

// A tool result for clients that read structured output, and the same thing as text for the rest.
function result<T extends Record<string, unknown>>(value: T) {
	return { ...text(value), structuredContent: value };
}

export function createFrameMcpServer(db: AnyD1Database) {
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

	return server;
}

export function mcpHandler(db: AnyD1Database) {
	return createMcpHandler(() => createFrameMcpServer(db));
}
