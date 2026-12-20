import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { nth, renderApp } from "@/test/render";

beforeEach(() => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	return () => vi.unstubAllGlobals();
});

it("opens on Issues, with search, New issue and the account in the sidebar", async () => {
	renderApp("/");
	expect(await screen.findByRole("heading", { level: 1, name: "Issues" })).toBeTruthy();
	const issues = screen.getByRole("link", { name: "Issues" });
	expect(issues.getAttribute("aria-current")).toBe("page");
	for (const name of ["Search", "New issue"]) {
		expect(screen.getAllByRole("button", { name }).length).toBeGreaterThan(0);
	}
	// Nothing else is in the nav until it has a page.
	for (const name of ["Home", "Inbox", "People", "Handbook", "Projects"]) {
		expect(screen.queryByRole("link", { name })).toBeNull();
		expect(screen.queryByRole("button", { name })).toBeNull();
	}
});

it("collapses and expands the sidebar from its toggle", async () => {
	const user = userEvent.setup();
	const { container } = renderApp("/");
	await screen.findByRole("link", { name: "Issues" });
	const state = () => container.querySelector("[data-state]")?.getAttribute("data-state");
	expect(state()).toBe("expanded");
	const toggle = nth(screen.getAllByRole("button", { name: "Toggle Sidebar" }), 0);
	await user.click(toggle);
	expect(state()).toBe("collapsed");
	await user.click(toggle);
	expect(state()).toBe("expanded");
});
