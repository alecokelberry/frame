// Smoke tests for the app shell against the production build, on desktop and phone.
// Every test fails if the page logs a console error.
import { expect, test as base } from "@playwright/test";

const test = base.extend<{ consoleErrors: Array<string> }>({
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

test("loads the shell", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveTitle("Frame");
	await expect(page.getByRole("heading", { level: 1, name: "Welcome back, Sam" })).toBeVisible();
});

test("the Worker still answers other paths", async ({ request }) => {
	const response = await request.get("/hello");
	expect(response.status()).toBe(200);
	expect(await response.text()).toBe("Hello from Frame");
});

test("collapses and expands the sidebar", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop", "phones use the drawer");
	await page.goto("/");
	const sidebar = page.locator("[data-slot=sidebar][data-state]");
	const home = page.getByRole("button", { name: "Home" });
	await expect(sidebar).toHaveAttribute("data-state", "expanded");
	await expect(home).toHaveText("Home");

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
	await expect(page.getByRole("button", { name: "Home" })).toBeHidden();

	await page.getByRole("button", { name: "Toggle Sidebar" }).tap();
	const drawer = page.getByRole("dialog", { name: "Sidebar" });
	await expect(drawer).toBeVisible();
	await expect(drawer.getByRole("button", { name: "Home" })).toBeVisible();

	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
});
