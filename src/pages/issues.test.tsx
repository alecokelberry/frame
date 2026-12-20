import { screen, within } from "@testing-library/react";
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

const cards = () => within(screen.getByRole("region", { name: "Issues" })).getAllByRole("listitem");

it("searches and filters the list", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await screen.findByRole("heading", { level: 1, name: "Issues" });
	expect(cards()).toHaveLength(8);

	await user.click(screen.getByRole("tab", { name: "Done" }));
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
	await screen.findByRole("heading", { level: 1 });
	await user.click(nth(screen.getAllByRole("button", { name: "New issue" }), 0));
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

it("searches issues from the sidebar", async () => {
	const user = userEvent.setup();
	renderApp("/");
	await user.click(await screen.findByRole("button", { name: "Search" }));
	const dialog = await screen.findByRole("dialog", { name: "Search" });
	await user.type(within(dialog).getByRole("combobox"), "coffee{Enter}");
	expect(
		await screen.findByRole("heading", { level: 1, name: "Add a dark roast to the coffee order" }),
	).toBeTruthy();
});

it("opens search with Ctrl+K, and not on top of another dialog", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await screen.findByRole("heading", { level: 1, name: "Issues" });
	await user.keyboard("{Control>}k{/Control}");
	expect(await screen.findByRole("dialog", { name: "Search" })).toBeTruthy();
	await user.keyboard("{Escape}");
	await user.click(nth(screen.getAllByRole("button", { name: "New issue" }), 0));
	await screen.findByRole("dialog", { name: "New issue" });
	await user.keyboard("{Control>}k{/Control}");
	expect(screen.queryByRole("dialog", { name: "Search" })).toBeNull();
});

it("keeps the list's filters in the URL, so coming back from an issue shows the same view", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await user.click(await screen.findByRole("tab", { name: "Done" }));
	await user.click(
		nth(within(screen.getByRole("region", { name: "Issues" })).getAllByRole("link"), 0),
	);
	await screen.findByRole("heading", { level: 1 });
	await user.click(screen.getByRole("link", { name: "All issues" }));
	await screen.findByRole("region", { name: "Issues" });
	expect(screen.getByRole("tab", { name: "Done" }).getAttribute("aria-selected")).toBe("true");
	expect(cards()).toHaveLength(3);
});

it("clears an empty search with one button", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await user.type(await screen.findByRole("searchbox", { name: "Search issues" }), "zzz");
	await user.click(screen.getByRole("button", { name: "Clear filters" }));
	expect(cards()).toHaveLength(8);
});

it("titles the page with the issue", async () => {
	renderApp("/issues/FRM-7");
	await screen.findByRole("heading", { level: 1, name: "Meeting room display stays dark" });
	expect(document.title).toBe("Meeting room display stays dark · Frame");
});

it("filters Recents from the menu and remembers it after a reload", async () => {
	const user = userEvent.setup();
	const { unmount } = renderApp("/");
	await user.click(await screen.findByRole("button", { name: "Filter recents" }));
	await user.click(await screen.findByRole("menuitem", { name: /Status/ }));
	await user.click(await screen.findByRole("menuitemradio", { name: "Done" }));
	expect(recentTitles()).toHaveLength(3);
	unmount();

	renderApp("/");
	await screen.findByRole("list", { name: "Recent issues" });
	expect(recentTitles()).toHaveLength(3);
	expect(screen.getByRole("button", { name: "Filter recents (filters on)" })).toBeTruthy();
});

it("groups rows under time headings and filters by priority", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	const region = await screen.findByRole("region", { name: "Issues" });
	expect(within(region).getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(1);

	await user.click(screen.getByRole("combobox", { name: "Filter by priority" }));
	await user.click(await screen.findByRole("option", { name: "High" }));
	expect(cards().length).toBeLessThan(8);
	expect(within(region).getAllByText(/High priority/)).toHaveLength(cards().length);
});

it("pins and closes an issue from its row menu", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	const region = await screen.findByRole("region", { name: "Issues" });
	const before = cards().length;
	await user.click(nth(within(region).getAllByRole("button", { name: /^Actions for / }), 0));
	await user.click(await screen.findByRole("menuitem", { name: /^(Un)?pin$/i }));
	expect(cards()).toHaveLength(before);
	await user.click(nth(within(region).getAllByRole("button", { name: /^Actions for / }), 0));
	await user.click(await screen.findByRole("menuitem", { name: "Mark as done" }));
	expect(screen.getAllByRole("link", { name: /Done/ }).length).toBeGreaterThan(0);
});
