// The sidebar's Pinned and Recents sections. Both collapse; Recents has a filter menu.
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDownIcon, PinIcon, PinOffIcon } from "lucide-react";

import { StatusIcon } from "@/components/status-icon";
import { RecentsFilter } from "@/components/recents-filter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	SidebarGroup,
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
	issueStatuses,
	recentGroups,
	useIssueActions,
	useIssuesQuery,
} from "@/lib/issues";
import type { Issue, RecentsView } from "@/lib/issues";

function IssueRow({ issue }: { issue: Issue }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile } = useSidebar();
	const { setPinned } = useIssueActions();
	const active = pathname === `/issues/${issue.id}`;
	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				isActive={active}
				aria-current={active ? "page" : undefined}
				aria-description={issueStatuses[issue.status].label}
				title={issue.title}
				className="h-11 text-[0.9375rem] md:h-8 md:text-[0.8125rem]"
				render={
					<Link
						to="/issues/$issueId"
						params={{ issueId: issue.id }}
						onClick={() => setOpenMobile(false)}
					/>
				}
			>
				<StatusIcon status={issue.status} />
				<span dir="auto">{issue.title}</span>
			</SidebarMenuButton>
			{/* Phones pin from the issue's page, so rows stay clean. */}
			<SidebarMenuAction
				showOnHover
				className="max-md:hidden"
				aria-label={`${issue.pinned ? "Unpin" : "Pin"} ${issue.title}`}
				onClick={() => setPinned(issue.id, !issue.pinned)}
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
			className="w-fit gap-1 text-muted-foreground hover:text-foreground max-md:h-10 max-md:text-[0.8125rem]"
			render={<button type="button" aria-expanded={!collapsed} onClick={onToggle} />}
		>
			{label}
			<ChevronDownIcon
				className={`size-3.5! transition-transform duration-(--duration-fast) ${collapsed ? "-rotate-90" : ""}`}
			/>
		</SidebarGroupLabel>
	);
}

export type Collapsed = { pinned: boolean; recents: boolean };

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
	const query = useIssuesQuery();
	const issues = query.data ?? [];
	const pinned = issues.filter((issue) => issue.pinned).sort(byUpdated);
	const groups = recentGroups(issues, view);
	const { setOpenMobile } = useSidebar();
	// Recents stops at a limit; the rest are one click away on the Issues page.
	const count = (list: typeof groups) => list.reduce((n, group) => n + group.issues.length, 0);
	const hidden = count(recentGroups(issues, view, Infinity)) - count(groups);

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
				<RecentsFilter view={view} onViewChange={onViewChange} />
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
						{hidden > 0 && (
							<SidebarMenu>
								<SidebarMenuItem>
									<SidebarMenuButton
										className="h-11 text-[0.9375rem] text-muted-foreground md:h-8 md:text-[0.8125rem]"
										render={<Link to="/issues" onClick={() => setOpenMobile(false)} />}
									>
										<span>All issues</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							</SidebarMenu>
						)}
						{query.isPending && (
							<div aria-hidden="true" className="grid gap-2 px-2 py-1.5">
								{["s1", "s2", "s3", "s4"].map((key) => (
									<Skeleton key={key} className="h-4 w-full" />
								))}
							</div>
						)}
						{query.isError && (
							<div className="px-2 py-1.5 text-xs text-muted-foreground">
								<p role="alert">Couldn’t load issues.</p>
								<Button
									variant="link"
									size="sm"
									className="h-auto p-0 text-xs"
									onClick={() => void query.refetch()}
								>
									Try again
								</Button>
							</div>
						)}
						{query.isSuccess && groups.length === 0 && (
							<p className="px-2 py-1.5 text-xs text-muted-foreground">Nothing matches.</p>
						)}
					</SidebarGroupContent>
				)}
			</SidebarGroup>
		</>
	);
}
