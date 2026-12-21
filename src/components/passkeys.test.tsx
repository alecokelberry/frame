import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { z } from "zod";

import { jsonResponse, renderApp } from "@/test/render";

type Stored = { id: string; name: string | null; createdAt: string };
let stored: Array<Stored> = [];
let deleted: Array<string> = [];

beforeEach(() => {
	localStorage.clear();
	deleted = [];
	vi.stubGlobal(
		"fetch",
		vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
			const url = String(input);
			if (url.includes("/api/auth/passkey/list-user-passkeys")) {
				return Promise.resolve(jsonResponse(stored));
			}
			if (url.includes("/api/auth/passkey/delete-passkey")) {
				const { id } = z.object({ id: z.string() }).parse(JSON.parse(String(init?.body)));
				deleted.push(id);
				stored = stored.filter((passkey) => passkey.id !== id);
				return Promise.resolve(jsonResponse({ status: true }));
			}
			if (url.includes("/api/me")) {
				return Promise.resolve(
					jsonResponse({ id: "u1", email: "ada.lovelace@example.com", name: "Ada Lovelace" }),
				);
			}
			return new Promise<Response>(() => {});
		}),
	);
});
afterEach(() => {
	vi.unstubAllGlobals();
});

it("lists the passkeys and won't remove the only one", async () => {
	stored = [{ id: "k1", name: "Laptop", createdAt: "2026-12-01T12:00:00.000Z" }];
	renderApp("/settings/account", { ask: true });
	const region = await screen.findByRole("region", { name: "Passkeys" });
	expect(await within(region).findByText("Laptop")).toBeTruthy();
	expect(within(region).getByText(/Added Dec 1, 2026/)).toBeTruthy();
	expect(
		within(region).getByRole<HTMLButtonElement>("button", { name: "Remove Laptop" }).disabled,
	).toBe(true);
	expect(
		within(region).getByText(/Add another passkey to be able to remove this one/),
	).toBeTruthy();
});

it("removes one passkey after asking, and shows the rest", async () => {
	const user = userEvent.setup();
	stored = [
		{ id: "k1", name: "Laptop", createdAt: "2026-12-01T12:00:00.000Z" },
		{ id: "k2", name: null, createdAt: "2026-12-02T12:00:00.000Z" },
	];
	renderApp("/settings/account", { ask: true });
	const region = await screen.findByRole("region", { name: "Passkeys" });
	await user.click(await within(region).findByRole("button", { name: "Remove Laptop" }));
	const dialog = await screen.findByRole("alertdialog");
	expect(deleted).toEqual([]);
	await user.click(within(dialog).getByRole("button", { name: "Remove" }));
	await waitFor(() => expect(deleted).toEqual(["k1"]));
	expect(await within(region).findByText("Passkey removed.")).toBeTruthy();
	await waitFor(() => expect(within(region).queryByText("Laptop")).toBeNull());
	expect(within(region).getByText("Passkey 1")).toBeTruthy();
});
