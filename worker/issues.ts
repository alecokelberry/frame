// Issues in D1. Every function takes the signed-in person's id and only ever touches that
// person's rows. Rows are checked against the shared schema before they leave.
import { and, asc, desc, eq, gte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database } from "drizzle-orm/d1";

import { issueSchema } from "./db/issue-schema";
import type { Issue, IssueChange, IssueFilter, NewIssue } from "./db/issue-schema";
import { issues } from "./db/schema";

function toIssue(row: typeof issues.$inferSelect): Issue {
	return issueSchema.parse({
		id: `FRM-${row.number}`,
		title: row.title,
		description: row.description,
		status: row.status,
		priority: row.priority,
		pinned: row.pinned,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	});
}

// "FRM-8" -> 8, or null when it isn't an issue id.
export function issueNumber(id: string): number | null {
	const match = /^FRM-([1-9]\d*)$/.exec(id);
	return match ? Number(match[1]) : null;
}

// The sample issues a new account starts with: made-up, and dated back from now so the
// "last activity" filter always has something to show.
const dayMs = 24 * 60 * 60 * 1000;
const sample = [
	[
		8,
		"Badge scanner rejects new hires",
		"The front door reader turns away badges printed this week.",
		"open",
		"high",
		3,
		0.1,
		true,
	],
	[
		7,
		"Meeting room display stays dark",
		"The screen in the small room does not wake when a laptop is plugged in.",
		"in_progress",
		"medium",
		4,
		0.5,
		false,
	],
	[
		6,
		"Add a dark roast to the coffee order",
		"Three people asked. Check the price before the January order.",
		"open",
		"low",
		5,
		2,
		false,
	],
	[
		5,
		"Expense form loses the receipt photo",
		"Attaching a photo and then changing the date clears the attachment.",
		"in_progress",
		"high",
		9,
		4,
		true,
	],
	[4, "Order more monitor arms", "The supply shelf has none left.", "open", "medium", 10, 6, false],
	[
		3,
		"Fix the flickering hallway light",
		"Third floor, outside the kitchen.",
		"done",
		"low",
		14,
		11,
		false,
	],
	[
		2,
		"Update the holiday calendar",
		"Next year's office closures are missing.",
		"done",
		"medium",
		26,
		20,
		false,
	],
	[
		1,
		"Replace the wobbly standing desk",
		"Desk 14 shakes when raised.",
		"done",
		"low",
		50,
		42,
		false,
	],
] as const;

// Gives a person with no issues the sample set. Safe to run twice at once: the same numbers
// collide on the primary key and the second insert does nothing.
async function addSample(db: AnyD1Database, userId: string) {
	const now = Date.now();
	const at = (days: number) => new Date(now - days * dayMs).toISOString();
	await drizzle(db)
		.insert(issues)
		.values(
			sample.map(([number, title, description, status, priority, created, updated, pinned]) => ({
				userId,
				number,
				title,
				description,
				status,
				priority,
				pinned,
				createdAt: at(created),
				updatedAt: at(updated),
			})),
		)
		.onConflictDoNothing();
}

const priorityRank = sql`case ${issues.priority} when 'high' then 3 when 'medium' then 2 else 1 end`;

const order = {
	updated: [desc(issues.updatedAt), desc(issues.number)],
	created: [desc(issues.createdAt), desc(issues.number)],
	priority: [desc(priorityRank), desc(issues.updatedAt), asc(issues.number)],
} as const;

const unfiltered = (filter: IssueFilter) =>
	!filter.q && !filter.status && !filter.priority && filter.pinned === undefined && !filter.since;

// With `seed`, a person who has no issues at all gets the sample set first. Only the app's own
// list asks for that, so another client (the MCP server) never writes sample rows by reading.
export async function listIssues(
	db: AnyD1Database,
	userId: string,
	filter: IssueFilter,
	{ seed = false } = {},
): Promise<Array<Issue>> {
	// LIKE treats % and _ as wildcards, so a search for them is escaped to mean themselves.
	const pattern = filter.q ? `%${filter.q.replaceAll(/[\\%_]/g, String.raw`\$&`)}%` : null;
	const matches = (column: unknown) => sql`${column} like ${pattern} escape '\\'`;
	const where = and(
		eq(issues.userId, userId),
		filter.status ? eq(issues.status, filter.status) : undefined,
		filter.priority ? eq(issues.priority, filter.priority) : undefined,
		filter.pinned === undefined ? undefined : eq(issues.pinned, filter.pinned),
		filter.since ? gte(issues.updatedAt, filter.since) : undefined,
		pattern
			? or(
					matches(sql`('FRM-' || ${issues.number})`),
					matches(issues.title),
					matches(issues.description),
				)
			: undefined,
	);
	const read = async () => {
		const query = drizzle(db)
			.select()
			.from(issues)
			.where(where)
			.orderBy(...order[filter.sort])
			.$dynamic();
		return (await (filter.limit ? query.limit(filter.limit) : query)).map(toIssue);
	};

	const rows = await read();
	if (!seed || rows.length > 0 || !unfiltered(filter)) {
		return rows;
	}
	await addSample(db, userId);
	return read();
}

// The next number is worked out inside the INSERT itself, so two issues filed at once can't
// share one.
export async function createIssue(
	db: AnyD1Database,
	userId: string,
	input: NewIssue,
): Promise<Issue> {
	const now = new Date().toISOString();
	const [row] = await drizzle(db)
		.insert(issues)
		.values({
			userId,
			number: sql`(select coalesce(max(${issues.number}), 0) + 1 from ${issues} where ${issues.userId} = ${userId})`,
			...input,
			status: "open",
			pinned: false,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	if (!row) {
		throw new Error("The new issue was not saved");
	}
	return toIssue(row);
}

// Pinning is a layout choice, so it doesn't count as activity; any other change does.
export async function updateIssue(
	db: AnyD1Database,
	userId: string,
	id: string,
	change: IssueChange,
): Promise<Issue | null> {
	const number = issueNumber(id);
	if (number === null) {
		return null;
	}
	const changes: Partial<typeof issues.$inferInsert> = { ...change };
	if (Object.keys(change).some((field) => field !== "pinned")) {
		changes.updatedAt = new Date().toISOString();
	}
	const [row] = await drizzle(db)
		.update(issues)
		.set(changes)
		.where(and(eq(issues.userId, userId), eq(issues.number, number)))
		.returning();
	return row ? toIssue(row) : null;
}
