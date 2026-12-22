// The browser's side of Better Auth: passkey sign-in and sign-out talk to /api/auth.
// The setup calls are Frame's own endpoints (worker/auth.ts), so they are plain requests.
import { reloadOnce } from "@/lib/stale-build";

// The Better Auth client is a separate download, so a signed-in page doesn't carry it until a
// passkey or sign-out action needs it. Start it early (`warmAuthClient`) when a click is likely.
export async function getAuthClient() {
	try {
		return (await import("@/lib/better-auth")).authClient;
	} catch (error) {
		// Most likely a deploy replaced the file this tab knows.
		reloadOnce();
		throw error;
	}
}

export function warmAuthClient(): void {
	// Only a head start: if it fails, the click that needs the client deals with it.
	import("@/lib/better-auth").catch(() => {});
}

export type SetupInput = { name: string; email: string; code: string };

// Whether the first account can still be made. It can't once anyone has a passkey.
export async function isSetupOpen(): Promise<boolean> {
	const response = await fetch("/api/auth/setup/status");
	const body: unknown = response.ok ? await response.json() : null;
	return typeof body === "object" && body !== null && "open" in body && body.open === true;
}

// Makes the first account (or restarts one that has no passkey yet) and signs it in.
export async function claimSetup(input: SetupInput): Promise<void> {
	const response = await fetch("/api/auth/setup/claim", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(input),
	});
	if (!response.ok) {
		const body: unknown = await response.json().catch(() => null);
		const message =
			typeof body === "object" &&
			body !== null &&
			"message" in body &&
			typeof body.message === "string"
				? body.message
				: `Setup failed (${response.status})`;
		throw new Error(message);
	}
}
