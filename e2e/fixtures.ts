// Shared Playwright fixture: every test fails if the page logs a console error.
import { expect, test as base } from "@playwright/test";

export const test = base.extend<{ consoleErrors: Array<string> }>({
	consoleErrors: [
		async ({ page }, use) => {
			const errors: Array<string> = [];
			page.on("console", (message) => {
				if (message.type() === "error") {
					errors.push(message.text());
				}
			});
			page.on("pageerror", (error) => errors.push(error.message));
			await use(errors);
			expect(errors).toEqual([]);
		},
		{ auto: true },
	],
});

export { expect };
