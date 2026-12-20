// Smoke tests for the projects list: real Worker, local D1 with the seed applied.
import { expect, test } from "./fixtures";

test("the API lists the seeded projects", async ({ request }) => {
	const response = await request.get("/api/projects");
	expect(response.status()).toBe(200);
	const { projects } = await response.json();
	expect(projects).toHaveLength(8);
});

test("opens Projects from the sidebar and lists them", async ({ page, isMobile }) => {
	await page.goto("/");
	if (isMobile) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await page.getByRole("link", { name: "Projects" }).click();
	await expect(page).toHaveURL(/\/projects$/);
	await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
	const list = page.getByRole("region", { name: "Project list" });
	await expect(list.getByRole("listitem")).toHaveCount(8);
	await expect(page.getByRole("status")).toHaveText("8 projects");
	if (isMobile) {
		// The drawer closes once you pick a page; reopen it to see the current one.
		await expect(page.getByRole("dialog", { name: "Sidebar" })).toBeHidden();
		await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
	}
	await expect(page.getByRole("link", { name: "Projects" })).toHaveAttribute(
		"aria-current",
		"page",
	);
});

test("loads /projects directly", async ({ page }) => {
	await page.goto("/projects");
	await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
	await expect(page.getByText("Holiday coverage rota")).toBeVisible();
});
