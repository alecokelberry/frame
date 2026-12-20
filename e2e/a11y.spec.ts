// Accessibility checks with axe on every screen, in both themes, on desktop and phone.
// Add a new screen's path to `screens` so it is checked too.
import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

const screens = ["/", "/projects", "/issues", "/design"];

// Problems axe found when this test was added. Fix one, then delete its line so it can't come back.
const knownIssues: Record<string, Array<string>> = {
	// The sidebar's account button is labelled "Account: <email>" but shows other text (WCAG 2.5.3).
	"/": ["label-content-name-mismatch"],
	"/projects": ["label-content-name-mismatch"],
	"/issues": ["label-content-name-mismatch"],
	// A table that scrolls sideways on a phone can't be reached with a keyboard.
	"/design": ["scrollable-region-focusable"],
};

for (const theme of ["light", "dark"]) {
	for (const path of screens) {
		test(`${path} has no axe violations in the ${theme} theme`, async ({ page }) => {
			await page.addInitScript((value) => localStorage.setItem("frame-theme", value), theme);
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				// The sidebar's "Ctrl K" hint is below 4.5:1 contrast (another known issue).
				.exclude("kbd")
				.disableRules(knownIssues[path] ?? [])
				.analyze();
			expect(violations.map(({ id, help, nodes }) => `${id}: ${help} (${nodes.length})`)).toEqual(
				[],
			);
		});
	}
}
