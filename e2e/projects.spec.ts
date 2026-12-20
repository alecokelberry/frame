// Smoke tests for the projects list (reached by URL; it has no nav link): real Worker, local D1 with the seed applied.
import { expect, test } from "./fixtures";

test("the API lists the seeded projects", async ({ request }) => {
	const response = await request.get("/api/projects");
	expect(response.status()).toBe(200);
	const { projects } = await response.json();
	expect(projects).toHaveLength(8);
});

test("loads /projects directly", async ({ page }) => {
	await page.goto("/projects");
	await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
	await expect(page.getByText("Holiday coverage rota")).toBeVisible();
	const list = page.getByRole("region", { name: "Project list" });
	await expect(list.getByRole("listitem")).toHaveCount(8);
	await expect(page.getByRole("status")).toHaveText("8 projects");
});
