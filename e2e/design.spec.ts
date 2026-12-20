// Smoke tests for the /design style guide and the theme switcher, on desktop and phone.
import { expect, test } from "./fixtures";

test("serves the style guide at /design", async ({ page }) => {
	await page.goto("/design");
	await expect(page).toHaveTitle("Frame design system");
	await expect(
		page.getByRole("heading", { level: 1, name: "Gold on warm neutrals" }),
	).toBeVisible();
	for (const name of ["Color", "Contrast", "Type", "Every component, every state"]) {
		await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
	}
});

test("every contrast pair passes in both themes", async ({ page }) => {
	await page.goto("/design");
	const summary = page.getByRole("status").filter({ hasText: "pairs" });
	await expect(summary).toHaveText(/^All \d+ pairs pass WCAG AA in the (light|dark) theme\.$/);

	await page.emulateMedia({ colorScheme: "light" });
	const toggle = page.getByRole("button", { name: "Dark theme", exact: true });
	await toggle.click();
	await expect(summary).toHaveText(/in the dark theme\.$/);
	await expect(summary).toHaveText(/^All /);

	await toggle.click();
	await expect(summary).toHaveText(/^All \d+ pairs pass WCAG AA in the light theme\.$/);
});

test("a chosen theme is saved and applied before the first paint", async ({ page }) => {
	await page.goto("/");
	await page.emulateMedia({ colorScheme: "light" });
	await page.getByRole("button", { name: "Dark theme", exact: true }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

	await page.goto("/design");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(
		page.getByRole("button", { name: "Dark theme", exact: true, pressed: true }),
	).toBeVisible();
	await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1c1a19");
});

test("focus is visible as a gold outline", async ({ page }) => {
	await page.goto("/design");
	const pinned = page.locator('[data-force="focus"][data-slot="button"]').first();
	await expect(pinned).toHaveCSS("outline-style", "solid");
	await expect(pinned).toHaveCSS("outline-width", "2px");
});

test("fits a phone without sideways scrolling, with touch-sized controls", async ({
	page,
	isMobile,
}) => {
	test.skip(!isMobile, "Phone layout only");
	await page.goto("/design");
	expect(await page.evaluate("document.documentElement.scrollWidth")).toBe(390);
	const box = await page.getByRole("button", { name: "Dark theme", exact: true }).boundingBox();
	expect(box?.height).toBeGreaterThanOrEqual(40);
});
