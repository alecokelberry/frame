// Shows the app to a signed-in user and the sign-in screen to everyone else. The answer
// comes from /api/me, which is also what the account menu reads.
import { useQuery } from "@tanstack/react-query";
import { CloudOffIcon } from "lucide-react";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { FrameMark } from "@/components/frame-mark";
import { StateScreen } from "@/components/state-screen";
import { meQuery } from "@/lib/api";

// Signed-in people never see the sign-in screen, so its code (and the passkey client) loads only
// for someone who isn't signed in.
const SignInPage = lazy(async () => ({ default: (await import("@/pages/sign-in")).SignInPage }));

function Loading() {
	return (
		<div role="status" aria-label="Loading" className="flex min-h-dvh items-center justify-center">
			<FrameMark className="size-8 animate-pulse text-primary-active" />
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
			<main className="flex min-h-dvh flex-col items-center justify-center px-6">
				<StateScreen
					icon={CloudOffIcon}
					heading="h1"
					title="Couldn’t reach Frame"
					description="Try again in a moment."
					className="mt-0 flex-none"
				>
					<Button variant="outline" onClick={() => void me.refetch()}>
						Try again
					</Button>
				</StateScreen>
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
