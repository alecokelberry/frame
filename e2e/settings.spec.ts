// Settings on the production build: the account menu leads there, the sections switch, and the
// color mode sticks across a reload.
import { expect, test } from "./fixtures";

test("the account menu opens Settings, which opens on General", async ({ page }, testInfo) => {
	await page.goto("/");
	if (testInfo.project.name === "phone") {
		await page.getByRole("button", { name: "Toggle Sidebar" }).click();
	}
	await page.getByRole("button", { name: /^dev@frame\.test/ }).click();
	await page.getByRole("menuitem", { name: "Settings" }).click();
	await expect(page).toHaveURL(/\/settings\/general$/);
	await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
	await expect(page).toHaveTitle("Settings · Frame");
	// On a phone the sidebar sheet closes, so the page is usable.
	await page.getByRole("radio", { name: "Dark" }).click();
});

test("switches sections and shows the account email", async ({ page }) => {
	await page.goto("/settings");
	await expect(page).toHaveURL(/\/settings\/general$/);
	await page.getByRole("navigation", { name: "Settings sections" }).getByText("Account").click();
	const account = page.getByRole("region", { name: "Account" });
	await expect(account.getByText("dev@frame.test")).toBeVisible();
	await expect(account.getByRole("link", { name: "Sign out" })).toHaveAttribute(
		"href",
		"/cdn-cgi/access/logout",
	);
});

test("the color mode choice applies at once and survives a reload", async ({ page }) => {
	await page.goto("/settings/general");
	await page.getByRole("radio", { name: "Dark" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
});
