// Frame's left sidebar: wordmark, New issue, nav, recent issues and the account footer.
// It collapses to an icon rail on desktop and becomes a drawer on phones (shadcn Sidebar).
import {
	BookOpenIcon,
	CircleDotIcon,
	FolderIcon,
	HouseIcon,
	InboxIcon,
	PlusIcon,
	UsersIcon,
} from "lucide-react";

import { Link, useRouterState } from "@tanstack/react-router";

import { FrameMark } from "@/components/frame-mark";
import { useNewIssue } from "@/components/new-issue";
import { UserMenu } from "@/components/user-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarTrigger,
	useSidebar,
} from "@/components/ui/sidebar";
import { byUpdated, useIssues } from "@/lib/issues";

// Items with a path are real pages; the rest are placeholders until their slice.
const nav = [
	{ label: "Home", icon: HouseIcon, to: "/" },
	{ label: "Issues", icon: CircleDotIcon, to: "/issues" },
	{ label: "Inbox", icon: InboxIcon },
	{ label: "Projects", icon: FolderIcon, to: "/projects" },
	{ label: "People", icon: UsersIcon },
	{ label: "Handbook", icon: BookOpenIcon },
] as const;

export function AppSidebar() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile } = useSidebar();
	const newIssue = useNewIssue();
	const recent = [...useIssues()].sort(byUpdated).slice(0, 5);

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader className="flex-row items-center justify-between gap-2 px-3 pt-3">
				<a
					href="/"
					className="flex min-w-0 items-center gap-2 rounded-md px-1 font-heading text-[1.35rem] leading-none font-medium tracking-tight group-data-[collapsible=icon]:hidden"
				>
					<FrameMark className="size-5 shrink-0 text-primary-active" />
					Frame
				</a>
				<SidebarTrigger className="text-muted-foreground" />
			</SidebarHeader>

			<SidebarContent className="px-1">
				<SidebarGroup>
					<SidebarMenu>
						<SidebarMenuItem className="mb-1">
							<SidebarMenuButton
								tooltip="New issue"
								className="h-10 gap-2.5 font-medium md:h-9"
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
										className="h-10 md:h-9 data-active:[&>svg]:text-link"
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

				<SidebarGroup className="group-data-[collapsible=icon]:hidden">
					<SidebarGroupLabel className="text-muted-foreground">Recent issues</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							{recent.map((issue) => {
								const active = pathname === `/issues/${issue.id}`;
								return (
									<SidebarMenuItem key={issue.id}>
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
											<span>{issue.title}</span>
										</SidebarMenuButton>
									</SidebarMenuItem>
								);
							})}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter className="border-t border-sidebar-border px-3 py-2">
				<SidebarMenu>
					<SidebarMenuItem>
						<UserMenu />
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}
