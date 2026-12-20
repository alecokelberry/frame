// The shapes of an issue, with no database in them, so the app can import them as well as
// the Worker: the allowed values, the issue as the API returns it, what a person can send to
// file or change one, and how the list can be filtered. The `issues` table in schema.ts uses
// the same allowed values.
import { z } from "zod";

export const issueStatuses = ["open", "in_progress", "done"] as const;
export const issuePriorities = ["low", "medium", "high"] as const;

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
