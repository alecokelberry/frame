// Frame's D1 tables, written with Drizzle. `pnpm db:generate` turns changes here into a
// SQL migration in migrations/, which `cf d1 migrations apply` runs. Each table's Zod schema
// is the single source for the row type the Worker returns and the app reads.
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { z } from "zod";

import { user } from "./auth-schema";
import { issuePriorities, issueStatuses } from "./issue-schema";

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
