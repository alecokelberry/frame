// The account footer of the sidebar: the signed-in user (from /api/me, which reads the
// Cloudflare Access login) and a menu with Settings and Log out, which ends the Access session.
// On a phone the menu is a bottom sheet, as in claude.ai; on desktop it is a dropdown.
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { getMe } from "@/lib/api";
import { initials } from "@/lib/initials";
import { signOutUrl } from "@/lib/sign-out";

// Sheet rows: 40px apart with a 16px icon column, like claude.ai's account sheet.
const sheetRow =
	"flex h-11 w-full items-center gap-3 rounded-lg px-4 text-left text-base outline-none active:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function useAccount() {
	const me = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity });
	return { email: me.data?.email, failed: me.isError };
}

function AccountButton(props: ComponentProps<typeof SidebarMenuButton>) {
	const { email, failed } = useAccount();
	return (
		<SidebarMenuButton
			tooltip={email ?? "Account"}
			aria-label={email ? undefined : "Account"}
			{...props}
		>
			<span
				aria-hidden="true"
				className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
			>
				{email ? initials(email) : null}
			</span>
			<span className="grid min-w-0 flex-1 leading-tight">
				{email ? (
					<span className="truncate font-medium">{email}</span>
				) : failed ? (
					<span className="truncate font-medium">Not signed in</span>
				) : (
					<Skeleton className="h-4 w-32" />
				)}
			</span>
			<ChevronsUpDownIcon className="ml-auto text-muted-foreground" />
		</SidebarMenuButton>
	);
}

function AccountSheet() {
	const { email } = useAccount();
	const { setOpenMobile } = useSidebar();
	return (
		<Drawer side="bottom">
			<DrawerTrigger render={<AccountButton />} />
			<DrawerContent className="px-2 pb-3">
				<DrawerTitle className="sr-only">Account</DrawerTitle>
				<p className="truncate px-4 pt-3 pb-2 text-base text-muted-foreground">
					{email ?? "Account"}
				</p>
				<Link to="/settings" className={sheetRow} onClick={() => setOpenMobile(false)}>
					<SettingsIcon aria-hidden="true" className="size-4.5 text-muted-foreground" />
					Settings
				</Link>
				<div role="separator" className="mx-4 my-2 h-px bg-border" />
				<a href={signOutUrl} className={sheetRow}>
					<LogOutIcon aria-hidden="true" className="size-4.5 text-muted-foreground" />
					Log out
				</a>
			</DrawerContent>
		</Drawer>
	);
}

function AccountDropdown() {
	const { email } = useAccount();
	const { setOpenMobile } = useSidebar();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<AccountButton />} />
			<DropdownMenuContent side="top" align="start" className="w-(--anchor-width) min-w-56">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="truncate">{email ?? "Account"}</DropdownMenuLabel>
					<DropdownMenuItem render={<Link to="/settings" onClick={() => setOpenMobile(false)} />}>
						<SettingsIcon />
						Settings
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem render={<a href={signOutUrl} />}>
						<LogOutIcon />
						Log out
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function UserMenu() {
	return useIsMobile() ? <AccountSheet /> : <AccountDropdown />;
}
