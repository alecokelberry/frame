// Smoke tests for the app shell against the production build, on desktop and phone.
// Every test fails if the page logs a console error.
import { expect, test } from "./fixtures";

test("loads the shell", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveTitle("Frame");
	await expect(page.getByRole("heading", { level: 1, name: "Welcome back, Sam" })).toBeVisible();
});

test("the page shows the API's answer", async ({ page }) => {
	await page.goto("/");
	const card = page.getByRole("region", { name: "API" });
	await expect(card.getByText("Hello from Frame")).toBeVisible();
	await expect(card.getByText(/Answered at/)).toBeVisible();
	await expect(card).toHaveAttribute("aria-busy", "false");
});

test("the API answers JSON, with a JSON 404 for unknown paths", async ({ request }) => {
	const status = await request.get("/api/status");
	expect(status.status()).toBe(200);
	expect(await status.json()).toMatchObject({ message: "Hello from Frame" });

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
	const home = page.getByRole("link", { name: "Home" });
	await expect(sidebar).toHaveAttribute("data-state", "expanded");
	await expect(home).toHaveText("Home");

	await page.getByRole("button", { name: "Toggle Sidebar" }).click();
	await expect(sidebar).toHaveAttribute("data-state", "collapsed");
	await expect(page.getByText("Recent issues")).toBeHidden();

	await page.keyboard.press("ControlOrMeta+b");
	await expect(sidebar).toHaveAttribute("data-state", "expanded");
	await expect(page.getByText("Recent issues")).toBeVisible();
});

test("opens the phone drawer and closes it with Escape", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "phone", "desktop has no drawer");
	await page.goto("/");
	await expect(page.getByRole("link", { name: "Home" })).toBeHidden();

	await page.getByRole("button", { name: "Toggle Sidebar" }).tap();
	const drawer = page.getByRole("dialog", { name: "Sidebar" });
	await expect(drawer).toBeVisible();
	await expect(drawer.getByRole("link", { name: "Home" })).toBeVisible();

	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
});

test("the sidebar footer shows the signed-in (dev) user", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await expect(page.getByRole("button", { name: "Account: dev@frame.test" })).toBeVisible();
});
