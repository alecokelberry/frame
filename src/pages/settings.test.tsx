import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderApp } from "@/test/render";

beforeEach(() => {
	localStorage.clear();
	vi.stubGlobal(
		"fetch",
		vi.fn((input: RequestInfo | URL) =>
			String(input).includes("/api/me")
				? Promise.resolve(jsonResponse({ email: "ada.lovelace@example.com" }))
				: new Promise<Response>(() => {}),
		),
	);
});
afterEach(() => vi.unstubAllGlobals());

it("opens on General from /settings", async () => {
	renderApp("/settings");
	expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
	const nav = screen.getByRole("navigation", { name: "Settings sections" });
	expect((await screen.findByRole("link", { name: "General" })).getAttribute("aria-current")).toBe(
		"page",
	);
	expect(nav.querySelectorAll("a")).toHaveLength(2);
	expect(screen.getByRole("heading", { level: 2, name: "Appearance" })).toBeTruthy();
});

it("changes the color mode and keeps the choice", async () => {
	const user = userEvent.setup();
	renderApp("/settings/general");
	const dark = await screen.findByRole("radio", { name: "Dark" });
	await user.click(dark);
	await waitFor(() => expect(dark.getAttribute("aria-checked")).toBe("true"));
	expect(localStorage.getItem("frame-theme")).toBe("dark");
	expect(document.documentElement.dataset.theme).toBe("dark");
});

it("shows the email and a sign-out link on Account", async () => {
	renderApp("/settings/account");
	const account = await screen.findByRole("region", { name: "Account" });
	expect(await within(account).findByText("ada.lovelace@example.com")).toBeTruthy();
	const signOut = within(account).getByRole("link", { name: "Sign out" });
	expect(signOut.getAttribute("href")).toBe("/cdn-cgi/access/logout");
});

it("moves between sections with the section list", async () => {
	const user = userEvent.setup();
	renderApp("/settings/general");
	await user.click(await screen.findByRole("link", { name: "Account" }));
	expect(await screen.findByRole("heading", { level: 2, name: "Account" })).toBeTruthy();
});
