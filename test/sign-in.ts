// Signs a made-up user in for Worker tests: claims an account with the dev setup code and
// returns the session cookie, ready for a request's headers.
import { env, exports } from "cloudflare:workers";

export async function signIn(email = "dev@frame.test"): Promise<{ cookie: string }> {
	const origin = "http://localhost";
	const response = await exports.default.fetch(
		new Request(`${origin}/api/auth/setup/claim`, {
			method: "POST",
			headers: { "content-type": "application/json", origin },
			body: JSON.stringify({ code: env.SETUP_CODE, email, name: "Dev User" }),
		}),
	);
	if (!response.ok) {
		throw new Error(`Setup claim answered ${response.status}`);
	}
	const cookie = response.headers.getSetCookie().find((c) => c.includes("session_token"));
	if (!cookie) {
		throw new Error("No session cookie");
	}
	return { cookie: cookie.split(";")[0] ?? "" };
}
