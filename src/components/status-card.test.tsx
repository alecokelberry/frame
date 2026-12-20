import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { jsonResponse, renderWithQuery } from "@/test/render";

import { StatusCard } from "./status-card";

afterEach(() => {
	vi.unstubAllGlobals();
});

it("shows a loading state while the API answers", () => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
	renderWithQuery(<StatusCard />);
	expect(screen.getByRole("region", { name: "API" }).getAttribute("aria-busy")).toBe("true");
	expect(within(screen.getByRole("status")).getByText("Checking the API…")).toBeTruthy();
});

it("shows the API's message once it answers", async () => {
	const fetch = vi.fn(async (_input: RequestInfo | URL) =>
		jsonResponse({ message: "Hello from Frame", servedAt: "2026-12-20T19:30:00.000Z" }),
	);
	vi.stubGlobal("fetch", fetch);
	renderWithQuery(<StatusCard />);
	expect(await screen.findByText("Hello from Frame")).toBeTruthy();
	expect(screen.getByRole("region", { name: "API" }).getAttribute("aria-busy")).toBe("false");
	expect(
		screen
			.getByText(/Answered at/)
			.querySelector("time")
			?.getAttribute("dateTime"),
	).toBe("2026-12-20T19:30:00.000Z");
	expect(String(fetch.mock.calls[0]?.[0])).toMatch(/\/api\/status$/);
});

it("shows an error with Retry, and Retry loads the message", async () => {
	const user = userEvent.setup();
	const fetch = vi
		.fn()
		.mockResolvedValueOnce(jsonResponse({ error: "Not found" }, 500))
		.mockResolvedValueOnce(
			jsonResponse({ message: "Hello from Frame", servedAt: "2026-12-20T19:30:00.000Z" }),
		);
	vi.stubGlobal("fetch", fetch);
	renderWithQuery(<StatusCard />);

	expect(await screen.findByText("Couldn’t reach the API")).toBeTruthy();
	await user.click(screen.getByRole("button", { name: "Retry" }));
	expect(await screen.findByText("Hello from Frame")).toBeTruthy();
	expect(screen.queryByText("Couldn’t reach the API")).toBeNull();
	expect(fetch).toHaveBeenCalledTimes(2);
});
