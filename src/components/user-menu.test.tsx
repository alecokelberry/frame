import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderApp } from "@/test/render";

function stubMe(response: () => Promise<Response>) {
	vi.stubGlobal(
		"fetch",
		vi.fn((input: RequestInfo | URL) =>
			String(input).includes("/api/me") ? response() : new Promise<Response>(() => {}),
		),
	);
}

afterEach(() => vi.unstubAllGlobals());

it("shows the signed-in user and a sign-out link that ends the Access session", async () => {
	const user = userEvent.setup();
	stubMe(() => Promise.resolve(jsonResponse({ email: "ada.lovelace@example.com" })));
	renderApp("/");
	const account = await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ });
	expect(account.textContent).toContain("AL");
	await user.click(account);
	const signOut = await screen.findByRole("menuitem", { name: "Sign out" });
	expect(signOut.getAttribute("href")).toBe("/cdn-cgi/access/logout");
});

it("says so when no one is signed in", async () => {
	stubMe(() => Promise.resolve(jsonResponse({ error: "Sign in required" }, 401)));
	renderApp("/");
	expect(await screen.findByText("Not signed in")).toBeTruthy();
});

it("offers Settings in the account menu", async () => {
	const user = userEvent.setup();
	stubMe(() => Promise.resolve(jsonResponse({ email: "ada.lovelace@example.com" })));
	renderApp("/");
	await user.click(await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ }));
	const settings = await screen.findByRole("menuitem", { name: "Settings" });
	expect(settings.getAttribute("href")).toBe("/settings");
});
