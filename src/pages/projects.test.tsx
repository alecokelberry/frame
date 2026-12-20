import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, nth, renderApp } from "@/test/render";

const sample = [
	{
		id: "p1",
		name: "Office move plan",
		status: "at_risk",
		owner: "Jo Lee",
		updatedAt: "2026-12-19T09:40:00Z",
	},
	{
		id: "p2",
		name: "Laptop refresh",
		status: "blocked",
		owner: "Theo Brandt",
		updatedAt: "2026-12-15T11:30:00Z",
	},
];

function stubProjects(...responses: Array<() => Promise<Response>>) {
	const fetch = vi.fn((input: RequestInfo | URL) => {
		if (!String(input).includes("/api/projects")) {
			return new Promise<Response>(() => {});
		}
		const next = responses.length > 1 ? responses.shift() : responses[0];
		return next ? next() : new Promise<Response>(() => {});
	});
	vi.stubGlobal("fetch", fetch);
	return fetch;
}

afterEach(() => vi.unstubAllGlobals());

it("shows a busy list while loading", async () => {
	stubProjects(() => new Promise<Response>(() => {}));
	renderApp("/projects");
	const list = await screen.findByRole("region", { name: "Project list" });
	expect(list.getAttribute("aria-busy")).toBe("true");
	expect(screen.getByRole("status").textContent).toBe("Loading projects…");
});

it("lists each project with its status, owner and date", async () => {
	stubProjects(() => Promise.resolve(jsonResponse({ projects: sample })));
	renderApp("/projects");
	const region = await screen.findByRole("region", { name: "Project list" });
	const list = await within(region).findByRole("list");
	const rows = within(list).getAllByRole("listitem");
	expect(rows).toHaveLength(2);
	expect(within(nth(rows, 0)).getByText("Office move plan")).toBeTruthy();
	expect(within(nth(rows, 0)).getByText("At risk")).toBeTruthy();
	expect(within(nth(rows, 0)).getByText("Jo Lee")).toBeTruthy();
	expect(
		within(nth(rows, 0))
			.getByText(/Dec 19/)
			.getAttribute("datetime"),
	).toBe("2026-12-19T09:40:00Z");
	expect(within(nth(rows, 1)).getByText("Blocked")).toBeTruthy();
	expect(screen.getByRole("status").textContent).toBe("2 projects");
});

it("says so when there are no projects", async () => {
	stubProjects(() => Promise.resolve(jsonResponse({ projects: [] })));
	renderApp("/projects");
	expect(await screen.findByText("No projects yet")).toBeTruthy();
	expect(screen.getByRole("status").textContent).toBe("0 projects");
});

it("offers a retry when the API fails, and recovers", async () => {
	const user = userEvent.setup();
	stubProjects(
		() => Promise.resolve(jsonResponse({ error: "boom" }, 500)),
		() => Promise.resolve(jsonResponse({ projects: sample })),
	);
	renderApp("/projects");
	expect(await screen.findByText("Couldn’t load projects")).toBeTruthy();
	await user.click(screen.getByRole("button", { name: "Retry" }));
	const region = screen.getByRole("region", { name: "Project list" });
	expect(await within(region).findByText("Office move plan")).toBeTruthy();
});
