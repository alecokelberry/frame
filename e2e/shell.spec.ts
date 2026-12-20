// Smoke tests for the app shell against the production build, on desktop and phone.
// Every test fails if the page logs a console error.
import { expect, test } from "./fixtures";

test("opens on Issues", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveURL(/\/issues$/);
	await expect(page).toHaveTitle("Issues · Frame");
	await expect(page.getByRole("heading", { level: 1, name: "Issues" })).toBeVisible();
});

test("the API answers JSON, with a JSON 404 for unknown paths", async ({ request }) => {
	const missing = await request.get("/api/nope");
	expect(missing.status()).toBe(404);
	expect(await missing.json()).toEqual({ error: "Not found" });
});

test("any other path serves the app, which routes it", async ({ request }) => {
	const response = await request.get("/somewhere/else");
	expect(response.status()).toBe(200);
	expect(await response.text()).toContain('<div id="root"></div>');
});

test("collapses and expands the sidebar", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop", "phones use the drawer");
	await page.goto("/");
	const sidebar = page.locator("[data-slot=sidebar][data-state]");
	const issues = page.getByRole("link", { name: "Issues", exact: true });
	await expect(sidebar).toHaveAttribute("data-state", "expanded");
	await expect(issues).toHaveText("Issues");

	await page.getByRole("button", { name: "Toggle Sidebar" }).click();
	await expect(sidebar).toHaveAttribute("data-state", "collapsed");
	await expect(page.getByText("Recents")).toBeHidden();

	await page.keyboard.press("ControlOrMeta+b");
	await expect(sidebar).toHaveAttribute("data-state", "expanded");
	await expect(page.getByText("Recents")).toBeVisible();
});

test("opens the phone drawer and closes it with Escape", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "phone", "desktop has no drawer");
	await page.goto("/");
	await expect(page.getByRole("link", { name: "Issues", exact: true })).toBeHidden();

	await page.getByRole("button", { name: "Toggle Sidebar" }).tap();
	const drawer = page.getByRole("dialog", { name: "Sidebar" });
	await expect(drawer).toBeVisible();
	await expect(drawer.getByRole("link", { name: "Issues", exact: true })).toBeVisible();

	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
});

test("the sidebar footer shows the signed-in user", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await expect(
		page.getByRole("button", { name: /^e2e-(desktop|phone)@frame\.test/ }),
	).toBeVisible();
});
