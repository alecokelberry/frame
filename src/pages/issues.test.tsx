import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { renderApp } from "@/test/render";

beforeEach(() => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	return () => vi.unstubAllGlobals();
});

const cards = () => within(screen.getByRole("list", { name: "Issues" })).getAllByRole("listitem");

it("searches and filters the list", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await screen.findByRole("heading", { level: 1, name: "Issues" });
	expect(cards()).toHaveLength(8);

	await user.click(screen.getByRole("button", { name: "Done" }));
	expect(cards()).toHaveLength(3);

	await user.type(screen.getByRole("searchbox", { name: "Search issues" }), "DESK");
	expect(cards()).toHaveLength(1);
	expect(screen.getByRole("status").textContent).toBe("1 issue");

	await user.type(screen.getByRole("searchbox", { name: "Search issues" }), "zzz");
	expect(screen.getByText("No matching issues")).toBeTruthy();
});

it("creates an issue from the sidebar, opens it and lists it as recent", async () => {
	const user = userEvent.setup();
	renderApp("/");
	await user.click(await screen.findByRole("button", { name: "New issue" }));
	const dialog = await screen.findByRole("dialog", { name: "New issue" });
	await user.type(within(dialog).getByRole("textbox", { name: "Title" }), "Printer is jammed");
	await user.click(within(dialog).getByRole("button", { name: "Create issue" }));

	expect(await screen.findByRole("heading", { level: 1, name: "Printer is jammed" })).toBeTruthy();
	expect(screen.getByText("FRM-9")).toBeTruthy();
	expect(screen.getByRole("link", { name: "Printer is jammed" }).getAttribute("aria-current")).toBe(
		"page",
	);
});

it("says when an issue does not exist", async () => {
	renderApp("/issues/FRM-99");
	expect(await screen.findByRole("heading", { name: "Issue not found" })).toBeTruthy();
});

const recentTitles = () =>
	within(screen.getByRole("list", { name: "Recent issues" }))
		.getAllByRole("link")
		.map((link) => link.textContent);

it("pins an issue from the sidebar, moving it out of Recents", async () => {
	const user = userEvent.setup();
	renderApp("/");
	await screen.findByRole("list", { name: "Recent issues" });
	expect(recentTitles()).toHaveLength(6);

	await user.click(screen.getByRole("button", { name: "Pin Order more monitor arms" }));
	const pinned = screen.getByRole("list", { name: "Pinned issues" });
	expect(within(pinned).getByRole("link", { name: "Order more monitor arms" })).toBeTruthy();
	expect(recentTitles()).toHaveLength(5);
});

it("collapses the Recents section", async () => {
	const user = userEvent.setup();
	renderApp("/");
	const toggle = await screen.findByRole("button", { name: "Recents" });
	await user.click(toggle);
	expect(toggle.getAttribute("aria-expanded")).toBe("false");
	expect(screen.queryByRole("list", { name: "Recent issues" })).toBeNull();
});

it("searches issues and projects from the sidebar", async () => {
	const user = userEvent.setup();
	renderApp("/");
	await user.click(await screen.findByRole("button", { name: "Search" }));
	const dialog = await screen.findByRole("dialog", { name: "Search" });
	await user.type(within(dialog).getByRole("searchbox"), "coffee{Enter}");
	expect(
		await screen.findByRole("heading", { level: 1, name: "Add a dark roast to the coffee order" }),
	).toBeTruthy();
});
