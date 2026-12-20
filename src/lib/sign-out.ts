// Sign out: ends the Better Auth session, then asks /api/me again so the sign-in screen shows.
import { useQueryClient } from "@tanstack/react-query";

import { getAuthClient } from "@/lib/auth-client";

export function useSignOut() {
	const queryClient = useQueryClient();
	return async () => {
		await (await getAuthClient()).signOut();
		await queryClient.invalidateQueries({ queryKey: ["me"] });
	};
}
