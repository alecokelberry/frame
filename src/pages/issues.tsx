// The Issues list: the title with search and New issue, a status switch with quiet filters,
// then one line per issue (two on a phone) under time headings.
// Search, status, priority and sort live in the URL (see router.tsx), so Back from an issue
// returns to the same view.
import { getRouteApi, Link } from "@tanstack/react-router";
import {
	ArrowUpDownIcon,
	CloudOffIcon,
	EllipsisIcon,
	InboxIcon,
	PlusIcon,
	SearchIcon,
	SearchXIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { useNewIssue } from "@/components/new-issue";
import { PriorityIcon } from "@/components/priority-icon";
import { StateScreen } from "@/components/state-screen";
import { StatusIcon } from "@/components/status-icon";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsIndicator, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	issueGroups,
	issuePriorities,
	issueSorts,
	issueStatuses,
	useIssuesQuery,
} from "@/lib/issues";
import { useAnnouncedActions } from "@/lib/issue-toasts";
import { useKey, useSingleKeys } from "@/lib/keys";
import { claimMorph, rowMorph } from "@/lib/title-morph";
import type { Issue, IssuePriority, IssueSort, IssueStatus } from "@/lib/issues";
import { fullDay, relativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";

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

// The filters look like text until touched; their words name them.
const filterClass =
	"shrink-0 border-transparent bg-transparent text-muted-foreground shadow-none hover:border-transparent hover:bg-accent hover:text-foreground aria-expanded:bg-accent";

const statusOrder = ["open", "in_progress", "done"] as const;
const isStatus = (value: string): value is IssueStatus => value in issueStatuses;
const isPriority = (value: string): value is IssuePriority => value in issuePriorities;

function RowMenu({ issue }: { issue: Issue }) {
	const actions = useAnnouncedActions();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={`Actions for ${issue.title}`}
						// Out of the way until the row is pointed at; always there on touch and keyboard.
						className="mr-1.5 shrink-0 text-muted-foreground transition-opacity @xl:pointer-fine:absolute @xl:pointer-fine:right-0 pointer-fine:opacity-0 pointer-fine:group-focus-within/row:opacity-100 pointer-fine:group-hover/row:opacity-100 pointer-fine:aria-expanded:opacity-100"
					/>
				}
			>
				<EllipsisIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-44">
				<DropdownMenuItem onClick={() => actions.setPinned(issue, !issue.pinned)}>
					{issue.pinned ? "Unpin" : "Pin"}
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				{statusOrder.flatMap((status) =>
					status === issue.status
						? []
						: [
								<DropdownMenuItem key={status} onClick={() => actions.setStatus(issue, status)}>
									Mark as {issueStatuses[status].label.toLowerCase()}
								</DropdownMenuItem>,
							],
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

// A row lays out by the list's own width: beside the sidebar a tablet is as narrow as a phone.
function IssueRow({ issue, entering }: { issue: Issue; entering: boolean }) {
	return (
		<li
			className={cn(
				"group/row relative -mx-3 flex items-center rounded-xl hover:bg-muted has-[a:active]:bg-selected",
				entering ? "enter" : "transition-colors duration-(--duration-fast)",
			)}
		>
			<Link
				to="/issues/$issueId"
				params={{ issueId: issue.id }}
				search={(previous) => previous}
				viewTransition
				onClick={(event) => claimMorph(event.currentTarget)}
				data-issue-row=""
				className="flex min-h-12 min-w-0 flex-1 items-start gap-3 rounded-xl py-2.5 pr-2 pl-3 outline-none @xl:pointer-fine:pr-3 focus-visible:ring-2 focus-visible:ring-ring @xl:items-center"
			>
				<StatusIcon status={issue.status} className="mt-1 @xl:mt-0" />
				<span className="sr-only">{issueStatuses[issue.status].label}</span>
				<span className="flex min-w-0 flex-1 flex-col gap-1 @xl:flex-row @xl:items-center @xl:gap-4">
					<span
						dir="auto"
						data-issue-title=""
						style={rowMorph(issue.id)}
						className="line-clamp-2 text-[0.9375rem] wrap-anywhere @xl:line-clamp-1 @xl:flex-1"
					>
						{issue.title}
					</span>
					<span className="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground tabular-nums @xl:gap-4">
						<PriorityIcon priority={issue.priority} />
						<span className="@xl:w-14">{issue.id}</span>
						<time
							dateTime={issue.updatedAt}
							title={`Updated ${fullDay.format(new Date(issue.updatedAt))}`}
							// On a mouse the row's menu takes the time's place while the row is pointed at.
							className="transition-opacity @xl:w-24 @xl:text-right @xl:pointer-fine:group-focus-within/row:opacity-0 @xl:pointer-fine:group-hover/row:opacity-0 @xl:pointer-fine:group-has-aria-expanded/row:opacity-0"
						>
							<span className="sr-only">Updated </span>
							{relativeTime(issue.updatedAt)}
						</time>
					</span>
				</span>
			</Link>
			<RowMenu issue={issue} />
		</li>
	);
}

// Moves the keyboard to the next or previous row; from anywhere else, to the first.
function moveRow(list: HTMLElement | null, step: 1 | -1) {
	const rows = [...(list?.querySelectorAll<HTMLElement>("[data-issue-row]") ?? [])];
	const at = rows.findIndex((row) => row.matches(":focus"));
	const next = at === -1 ? 0 : Math.min(Math.max(at + step, 0), rows.length - 1);
	rows[next]?.focus();
}

export function IssuesPage() {
	const query = useIssuesQuery();
	const newIssue = useNewIssue();
	const { q = "", status, priority, sort = "updated" } = route.useSearch();
	const navigate = route.useNavigate();
	// The box keeps its own text so typing never waits on the URL; the URL follows.
	const [typed, setTyped] = useState(q);

	const searchBox = useRef<HTMLInputElement>(null);
	const list = useRef<HTMLDivElement>(null);
	const singleKeys = useSingleKeys();
	useKey("/", () => searchBox.current?.focus());
	useKey("j", () => moveRow(list.current, 1), { repeat: true });
	useKey("k", () => moveRow(list.current, -1), { repeat: true });

	// Rows fade in when a filter brings them in, not every time the page opens.
	const [changed, setChanged] = useState(false);

	const update = (change: {
		q?: string;
		status?: IssueStatus;
		priority?: IssuePriority;
		sort?: IssueSort;
	}) => {
		setChanged(true);
		void navigate({
			search: (previous) => ({ ...previous, ...change }),
			replace: true,
			resetScroll: false,
		});
	};

	const needle = q.trim().toLowerCase();
	// Everything but the status filter, so each status tab can say how many it would show.
	const matching = (query.data ?? []).filter(
		(issue) =>
			(!priority || issue.priority === priority) &&
			`${issue.id} ${issue.title} ${issue.description}`.toLowerCase().includes(needle),
	);
	const shown = status ? matching.filter((issue) => issue.status === status) : matching;
	const groups = issueGroups(shown, sort);
	const filtered = Boolean(needle || status || priority);
	const count = (tab: (typeof tabs)[number]["value"]) =>
		tab === "all" ? matching.length : matching.filter((issue) => issue.status === tab).length;

	return (
		<div className="@container mx-auto w-full max-w-3xl px-4 pt-2 pb-16 md:px-8 md:pt-8">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-4">
				<h1 className="mr-auto font-heading text-3xl font-normal tracking-tight md:text-title">
					Issues
				</h1>
				<div className="relative order-last w-full sm:order-none sm:w-60">
					<SearchIcon
						aria-hidden="true"
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input
						ref={searchBox}
						aria-keyshortcuts={singleKeys ? "/" : undefined}
						type="search"
						aria-label="Search issues"
						placeholder="Search issues"
						autoComplete="off"
						value={typed}
						onChange={(event) => {
							setTyped(event.target.value);
							update({ q: event.target.value || undefined });
						}}
						className="peer pl-9"
					/>
					{singleKeys && !typed && (
						<Kbd
							aria-hidden="true"
							className="absolute top-1/2 right-2.5 -translate-y-1/2 peer-focus-visible:hidden pointer-coarse:hidden"
						>
							/
						</Kbd>
					)}
				</div>
				<Button onClick={newIssue}>
					<PlusIcon data-icon="inline-start" />
					New issue
				</Button>
			</div>

			<div className="mt-5 flex flex-wrap items-center justify-between gap-2">
				<Tabs
					value={status ?? "all"}
					onValueChange={(value) =>
						update({ status: typeof value === "string" && isStatus(value) ? value : undefined })
					}
					className="w-full sm:w-auto"
				>
					<TabsList variant="segmented" aria-label="Filter by status" className="w-full sm:w-fit">
						{tabs.map((tab) => (
							<TabsTrigger
								key={tab.value}
								value={tab.value}
								className="whitespace-nowrap max-sm:px-1.5"
							>
								{tab.label}
								<span
									aria-hidden="true"
									className="text-xs font-normal text-muted-foreground tabular-nums max-[22.5rem]:hidden"
								>
									{query.isSuccess && count(tab.value)}
								</span>
							</TabsTrigger>
						))}
						<TabsIndicator />
					</TabsList>
				</Tabs>

				<div className="flex items-center gap-1 max-sm:-ml-2">
					<Select
						value={priority ?? "all"}
						onValueChange={(value) =>
							update({
								priority: typeof value === "string" && isPriority(value) ? value : undefined,
							})
						}
						items={priorityItems}
					>
						<SelectTrigger size="sm" aria-label="Filter by priority" className={filterClass}>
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
						<SelectTrigger size="sm" aria-label="Sort by" className={filterClass}>
							<ArrowUpDownIcon aria-hidden="true" />
							<SelectValue />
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
			</div>

			<p className="sr-only" role="status">
				{query.isSuccess && `${shown.length} ${shown.length === 1 ? "issue" : "issues"}`}
			</p>

			{query.isPending ? (
				<div
					aria-hidden="true"
					// Held back a moment, so a quick load doesn't flash placeholders.
					className="mt-8 animate-in delay-150 fill-mode-both fade-in-0"
				>
					{["w-2/3", "w-1/2", "w-3/5", "w-2/5", "w-1/2"].map((width, index) => (
						<div key={index} className="flex h-12 items-center gap-3">
							<Skeleton className="size-4 rounded-full" />
							<Skeleton className={cn("h-3.5 rounded-full", width)} />
							<Skeleton className="ml-auto h-3 w-16 rounded-full @max-xl:hidden" />
						</div>
					))}
				</div>
			) : query.isError ? (
				<StateScreen
					icon={CloudOffIcon}
					title="Couldn’t load issues"
					description="Try again in a moment."
				>
					<Button variant="outline" onClick={() => void query.refetch()} loading={query.isFetching}>
						Retry
					</Button>
				</StateScreen>
			) : shown.length > 0 ? (
				<div
					ref={list}
					role="region"
					aria-label="Issues"
					className="mt-6 space-y-6"
					// Arrows walk the rows once one has the keyboard; elsewhere they still scroll.
					onKeyDown={(event) => {
						const onRow = list.current?.querySelector("[data-issue-row]:focus");
						const plain = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
						if (plain && onRow && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
							event.preventDefault();
							moveRow(list.current, event.key === "ArrowDown" ? 1 : -1);
						}
					}}
				>
					{groups.map((group) => (
						<section key={group.label} aria-label={group.label}>
							<h2 className="text-xs font-medium text-muted-foreground">{group.label}</h2>
							<ul className="mt-1.5 flex flex-col gap-0.5">
								{group.issues.map((issue) => (
									<IssueRow key={issue.id} issue={issue} entering={changed} />
								))}
							</ul>
						</section>
					))}
				</div>
			) : (
				<StateScreen
					icon={filtered ? SearchXIcon : InboxIcon}
					title={filtered ? "No matching issues" : "No issues yet"}
					description={filtered ? "Try another search or filter." : "Create one to get started."}
				>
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
				</StateScreen>
			)}
		</div>
	);
}
