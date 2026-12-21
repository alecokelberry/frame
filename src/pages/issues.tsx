// The Issues list, laid out like claude.ai's "Your library": a serif title with the search beside
// it, underlined status tabs, a row of filters with the New button, then rows under headings.
// Search, status, priority and sort live in the URL (see router.tsx), so Back from an issue
// returns to the same view.
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowUpDownIcon, EllipsisIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

import { useNewIssue } from "@/components/new-issue";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	issueGroups,
	issuePriorities,
	issueSorts,
	issueStatuses,
	useIssueActions,
	useIssuesQuery,
} from "@/lib/issues";
import type { Issue, IssuePriority, IssueSort, IssueStatus } from "@/lib/issues";
import { fullDay, relativeTime } from "@/lib/time";

const route = getRouteApi("/issues/");

const tabs = [
	{ value: "all", label: "All" },
	{ value: "open", label: "Open" },
	{ value: "in_progress", label: "In progress" },
	{ value: "done", label: "Done" },
] as const;

const priorityItems = [
	{ value: "all", label: "All priorities" },
	{ value: "high", label: "High" },
	{ value: "medium", label: "Medium" },
	{ value: "low", label: "Low" },
];

const sorts = (["updated", "created", "priority"] as const).map((value) => ({
	value,
	label: issueSorts[value].label,
}));

const statusOrder = ["open", "in_progress", "done"] as const;
const isStatus = (value: string): value is IssueStatus => value in issueStatuses;
const isPriority = (value: string): value is IssuePriority => value in issuePriorities;

function RowMenu({ issue }: { issue: Issue }) {
	const actions = useIssueActions();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon"
						aria-label={`Actions for ${issue.title}`}
						className="shrink-0 text-muted-foreground"
					/>
				}
			>
				<EllipsisIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-44">
				<DropdownMenuItem onClick={() => actions.setPinned(issue.id, !issue.pinned)}>
					{issue.pinned ? "Unpin" : "Pin"}
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				{statusOrder.flatMap((status) =>
					status === issue.status
						? []
						: [
								<DropdownMenuItem key={status} onClick={() => actions.setStatus(issue.id, status)}>
									Mark as {issueStatuses[status].label.toLowerCase()}
								</DropdownMenuItem>,
							],
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function IssueRow({ issue }: { issue: Issue }) {
	const urgent = issue.priority === "high";
	return (
		<li className="flex items-center gap-2 border-b border-border last:border-b-0">
			<Link
				to="/issues/$issueId"
				params={{ issueId: issue.id }}
				search={(previous) => previous}
				className="-mx-2 flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg px-2 py-3 outline-none transition-colors duration-(--duration-fast) hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
			>
				<span dir="auto" className="truncate text-base">
					{issue.title}
				</span>
				<span className="line-clamp-2 text-sm text-muted-foreground">
					<span className="tabular-nums">{issue.id}</span>
					{" · "}
					{issueStatuses[issue.status].label}
					{urgent && <span className="text-destructive-text"> · High priority</span>}
					{" · Updated "}
					<time dateTime={issue.updatedAt} title={fullDay.format(new Date(issue.updatedAt))}>
						{relativeTime(issue.updatedAt)}
					</time>
				</span>
			</Link>
			<RowMenu issue={issue} />
		</li>
	);
}

export function IssuesPage() {
	const query = useIssuesQuery();
	const newIssue = useNewIssue();
	const { q = "", status, priority, sort = "updated" } = route.useSearch();
	const navigate = route.useNavigate();
	// The box keeps its own text so typing never waits on the URL; the URL follows.
	const [typed, setTyped] = useState(q);

	const update = (change: {
		q?: string;
		status?: IssueStatus;
		priority?: IssuePriority;
		sort?: IssueSort;
	}) =>
		void navigate({
			search: (previous) => ({ ...previous, ...change }),
			replace: true,
			resetScroll: false,
		});

	const needle = q.trim().toLowerCase();
	const shown = (query.data ?? []).filter(
		(issue) =>
			(!status || issue.status === status) &&
			(!priority || issue.priority === priority) &&
			`${issue.id} ${issue.title} ${issue.description}`.toLowerCase().includes(needle),
	);
	const groups = issueGroups(shown, sort);
	const filtered = Boolean(needle || status || priority);

	return (
		<div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16 md:px-8 md:pt-10">
			<div className="flex items-center gap-4">
				<h1 className="font-heading text-3xl font-normal tracking-tight md:text-title">Issues</h1>
				<div className="relative min-w-0 flex-1">
					<SearchIcon
						aria-hidden="true"
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input
						type="search"
						aria-label="Search issues"
						placeholder="Search"
						autoComplete="off"
						value={typed}
						onChange={(event) => {
							setTyped(event.target.value);
							update({ q: event.target.value || undefined });
						}}
						className="pl-9"
					/>
				</div>
			</div>

			<Tabs
				value={status ?? "all"}
				onValueChange={(value) =>
					update({ status: typeof value === "string" && isStatus(value) ? value : undefined })
				}
				className="mt-6"
			>
				<TabsList
					variant="line"
					aria-label="Filter by status"
					className="h-auto w-full justify-start gap-4 overflow-x-auto p-0 [scrollbar-width:none]"
				>
					{tabs.map((tab) => (
						<TabsTrigger
							key={tab.value}
							value={tab.value}
							className="h-10 flex-none rounded-none px-0 text-base after:inset-x-0 after:-bottom-px after:bg-foreground"
						>
							{tab.label}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			<div className="mt-4 flex items-center justify-end gap-1 sm:gap-2">
				<Select
					value={priority ?? "all"}
					onValueChange={(value) =>
						update({ priority: typeof value === "string" && isPriority(value) ? value : undefined })
					}
					items={priorityItems}
				>
					<SelectTrigger size="sm" aria-label="Filter by priority" className="shrink-0">
						<SelectValue />
					</SelectTrigger>
					<SelectContent className="min-w-40">
						{priorityItems.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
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
				<Button size="sm" onClick={newIssue}>
					<PlusIcon data-icon="inline-start" />
					New issue
				</Button>
			</div>

			<p className="sr-only" role="status">
				{query.isSuccess && `${shown.length} ${shown.length === 1 ? "issue" : "issues"}`}
			</p>

			{query.isPending ? (
				<div aria-hidden="true" className="mt-6 space-y-3">
					{["s1", "s2", "s3", "s4", "s5"].map((key) => (
						<Skeleton key={key} className="h-14 w-full rounded-lg" />
					))}
				</div>
			) : query.isError ? (
				<Empty className="mt-10 border-0">
					<EmptyHeader>
						<EmptyTitle className="font-heading text-xl">Couldn’t load issues</EmptyTitle>
						<EmptyDescription>Try again in a moment.</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button
							variant="outline"
							onClick={() => void query.refetch()}
							loading={query.isFetching}
						>
							Retry
						</Button>
					</EmptyContent>
				</Empty>
			) : shown.length > 0 ? (
				<div role="region" aria-label="Issues" className="mt-6 space-y-8">
					{groups.map((group) => (
						<section key={group.label} aria-label={group.label}>
							<h2 className="font-medium text-base">{group.label}</h2>
							<ul className="mt-1">
								{group.issues.map((issue) => (
									<IssueRow key={issue.id} issue={issue} />
								))}
							</ul>
						</section>
					))}
				</div>
			) : (
				<Empty className="mt-10 border-0">
					<EmptyHeader>
						<EmptyTitle className="font-heading text-xl">
							{filtered ? "No matching issues" : "No issues yet"}
						</EmptyTitle>
						<EmptyDescription>
							{filtered ? "Try another search or filter." : "Create one to get started."}
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent className="flex-row justify-center gap-2">
						{filtered ? (
							<Button
								variant="outline"
								onClick={() => {
									setTyped("");
									update({ q: undefined, status: undefined, priority: undefined });
								}}
							>
								Clear filters
							</Button>
						) : (
							<Button onClick={newIssue}>
								<PlusIcon data-icon="inline-start" />
								New issue
							</Button>
						)}
					</EmptyContent>
				</Empty>
			)}
		</div>
	);
}
