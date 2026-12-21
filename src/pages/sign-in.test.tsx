import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { SignInPage } from "@/pages/sign-in";
import { jsonResponse, renderWithQuery } from "@/test/render";

afterEach(() => vi.unstubAllGlobals());

// Answers the status question, and hands every other request to `claim`.
function stubApi(open: boolean, claim = () => jsonResponse({})) {
	const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) =>
		Promise.resolve(String(input) === "/api/auth/setup/status" ? jsonResponse({ open }) : claim()),
	);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

it("offers setup only while it can still be done", async () => {
	const fetchMock = stubApi(false);
	renderWithQuery(<SignInPage />);
	await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
	// Long enough for the answer to reach the screen.
	await new Promise<void>((resolve) => {
		setTimeout(resolve, 50);
	});
	expect(screen.queryByRole("button", { name: "First time here? Set up" })).toBeNull();
});

it("swaps to the setup form and back", async () => {
	const user = userEvent.setup();
	stubApi(true);
	renderWithQuery(<SignInPage />);
	await user.click(await screen.findByRole("button", { name: "First time here? Set up" }));
	expect(screen.getByRole("heading", { level: 1, name: "Set up Frame" })).toBeTruthy();
	for (const label of ["Name", "Email", "Setup code"]) {
		expect(screen.getByLabelText(label)).toBeTruthy();
	}
	await user.click(screen.getByRole("button", { name: "Back to sign in" }));
	expect(screen.getByRole("heading", { level: 1, name: "Sign in to Frame" })).toBeTruthy();
});

it("sends the setup code, name and email, and says why when the code is wrong", async () => {
	const user = userEvent.setup();
	const fetchMock = stubApi(true, () =>
		jsonResponse({ code: "INVALID_SETUP_CODE", message: "That setup code isn't right" }, 403),
	);
	renderWithQuery(<SignInPage />);
	await user.click(await screen.findByRole("button", { name: "First time here? Set up" }));
	await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
	await user.type(screen.getByLabelText("Email"), "ada@example.com");
	await user.type(screen.getByLabelText("Setup code"), "nope");
	await user.click(screen.getByRole("button", { name: "Make account and add a passkey" }));
	expect((await screen.findByRole("alert")).textContent).toBe("That setup code isn't right");
	const [url, init] = fetchMock.mock.calls.at(-1) ?? ["", undefined];
	expect(String(url)).toBe("/api/auth/setup/claim");
	expect(JSON.parse(String(init?.body))).toEqual({
		name: "Ada Lovelace",
		email: "ada@example.com",
		code: "nope",
	});
});
