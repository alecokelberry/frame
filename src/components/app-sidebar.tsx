// Frame's left sidebar: wordmark, search, New issue, nav, pinned and recent issues, account.
// It collapses to an icon rail on desktop and becomes a full-width sheet on phones.
import {
	BookOpenIcon,
	CircleDotIcon,
	FolderIcon,
	HouseIcon,
	InboxIcon,
	PlusIcon,
	SearchIcon,
	UsersIcon,
	XIcon,
} from "lucide-react";
import { z } from "zod";

import { Link, useRouterState } from "@tanstack/react-router";

import { FrameMark } from "@/components/frame-mark";
import { useNewIssue } from "@/components/new-issue";
import { useSearch } from "@/components/search";
import { SidebarIssues } from "@/components/sidebar-issues";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarTrigger,
	useSidebar,
} from "@/components/ui/sidebar";
import { defaultRecentsView, recentsViewSchema } from "@/lib/issues";
import { useStoredState } from "@/lib/use-stored-state";

// Items with a path are real pages; the rest are placeholders until their slice.
const nav = [
	{ label: "Home", icon: HouseIcon, to: "/" },
	{ label: "Issues", icon: CircleDotIcon, to: "/issues" },
	{ label: "Inbox", icon: InboxIcon },
	{ label: "Projects", icon: FolderIcon, to: "/projects" },
	{ label: "People", icon: UsersIcon },
	{ label: "Handbook", icon: BookOpenIcon },
] as const;

const collapsedSchema = z.object({ pinned: z.boolean(), recents: z.boolean() });

// Rows are 44px tall with 15px text on a phone (the touch minimum), 36px with 14px on desktop.
const rowClass = "h-11 text-[0.9375rem] md:h-9 md:text-sm";

// The Mac key for the search shortcut hint; everything else shows Ctrl.
const searchHint = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

export function AppSidebar() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile, isMobile } = useSidebar();
	const newIssue = useNewIssue();
	const search = useSearch();
	// Held here, not in the list (the phone sheet unmounts its contents when it closes),
	// and saved so the filters and folded sections survive a reload.
	const [view, setView] = useStoredState(
		"frame-recents-view",
		recentsViewSchema,
		defaultRecentsView,
	);
	const [collapsed, setCollapsed] = useStoredState("frame-sidebar-sections", collapsedSchema, {
		pinned: false,
		recents: false,
	});

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader className="flex-row items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
				{isMobile && (
					<Button
						variant="ghost"
						size="icon-sm"
						className="-ml-1 text-muted-foreground"
						aria-label="Close sidebar"
						onClick={() => setOpenMobile(false)}
					>
						<XIcon />
					</Button>
				)}
				<Link
					to="/"
					onClick={() => setOpenMobile(false)}
					className="flex min-w-0 items-center gap-2 rounded-md px-1 font-heading text-[1.35rem] leading-none font-medium tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:hidden"
				>
					<FrameMark className="size-5 shrink-0 text-primary-active" />
					Frame
				</Link>
				{!isMobile && <SidebarTrigger className="ml-auto text-muted-foreground" />}
			</SidebarHeader>

			<SidebarContent className="overscroll-contain px-1">
				<SidebarGroup>
					<SidebarMenu>
						<SidebarMenuItem className="mb-1">
							<SidebarMenuButton
								tooltip="Search"
								className={`${rowClass} gap-2.5 bg-sidebar-accent text-muted-foreground`}
								onClick={() => {
									setOpenMobile(false);
									search();
								}}
							>
								<SearchIcon />
								<span>Search</span>
								<kbd
									aria-hidden="true"
									className="ml-auto font-sans text-xs text-subtle-foreground max-md:hidden group-data-[collapsible=icon]:hidden"
								>
									{searchHint}
								</kbd>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem className="mb-1">
							<SidebarMenuButton
								tooltip="New issue"
								className={`${rowClass} gap-2.5 font-medium`}
								onClick={() => {
									setOpenMobile(false);
									newIssue();
								}}
							>
								<span className="-ml-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
									<PlusIcon className="size-3.5!" strokeWidth={2.5} />
								</span>
								<span>New issue</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
						{nav.map((item) => {
							const current = "to" in item && pathname === item.to;
							// An issue's own page keeps Issues highlighted.
							const active =
								current || (item.label === "Issues" && pathname.startsWith("/issues/"));
							return (
								<SidebarMenuItem key={item.label}>
									<SidebarMenuButton
										tooltip={item.label}
										isActive={active}
										aria-current={current ? "page" : undefined}
										className={`${rowClass} data-active:[&>svg]:text-link`}
										render={
											"to" in item ? (
												<Link to={item.to} onClick={() => setOpenMobile(false)} />
											) : undefined
										}
									>
										<item.icon />
										<span>{item.label}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							);
						})}
					</SidebarMenu>
				</SidebarGroup>

				<SidebarIssues
					view={view}
					onViewChange={setView}
					collapsed={collapsed}
					onCollapsedChange={setCollapsed}
				/>
			</SidebarContent>

			<SidebarFooter className="border-t border-sidebar-border px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
				<SidebarMenu>
					<SidebarMenuItem>
						<UserMenu />
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}
