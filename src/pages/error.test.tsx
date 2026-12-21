import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { ErrorScreen } from "@/pages/error";

const reload = vi.fn();

beforeEach(() => {
	sessionStorage.clear();
	reload.mockClear();
	vi.stubGlobal("location", { reload });
});

afterEach(() => vi.unstubAllGlobals());

function lostFile() {
	const error = new TypeError("'text/html' is not a valid JavaScript MIME type.");
	dispatchEvent(Object.assign(new Event("vite:preloadError"), { payload: error }));
	return error;
}

it("says what happened and reloads when asked, and only then", async () => {
	render(<ErrorScreen error={new Error("boom")} />);
	expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeTruthy();
	expect(reload).not.toHaveBeenCalled();
	await userEvent.setup().click(screen.getByRole("button", { name: "Reload" }));
	expect(reload).toHaveBeenCalledOnce();
});

it("reloads by itself when a file from before a deploy is gone, but not again and again", () => {
	render(<ErrorScreen error={lostFile()} />);
	render(<ErrorScreen error={lostFile()} />);
	expect(reload).toHaveBeenCalledOnce();
});

it("stays put when the file failed because the network is down", () => {
	vi.stubGlobal("navigator", { onLine: false });
	render(<ErrorScreen error={lostFile()} />);
	expect(reload).not.toHaveBeenCalled();
});
