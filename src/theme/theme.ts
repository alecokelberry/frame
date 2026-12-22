// Frame's theme: System, Light or Dark, saved in localStorage and applied as data-theme on <html>.
// boot.js applies the saved choice before paint; this module keeps it in sync with the system
// setting and other tabs, and gives React the current choice.
import { useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type Theme = "light" | "dark";

const storageKey = "frame-theme";
const darkQuery = "(prefers-color-scheme: dark)";

// The browser chrome color for each theme's --background (checked in theme.test.ts).
export const themeColors: Record<Theme, string> = { light: "#fcfaf6", dark: "#1c1a19" };

const listeners = new Set<() => void>();

export function getPreference(): ThemePreference {
	try {
		const saved = localStorage.getItem(storageKey);
		return saved === "light" || saved === "dark" ? saved : "system";
	} catch {
		return "system";
	}
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): Theme {
	if (preference === "system") {
		return systemDark ? "dark" : "light";
	}
	return preference;
}

function applyTheme() {
	const theme = resolveTheme(getPreference(), matchMedia(darkQuery).matches);
	document.documentElement.dataset.theme = theme;
	document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColors[theme]);
	for (const listener of listeners) {
		listener();
	}
}

export function setPreference(preference: ThemePreference) {
	try {
		if (preference === "system") {
			localStorage.removeItem(storageKey);
		} else {
			localStorage.setItem(storageKey, preference);
		}
	} catch {
		// Storage can be blocked (private mode); the choice still applies to this page.
	}
	// A choice made here crossfades; browsers without view transitions switch at once.
	if (
		"startViewTransition" in document &&
		!matchMedia("(prefers-reduced-motion: reduce)").matches
	) {
		const root = document.documentElement;
		root.dataset.recoloring = "";
		void document
			.startViewTransition(applyTheme)
			.finished.finally(() => delete root.dataset.recoloring);
	} else {
		applyTheme();
	}
}

export function watchTheme(): () => void {
	const media = matchMedia(darkQuery);
	const onStorage = (event: StorageEvent) => {
		if (event.key === storageKey) {
			applyTheme();
		}
	};
	media.addEventListener("change", applyTheme);
	window.addEventListener("storage", onStorage);
	applyTheme();
	return () => {
		media.removeEventListener("change", applyTheme);
		window.removeEventListener("storage", onStorage);
	};
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useThemePreference(): ThemePreference {
	return useSyncExternalStore(subscribe, getPreference);
}

// The theme in effect (System resolved), read from <html> so it matches what is painted.
export function useTheme(): Theme {
	return useSyncExternalStore(subscribe, () =>
		document.documentElement.dataset.theme === "dark" ? "dark" : "light",
	);
}
