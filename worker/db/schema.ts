// Frame's D1 tables, written with Drizzle. `pnpm db:generate` turns changes here into a
// SQL migration in migrations/, which `cf d1 migrations apply` runs. Each table's Zod schema
// is the single source for the row type the Worker returns and the app reads.
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { z } from "zod";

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
