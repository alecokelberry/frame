// Issues in a real browser, from the API: the sidebar button, the list and an issue's page.
import { expect, test } from "./fixtures";

test("the list fits the screen", async ({ page }) => {
	await page.goto("/issues");
	await expect(
		page.getByRole("region", { name: "Issues", exact: true }).getByRole("listitem"),
	).toHaveCount(8);
	const width = await page.evaluate<number>("document.documentElement.scrollWidth");
	expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});

test("filters Recents and searches from the sidebar", async ({ page, isMobile }) => {
	await page.goto("/");
	const openSidebar = async () => {
		if (isMobile) {
			await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
		}
	};
	await openSidebar();
	const recents = page.getByRole("list", { name: "Recent issues" });
	await expect(recents.getByRole("link")).toHaveCount(6);
	await page.getByRole("button", { name: "Filter recents" }).click();
	await page.getByRole("menuitem", { name: /^Status/ }).click();
	await page.getByRole("menuitemradio", { name: "Done" }).click();
	await expect(recents.getByRole("link")).toHaveCount(3);
	// Desktop: close the submenu, then the menu. Phone: close the filter sheet only.
	await page.keyboard.press("Escape");
	if (!isMobile) {
		await page.keyboard.press("Escape");
	}
	await expect(page.getByRole("menuitemradio", { name: "Done" })).toBeHidden();

	await page.getByRole("button", { name: "Search", exact: true }).click();
	const dialog = page.getByRole("dialog", { name: "Search" });
	await dialog.getByRole("combobox").fill("coffee");
	await dialog.getByRole("option", { name: "Add a dark roast to the coffee order" }).click();
	await expect(page).toHaveURL(/\/issues\/FRM-6$/);
	await expect(dialog).toBeHidden();
});

test("edits an issue in place and keeps the edit after a reload", async ({ page }) => {
	await page.goto("/issues/FRM-7");
	await page.getByRole("button", { name: "Edit", exact: true }).click();
	const title = page.getByRole("textbox", { name: "Title" });
	await expect(title).toBeFocused();
	await title.fill("Meeting room display fixed");
	await page.getByRole("combobox", { name: "Priority" }).click();
	await page.getByRole("option", { name: "Low" }).click();
	await page.getByRole("button", { name: "Save" }).click();
	await expect(
		page.getByRole("heading", { level: 1, name: "Meeting room display fixed" }),
	).toBeVisible();
	await expect(page.getByText("Low priority")).toBeVisible();

	await page.reload();
	await expect(
		page.getByRole("heading", { level: 1, name: "Meeting room display fixed" }),
	).toBeVisible();
	await expect(page.getByText("Low priority")).toBeVisible();
});

// Last, because it files an issue and the tests above count the sample ones.
test("creates an issue from the sidebar and finds it in the list", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	const sidebar = isMobile
		? page.getByRole("dialog", { name: "Sidebar" })
		: page.locator("[data-slot=sidebar]");
	await sidebar.getByRole("button", { name: "New issue" }).click();
	const dialog = page.getByRole("dialog", { name: "New issue" });
	await expect(dialog).toBeVisible();
	await dialog.getByRole("textbox", { name: "Title" }).fill("Printer is jammed");
	await dialog.getByRole("button", { name: "Create issue" }).click();

	await expect(page).toHaveURL(/\/issues\/FRM-9$/);
	await expect(page.getByRole("heading", { level: 1, name: "Printer is jammed" })).toBeVisible();
	await page.getByRole("combobox", { name: "Status" }).click();
	await page.getByRole("option", { name: "Done" }).click();

	await page.getByRole("link", { name: "All issues" }).click();
	await page.getByRole("tab", { name: "Done" }).click();
	const list = page.getByRole("region", { name: "Issues", exact: true });
	await expect(list.getByRole("listitem")).toHaveCount(4);
	await page.getByRole("searchbox", { name: "Search issues" }).fill("printer");
	await expect(list.getByRole("listitem")).toHaveCount(1);
});

test("a very long title stays inside the search dialog", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	const sidebar = isMobile
		? page.getByRole("dialog", { name: "Sidebar" })
		: page.locator("[data-slot=sidebar]");
	await sidebar.getByRole("button", { name: "New issue" }).click();
	const form = page.getByRole("dialog", { name: "New issue" });
	await form.getByRole("textbox", { name: "Title" }).fill(`Long title ${"words ".repeat(40)}`);
	await form.getByRole("button", { name: "Create issue" }).click();
	await expect(page).toHaveURL(/\/issues\/FRM-\d+$/);

	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await page.getByRole("button", { name: "Search", exact: true }).first().click();
	const dialog = page.getByRole("dialog", { name: "Search" });
	await expect(dialog.getByRole("option").first()).toBeVisible();
	const dialogBox = await dialog.boundingBox();
	const rowBox = await dialog.getByRole("option").first().boundingBox();
	expect(rowBox?.width ?? Infinity).toBeLessThanOrEqual(dialogBox?.width ?? 0);
});
