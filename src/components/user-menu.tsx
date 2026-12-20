// The account footer of the sidebar: the signed-in user (from /api/me) and a menu with
// Settings, Add a passkey and Sign out.
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronsUpDownIcon, FingerprintIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import { useState } from "react";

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
import { meQuery } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/initials";
import { useSignOut } from "@/lib/sign-out";

export function UserMenu() {
	const signOut = useSignOut();
	const { setOpenMobile } = useSidebar();
	const me = useQuery(meQuery);
	const email = me.data?.email;
	const [passkeyNote, setPasskeyNote] = useState<string | null>(null);

	async function addPasskey() {
		setPasskeyNote(null);
		const result = await authClient.passkey.addPasskey();
		setPasskeyNote(result?.error ? "Couldn’t add a passkey" : "Passkey added");
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<SidebarMenuButton
						tooltip={email ?? "Account"}
						aria-label={email ? undefined : "Account"}
					/>
				}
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
					) : (
						<Skeleton className="h-4 w-32" />
					)}
				</span>
				<ChevronsUpDownIcon className="ml-auto text-muted-foreground" />
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" className="w-(--anchor-width) min-w-56">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="truncate">{email ?? "Account"}</DropdownMenuLabel>
					<DropdownMenuItem render={<Link to="/settings" onClick={() => setOpenMobile(false)} />}>
						<SettingsIcon />
						Settings
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={() => void addPasskey()}>
						<FingerprintIcon />
						{passkeyNote ?? "Add a passkey"}
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => void signOut()}>
						<LogOutIcon />
						Sign out
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
