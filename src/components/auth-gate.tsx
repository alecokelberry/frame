// Shows the app to a signed-in user and the sign-in screen to everyone else. The answer
// comes from /api/me, which is also what the account menu reads.
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { meQuery } from "@/lib/api";

// Signed-in people never see the sign-in screen, so its code (and the passkey client) loads only
// for someone who isn't signed in.
const SignInPage = lazy(async () => ({ default: (await import("@/pages/sign-in")).SignInPage }));

function Loading() {
	return (
		<div className="flex min-h-dvh items-center justify-center">
			<Spinner className="size-5 text-muted-foreground" />
		</div>
	);
}

export function AuthGate({ children }: { children: ReactNode }) {
	const me = useQuery(meQuery);

	if (me.isPending) {
		return <Loading />;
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
	if (me.data) {
		return children;
	}
	return (
		<Suspense fallback={<Loading />}>
			<SignInPage />
		</Suspense>
	);
}
