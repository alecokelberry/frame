// Issues are a front-end prototype: made-up data held in the TanStack Query cache, so a
// reload resets it. A real API would only replace these hooks.
import { useQuery, useQueryClient } from "@tanstack/react-query";
// zod/mini: the same checks as zod in a fraction of the download.
import { z } from "zod/mini";

import { dayGroup } from "./time";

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
	pinned: boolean;
	createdAt: string;
	updatedAt: string;
};

// Sample dates count back from now, so the "last activity" filter always has something to show.
const dayMs = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * dayMs).toISOString();

function sample({
	number,
	created,
	updated,
	pinned = false,
	...rest
}: Pick<Issue, "title" | "description" | "status" | "priority"> & {
	number: number;
	created: number;
	updated: number;
	pinned?: boolean;
}): Issue {
	return {
		...rest,
		id: `FRM-${number}`,
		pinned,
		createdAt: daysAgo(created),
		updatedAt: daysAgo(updated),
	};
}

const seed: Array<Issue> = [
	sample({
		number: 8,
		title: "Badge scanner rejects new hires",
		description: "The front door reader turns away badges printed this week.",
		status: "open",
		priority: "high",
		created: 3,
		updated: 0.1,
		pinned: true,
	}),
	sample({
		number: 7,
		title: "Meeting room display stays dark",
		description: "The screen in the small room does not wake when a laptop is plugged in.",
		status: "in_progress",
		priority: "medium",
		created: 4,
		updated: 0.5,
	}),
	sample({
		number: 6,
		title: "Add a dark roast to the coffee order",
		description: "Three people asked. Check the price before the January order.",
		status: "open",
		priority: "low",
		created: 5,
		updated: 2,
	}),
	sample({
		number: 5,
		title: "Expense form loses the receipt photo",
		description: "Attaching a photo and then changing the date clears the attachment.",
		status: "in_progress",
		priority: "high",
		created: 9,
		updated: 4,
		pinned: true,
	}),
	sample({
		number: 4,
		title: "Order more monitor arms",
		description: "The supply shelf has none left.",
		status: "open",
		priority: "medium",
		created: 10,
		updated: 6,
	}),
	sample({
		number: 3,
		title: "Fix the flickering hallway light",
		description: "Third floor, outside the kitchen.",
		status: "done",
		priority: "low",
		created: 14,
		updated: 11,
	}),
	sample({
		number: 2,
		title: "Update the holiday calendar",
		description: "Next year's office closures are missing.",
		status: "done",
		priority: "medium",
		created: 26,
		updated: 20,
	}),
	sample({
		number: 1,
		title: "Replace the wobbly standing desk",
		description: "Desk 14 shakes when raised.",
		status: "done",
		priority: "low",
		created: 50,
		updated: 42,
	}),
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
				const issue: Issue = {
					...input,
					id,
					status: "open",
					pinned: false,
					createdAt: now,
					updatedAt: now,
				};
				return [issue, ...issues];
			});
			return id;
		},
		setStatus: (id: string, status: IssueStatus) => {
			const updatedAt = new Date().toISOString();
			change((issues) =>
				issues.map((issue) => (issue.id === id ? { ...issue, status, updatedAt } : issue)),
			);
		},
		togglePin: (id: string) => {
			change((issues) =>
				issues.map((issue) => (issue.id === id ? { ...issue, pinned: !issue.pinned } : issue)),
			);
		},
	};
}

export const byUpdated = (a: Issue, b: Issue) => b.updatedAt.localeCompare(a.updatedAt);

export const byCreated = (a: Issue, b: Issue) => b.createdAt.localeCompare(a.createdAt);
export const byPriority = (a: Issue, b: Issue) =>
	issuePriorities[b.priority].rank - issuePriorities[a.priority].rank || byUpdated(a, b);

export const issueSorts = {
	updated: { label: "Last activity", compare: byUpdated },
	created: { label: "Newest", compare: byCreated },
	priority: { label: "Priority", compare: byPriority },
} as const;
export type IssueSort = keyof typeof issueSorts;

export const activityWindows = { all: null, "1d": 1, "3d": 3, "7d": 7, "30d": 30 } as const;

export const recentsViewSchema = z.object({
	status: z.enum(["all", "open", "in_progress", "done"]),
	priority: z.enum(["all", "high", "medium", "low"]),
	activity: z.enum(["all", "1d", "3d", "7d", "30d"]),
	groupBy: z.enum(["none", "status", "priority"]),
	sort: z.enum(["updated", "created", "priority"]),
});
export type RecentsView = z.infer<typeof recentsViewSchema>;

export const defaultRecentsView: RecentsView = {
	status: "all",
	priority: "all",
	activity: "all",
	groupBy: "none",
	sort: "updated",
};

// The sidebar's Recents: unpinned issues, filtered, sorted and optionally grouped.
export const recentsLimit = 20;

export const isDefaultView = (view: RecentsView) =>
	view.status === defaultRecentsView.status &&
	view.priority === defaultRecentsView.priority &&
	view.activity === defaultRecentsView.activity &&
	view.groupBy === defaultRecentsView.groupBy &&
	view.sort === defaultRecentsView.sort;

export function recentGroups(issues: Array<Issue>, view: RecentsView, limit = recentsLimit) {
	const days = activityWindows[view.activity];
	const since = days === null ? "" : daysAgo(days);
	const shown = issues
		.filter(
			(issue) =>
				!issue.pinned &&
				(view.status === "all" || issue.status === view.status) &&
				(view.priority === "all" || issue.priority === view.priority) &&
				issue.updatedAt >= since,
		)
		.sort(issueSorts[view.sort].compare)
		.slice(0, limit);

	if (view.groupBy === "none") {
		return shown.length > 0 ? [{ label: "", issues: shown }] : [];
	}
	const groups =
		view.groupBy === "status"
			? (["open", "in_progress", "done"] as const).map((status) => ({
					label: issueStatuses[status].label,
					issues: shown.filter((issue) => issue.status === status),
				}))
			: (["high", "medium", "low"] as const).map((priority) => ({
					label: issuePriorities[priority].label,
					issues: shown.filter((issue) => issue.priority === priority),
				}));
	return groups.filter((group) => group.issues.length > 0);
}

// The Issues page's headings: a time bucket when sorted by a date, the priority when sorted by it.
export function issueGroups(issues: Array<Issue>, sort: IssueSort, now = Date.now()) {
	const sorted = [...issues].sort(issueSorts[sort].compare);
	const groups: Array<{ label: string; issues: Array<Issue> }> = [];
	for (const issue of sorted) {
		const label =
			sort === "priority"
				? issuePriorities[issue.priority].label
				: dayGroup(sort === "created" ? issue.createdAt : issue.updatedAt, now);
		const last = groups.at(-1);
		if (last?.label === label) {
			last.issues.push(issue);
		} else {
			groups.push({ label, issues: [issue] });
		}
	}
	return groups;
}
