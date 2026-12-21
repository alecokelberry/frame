// Issues come from the API (/api/issues, stored in D1 per person) through TanStack Query.
// Changing a status or a pin shows at once and is undone if the server refuses; filing an
// issue waits for the server, which chooses its number. The Recents view below only reshapes
// the list the app already holds.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// zod/mini: the same checks as zod in a fraction of the download.
import { z } from "zod/mini";

import { createIssue, getIssues, patchIssue } from "./api";
import { dayGroup } from "./time";
import {
	issuePriorities as priorityNames,
	issueSorts as sortNames,
	issueStatuses as statusNames,
} from "../../worker/db/issue-values";
import type { Issue, IssueChange } from "../../worker/db/issue-schema";

export type { Issue };

// What the edit form can change on an issue.
export type IssueEdit = Pick<IssueChange, "title" | "description" | "priority">;
export const issueStatuses = {
	open: { label: "Open", variant: "info" },
	in_progress: { label: "In progress", variant: "warning" },
	done: { label: "Done", variant: "success" },
} as const satisfies Record<Issue["status"], { label: string; variant: string }>;
export type IssueStatus = Issue["status"];

export const issuePriorities = {
	high: { label: "High", variant: "destructive", rank: 3 },
	medium: { label: "Medium", variant: "secondary", rank: 2 },
	low: { label: "Low", variant: "outline", rank: 1 },
} as const satisfies Record<Issue["priority"], { label: string; variant: string; rank: number }>;
export type IssuePriority = Issue["priority"];

const dayMs = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * dayMs).toISOString();

const issuesKey = ["issues"] as const;
const mutationKey = ["issues", "change"] as const;

export const issuesQuery = {
	queryKey: issuesKey,
	queryFn: getIssues,
	// Fresh for half a minute, then checked again when the tab regains focus, so an issue filed
	// somewhere else (the MCP server) shows up.
	staleTime: 30_000,
} as const;

export const useIssuesQuery = () => useQuery(issuesQuery);

const noIssues: Array<Issue> = [];

// The list, empty until it has loaded. Use useIssuesQuery to tell empty from loading.
export const useIssues = () => useIssuesQuery().data ?? noIssues;

export function useIssueActions() {
	const client = useQueryClient();
	// Refresh from the server once the last change in flight has settled, not between two.
	const settle = () => {
		if (client.isMutating({ mutationKey }) === 1) {
			void client.invalidateQueries({ queryKey: issuesKey });
		}
	};

	const change = useMutation({
		mutationKey,
		mutationFn: ({ id, ...fields }: { id: string } & IssueChange) => patchIssue(id, fields),
		onMutate: async ({ id, ...fields }) => {
			await client.cancelQueries({ queryKey: issuesKey });
			const previous = client.getQueryData<Array<Issue>>(issuesKey);
			// Pinning isn't activity; anything else is, as on the server.
			const updatedAt = Object.keys(fields).some((field) => field !== "pinned")
				? new Date().toISOString()
				: undefined;
			client.setQueryData<Array<Issue>>(issuesKey, (issues) =>
				issues?.map((issue) =>
					issue.id === id ? { ...issue, ...fields, ...(updatedAt && { updatedAt }) } : issue,
				),
			);
			return { previous };
		},
		// Put the list back at once when this was the only change in flight. With others in
		// flight, their snapshots would be wrong to restore; the refresh after the last one
		// settles shows what the server really has.
		onError: (_error, _change, context) => {
			if (client.isMutating({ mutationKey }) === 1) {
				client.setQueryData(issuesKey, context?.previous);
			}
		},
		onSettled: settle,
	});

	const create = useMutation({
		mutationKey,
		mutationFn: createIssue,
		onSuccess: (issue) =>
			client.setQueryData<Array<Issue>>(issuesKey, (issues) => issues && [issue, ...issues]),
		onSettled: settle,
	});

	return {
		create: create.mutateAsync,
		creating: create.isPending,
		// For callers that act on a refusal themselves, even after their row is gone.
		apply: (id: string, fields: IssueChange) => change.mutateAsync({ id, ...fields }),
		setStatus: (id: string, status: IssueStatus) => change.mutate({ id, status }),
		setPinned: (id: string, pinned: boolean) => change.mutate({ id, pinned }),
		edit: (id: string, edit: IssueEdit) => change.mutate({ id, ...edit }),
		// True while the last change this component made was refused.
		failed: change.isError,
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
	status: z.enum(["all", ...statusNames]),
	priority: z.enum(["all", ...priorityNames]),
	activity: z.enum(["all", "1d", "3d", "7d", "30d"]),
	groupBy: z.enum(["none", "status", "priority"]),
	sort: z.enum(sortNames),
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
