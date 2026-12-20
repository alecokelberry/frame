// Accessibility checks with axe on every screen, in both themes, on desktop and phone.
// Add a new screen's path to `screens` so it is checked too.
import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

const screens = ["/", "/projects", "/issues", "/design"];

for (const theme of ["light", "dark"]) {
	for (const path of screens) {
		test(`${path} has no axe violations in the ${theme} theme`, async ({ page }) => {
			await page.addInitScript((value) => localStorage.setItem("frame-theme", value), theme);
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			const { violations } = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(violations.map(({ id, help, nodes }) => `${id}: ${help} (${nodes.length})`)).toEqual(
				[],
			);
		});
	}
}
