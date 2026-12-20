import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { renderWithQuery } from "@/test/render";

import { App } from "./App.tsx";

beforeEach(() => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	return () => vi.unstubAllGlobals();
});

it("names every sidebar control and marks Home as the current page", () => {
	renderWithQuery(<App />);
	for (const name of ["New", "Home", "Inbox", "Projects", "People", "Handbook"]) {
		expect(screen.getByRole("button", { name })).toBeTruthy();
	}
	expect(screen.getByRole("button", { name: "Home" }).getAttribute("aria-current")).toBe("page");
	expect(screen.getByRole("button", { name: "Inbox" }).hasAttribute("aria-current")).toBe(false);
	expect(screen.getByRole("heading", { level: 1, name: "Welcome back, Sam" })).toBeTruthy();
});

it("collapses and expands the sidebar from its toggle", async () => {
	const user = userEvent.setup();
	const { container } = renderWithQuery(<App />);
	const state = () => container.querySelector("[data-state]")?.getAttribute("data-state");
	expect(state()).toBe("expanded");
	const [toggle] = screen.getAllByRole("button", { name: "Toggle Sidebar" });
	await user.click(toggle);
	expect(state()).toBe("collapsed");
	await user.click(toggle);
	expect(state()).toBe("expanded");
});
