import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { stubIssuesApi } from "@/test/issues";
import { jsonResponse, nth, renderApp } from "@/test/render";

beforeEach(() => {
	stubIssuesApi();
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
	expect(screen.getByText("1 issue").getAttribute("role")).toBe("status");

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

it("shows a pin at once and puts it back if the server refuses", async () => {
	vi.unstubAllGlobals();
	stubIssuesApi({ fail: true });
	const user = userEvent.setup();
	renderApp("/issues/FRM-6");
	await user.click(await screen.findByRole("button", { name: "Pin" }));
	expect(await screen.findByText(/Couldn’t save that change/)).toBeTruthy();
	expect(screen.getByRole("button", { name: "Pin" })).toBeTruthy();
});

it("keeps a pin the server accepted", async () => {
	const user = userEvent.setup();
	renderApp("/issues/FRM-6");
	await user.click(await screen.findByRole("button", { name: "Pin" }));
	expect(await screen.findByRole("button", { name: "Unpin" })).toBeTruthy();
	expect(screen.queryByText(/Couldn’t save that change/)).toBeNull();
});

it("changes an issue's status and shows it in the sidebar", async () => {
	const user = userEvent.setup();
	renderApp("/issues/FRM-6");
	await user.click(await screen.findByRole("combobox", { name: "Status" }));
	await user.click(await screen.findByRole("option", { name: "Done" }));
	expect(await screen.findByRole("combobox", { name: "Status" })).toHaveProperty(
		"textContent",
		"Done",
	);
});

it("keeps the New issue dialog open and says so when filing fails", async () => {
	vi.unstubAllGlobals();
	stubIssuesApi({ fail: true });
	const user = userEvent.setup();
	renderApp("/issues");
	await user.click(nth(await screen.findAllByRole("button", { name: "New issue" }), 0));
	const dialog = await screen.findByRole("dialog", { name: "New issue" });
	await user.type(within(dialog).getByRole("textbox", { name: "Title" }), "Printer is jammed");
	await user.click(within(dialog).getByRole("button", { name: "Create issue" }));
	expect(await within(dialog).findByRole("alert")).toBeTruthy();
	expect(within(dialog).getByRole("textbox", { name: "Title" })).toHaveProperty(
		"value",
		"Printer is jammed",
	);
});

it("shows a loading state while the issues arrive, then the list", async () => {
	vi.unstubAllGlobals();
	const { promise, resolve } = Promise.withResolvers<Response>();
	vi.stubGlobal(
		"fetch",
		vi.fn(() => promise),
	);
	renderApp("/issues", { issues: false });
	expect(await screen.findByRole("heading", { level: 1, name: "Issues" })).toBeTruthy();
	expect(screen.queryByText("No issues yet")).toBeNull();
	resolve(jsonResponse({ issues: [] }));
	expect(await screen.findByText("No issues yet")).toBeTruthy();
});

it("says when the issues can't be loaded, and tries again", async () => {
	vi.unstubAllGlobals();
	const fetchMock = vi.fn(() =>
		Promise.resolve(jsonResponse({ error: "Something went wrong" }, 500)),
	);
	vi.stubGlobal("fetch", fetchMock);
	const user = userEvent.setup();
	renderApp("/issues", { issues: false });
	expect(await screen.findByText("Couldn’t load issues")).toBeTruthy();
	vi.unstubAllGlobals();
	stubIssuesApi();
	await user.click(screen.getByRole("button", { name: "Retry" }));
	expect(await screen.findByRole("region", { name: "Issues" })).toBeTruthy();
});

it("doesn't call a loading issue missing", async () => {
	vi.unstubAllGlobals();
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	renderApp("/issues/FRM-7", { issues: false });
	await screen.findByRole("link", { name: "All issues" });
	expect(screen.queryByRole("heading", { name: "Issue not found" })).toBeNull();
});

it("closes search on one Escape, even with text typed", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await user.click(await screen.findByRole("button", { name: "Search" }));
	const dialog = await screen.findByRole("dialog", { name: "Search" });
	await user.type(within(dialog).getByRole("combobox"), "coffee");
	await user.keyboard("{Escape}");
	await waitFor(() => expect(screen.queryByRole("dialog", { name: "Search" })).toBeNull());
});

it("shows a way back on an address that matches no screen", async () => {
	const user = userEvent.setup();
	renderApp("/nope");
	expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeTruthy();
	await user.click(screen.getByRole("link", { name: "Go to Issues" }));
	expect(await screen.findByRole("heading", { level: 1, name: "Issues" })).toBeTruthy();
});
