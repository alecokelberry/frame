import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { stubIssuesApi } from "@/test/issues";
import { nth, renderApp } from "@/test/render";

beforeEach(() => {
	stubIssuesApi();
	return () => vi.unstubAllGlobals();
});

it("edits an issue's title, description and priority in place", async () => {
	const user = userEvent.setup();
	const api = stubIssuesApi();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	const form = screen.getByRole("form", { name: "Edit issue" });
	expect(document.activeElement).toBe(within(form).getByRole("textbox", { name: "Title" }));

	await user.clear(within(form).getByRole("textbox", { name: "Title" }));
	await user.type(within(form).getByRole("textbox", { name: "Title" }), "  Order monitor risers ");
	await user.clear(within(form).getByRole("textbox", { name: "Description" }));
	await user.click(within(form).getByRole("combobox", { name: "Priority" }));
	await user.click(await screen.findByRole("option", { name: "High" }));
	await user.click(within(form).getByRole("button", { name: "Save" }));

	// The page shows the new text at once, and the form is gone.
	expect(
		await screen.findByRole("heading", { level: 1, name: "Order monitor risers" }),
	).toBeTruthy();
	expect(screen.queryByRole("form", { name: "Edit issue" })).toBeNull();
	expect(screen.getByText("High priority")).toBeTruthy();
	expect(screen.getByText("No description.")).toBeTruthy();
	expect(document.title).toBe("Order monitor risers · Frame");
	const saved = api.issues.find((issue) => issue.id === "FRM-4");
	expect(saved).toMatchObject({
		title: "Order monitor risers",
		description: "",
		priority: "high",
	});
});

it("only sends what the edit changed, and sends nothing when nothing changed", async () => {
	const user = userEvent.setup();
	const api = stubIssuesApi();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	await user.click(screen.getByRole("button", { name: "Save" }));
	expect(screen.queryByRole("form", { name: "Edit issue" })).toBeNull();
	expect(api.fetch).not.toHaveBeenCalled();

	await user.click(screen.getByRole("button", { name: "Edit" }));
	await user.type(screen.getByRole("textbox", { name: "Title" }), "!");
	await user.click(screen.getByRole("button", { name: "Save" }));
	await screen.findByRole("heading", { level: 1, name: "Order more monitor arms!" });
	const patches = api.fetch.mock.calls.filter(([, init]) => init?.method === "PATCH");
	expect(patches).toHaveLength(1);
	expect(JSON.parse(String(nth(patches, 0)[1]?.body))).toEqual({
		title: "Order more monitor arms!",
	});
});

it("cancels an edit with the Cancel button or Escape, keeping the old text", async () => {
	const user = userEvent.setup();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	await user.type(screen.getByRole("textbox", { name: "Title" }), " changed");
	await user.click(screen.getByRole("button", { name: "Cancel" }));
	expect(screen.getByRole("heading", { level: 1, name: "Order more monitor arms" })).toBeTruthy();
	await vi.waitFor(() =>
		expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit" })),
	);

	await user.click(screen.getByRole("button", { name: "Edit" }));
	await user.type(screen.getByRole("textbox", { name: "Title" }), " again{Escape}");
	expect(screen.getByRole("heading", { level: 1, name: "Order more monitor arms" })).toBeTruthy();
});

it("won't save an empty title", async () => {
	const user = userEvent.setup();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	await user.clear(screen.getByRole("textbox", { name: "Title" }));
	expect(screen.getByRole("button", { name: "Save" })).toHaveProperty("disabled", true);
});

it("puts the old text back, with a message, if the server refuses an edit", async () => {
	vi.unstubAllGlobals();
	stubIssuesApi({ fail: true });
	const user = userEvent.setup();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	await user.type(screen.getByRole("textbox", { name: "Title" }), "!");
	await user.click(screen.getByRole("button", { name: "Save" }));
	expect(await screen.findByText(/Couldn’t save that change/)).toBeTruthy();
	expect(screen.getByRole("heading", { level: 1, name: "Order more monitor arms" })).toBeTruthy();
});

it("never carries an edit in progress over to another issue", async () => {
	const user = userEvent.setup();
	renderApp("/issues/FRM-4");
	await user.click(await screen.findByRole("button", { name: "Edit" }));
	const recents = screen.getByRole("list", { name: "Recent issues" });
	await user.click(within(recents).getByRole("link", { name: /Meeting room display/ }));
	expect(
		await screen.findByRole("heading", { level: 1, name: "Meeting room display stays dark" }),
	).toBeTruthy();
	expect(screen.queryByRole("form", { name: "Edit issue" })).toBeNull();
});
