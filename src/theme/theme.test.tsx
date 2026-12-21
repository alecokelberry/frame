import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import {
	getPreference,
	resolveTheme,
	setPreference,
	themeColors,
	useTheme,
	useThemePreference,
	watchTheme,
} from "./theme";

// A system color scheme the test can flip.
const system = Object.assign(new EventTarget(), { matches: false });
function setSystemDark(dark: boolean) {
	system.matches = dark;
	system.dispatchEvent(new Event("change"));
}

const theme = () => document.documentElement.dataset.theme;
const recoloring = () => document.documentElement.dataset.recoloring;
let reducedMotion = false;

// jsdom has no view transitions, so this stands in for one that the test finishes by hand.
function stubViewTransitions() {
	const transition = { finish: () => {} };
	const finished = new Promise<void>((resolve) => {
		transition.finish = resolve;
	});
	const start = vi.fn((update: () => void) => {
		update();
		return { finished };
	});
	Object.defineProperty(document, "startViewTransition", { configurable: true, value: start });
	return { start, finish: () => transition.finish() };
}

function otherTabSaves(key: string, value: string) {
	localStorage.setItem(key, value);
	window.dispatchEvent(new StorageEvent("storage", { key }));
}

beforeEach(() => {
	localStorage.clear();
	system.matches = false;
	delete document.documentElement.dataset.theme;
	reducedMotion = false;
	const media = vi.fn((query: string) => {
		if (query === "(prefers-reduced-motion: reduce)") {
			return { matches: reducedMotion };
		}
		expect(query).toBe("(prefers-color-scheme: dark)");
		return system;
	});
	vi.stubGlobal("matchMedia", media);
});
afterEach(() => {
	Reflect.deleteProperty(document, "startViewTransition");
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("resolveTheme", () => {
	it.each([
		["system", false, "light"],
		["system", true, "dark"],
		["light", true, "light"],
		["dark", false, "dark"],
	] as const)("%s with a dark system %s is %s", (preference, systemDark, expected) => {
		expect(resolveTheme(preference, systemDark)).toBe(expected);
	});
});

describe("the saved preference", () => {
	it.each(["light", "dark"] as const)("remembers %s", (preference) => {
		setPreference(preference);
		expect(localStorage.getItem("frame-theme")).toBe(preference);
		expect(getPreference()).toBe(preference);
		expect(theme()).toBe(preference);
	});

	it("is system when nothing, or nonsense, is saved", () => {
		expect(getPreference()).toBe("system");
		localStorage.setItem("frame-theme", "purple");
		expect(getPreference()).toBe("system");
	});

	it("still applies to the page when storage is blocked", () => {
		for (const method of ["getItem", "setItem", "removeItem"] as const) {
			vi.spyOn(Storage.prototype, method).mockImplementation(() => {
				throw new Error("blocked");
			});
		}
		system.matches = true;
		expect(getPreference()).toBe("system");
		setPreference("light");
		expect(theme()).toBe("dark");
	});
});

describe("watchTheme", () => {
	it("applies the theme at once, with a matching browser chrome color", () => {
		const meta = Object.assign(document.createElement("meta"), { name: "theme-color" });
		document.head.append(meta);
		system.matches = true;
		const stop = watchTheme();
		expect(theme()).toBe("dark");
		expect(meta.getAttribute("content")).toBe(themeColors.dark);
		setSystemDark(false);
		expect(meta.getAttribute("content")).toBe(themeColors.light);
		stop();
		meta.remove();
	});

	it("follows the system and other tabs until it is stopped", () => {
		const stop = watchTheme();
		setSystemDark(true);
		expect(theme()).toBe("dark");
		otherTabSaves("frame-theme", "light");
		expect(theme()).toBe("light");

		stop();
		otherTabSaves("frame-theme", "dark");
		expect(theme()).toBe("light");
		localStorage.clear();
		setSystemDark(true);
		expect(theme()).toBe("light");
	});

	it("ignores other tabs' unrelated storage", () => {
		const stop = watchTheme();
		localStorage.setItem("frame-theme", "dark");
		otherTabSaves("something-else", "1");
		expect(theme()).toBe("light");
		stop();
	});
});

describe("useThemePreference", () => {
	it("re-renders with the new choice, and stops listening when unmounted", () => {
		const renders = vi.fn(useThemePreference);
		const { result, unmount } = renderHook(renders);
		expect(result.current).toBe("system");
		act(() => setPreference("dark"));
		expect(result.current).toBe("dark");
		unmount();
		const count = renders.mock.calls.length;
		act(() => setPreference("light"));
		expect(renders).toHaveBeenCalledTimes(count);
	});

	it("leaves no listener behind: after unmount, a change reads storage only once", () => {
		const { unmount } = renderHook(useThemePreference);
		unmount();
		const read = vi.spyOn(Storage.prototype, "getItem");
		act(() => setPreference("dark"));
		// applyTheme reads the saved choice once; a lingering listener would read it again.
		expect(read).toHaveBeenCalledTimes(1);
		read.mockRestore();
	});

	it("goes back to following the system when System is chosen", () => {
		act(() => setPreference("dark"));
		expect(localStorage.getItem("frame-theme")).toBe("dark");
		act(() => setPreference("system"));
		expect(localStorage.getItem("frame-theme")).toBeNull();
		expect(getPreference()).toBe("system");
	});
});

describe("useTheme", () => {
	it("is the theme in effect, and follows a change", () => {
		const { result } = renderHook(useTheme);
		act(() => setPreference("light"));
		expect(result.current).toBe("light");
		act(() => setPreference("dark"));
		expect(result.current).toBe("dark");
	});
});

describe("changing the theme with view transitions", () => {
	it("crossfades, marking the page until the fade ends", async () => {
		const transition = stubViewTransitions();
		setPreference("dark");
		expect(transition.start).toHaveBeenCalledTimes(1);
		expect(theme()).toBe("dark");
		expect(recoloring()).toBe("");
		transition.finish();
		await vi.waitFor(() => expect(recoloring()).toBeUndefined());
	});

	it("switches at once when motion is reduced", () => {
		const transition = stubViewTransitions();
		reducedMotion = true;
		setPreference("dark");
		expect(transition.start).not.toHaveBeenCalled();
		expect(theme()).toBe("dark");
		expect(recoloring()).toBeUndefined();
	});
});
