import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderApp } from "@/test/render";
import { z } from "zod";

const desktopMatchMedia = window.matchMedia;

// The test setup is desktop-wide; a phone is a viewport the max-width query matches.
function usePhone() {
	window.matchMedia = (query: string) =>
		Object.assign(new EventTarget(), {
			matches: query.includes("max-width"),
			media: query,
			onchange: null,
			addListener() {},
			removeListener() {},
		});
}

beforeEach(() => {
	localStorage.clear();
	vi.stubGlobal(
		"fetch",
		vi.fn((input: RequestInfo | URL) =>
			String(input).includes("/api/me")
				? Promise.resolve(
						jsonResponse({ id: "u1", email: "ada.lovelace@example.com", name: "Ada Lovelace" }),
					)
				: new Promise<Response>(() => {}),
		),
	);
});
afterEach(() => {
	vi.unstubAllGlobals();
	window.matchMedia = desktopMatchMedia;
});

it("opens on Account from /settings on desktop, with the section list beside it", async () => {
	renderApp("/settings");
	expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
	const nav = screen.getByRole("navigation", { name: "Settings sections" });
	await waitFor(() =>
		expect(within(nav).getByRole("link", { name: "Account" }).getAttribute("aria-current")).toBe(
			"page",
		),
	);
	expect(nav.querySelectorAll("a")).toHaveLength(3);
	expect(screen.getByRole("heading", { level: 2, name: "Profile" })).toBeTruthy();
});

it("shows only the list at /settings on a phone, and each section as a page with a back arrow", async () => {
	usePhone();
	const user = userEvent.setup();
	renderApp("/settings");
	expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
	await user.click(await screen.findByRole("link", { name: "Appearance" }));
	expect(await screen.findByRole("heading", { level: 1, name: "Appearance" })).toBeTruthy();
	expect(screen.queryByRole("navigation", { name: "Settings sections" })).toBeNull();
	await user.click(screen.getByRole("link", { name: "Back to Settings" }));
	expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
});

it("changes the color mode and keeps the choice", async () => {
	const user = userEvent.setup();
	renderApp("/settings/appearance");
	const dark = await screen.findByRole("radio", { name: "Dark" });
	await user.click(dark);
	await waitFor(() => expect(dark.getAttribute("aria-checked")).toBe("true"));
	expect(localStorage.getItem("frame-theme")).toBe("dark");
	expect(document.documentElement.dataset.theme).toBe("dark");
});

it("shows the email and a log-out link on Account", async () => {
	renderApp("/settings/account", { ask: true });
	const profile = await screen.findByRole("region", { name: "Profile" });
	expect(await within(profile).findByText("ada.lovelace@example.com")).toBeTruthy();
	const session = screen.getByRole("region", { name: "Where you’re logged in" });
	expect(within(session).getByRole("button", { name: "Log out" })).toBeTruthy();
});

it("moves between sections with the section list", async () => {
	const user = userEvent.setup();
	renderApp("/settings/account", { ask: true });
	await user.click(await screen.findByRole("link", { name: "Appearance" }));
	expect(await screen.findByRole("heading", { level: 2, name: "Theme" })).toBeTruthy();
});

it("Connect shows the MCP server address and copies it", async () => {
	const user = userEvent.setup();
	const writeText = vi.fn(() => Promise.resolve());
	Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
	renderApp("/settings/connect");
	const url = `${window.location.origin}/mcp`;
	expect(await screen.findByText(url)).toBeTruthy();
	expect(screen.getByText("list_projects")).toBeTruthy();
	await user.click(screen.getByRole("button", { name: "Copy" }));
	expect(writeText).toHaveBeenCalledWith(url);
	expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
});

it("Connect says so when the address can't be copied", async () => {
	const user = userEvent.setup();
	Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
	renderApp("/settings/connect");
	await user.click(await screen.findByRole("button", { name: "Copy" }));
	expect((await screen.findByRole("status")).textContent).toContain("Couldn’t copy");
	expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
});

it("saves a new full name, then asks /api/me again", async () => {
	const user = userEvent.setup();
	let name = "Ada Lovelace";
	const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
		const url = String(input);
		if (url.includes("/api/auth/update-user")) {
			name = z.object({ name: z.string() }).parse(JSON.parse(String(init?.body))).name;
			return Promise.resolve(jsonResponse({ status: true }));
		}
		if (url.includes("/api/me")) {
			return Promise.resolve(jsonResponse({ id: "u1", email: "ada.lovelace@example.com", name }));
		}
		return new Promise<Response>(() => {});
	});
	vi.stubGlobal("fetch", fetchMock);
	renderApp("/settings/account", { ask: true });
	const field = await screen.findByRole("textbox", { name: "Full name" });
	expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
	await user.clear(field);
	await user.type(field, "  Ada King ");
	await user.click(screen.getByRole("button", { name: "Save" }));
	expect(await screen.findByText("Saved")).toBeTruthy();
	expect(name).toBe("Ada King");
	expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Full name" }).value).toBe(
		"Ada King",
	);
});

it("won't save an empty name", async () => {
	const user = userEvent.setup();
	renderApp("/settings/account", { ask: true });
	const field = await screen.findByRole("textbox", { name: "Full name" });
	await user.clear(field);
	expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
});
