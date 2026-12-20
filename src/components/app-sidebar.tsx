// Frame's left sidebar: wordmark, New, made-up nav and recents, and the account footer.
// It collapses to an icon rail on desktop and becomes a drawer on phones (shadcn Sidebar).
import {
	BookOpenIcon,
	ChevronsUpDownIcon,
	FolderIcon,
	HouseIcon,
	InboxIcon,
	PlusIcon,
	UsersIcon,
} from "lucide-react";

import { Link, useRouterState } from "@tanstack/react-router";

import { FrameMark } from "@/components/frame-mark";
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

// Items with a path are real pages; the rest are placeholders until their slice.
const nav = [
	{ label: "Home", icon: HouseIcon, to: "/" },
	{ label: "Inbox", icon: InboxIcon },
	{ label: "Projects", icon: FolderIcon, to: "/projects" },
	{ label: "People", icon: UsersIcon },
	{ label: "Handbook", icon: BookOpenIcon },
] as const;

const recents = [
	{ id: "r1", label: "Q3 vendor review" },
	{ id: "r2", label: "Onboarding checklist" },
	{ id: "r3", label: "Office move plan" },
	{ id: "r4", label: "Design crit notes" },
];

export function AppSidebar() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { setOpenMobile } = useSidebar();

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
							<SidebarMenuButton tooltip="New" className="h-10 gap-2.5 font-medium md:h-9">
								<span className="-ml-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
									<PlusIcon className="size-3.5!" strokeWidth={2.5} />
								</span>
								<span>New</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
						{nav.map((item) => {
							const active = "to" in item && pathname === item.to;
							return (
								<SidebarMenuItem key={item.label}>
									<SidebarMenuButton
										tooltip={item.label}
										isActive={active}
										aria-current={active ? "page" : undefined}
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
					<SidebarGroupLabel className="text-muted-foreground">Recents</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							{recents.map((item) => (
								<SidebarMenuItem key={item.id}>
									<SidebarMenuButton className="h-10 text-[0.8125rem] md:h-8">
										<span>{item.label}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter className="border-t border-sidebar-border px-3 py-2">
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton size="lg" tooltip="Sam Rivera">
							<span
								aria-hidden="true"
								className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
							>
								SR
							</span>
							<span className="grid min-w-0 flex-1 leading-tight">
								<span className="truncate font-medium">Sam Rivera</span>
								<span className="truncate text-xs text-muted-foreground">Acme Workspace</span>
							</span>
							<ChevronsUpDownIcon className="ml-auto text-muted-foreground" />
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}
