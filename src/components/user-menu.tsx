// The account footer of the sidebar: the signed-in user (from /api/me) and a menu with Settings,
// Add a passkey and Log out.
// On a phone the menu is a bottom sheet, as in claude.ai; on desktop it is a dropdown.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronsUpDownIcon, FingerprintIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import { useState } from "react";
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
import { cn } from "@/lib/utils";
import { meQuery, passkeysKey } from "@/lib/api";
import { getAuthClient, warmAuthClient } from "@/lib/auth-client";
import { initials } from "@/lib/initials";
import { useSignOut } from "@/lib/sign-out";

// Sheet rows: 40px apart with a 16px icon column, like claude.ai's account sheet.
const sheetRow =
	"flex h-11 w-full items-center gap-3 rounded-lg px-4 text-left text-base outline-none active:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function useAccount() {
	const me = useQuery(meQuery);
	const queryClient = useQueryClient();
	const signOut = useSignOut();
	const [passkeyNote, setPasskeyNote] = useState<string | null>(null);

	async function addPasskey() {
		setPasskeyNote(null);
		const result = await (await getAuthClient()).passkey.addPasskey();
		setPasskeyNote(result?.error ? "Couldn’t add a passkey" : "Passkey added");
		await queryClient.invalidateQueries({ queryKey: passkeysKey });
	}

	return {
		email: me.data?.email,
		name: me.data?.name,
		failed: me.isError,
		signOut: () => void signOut(),
		addPasskey: () => void addPasskey(),
		passkeyLabel: passkeyNote ?? "Add a passkey",
	};
}

function AccountButton(props: ComponentProps<typeof SidebarMenuButton>) {
	const { email, failed, name } = useAccount();
	return (
		<SidebarMenuButton
			tooltip={email ?? "Account"}
			aria-label={email ? undefined : "Account"}
			onFocus={warmAuthClient}
			onPointerEnter={warmAuthClient}
			{...props}
			className={cn("group-data-[collapsible=icon]:p-0!", props.className)}
		>
			<span
				aria-hidden="true"
				className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
			>
				{email ? initials(name || email) : null}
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
	const { email, signOut, addPasskey, passkeyLabel } = useAccount();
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
				<button type="button" className={sheetRow} onClick={addPasskey}>
					<FingerprintIcon aria-hidden="true" className="size-4.5 text-muted-foreground" />
					{passkeyLabel}
				</button>
				<div role="separator" className="mx-4 my-2 h-px bg-border" />
				<button type="button" className={sheetRow} onClick={signOut}>
					<LogOutIcon aria-hidden="true" className="size-4.5 text-muted-foreground" />
					Log out
				</button>
			</DrawerContent>
		</Drawer>
	);
}

function AccountDropdown() {
	const { email, signOut, addPasskey, passkeyLabel } = useAccount();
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
					<DropdownMenuItem onClick={addPasskey}>
						<FingerprintIcon />
						{passkeyLabel}
					</DropdownMenuItem>
					<DropdownMenuItem onClick={signOut}>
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
