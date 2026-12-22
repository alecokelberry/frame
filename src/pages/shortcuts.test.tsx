import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { setSingleKeys } from "@/lib/keys";
import { jsonResponse, nth, renderApp } from "@/test/render";

beforeEach(() => {
	localStorage.clear();
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
});

afterEach(() => vi.unstubAllGlobals());

const rows = () =>
	within(screen.getByRole("region", { name: "Issues" })).getAllByRole<HTMLAnchorElement>("link");

it("moves through the rows with j, k and the arrows, and searches with /", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	await screen.findByRole("region", { name: "Issues" });

	await user.keyboard("j");
	expect(document.activeElement).toBe(nth(rows(), 0));
	await user.keyboard("j");
	expect(document.activeElement).toBe(nth(rows(), 1));
	await user.keyboard("k{ArrowDown}{ArrowDown}{ArrowUp}");
	expect(document.activeElement).toBe(nth(rows(), 1));

	await user.keyboard("/");
	const box = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search issues" });
	expect(document.activeElement).toBe(box);
	// In a field the letters are text.
	await user.keyboard("cjk");
	expect(box.value).toBe("cjk");
	expect(screen.queryByRole("dialog")).toBeNull();
});

it("starts a new issue with c and edits the open one with e", async () => {
	const user = userEvent.setup();
	const first = renderApp("/issues");
	await screen.findByRole("region", { name: "Issues" });
	await user.keyboard("c");
	expect(await screen.findByRole("dialog", { name: "New issue" })).toBeTruthy();
	first.unmount();

	renderApp("/issues/FRM-1");
	await screen.findByRole("heading", { level: 1 });
	await user.keyboard("e");
	expect(await screen.findByRole("form", { name: "Edit issue" })).toBeTruthy();
});

it("leaves the keys alone once they are turned off in Settings", async () => {
	const user = userEvent.setup();
	const settings = renderApp("/settings/appearance");
	const toggle = await screen.findByRole("switch", { name: "One-key shortcuts" });
	await user.click(toggle);
	expect(toggle.getAttribute("aria-checked")).toBe("false");
	settings.unmount();

	renderApp("/issues");
	await screen.findByRole("region", { name: "Issues" });
	await user.keyboard("cj");
	expect(screen.queryByRole("dialog")).toBeNull();
	expect(rows()).not.toContain(document.activeElement);
	setSingleKeys(true);
});

it("says what a row's menu did, and undoes it", async () => {
	const user = userEvent.setup();
	const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
		Promise.resolve(jsonResponse({ issue: {} })),
	);
	vi.stubGlobal("fetch", fetchMock);
	renderApp("/issues");
	await screen.findByRole("region", { name: "Issues" });

	await user.click(screen.getByRole("button", { name: "Actions for Order more monitor arms" }));
	await user.click(await screen.findByRole("menuitem", { name: "Mark as done" }));
	expect(await screen.findByText(/marked done$/)).toBeTruthy();
	await user.click(screen.getByRole("button", { name: "Undo" }));
	await vi.waitFor(() => {
		const sent = fetchMock.mock.calls
			.filter(([, init]) => init?.method === "PATCH")
			.map(([, init]) => String(init?.body));
		expect(sent).toEqual(['{"status":"done"}', '{"status":"open"}']);
	});
});
