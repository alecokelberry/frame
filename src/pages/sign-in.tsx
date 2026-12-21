// The screen for anyone who isn't signed in: a passkey button, and a first-time setup form
// that takes the setup code, makes the account and adds its first passkey.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FingerprintIcon } from "lucide-react";
import { useId, useState } from "react";

import { FrameMark } from "@/components/frame-mark";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { claimSetup, isSetupOpen } from "@/lib/auth-client";
import { authClient } from "@/lib/better-auth";

function messageOf(error: unknown, fallback: string) {
	return error instanceof Error && error.message ? error.message : fallback;
}

export function SignInPage() {
	const queryClient = useQueryClient();
	const [setup, setSetup] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const nameId = useId();
	const emailId = useId();
	const codeId = useId();

	const setupOpen = useQuery({ queryKey: ["setup-open"], queryFn: isSetupOpen });

	// Sign-in and setup finish the same way: ask who is signed in again.
	const signedIn = () => queryClient.invalidateQueries({ queryKey: ["me"] });

	async function signInWithPasskey() {
		setBusy(true);
		setError(null);
		try {
			const result = await authClient.signIn.passkey();
			if (result?.error) {
				setError(result.error.message ?? "That passkey didn't work. Try again.");
			} else {
				await signedIn();
			}
		} catch (error_) {
			setError(messageOf(error_, "That passkey didn't work. Try again."));
		} finally {
			setBusy(false);
		}
	}

	async function submitSetup(event: {
		preventDefault: () => void;
		currentTarget: HTMLFormElement;
	}) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const field = (name: string) =>
			typeof form.get(name) === "string" ? String(form.get(name)) : "";
		setBusy(true);
		setError(null);
		try {
			await claimSetup({ name: field("name"), email: field("email"), code: field("code") });
			// The account exists and is signed in; the passkey is what lets you back in later.
			const added = await authClient.passkey.addPasskey({ name: "First passkey" });
			if (added?.error) {
				setError(
					`Your account is made, but the passkey wasn't added: ${added.error.message ?? "try again"}. Submit again to retry.`,
				);
			} else {
				await signedIn();
			}
		} catch (error_) {
			setError(messageOf(error_, "Setup didn't finish. Try again."));
		} finally {
			setBusy(false);
		}
	}

	return (
		<main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-10">
			{/* Keyed, so switching between sign-in and setup settles into place again. */}
			<div key={setup ? "setup" : "sign-in"} className="w-full max-w-sm *:rise">
				<FrameMark className="mb-6 size-10 text-primary-active [&_*]:animate-draw" />
				<h1 className="font-heading text-3xl font-normal tracking-tight text-balance">
					{setup ? "Set up Frame" : "Sign in to Frame"}
				</h1>
				<p className="mt-2 text-base text-pretty text-muted-foreground">
					{setup
						? "Make your account with the setup code, then add a passkey to sign in with."
						: "Use the passkey on this device, or one from your password manager."}
				</p>

				{error && (
					<Alert variant="destructive" className="mt-5">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}

				{setup ? (
					<form onSubmit={(event) => void submitSetup(event)} className="mt-6 grid gap-4">
						<div className="grid gap-1.5">
							<Label htmlFor={nameId}>Name</Label>
							<Input id={nameId} name="name" required maxLength={100} autoComplete="name" />
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor={emailId}>Email</Label>
							<Input
								id={emailId}
								name="email"
								type="email"
								required
								maxLength={254}
								autoComplete="email"
							/>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor={codeId}>Setup code</Label>
							<Input
								id={codeId}
								name="code"
								type="password"
								required
								maxLength={200}
								autoComplete="off"
							/>
						</div>
						<Button type="submit" size="lg" loading={busy}>
							Make account and add a passkey
						</Button>
						<Button type="button" variant="ghost" onClick={() => setSetup(false)}>
							Back to sign in
						</Button>
					</form>
				) : (
					<div className="mt-6 grid gap-3">
						<Button size="lg" loading={busy} onClick={() => void signInWithPasskey()}>
							<FingerprintIcon />
							Sign in with a passkey
						</Button>
						{setupOpen.data && (
							<Button variant="ghost" className="enter" onClick={() => setSetup(true)}>
								First time here? Set up
							</Button>
						)}
					</div>
				)}
			</div>
		</main>
	);
}
