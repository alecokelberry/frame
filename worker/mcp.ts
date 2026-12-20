// Frame's MCP server: read-only tools over the projects table, for AI clients like Claude.
// The Agents SDK's createMcpHandler builds a fresh, stateless server per request at /mcp;
// the Hono app puts the same Access check in front of it as /api (see index.ts).
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { projects, projectSchema, projectStatuses } from "./db/schema";
import { listProjects } from "./projects";

export const listProjectsInput = z.object({
	status: z.enum(projectStatuses).optional().describe("Only projects with this status"),
});
export const listProjectsOutput = z.object({ projects: z.array(projectSchema) });
export const getProjectInput = z.object({
	id: z.string().min(1).describe("The project id, e.g. p01"),
});
export const getProjectOutput = z.object({ project: projectSchema });

function json(value: object) {
	return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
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
		async ({ status }) => {
			const all = await listProjects(db);
			const result = { projects: status ? all.filter((p) => p.status === status) : all };
			return { ...json(result), structuredContent: result };
		},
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
			const [row] = await drizzle(db).select().from(projects).where(eq(projects.id, id));
			if (!row) {
				return { ...json({ error: `No project with id ${id}` }), isError: true };
			}
			const result = { project: projectSchema.parse(row) };
			return { ...json(result), structuredContent: result };
		},
	);

	return server;
}

export function mcpHandler(db: AnyD1Database) {
	return createMcpHandler(() => createFrameMcpServer(db));
}
