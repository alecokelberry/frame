// The account footer of the sidebar: the signed-in user (from /api/me) and a menu with
// Add a passkey and Sign out.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDownIcon, FingerprintIcon, LogOutIcon } from "lucide-react";
import { useState } from "react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/initials";

export function UserMenu() {
	const queryClient = useQueryClient();
	const me = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity });
	const email = me.data?.email;
	const [passkeyNote, setPasskeyNote] = useState<string | null>(null);

	async function addPasskey() {
		setPasskeyNote(null);
		const result = await authClient.passkey.addPasskey();
		setPasskeyNote(result?.error ? "Couldn’t add a passkey" : "Passkey added");
	}

	async function signOut() {
		await authClient.signOut();
		// The gate asks again, finds nobody, and shows the sign-in screen.
		await queryClient.invalidateQueries({ queryKey: ["me"] });
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<SidebarMenuButton
						size="lg"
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
					<span className="truncate text-xs text-muted-foreground">Acme Workspace</span>
				</span>
				<ChevronsUpDownIcon className="ml-auto text-muted-foreground" />
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" className="w-(--anchor-width) min-w-56">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="truncate">{email ?? "Account"}</DropdownMenuLabel>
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
