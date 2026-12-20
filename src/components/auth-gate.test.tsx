import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderApp } from "@/test/render";

const ada = { id: "u1", email: "ada@example.com", name: "Ada" };
const refused = () => jsonResponse({ error: "Sign in required" }, 401);

afterEach(() => vi.unstubAllGlobals());

it("shows the sign-in screen, not the app, to someone who isn't signed in", async () => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => Promise.resolve(refused())),
	);
	renderApp("/", { ask: true });
	expect(await screen.findByRole("heading", { level: 1, name: "Sign in to Frame" })).toBeTruthy();
	expect(screen.getByRole("button", { name: "Sign in with a passkey" })).toBeTruthy();
	expect(screen.queryByRole("navigation")).toBeNull();
});

it("holds the app back until it knows who is signed in", async () => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	renderApp("/", { ask: true });
	expect(await screen.findByLabelText("Loading")).toBeTruthy();
	expect(screen.queryByRole("heading", { name: "Sign in to Frame" })).toBeNull();
});

it("offers a retry when Frame can't be reached, instead of a sign-in screen", async () => {
	const user = userEvent.setup();
	let up = false;
	vi.stubGlobal(
		"fetch",
		vi.fn(() => Promise.resolve(up ? jsonResponse(ada) : jsonResponse({ error: "boom" }, 500))),
	);
	renderApp("/", { ask: true });
	expect(await screen.findByRole("heading", { name: "Couldn’t reach Frame" })).toBeTruthy();
	up = true;
	await user.click(screen.getByRole("button", { name: "Try again" }));
	await waitFor(() =>
		expect(screen.queryByRole("heading", { name: "Couldn’t reach Frame" })).toBeNull(),
	);
});
