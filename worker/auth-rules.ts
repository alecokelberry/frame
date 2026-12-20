// The small decisions behind sign-in, kept apart from Better Auth's wiring so tests can
// pin each one down.

// Compares two strings without stopping at the first difference, so how long a guess takes
// doesn't reveal how much of it was right. Hashing first gives both sides the same length.
export async function sameSecret(given: string, expected: string): Promise<boolean> {
	const encoder = new TextEncoder();
	const [a, b] = await Promise.all([
		crypto.subtle.digest("SHA-256", encoder.encode(given)),
		crypto.subtle.digest("SHA-256", encoder.encode(expected)),
	]);
	const left = new Uint8Array(a);
	const right = new Uint8Array(b);
	let difference = 0;
	for (const [index, byte] of left.entries()) {
		difference |= byte ^ (right[index] ?? 0);
	}
	return difference === 0;
}

// Where the app lives, which sets the passkeys' site (the host) and the origin Better Auth
// trusts. Production uses the configured address; local dev and tests, which run on any
// port, use the address the request came to (APP_URL is never set there).
export function appOrigin(appUrl: string | undefined, requestUrl: string): string {
	return appUrl ? new URL(appUrl).origin : new URL(requestUrl).origin;
}

// Whether a request to make the first account may go ahead. The code must match, and once
// anyone has a passkey the setup is finished for good, so a code left set by mistake can't
// be used to take over an account.
export function setupVerdict(
	codeMatches: boolean,
	anyPasskey: boolean,
): "ok" | "wrong code" | "done" {
	if (!codeMatches) {
		return "wrong code";
	}
	return anyPasskey ? "done" : "ok";
}
