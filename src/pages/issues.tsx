// The Issues list: search, a status filter and a sort order over a grid of cards. All three
// live in the URL (see router.tsx), so Back from an issue returns to the same view.
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowUpDownIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

import { useNewIssue } from "@/components/new-issue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { issuePriorities, issueSorts, issueStatuses, useIssuesQuery } from "@/lib/issues";
import type { Issue, IssueSort, IssueStatus } from "@/lib/issues";
import { fullDay, relativeTime } from "@/lib/time";

const route = getRouteApi("/issues/");

const filters: Array<{ value: IssueStatus | undefined; label: string }> = [
	{ value: undefined, label: "All" },
	{ value: "open", label: "Open" },
	{ value: "in_progress", label: "In progress" },
	{ value: "done", label: "Done" },
];

const sorts = (["updated", "created", "priority"] as const).map((value) => ({
	value,
	label: issueSorts[value].label,
}));

function IssueCard({ issue }: { issue: Issue }) {
	const status = issueStatuses[issue.status];
	const priority = issuePriorities[issue.priority];
	return (
		<li className="min-w-0">
			<Link
				to="/issues/$issueId"
				params={{ issueId: issue.id }}
				search={(previous) => previous}
				className="flex h-full flex-col gap-2 rounded-2xl bg-card p-4 shadow-xs ring-1 ring-border transition-[box-shadow,scale] duration-(--duration-fast) outline-none hover:shadow-md hover:ring-input-hover focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
			>
				<p className="text-xs text-muted-foreground tabular-nums">{issue.id}</p>
				<h2 dir="auto" className="line-clamp-2 font-medium wrap-anywhere">
					{issue.title}
				</h2>
				{issue.description && (
					<p dir="auto" className="line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
						{issue.description}
					</p>
				)}
				<div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
					<Badge variant={status.variant}>{status.label}</Badge>
					<Badge variant={priority.variant}>{priority.label}</Badge>
					<span className="ml-auto text-xs whitespace-nowrap text-muted-foreground">
						Updated{" "}
						<time dateTime={issue.updatedAt} title={fullDay.format(new Date(issue.updatedAt))}>
							{relativeTime(issue.updatedAt)}
						</time>
					</span>
				</div>
			</Link>
		</li>
	);
}

export function IssuesPage() {
	const query = useIssuesQuery();
	const newIssue = useNewIssue();
	const { q = "", status, sort = "updated" } = route.useSearch();
	const navigate = route.useNavigate();
	// The box keeps its own text so typing never waits on the URL; the URL follows.
	const [typed, setTyped] = useState(q);

	const update = (change: { q?: string; status?: IssueStatus; sort?: IssueSort }) =>
		void navigate({
			search: (previous) => ({ ...previous, ...change }),
			replace: true,
			resetScroll: false,
		});

	const needle = q.trim().toLowerCase();
	const shown = (query.data ?? [])
		.filter(
			(issue) =>
				(!status || issue.status === status) &&
				`${issue.id} ${issue.title} ${issue.description}`.toLowerCase().includes(needle),
		)
		.sort(issueSorts[sort].compare);
	const filtered = Boolean(needle || status);

	return (
		<div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-16 md:px-8 md:pt-10">
			<div className="flex items-center justify-between gap-3">
				<h1 className="font-heading text-3xl font-normal tracking-tight md:text-title">Issues</h1>
				<Button onClick={newIssue}>
					<PlusIcon data-icon="inline-start" />
					New issue
				</Button>
			</div>

			<div className="relative mt-5">
				<SearchIcon
					aria-hidden="true"
					className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					type="search"
					aria-label="Search issues"
					placeholder="Search issues…"
					autoComplete="off"
					value={typed}
					onChange={(event) => {
						setTyped(event.target.value);
						update({ q: event.target.value || undefined });
					}}
					className="pl-9"
				/>
			</div>

			<div className="mt-3 flex items-center justify-between gap-2">
				<div
					role="group"
					aria-label="Filter by status"
					className="flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]"
				>
					{filters.map((item) => (
						<Button
							key={item.label}
							size="sm"
							variant={status === item.value ? "secondary" : "ghost"}
							aria-pressed={status === item.value}
							className="shrink-0 max-sm:px-2.5"
							onClick={() => update({ status: item.value })}
						>
							{item.label}
						</Button>
					))}
				</div>
				<Select
					value={sort}
					onValueChange={(value) => value && update({ sort: value })}
					items={sorts}
				>
					<SelectTrigger size="sm" aria-label="Sort by" className="shrink-0">
						<ArrowUpDownIcon aria-hidden="true" className="text-muted-foreground sm:hidden" />
						<SelectValue className="max-sm:sr-only" />
					</SelectTrigger>
					<SelectContent className="min-w-40">
						{sorts.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>

			<p className="sr-only" role="status">
				{query.isSuccess && `${shown.length} ${shown.length === 1 ? "issue" : "issues"}`}
			</p>

			{query.isPending ? (
				<ul aria-hidden="true" className="mt-4 grid gap-3 sm:grid-cols-2">
					{["s1", "s2", "s3", "s4"].map((key) => (
						<li key={key}>
							<Skeleton className="h-32 w-full rounded-2xl" />
						</li>
					))}
				</ul>
			) : query.isError ? (
				<div className="mt-4 rounded-2xl px-5 py-12 text-center ring-1 ring-border">
					<p className="font-heading text-lg">Couldn’t load issues</p>
					<p className="mt-1 text-sm text-muted-foreground">Try again in a moment.</p>
					<Button
						variant="outline"
						size="sm"
						className="mt-4"
						onClick={() => void query.refetch()}
						loading={query.isFetching}
					>
						Retry
					</Button>
				</div>
			) : shown.length > 0 ? (
				<ul aria-label="Issues" className="mt-4 grid gap-3 sm:grid-cols-2">
					{shown.map((issue) => (
						<IssueCard key={issue.id} issue={issue} />
					))}
				</ul>
			) : (
				<div className="mt-4 rounded-2xl px-5 py-12 text-center ring-1 ring-border">
					<p className="font-heading text-lg">
						{filtered ? "No matching issues" : "No issues yet"}
					</p>
					<p className="mt-1 text-sm text-muted-foreground">
						{filtered ? "Try another search or filter." : "Create one to get started."}
					</p>
					{filtered ? (
						<Button
							variant="outline"
							size="sm"
							className="mt-4"
							onClick={() => {
								setTyped("");
								update({ q: undefined, status: undefined });
							}}
						>
							Clear filters
						</Button>
					) : (
						<Button size="sm" className="mt-4" onClick={newIssue}>
							New issue
						</Button>
					)}
				</div>
			)}
		</div>
	);
}
