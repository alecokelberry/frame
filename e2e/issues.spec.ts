// The issues prototype in a real browser: the sidebar button, the list and an issue's page.
import { expect, test } from "./fixtures";

test("creates an issue from the sidebar and finds it in the list", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await page.getByRole("button", { name: "New issue" }).click();
	const dialog = page.getByRole("dialog", { name: "New issue" });
	await expect(dialog).toBeVisible();
	await dialog.getByRole("textbox", { name: "Title" }).fill("Printer is jammed");
	await dialog.getByRole("button", { name: "Create issue" }).click();

	await expect(page).toHaveURL(/\/issues\/FRM-7$/);
	await expect(page.getByRole("heading", { level: 1, name: "Printer is jammed" })).toBeVisible();
	await page.getByRole("combobox", { name: "Status" }).click();
	await page.getByRole("option", { name: "Done" }).click();

	await page.getByRole("link", { name: "All issues" }).click();
	await page.getByRole("button", { name: "Done", exact: true }).click();
	const list = page.getByRole("list", { name: "Issues" });
	await expect(list.getByRole("listitem")).toHaveCount(3);
	await page.getByRole("searchbox", { name: "Search issues" }).fill("printer");
	await expect(list.getByRole("listitem")).toHaveCount(1);
});

test("the list fits the screen", async ({ page }) => {
	await page.goto("/issues");
	await expect(page.getByRole("list", { name: "Issues" }).getByRole("listitem")).toHaveCount(6);
	const width = await page.evaluate<number>("document.documentElement.scrollWidth");
	expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});
