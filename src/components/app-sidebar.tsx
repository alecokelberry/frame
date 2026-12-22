// Frame's left sidebar: wordmark, search, New issue, Issues, pinned and recent issues, account.
// It collapses to an icon rail on desktop and becomes a full-width sheet on phones.
import { CircleDotIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { z } from "zod/mini";

import { Link, useRouterState } from "@tanstack/react-router";
import { useShortcutHint } from "@ui-sdk/react/shortcuts";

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
import { useSingleKeys } from "@/lib/keys";
import { useStoredState } from "@/lib/use-stored-state";

const collapsedSchema = z.object({ pinned: z.boolean(), recents: z.boolean() });

// Rows are 44px tall with 15px text on a phone (the touch minimum), 36px with 14px on desktop.
const rowClass =
	"h-11 gap-2.5 rounded-lg text-[0.9375rem] md:h-9 md:text-sm transition-[background-color,color,scale] duration-(--duration-fast) active:scale-[0.98]";

export function AppSidebar() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile, isMobile } = useSidebar();
	const newIssue = useNewIssue();
	const search = useSearch();
	const searchHint = useShortcutHint("mod+k");
	const singleKeys = useSingleKeys();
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
						<SidebarMenuItem>
							<SidebarMenuButton
								tooltip="Search"
								aria-keyshortcuts={searchHint.ariaKeyshortcuts}
								className={rowClass}
								onClick={() => {
									setOpenMobile(false);
									search();
								}}
							>
								<SearchIcon />
								<span>Search</span>
								<kbd
									aria-hidden="true"
									className="ml-auto font-sans text-xs text-muted-foreground max-md:hidden group-data-[collapsible=icon]:hidden"
								>
									{searchHint.text}
								</kbd>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton
								tooltip="New issue"
								aria-keyshortcuts={singleKeys ? "c" : undefined}
								className={`${rowClass} font-medium`}
								onClick={() => {
									setOpenMobile(false);
									newIssue();
								}}
							>
								<span className="-mx-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[rotate] duration-(--duration-slow) ease-out group-hover/menu-button:rotate-90">
									<PlusIcon className="size-3.5!" strokeWidth={2.5} />
								</span>
								<span>New issue</span>
								{singleKeys && (
									<kbd
										aria-hidden="true"
										className="ml-auto font-sans text-xs font-normal text-muted-foreground max-md:hidden group-data-[collapsible=icon]:hidden"
									>
										C
									</kbd>
								)}
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton
								tooltip="Issues"
								isActive={pathname.startsWith("/issues")}
								aria-current={pathname === "/issues" ? "page" : undefined}
								className={`${rowClass} data-active:[&>svg]:text-link`}
								render={<Link to="/issues" onClick={() => setOpenMobile(false)} />}
							>
								<CircleDotIcon />
								<span>Issues</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>

				<SidebarIssues
					view={view}
					onViewChange={setView}
					collapsed={collapsed}
					onCollapsedChange={setCollapsed}
				/>
			</SidebarContent>

			<SidebarFooter className="border-t border-sidebar-border px-3 group-data-[collapsible=icon]:px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
				<SidebarMenu>
					<SidebarMenuItem>
						<UserMenu />
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}
