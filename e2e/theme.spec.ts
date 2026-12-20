// The theme switcher on the production build, on desktop and phone.
import { expect, test } from "./fixtures";

test("a chosen theme is saved and applied before the first paint", async ({ page }) => {
	await page.goto("/");
	await page.emulateMedia({ colorScheme: "light" });
	await page.getByRole("button", { name: "Dark theme", exact: true }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

	// Empty the app's scripts: only the inline boot script can set the theme now.
	await page.route("**/*.js", (route) =>
		route.fulfill({ contentType: "text/javascript", body: "" }),
	);
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1c1a19");
});

test("a keyboard user sees a focus outline", async ({ page }) => {
	await page.goto("/");
	const themeButton = page.getByRole("button", { name: "Dark theme", exact: true });
	await themeButton.focus();
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Tab");
	await expect(themeButton).toBeFocused();
	await expect(themeButton).toHaveCSS("outline-style", "solid");
	await expect(themeButton).toHaveCSS("outline-width", "2px");
});

test("fits a phone without sideways scrolling, with touch-sized controls", async ({
	page,
	isMobile,
}) => {
	test.skip(!isMobile, "Phone layout only");
	await page.goto("/projects");
	await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
	expect(await page.evaluate("document.documentElement.scrollWidth")).toBe(390);
	const box = await page.getByRole("button", { name: "Dark theme", exact: true }).boundingBox();
	expect(box?.height).toBeGreaterThanOrEqual(40);
});
