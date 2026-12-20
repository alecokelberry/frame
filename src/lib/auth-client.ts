// The browser's side of Better Auth: passkey sign-in and sign-out talk to /api/auth.
// The setup call is Frame's own endpoint (worker/auth.ts), so it is a plain request.

// The Better Auth client is a separate download, so a signed-in page doesn't carry it until a
// passkey or sign-out action needs it. Start it early (`warmAuthClient`) when a click is likely.
export async function getAuthClient() {
	return (await import("@/lib/better-auth")).authClient;
}

export function warmAuthClient(): void {
	void import("@/lib/better-auth");
}

export type SetupInput = { name: string; email: string; code: string };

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
