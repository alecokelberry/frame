// Frame's D1 tables, written with Drizzle. `pnpm db:generate` turns changes here into a
// SQL migration in migrations/, which `cf d1 migrations apply` runs. An issue's shape as the
// Worker returns it and the app reads it is in issue-schema.ts.
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth-schema";
import { issuePriorities, issueStatuses } from "./issue-values";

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
