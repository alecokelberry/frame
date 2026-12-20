// The Better Auth browser client. It is big, and only the sign-in screen and a few menu actions
// use it, so everything that reaches it does so through a dynamic import (see auth-client.ts).
import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/client";

// It looks up fetch on each call, rather than keeping the one that existed at load time, so
// tests can stand in for the network.
export const authClient = createAuthClient({
	plugins: [passkeyClient()],
	fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
});
