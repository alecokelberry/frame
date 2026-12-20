// The browser's side of Better Auth: passkey sign-in and sign-out talk to /api/auth.
// The setup call is Frame's own endpoint (worker/auth.ts), so it is a plain request.
import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/client";

// It looks up fetch on each call, rather than keeping the one that existed at load time, so
// tests can stand in for the network.
export const authClient = createAuthClient({
	plugins: [passkeyClient()],
	fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
});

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
