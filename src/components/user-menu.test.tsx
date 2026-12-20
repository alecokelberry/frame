import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderApp } from "@/test/render";

const ada = { id: "u1", email: "ada.lovelace@example.com", name: "Ada Lovelace" };

// /api/me answers with `me`; every other request never finishes.
function stubApi(me: () => Promise<Response>) {
	vi.stubGlobal(
		"fetch",
		vi.fn((input: RequestInfo | URL) =>
			String(input).includes("/api/me") ? me() : new Promise<Response>(() => {}),
		),
	);
}

afterEach(() => vi.unstubAllGlobals());

it("shows the signed-in user", async () => {
	stubApi(() => Promise.resolve(jsonResponse(ada)));
	renderApp("/", { ask: true });
	const account = await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ });
	expect(account.textContent).toContain("AL");
});

it("logs out through Better Auth, then shows the sign-in screen", async () => {
	const user = userEvent.setup();
	let signedIn = true;
	const fetchMock = vi.fn((input: RequestInfo | URL) => {
		const url = String(input);
		if (url.includes("/api/auth/sign-out")) {
			signedIn = false;
			return Promise.resolve(jsonResponse({ success: true }));
		}
		if (url.includes("/api/me")) {
			return Promise.resolve(
				signedIn ? jsonResponse(ada) : jsonResponse({ error: "Sign in required" }, 401),
			);
		}
		return new Promise<Response>(() => {});
	});
	vi.stubGlobal("fetch", fetchMock);
	renderApp("/", { ask: true });
	await user.click(await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ }));
	await user.click(await screen.findByRole("menuitem", { name: "Log out" }));
	expect(await screen.findByRole("heading", { name: "Sign in to Frame" })).toBeTruthy();
	expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/auth/sign-out"))).toBe(
		true,
	);
});

it("offers Settings in the account menu", async () => {
	const user = userEvent.setup();
	stubApi(() => Promise.resolve(jsonResponse(ada)));
	renderApp("/", { ask: true });
	await user.click(await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ }));
	const settings = await screen.findByRole("menuitem", { name: "Settings" });
	expect(settings.getAttribute("href")).toBe("/settings");
});

it("is a bottom sheet on a phone, with Settings and Log out", async () => {
	const desktop = window.matchMedia;
	window.matchMedia = (query: string) =>
		Object.assign(new EventTarget(), {
			matches: query.includes("max-width"),
			media: query,
			onchange: null,
			addListener() {},
			removeListener() {},
		});
	try {
		const user = userEvent.setup();
		stubApi(() => Promise.resolve(jsonResponse(ada)));
		renderApp("/", { ask: true });
		await user.click(await screen.findByRole("button", { name: "Toggle Sidebar" }));
		await user.click(await screen.findByRole("button", { name: /^ada\.lovelace@example\.com/ }));
		expect((await screen.findByRole("link", { name: "Settings" })).getAttribute("href")).toBe(
			"/settings",
		);
		expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
	} finally {
		window.matchMedia = desktop;
	}
});
