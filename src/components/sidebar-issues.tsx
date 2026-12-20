// The sidebar's Pinned and Recents sections. Both collapse; Recents has a filter menu.
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDownIcon, ListFilterIcon, PinIcon, PinOffIcon } from "lucide-react";

import { StatusIcon } from "@/components/status-icon";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	SidebarGroup,
	SidebarGroupAction,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import {
	byUpdated,
	defaultRecentsView,
	issuePriorities,
	issueSorts,
	issueStatuses,
	recentGroups,
	useIssueActions,
	useIssues,
} from "@/lib/issues";
import type { Issue, RecentsView } from "@/lib/issues";

type Options = { [K in keyof RecentsView]: Array<{ value: RecentsView[K]; label: string }> };

const all = { value: "all", label: "All" } as const;

const options: Options = {
	status: [
		all,
		...(["open", "in_progress", "done"] as const).map((value) => ({
			value,
			label: issueStatuses[value].label,
		})),
	],
	priority: [
		all,
		...(["high", "medium", "low"] as const).map((value) => ({
			value,
			label: issuePriorities[value].label,
		})),
	],
	activity: [
		{ value: "1d", label: "1d" },
		{ value: "3d", label: "3d" },
		{ value: "7d", label: "7d" },
		{ value: "30d", label: "30d" },
		all,
	],
	groupBy: [
		{ value: "none", label: "None" },
		{ value: "status", label: "Status" },
		{ value: "priority", label: "Priority" },
	],
	sort: (["updated", "created", "priority"] as const).map((value) => ({
		value,
		label: issueSorts[value].label,
	})),
};

function FilterRow<K extends keyof RecentsView>({
	label,
	field,
	view,
	onViewChange,
}: {
	label: string;
	field: K;
	view: RecentsView;
	onViewChange: (view: RecentsView) => void;
}) {
	const items = options[field];
	return (
		<DropdownMenuSub>
			<DropdownMenuSubTrigger className="[&>svg]:ml-0">
				{label}
				<span className="ml-auto pl-4 text-muted-foreground">
					{items.find((item) => item.value === view[field])?.label}
				</span>
			</DropdownMenuSubTrigger>
			<DropdownMenuSubContent className="min-w-36">
				<DropdownMenuRadioGroup
					value={view[field]}
					onValueChange={(value) => {
						const next = items.find((item) => item.value === value);
						if (next) {
							onViewChange({ ...view, [field]: next.value });
						}
					}}
				>
					{items.map((item) => (
						<DropdownMenuRadioItem key={item.value} value={item.value}>
							{item.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	);
}

function IssueRow({ issue }: { issue: Issue }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile } = useSidebar();
	const { togglePin } = useIssueActions();
	const active = pathname === `/issues/${issue.id}`;
	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				isActive={active}
				aria-current={active ? "page" : undefined}
				className="h-10 text-[0.8125rem] md:h-8"
				render={
					<Link
						to="/issues/$issueId"
						params={{ issueId: issue.id }}
						onClick={() => setOpenMobile(false)}
					/>
				}
			>
				<StatusIcon status={issue.status} />
				<span>{issue.title}</span>
			</SidebarMenuButton>
			{/* Phones pin from the issue's page, so rows stay clean. */}
			<SidebarMenuAction
				showOnHover
				className="max-md:hidden"
				aria-label={`${issue.pinned ? "Unpin" : "Pin"} ${issue.title}`}
				onClick={() => togglePin(issue.id)}
			>
				{issue.pinned ? <PinOffIcon /> : <PinIcon />}
			</SidebarMenuAction>
		</SidebarMenuItem>
	);
}

function SectionLabel({
	label,
	collapsed,
	onToggle,
}: {
	label: string;
	collapsed: boolean;
	onToggle: () => void;
}) {
	return (
		<SidebarGroupLabel
			className="w-fit gap-1 text-muted-foreground hover:text-foreground"
			render={<button type="button" aria-expanded={!collapsed} onClick={onToggle} />}
		>
			{label}
			<ChevronDownIcon className={collapsed ? "size-3.5! -rotate-90" : "size-3.5!"} />
		</SidebarGroupLabel>
	);
}

type Collapsed = { pinned: boolean; recents: boolean };

export function SidebarIssues({
	view,
	onViewChange,
	collapsed,
	onCollapsedChange,
}: {
	view: RecentsView;
	onViewChange: (view: RecentsView) => void;
	collapsed: Collapsed;
	onCollapsedChange: (collapsed: Collapsed) => void;
}) {
	const issues = useIssues();
	const pinned = issues.filter((issue) => issue.pinned).sort(byUpdated);
	const groups = recentGroups(issues, view);
	const row = { view, onViewChange };

	return (
		<>
			{pinned.length > 0 && (
				<SidebarGroup className="group-data-[collapsible=icon]:hidden">
					<SectionLabel
						label="Pinned"
						collapsed={collapsed.pinned}
						onToggle={() => onCollapsedChange({ ...collapsed, pinned: !collapsed.pinned })}
					/>
					{!collapsed.pinned && (
						<SidebarGroupContent>
							<SidebarMenu aria-label="Pinned issues">
								{pinned.map((issue) => (
									<IssueRow key={issue.id} issue={issue} />
								))}
							</SidebarMenu>
						</SidebarGroupContent>
					)}
				</SidebarGroup>
			)}

			<SidebarGroup className="group-data-[collapsible=icon]:hidden">
				<SectionLabel
					label="Recents"
					collapsed={collapsed.recents}
					onToggle={() => onCollapsedChange({ ...collapsed, recents: !collapsed.recents })}
				/>
				<DropdownMenu>
					<DropdownMenuTrigger render={<SidebarGroupAction aria-label="Filter recents" />}>
						<ListFilterIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="start" className="w-56">
						<FilterRow label="Status" field="status" {...row} />
						<FilterRow label="Priority" field="priority" {...row} />
						<FilterRow label="Last activity" field="activity" {...row} />
						<DropdownMenuSeparator />
						<FilterRow label="Group by" field="groupBy" {...row} />
						<FilterRow label="Sort by" field="sort" {...row} />
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={() => onViewChange(defaultRecentsView)}>
							Reset filters
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				{!collapsed.recents && (
					<SidebarGroupContent>
						{groups.map((group) => (
							<div key={group.label}>
								{group.label && (
									<p className="px-2 pt-2 pb-1 text-xs text-muted-foreground">{group.label}</p>
								)}
								<SidebarMenu aria-label={group.label || "Recent issues"}>
									{group.issues.map((issue) => (
										<IssueRow key={issue.id} issue={issue} />
									))}
								</SidebarMenu>
							</div>
						))}
						{groups.length === 0 && (
							<p className="px-2 py-1.5 text-xs text-muted-foreground">Nothing matches.</p>
						)}
					</SidebarGroupContent>
				)}
			</SidebarGroup>
		</>
	);
}
