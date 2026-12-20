// Issues are a front-end prototype: made-up data held in the TanStack Query cache, so a
// reload resets it. A real API would only replace these hooks.
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const issueStatuses = {
	open: { label: "Open", variant: "info" },
	in_progress: { label: "In progress", variant: "warning" },
	done: { label: "Done", variant: "success" },
} as const;
export type IssueStatus = keyof typeof issueStatuses;

export const issuePriorities = {
	high: { label: "High", variant: "destructive", rank: 3 },
	medium: { label: "Medium", variant: "secondary", rank: 2 },
	low: { label: "Low", variant: "outline", rank: 1 },
} as const;
export type IssuePriority = keyof typeof issuePriorities;

export type Issue = {
	id: string;
	title: string;
	description: string;
	status: IssueStatus;
	priority: IssuePriority;
	createdAt: string;
	updatedAt: string;
};

function sample(
	number: number,
	title: string,
	description: string,
	status: IssueStatus,
	priority: IssuePriority,
	createdAt: string,
	updatedAt: string,
): Issue {
	return { id: `FRM-${number}`, title, description, status, priority, createdAt, updatedAt };
}

const seed: Array<Issue> = [
	sample(
		6,
		"Badge scanner rejects new hires",
		"The front door reader turns away badges printed this week.",
		"open",
		"high",
		"2026-12-18T09:10:00Z",
		"2026-12-19T15:30:00Z",
	),
	sample(
		5,
		"Meeting room display stays dark",
		"The screen in the small room does not wake when a laptop is plugged in.",
		"in_progress",
		"medium",
		"2026-12-16T13:00:00Z",
		"2026-12-19T11:05:00Z",
	),
	sample(
		4,
		"Add a dark roast to the coffee order",
		"Three people asked. Check the price before the January order.",
		"open",
		"low",
		"2026-12-15T16:45:00Z",
		"2026-12-17T08:20:00Z",
	),
	sample(
		3,
		"Expense form loses the receipt photo",
		"Attaching a photo and then changing the date clears the attachment.",
		"in_progress",
		"high",
		"2026-12-11T10:30:00Z",
		"2026-12-16T17:00:00Z",
	),
	sample(
		2,
		"Update the holiday calendar",
		"Next year's office closures are missing.",
		"done",
		"medium",
		"2026-12-08T09:00:00Z",
		"2026-12-12T14:40:00Z",
	),
	sample(
		1,
		"Replace the wobbly standing desk",
		"Desk 14 shakes when raised.",
		"done",
		"low",
		"2026-12-02T11:15:00Z",
		"2026-12-05T10:00:00Z",
	),
];

const queryKey = ["issues"];

export function useIssues() {
	return useQuery({
		queryKey,
		queryFn: () => seed,
		initialData: seed,
		staleTime: Infinity,
		gcTime: Infinity,
	}).data;
}

export function useIssueActions() {
	const client = useQueryClient();
	const change = (next: (issues: Array<Issue>) => Array<Issue>) =>
		client.setQueryData<Array<Issue>>(queryKey, (issues = seed) => next(issues));

	return {
		create: (input: Pick<Issue, "title" | "description" | "priority">) => {
			const now = new Date().toISOString();
			let id = "";
			change((issues) => {
				const number = Math.max(0, ...issues.map((issue) => Number(issue.id.slice(4)))) + 1;
				id = `FRM-${number}`;
				return [{ ...input, id, status: "open", createdAt: now, updatedAt: now }, ...issues];
			});
			return id;
		},
		setStatus: (id: string, status: IssueStatus) => {
			const updatedAt = new Date().toISOString();
			change((issues) =>
				issues.map((issue) => (issue.id === id ? { ...issue, status, updatedAt } : issue)),
			);
		},
	};
}

export const byUpdated = (a: Issue, b: Issue) => b.updatedAt.localeCompare(a.updatedAt);

export const shortDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
