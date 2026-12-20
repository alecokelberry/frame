// Frame's D1 tables, written with Drizzle. `pnpm db:generate` turns changes here into a
// SQL migration in migrations/, which `cf d1 migrations apply` runs. Each table's Zod schema
// is the single source for the row type the Worker returns and the app reads.
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { z } from "zod";

import { user } from "./auth-schema";

export const projectStatuses = ["on_track", "at_risk", "blocked", "done"] as const;

export const projects = sqliteTable("projects", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	status: text("status", { enum: projectStatuses }).notNull(),
	owner: text("owner").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const projectSchema = z.object({
	id: z.string(),
	name: z.string(),
	status: z.enum(projectStatuses),
	owner: z.string(),
	updatedAt: z.iso.datetime(),
});
export type Project = z.infer<typeof projectSchema>;

// The schema and the table must describe the same row; this line fails to compile if they drift.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
export const schemaMatchesTable: Same<Project, typeof projects.$inferSelect> = true;

export const issueStatuses = ["open", "in_progress", "done"] as const;
export const issuePriorities = ["low", "medium", "high"] as const;

// Each person's issues are numbered from 1 on their own (FRM-1, FRM-2, ...), so the pair
// (user, number) is the key and one person can never reach another's rows.
export const issues = sqliteTable(
	"issues",
	{
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		number: integer("number").notNull(),
		title: text("title").notNull(),
		description: text("description").notNull(),
		status: text("status", { enum: issueStatuses }).notNull(),
		priority: text("priority", { enum: issuePriorities }).notNull(),
		pinned: integer("pinned", { mode: "boolean" }).notNull(),
		createdAt: text("created_at").notNull(),
		updatedAt: text("updated_at").notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.number] }),
		index("issues_user_updated_idx").on(table.userId, table.updatedAt),
	],
);

const issueTitle = z.string().trim().min(1).max(120);
const issueDescription = z.string().trim().max(2000);

// An issue as the API and the app see it: `id` is the number written FRM-<number>.
export const issueSchema = z.object({
	id: z.string().regex(/^FRM-[1-9]\d*$/),
	title: issueTitle,
	description: issueDescription,
	status: z.enum(issueStatuses),
	priority: z.enum(issuePriorities),
	pinned: z.boolean(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type Issue = z.infer<typeof issueSchema>;

// What a person can set when filing an issue, and what they can change afterwards.
export const newIssueSchema = z.object({
	title: issueTitle,
	description: issueDescription.default(""),
	priority: z.enum(issuePriorities).default("medium"),
});
export type NewIssue = z.infer<typeof newIssueSchema>;

export const issueChangeSchema = z
	.object({
		title: issueTitle,
		description: issueDescription,
		status: z.enum(issueStatuses),
		priority: z.enum(issuePriorities),
		pinned: z.boolean(),
	})
	.partial()
	.refine((change) => Object.keys(change).length > 0, "Change at least one field");
export type IssueChange = z.infer<typeof issueChangeSchema>;

export const issueSorts = ["updated", "created", "priority"] as const;

// How the list can be narrowed and ordered. Everything is optional; `since` is an ISO time and
// keeps issues updated at or after it, and `q` matches the id, title or description.
export const issueFilterSchema = z.object({
	q: z.string().trim().max(200).optional(),
	status: z.enum(issueStatuses).optional(),
	priority: z.enum(issuePriorities).optional(),
	pinned: z.boolean().optional(),
	since: z.iso.datetime().optional(),
	sort: z.enum(issueSorts).default("updated"),
	limit: z.number().int().min(1).max(500).optional(),
});
export type IssueFilter = z.infer<typeof issueFilterSchema>;

// The same filter as it arrives in a query string, where everything is text.
export const issueQuerySchema = issueFilterSchema.extend({
	pinned: z
		.enum(["true", "false"])
		.transform((value) => value === "true")
		.optional(),
	limit: z.coerce.number().int().min(1).max(500).optional(),
});
