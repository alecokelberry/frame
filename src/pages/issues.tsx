// The Issues list: search, a status filter and a sort order over a grid of cards.
import { Link } from "@tanstack/react-router";
import { PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

import { useNewIssue } from "@/components/new-issue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { byUpdated, issuePriorities, issueStatuses, shortDay, useIssues } from "@/lib/issues";
import type { Issue, IssueStatus } from "@/lib/issues";

const filters: Array<{ value: IssueStatus | "all"; label: string }> = [
	{ value: "all", label: "All" },
	{ value: "open", label: "Open" },
	{ value: "in_progress", label: "In progress" },
	{ value: "done", label: "Done" },
];

type Sort = "updated" | "created" | "priority";
const sorts: Array<{ value: Sort; label: string }> = [
	{ value: "updated", label: "Last updated" },
	{ value: "created", label: "Newest" },
	{ value: "priority", label: "Priority" },
];

const compare: Record<Sort, (a: Issue, b: Issue) => number> = {
	updated: byUpdated,
	created: (a, b) => b.createdAt.localeCompare(a.createdAt),
	priority: (a, b) =>
		issuePriorities[b.priority].rank - issuePriorities[a.priority].rank || byUpdated(a, b),
};

function IssueCard({ issue }: { issue: Issue }) {
	const status = issueStatuses[issue.status];
	const priority = issuePriorities[issue.priority];
	return (
		<li className="min-w-0">
			<Link
				to="/issues/$issueId"
				params={{ issueId: issue.id }}
				className="flex h-full flex-col gap-2 rounded-2xl bg-card p-4 shadow-xs ring-1 ring-border transition-shadow duration-(--duration-fast) outline-none hover:shadow-md hover:ring-input-hover focus-visible:ring-2 focus-visible:ring-ring"
			>
				<p className="text-xs text-muted-foreground tabular-nums">{issue.id}</p>
				<h2 className="line-clamp-2 font-medium wrap-break-word">{issue.title}</h2>
				<p className="line-clamp-2 text-sm wrap-break-word text-muted-foreground">
					{issue.description}
				</p>
				<div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
					<Badge variant={status.variant}>{status.label}</Badge>
					<Badge variant={priority.variant}>{priority.label}</Badge>
					<span className="ml-auto text-xs text-muted-foreground">
						Updated{" "}
						<time dateTime={issue.updatedAt}>{shortDay.format(new Date(issue.updatedAt))}</time>
					</span>
				</div>
			</Link>
		</li>
	);
}

export function IssuesPage() {
	const issues = useIssues();
	const newIssue = useNewIssue();
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState<IssueStatus | "all">("all");
	const [sort, setSort] = useState<Sort>("updated");

	const needle = search.trim().toLowerCase();
	const shown = issues
		.filter(
			(issue) =>
				(filter === "all" || issue.status === filter) &&
				`${issue.id} ${issue.title} ${issue.description}`.toLowerCase().includes(needle),
		)
		.sort(compare[sort]);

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
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					className="pl-9"
				/>
			</div>

			<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
				<div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1">
					{filters.map((item) => (
						<Button
							key={item.value}
							size="sm"
							variant={filter === item.value ? "secondary" : "ghost"}
							aria-pressed={filter === item.value}
							onClick={() => setFilter(item.value)}
						>
							{item.label}
						</Button>
					))}
				</div>
				<Select value={sort} onValueChange={(value) => value && setSort(value)} items={sorts}>
					<SelectTrigger size="sm" aria-label="Sort by" className="ml-auto">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{sorts.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>

			<p className="sr-only" role="status">
				{shown.length} {shown.length === 1 ? "issue" : "issues"}
			</p>

			{shown.length > 0 ? (
				<ul aria-label="Issues" className="mt-4 grid gap-3 sm:grid-cols-2">
					{shown.map((issue) => (
						<IssueCard key={issue.id} issue={issue} />
					))}
				</ul>
			) : (
				<div className="mt-4 rounded-2xl px-5 py-12 text-center ring-1 ring-border">
					<p className="font-heading text-lg">No matching issues</p>
					<p className="mt-1 text-sm text-muted-foreground">Try another search or filter.</p>
				</div>
			)}
		</div>
	);
}
