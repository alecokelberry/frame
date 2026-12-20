import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { ThemeMenu } from "@/components/theme-menu";
import { themeColors, watchTheme } from "@/theme/theme";

describe("ThemeMenu", () => {
	let stop: () => void;

	beforeEach(() => {
		localStorage.clear();
		document.querySelector('meta[name="theme-color"]')?.remove();
		document.head.append(Object.assign(document.createElement("meta"), { name: "theme-color" }));
		stop = watchTheme();
	});
	afterEach(() => stop());

	it("follows the system by default", () => {
		render(<ThemeMenu />);
		expect(screen.getByRole("button", { name: "Theme: System" })).toBeTruthy();
		expect(document.documentElement.dataset.theme).toBe("light");
	});

	it("saves a chosen theme and applies it to the page", async () => {
		const user = userEvent.setup();
		render(<ThemeMenu />);

		await user.click(screen.getByRole("button", { name: "Theme: System" }));
		await user.click(await screen.findByRole("menuitemradio", { name: "Dark" }));

		expect(document.documentElement.dataset.theme).toBe("dark");
		expect(localStorage.getItem("frame-theme")).toBe("dark");
		expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
			themeColors.dark,
		);
		expect(screen.getByRole("button", { name: "Theme: Dark" })).toBeTruthy();

		await user.click(screen.getByRole("menuitemradio", { name: "System" }));
		expect(localStorage.getItem("frame-theme")).toBeNull();
		expect(document.documentElement.dataset.theme).toBe("light");
	});

	it("picks up a theme chosen in another tab", () => {
		render(<ThemeMenu />);
		act(() => {
			localStorage.setItem("frame-theme", "dark");
			window.dispatchEvent(new StorageEvent("storage", { key: "frame-theme" }));
		});
		expect(document.documentElement.dataset.theme).toBe("dark");
		expect(screen.getByRole("button", { name: "Theme: Dark" })).toBeTruthy();
	});
});
