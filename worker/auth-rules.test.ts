import * as fc from "fast-check";
import { describe, expect, it } from "vite-plus/test";

import { appOrigin, sameSecret, setupVerdict } from "./auth-rules";

describe("sameSecret", () => {
	it("accepts the same text and nothing else", async () => {
		expect(await sameSecret("setup-code-123", "setup-code-123")).toBe(true);
		for (const wrong of [
			"setup-code-124",
			"Setup-code-123",
			"setup-code-12",
			"setup-code-1234",
			"",
		]) {
			expect(await sameSecret(wrong, "setup-code-123")).toBe(false);
		}
	});

	it("agrees with ===, for any two strings", async () => {
		await fc.assert(
			fc.asyncProperty(fc.string(), fc.string(), async (a, b) => {
				expect(await sameSecret(a, b)).toBe(a === b);
			}),
		);
	});

	it("notices a difference in any one character", async () => {
		await fc.assert(
			fc.asyncProperty(
				fc.string({ minLength: 1 }),
				fc.nat(),
				fc.string({ minLength: 1, maxLength: 1 }),
				async (text, at, char) => {
					const index = at % text.length;
					fc.pre(text[index] !== char);
					expect(await sameSecret(text.slice(0, index) + char + text.slice(index + 1), text)).toBe(
						false,
					);
				},
			),
		);
	});
});

describe("appOrigin", () => {
	it("is the configured address in production, whatever host the request names", () => {
		expect(appOrigin("https://frame.example.workers.dev", "https://evil.example.com/api/me")).toBe(
			"https://frame.example.workers.dev",
		);
	});

	it("drops a path from the configured address", () => {
		expect(appOrigin("https://frame.example.workers.dev/app/", "http://localhost/")).toBe(
			"https://frame.example.workers.dev",
		);
	});

	it("is the request's own origin, with its port, when nothing is configured", () => {
		expect(appOrigin(undefined, "http://localhost:4173/api/me?x=1")).toBe("http://localhost:4173");
	});
});

describe("setupVerdict", () => {
	it("lets the right code through while no passkey exists", () => {
		expect(setupVerdict(true, false)).toBe("ok");
	});

	it("refuses a wrong code, whether or not setup is done", () => {
		expect(setupVerdict(false, false)).toBe("wrong code");
		expect(setupVerdict(false, true)).toBe("wrong code");
	});

	it("is closed to the right code once a passkey exists", () => {
		expect(setupVerdict(true, true)).toBe("done");
	});
});
