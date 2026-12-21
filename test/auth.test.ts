// Better Auth wired into the real Worker, against a fresh local D1: the setup code, the
// session cookie, the sign-in check on /api, and the routes that must not exist.
import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import { authFor } from "../worker/auth.ts";

const origin = "http://localhost";
const code = env.SETUP_CODE ?? "";
// The generated types leave the secret optional, because production gets it outside the config.
const workerEnv = { ...env, BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? "" };

function post(path: string, body: unknown, cookie?: string) {
	return exports.default.fetch(
		new Request(`${origin}${path}`, {
			method: "POST",
			headers: { "content-type": "application/json", origin, ...(cookie && { cookie }) },
			body: JSON.stringify(body),
		}),
	);
}

function get(path: string, cookie?: string) {
	return exports.default.fetch(
		new Request(`${origin}${path}`, cookie ? { headers: { cookie } } : {}),
	);
}

const claim = (body: Partial<{ code: string; email: string; name: string }> = {}) =>
	post("/api/auth/setup/claim", {
		code,
		email: "Ada@Example.com",
		name: "Ada Lovelace",
		...body,
	});

// The session cookie (name=value) from a response, to send back like a browser would.
function sessionCookie(response: Response) {
	const cookie = response.headers.getSetCookie().find((c) => c.includes("session_token"));
	return cookie?.split(";")[0] ?? "";
}

beforeEach(async () => {
	await env.DB.batch(
		["passkey", "session", "account", "verification", "rate_limit", "user"].map((table) =>
			env.DB.prepare(`DELETE FROM ${table}`),
		),
	);
});

const attempt = (guess: string) =>
	new Request(`${origin}/api/auth/setup/claim`, {
		method: "POST",
		headers: { "content-type": "application/json", origin },
		body: JSON.stringify({ code: guess, email: "ada@example.com", name: "Ada" }),
	});

async function addPasskeys(email: string, ids: Array<string>) {
	const row = await env.DB.prepare("SELECT id FROM user WHERE email = ?")
		.bind(email)
		.first<{ id: string }>();
	for (const id of ids) {
		await env.DB.prepare(
			"INSERT INTO passkey (id, name, public_key, user_id, credential_id, counter, device_type, backed_up) VALUES (?, 'Laptop', 'pk', ?, ?, 0, 'singleDevice', 0)",
		)
			.bind(id, row?.id ?? "", `c-${id}`)
			.run();
	}
}
const count = async () =>
	(await env.DB.prepare("SELECT count(*) AS n FROM passkey").first<{ n: number }>())?.n;

describe("the setup code", () => {
	it("signs in whoever has it, as that email in lower case", async () => {
		const response = await claim();
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			user: { email: "ada@example.com", name: "Ada Lovelace" },
		});
		const me = await get("/api/me", sessionCookie(response));
		expect(me.status).toBe(200);
		expect(await me.json()).toMatchObject({ email: "ada@example.com", name: "Ada Lovelace" });
	});

	it("is refused when it is wrong, and makes no account", async () => {
		const response = await claim({ code: `${code}x` });
		expect(response.status).toBe(403);
		expect(response.headers.getSetCookie()).toEqual([]);
		expect((await env.DB.prepare("SELECT count(*) AS n FROM user").first<{ n: number }>())?.n).toBe(
			0,
		);
	});

	it("is refused when no code is set, even an empty one", async () => {
		const auth = authFor({ ...workerEnv, SETUP_CODE: undefined }, attempt(""));
		for (const guess of ["", "x", "undefined"]) {
			expect((await auth.handler(attempt(guess))).status).toBe(guess ? 403 : 400);
		}
	});

	it("refuses a bad email or an empty name", async () => {
		expect((await claim({ email: "not-an-email" })).status).toBe(400);
		expect((await claim({ name: "  " })).status).toBe(400);
	});

	it("can be used again until a passkey exists, then setup is closed to everyone", async () => {
		const first = await claim();
		const second = await claim();
		expect(second.status).toBe(200);
		const { user } = await first.json<{ user: { id: string } }>();
		expect((await env.DB.prepare("SELECT count(*) AS n FROM user").first<{ n: number }>())?.n).toBe(
			1,
		);

		await env.DB.prepare(
			"INSERT INTO passkey (id, public_key, user_id, credential_id, counter, device_type, backed_up) VALUES ('k1', 'pk', ?, 'c1', 0, 'singleDevice', 0)",
		)
			.bind(user.id)
			.run();
		for (const email of ["ada@example.com", "someone.else@example.com"]) {
			const refused = await claim({ email });
			expect(refused.status).toBe(403);
			expect(await refused.json()).toMatchObject({ code: "ALREADY_SET_UP" });
		}
		expect((await env.DB.prepare("SELECT count(*) AS n FROM user").first<{ n: number }>())?.n).toBe(
			1,
		);
	});
});

const status = async () => (await get("/api/auth/setup/status")).json();

describe("the setup status", () => {
	it("is open until anyone has a passkey", async () => {
		expect(await status()).toEqual({ open: true });
		await claim();
		expect(await status()).toEqual({ open: true });
		await addPasskeys("ada@example.com", ["k1"]);
		expect(await status()).toEqual({ open: false });
	});

	it("is closed when no code is set", async () => {
		const auth = authFor({ ...workerEnv, SETUP_CODE: undefined }, attempt(""));
		const response = await auth.handler(new Request(`${origin}/api/auth/setup/status`));
		expect(await response.json()).toEqual({ open: false });
	});
});

describe("a signed-in request", () => {
	it("reaches every /api route, and ends with sign out", async () => {
		const cookie = sessionCookie(await claim());
		for (const path of ["/api/issues", "/api/me"]) {
			expect((await get(path, cookie)).status).toBe(200);
		}
		expect((await post("/api/auth/sign-out", {}, cookie)).status).toBe(200);
		expect((await get("/api/me", cookie)).status).toBe(401);
	});

	it("is refused with a forged or someone else's cookie", async () => {
		for (const cookie of ["better-auth.session_token=forged.value", "better-auth.session_token="]) {
			expect((await get("/api/me", cookie)).status).toBe(401);
		}
	});
});

describe("a request with no session", () => {
	it("is refused on every /api route but Better Auth's own", async () => {
		for (const path of ["/api/issues", "/api/me", "/api/nope"]) {
			const response = await get(path);
			expect(response.status).toBe(401);
			expect(await response.json()).toEqual({ error: "Sign in required" });
		}
	});

	it("can't start adding a passkey", async () => {
		expect((await get("/api/auth/passkey/generate-register-options")).status).toBe(401);
	});

	it("can ask for a passkey sign-in", async () => {
		const response = await get("/api/auth/passkey/generate-authenticate-options");
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			challenge: expect.any(String),
			rpId: "localhost",
		});
	});
});

describe("what Better Auth must not offer", () => {
	it.each(["/api/auth/sign-up/email", "/api/auth/sign-in/email"])(
		"%s makes no account and no session",
		async (path) => {
			const response = await post(path, {
				email: "a@b.co",
				password: "correct horse battery",
				name: "A",
			});
			expect(response.ok).toBe(false);
			expect(response.headers.getSetCookie()).toEqual([]);
			expect(
				(await env.DB.prepare("SELECT count(*) AS n FROM user").first<{ n: number }>())?.n,
			).toBe(0);
		},
	);
});

describe("in production", () => {
	it("limits how often the setup code can be tried", async () => {
		const live = "https://frame.example.workers.dev";
		const request = () =>
			new Request(`${live}/api/auth/setup/claim`, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					origin: live,
					"cf-connecting-ip": "203.0.113.9",
				},
				body: JSON.stringify({ code: "wrong", email: "ada@example.com", name: "Ada" }),
			});
		const auth = authFor({ ...workerEnv, APP_URL: live }, request());
		const statuses: Array<number> = [];
		for (let attempt = 0; attempt < 7; attempt++) {
			statuses.push((await auth.handler(request())).status);
		}
		expect(statuses).toEqual([403, 403, 403, 403, 403, 429, 429]);
	});
});

describe("a signed-in user", () => {
	it("can start adding a passkey", async () => {
		const cookie = sessionCookie(await claim());
		const response = await get("/api/auth/passkey/generate-register-options", cookie);
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			rp: { id: "localhost", name: "Frame" },
			user: { name: "ada@example.com" },
		});
	});

	it("can change their name, trimmed, and /api/me shows it", async () => {
		const cookie = sessionCookie(await claim());
		const response = await post("/api/auth/update-user", { name: "  Ada King  " }, cookie);
		expect(response.status).toBe(200);
		const me = await get("/api/me", cookie);
		expect(await me.json()).toMatchObject({ name: "Ada King", email: "ada@example.com" });
	});

	it("cannot make the name empty or longer than 100 characters", async () => {
		const cookie = sessionCookie(await claim());
		for (const name of ["   ", "x".repeat(101)]) {
			const response = await post("/api/auth/update-user", { name }, cookie);
			expect(response.status).toBe(400);
		}
		const me = await get("/api/me", cookie);
		expect(await me.json()).toMatchObject({ name: "Ada Lovelace" });
	});

	describe("with passkeys", () => {
		it("lists them", async () => {
			const cookie = sessionCookie(await claim());
			await addPasskeys("ada@example.com", ["k1", "k2"]);
			const response = await get("/api/auth/passkey/list-user-passkeys", cookie);
			expect(response.status).toBe(200);
			expect(await response.json()).toHaveLength(2);
		});

		it("can remove one while another is left", async () => {
			const cookie = sessionCookie(await claim());
			await addPasskeys("ada@example.com", ["k1", "k2"]);
			const response = await post("/api/auth/passkey/delete-passkey", { id: "k1" }, cookie);
			expect(response.status).toBe(200);
			expect(await count()).toBe(1);
		});

		it("can't remove the only one", async () => {
			const cookie = sessionCookie(await claim());
			await addPasskeys("ada@example.com", ["k1"]);
			const response = await post("/api/auth/passkey/delete-passkey", { id: "k1" }, cookie);
			expect(response.status).toBe(400);
			expect(await response.json()).toMatchObject({ code: "LAST_PASSKEY" });
			expect(await count()).toBe(1);
		});
	});
});
