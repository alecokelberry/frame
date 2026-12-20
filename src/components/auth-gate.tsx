// Shows the app to a signed-in user and the sign-in screen to everyone else. The answer
// comes from /api/me, which is also what the account menu reads.
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getMe } from "@/lib/api";
import { SignInPage } from "@/pages/sign-in";

export function AuthGate({ children }: { children: ReactNode }) {
	const me = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity });

	if (me.isPending) {
		return (
			<div className="flex min-h-dvh items-center justify-center">
				<Spinner className="size-5 text-muted-foreground" />
			</div>
		);
	}
	if (me.isError) {
		return (
			<main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
				<h1 className="font-heading text-2xl">Couldn’t reach Frame</h1>
				<p className="text-muted-foreground">Try again in a moment.</p>
				<Button variant="outline" onClick={() => void me.refetch()}>
					Try again
				</Button>
			</main>
		);
	}
	return me.data ? children : <SignInPage />;
}
