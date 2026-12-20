// The account footer of the sidebar: the signed-in user (from /api/me, which reads the
// Cloudflare Access login) and a menu with Sign out, which ends the Access session.
import { useQuery } from "@tanstack/react-query";
import { ChevronsUpDownIcon, LogOutIcon } from "lucide-react";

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

export const signOutUrl = "/cdn-cgi/access/logout";

function initials(email: string) {
	const parts = email
		.split("@")[0]
		.split(/[._-]+/)
		.filter(Boolean);
	return parts
		.slice(0, 2)
		.map((part) => part[0])
		.join("")
		.toUpperCase();
}

export function UserMenu() {
	const me = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity });
	const email = me.data?.email;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<SidebarMenuButton
						size="lg"
						tooltip={email ?? "Account"}
						// Once the email shows, the visible text is the name (WCAG 2.5.3); before that, say "Account".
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
					) : me.isError ? (
						<span className="truncate font-medium">Not signed in</span>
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
					<DropdownMenuItem render={<a href={signOutUrl} />}>
						<LogOutIcon />
						Sign out
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
