// Shared Playwright fixture: every test fails if the page logs a console error.
import { expect, test as base } from "@playwright/test";

// Signed-out screens ask /api/me, which answers 401, and a wrong setup code gets a 403; the
// browser logs both. Set `test.use({ signedOut: true })` in a file that tests those screens to allow just that.
export const test = base.extend<{ consoleErrors: Array<string>; signedOut: boolean }>({
	signedOut: [false, { option: true }],
	consoleErrors: [
		async ({ page, signedOut }, use) => {
			const errors: Array<string> = [];
			page.on("console", (message) => {
				if (message.type() === "error") {
					errors.push(message.text());
				}
			});
			page.on("pageerror", (error) => errors.push(error.message));
			await use(errors);
			const expected = signedOut ? /status of (401 \(Unauthorized\)|403 \(FORBIDDEN\))/ : null;
			expect(errors.filter((error) => !expected?.test(error))).toEqual([]);
		},
		{ auto: true },
	],
});

export { expect };
