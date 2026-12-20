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

it("names every sidebar control and marks Home as the current page", async () => {
	renderApp("/");
	expect(await screen.findByRole("heading", { level: 1, name: "Welcome back, Sam" })).toBeTruthy();
	for (const name of ["Home", "Issues", "Projects"]) {
		expect(screen.getByRole("link", { name })).toBeTruthy();
	}
	for (const name of ["New issue", "Inbox", "People", "Handbook"]) {
		expect(screen.getByRole("button", { name })).toBeTruthy();
	}
	expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
	expect(screen.getByRole("link", { name: "Projects" }).hasAttribute("aria-current")).toBe(false);
});

it("goes to Projects from the sidebar and marks it current", async () => {
	const user = userEvent.setup();
	renderApp("/");
	await user.click(await screen.findByRole("link", { name: "Projects" }));
	expect(await screen.findByRole("heading", { level: 1, name: "Projects" })).toBeTruthy();
	expect(screen.getByRole("link", { name: "Projects" }).getAttribute("aria-current")).toBe("page");
	expect(screen.getByRole("link", { name: "Home" }).hasAttribute("aria-current")).toBe(false);
});

it("collapses and expands the sidebar from its toggle", async () => {
	const user = userEvent.setup();
	const { container } = renderApp("/");
	await screen.findByRole("link", { name: "Home" });
	const state = () => container.querySelector("[data-state]")?.getAttribute("data-state");
	expect(state()).toBe("expanded");
	const toggle = nth(screen.getAllByRole("button", { name: "Toggle Sidebar" }), 0);
	await user.click(toggle);
	expect(state()).toBe("collapsed");
	await user.click(toggle);
	expect(state()).toBe("expanded");
});
