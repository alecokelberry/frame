// axe-core scans every page against WCAG 2.2 AA, in both themes and both contrast preferences;
// the forced-colors test checks that borders and focus survive Windows high-contrast mode.
import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

const routes = [
	"/issues",
	"/projects",
	"/settings",
	"/settings/appearance",
	"/settings/account",
	"/settings/connect",
	"/design",
];
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const route of routes) {
	for (const colorScheme of ["light", "dark"] as const) {
		for (const contrast of ["no-preference", "more"] as const) {
			test(`${route} has no axe violations (${colorScheme}, contrast ${contrast})`, async ({
				page,
			}) => {
				await page.emulateMedia({ colorScheme, contrast });
				await page.goto(route);
				await expect(page.locator("main h1, main h2").first()).toBeVisible();
				const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
				expect(
					violations.map((v) => ({
						id: v.id,
						nodes: v.nodes.map((n) => `${n.target.join(" ")} ${n.html.slice(0, 120)}`),
					})),
				).toEqual([]);
			});
		}
	}
}

test("forced colors keep borders and focus visible", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "active" });
	await page.goto("/design");
	const ringed = page.locator('[class~="ring-1"]').first();
	await expect(ringed).toHaveCSS("outline-style", "solid");
	await page.getByRole("button", { name: "Dark theme", exact: true }).focus();
	await expect(page.getByRole("button", { name: "Dark theme", exact: true })).toHaveCSS(
		"outline-style",
		"solid",
	);
});
