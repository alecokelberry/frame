import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { ThemeToggle } from "@/components/theme-toggle";
import { themeColors, watchTheme } from "@/theme/theme";

describe("ThemeToggle", () => {
	let stop: () => void;

	beforeEach(() => {
		localStorage.clear();
		document.querySelector('meta[name="theme-color"]')?.remove();
		document.head.append(Object.assign(document.createElement("meta"), { name: "theme-color" }));
		stop = watchTheme();
	});
	afterEach(() => stop());

	it("starts from the theme in effect", () => {
		render(<ThemeToggle />);
		expect(screen.getByRole("button", { name: "Dark theme", pressed: false })).toBeTruthy();
		expect(document.documentElement.dataset.theme).toBe("light");
	});

	it("switches between dark and light in one tap and saves the choice", async () => {
		const user = userEvent.setup();
		render(<ThemeToggle />);

		await user.click(screen.getByRole("button", { name: "Dark theme" }));
		expect(document.documentElement.dataset.theme).toBe("dark");
		expect(localStorage.getItem("frame-theme")).toBe("dark");
		expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
			themeColors.dark,
		);
		expect(screen.getByRole("button", { name: "Dark theme", pressed: true })).toBeTruthy();

		await user.click(screen.getByRole("button", { name: "Dark theme" }));
		expect(document.documentElement.dataset.theme).toBe("light");
		expect(localStorage.getItem("frame-theme")).toBe("light");
	});

	it("follows a theme chosen in another tab or in Settings", () => {
		render(<ThemeToggle />);
		act(() => {
			localStorage.setItem("frame-theme", "dark");
			window.dispatchEvent(new StorageEvent("storage", { key: "frame-theme" }));
		});
		expect(screen.getByRole("button", { name: "Dark theme", pressed: true })).toBeTruthy();
	});
});
