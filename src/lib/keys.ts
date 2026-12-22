// Frame's one-key shortcuts. Settings can turn them off (WCAG 2.1.4 asks for that, since speech
// input can type a letter by accident). ui-sdk already keeps them out of text fields and dialogs.
import { useShortcut } from "@ui-sdk/react/shortcuts";
import type { UseShortcutOptions } from "@ui-sdk/react/shortcuts";
import { useSyncExternalStore } from "react";

export const singleKeys = [
	{ key: "c", does: "New issue" },
	{ key: "/", does: "Search the list" },
	{ key: "j", does: "Next issue in the list" },
	{ key: "k", does: "Previous issue in the list" },
	{ key: "e", does: "Edit the open issue" },
] as const;

export type SingleKey = (typeof singleKeys)[number]["key"];

const storageKey = "frame-single-keys";
const listeners = new Set<() => void>();

function areOn(): boolean {
	try {
		return localStorage.getItem(storageKey) !== "off";
	} catch {
		return true;
	}
}

export function setSingleKeys(on: boolean): void {
	try {
		localStorage.setItem(storageKey, on ? "on" : "off");
	} catch {
		// Storage can be blocked (private mode); the keys then stay on.
	}
	for (const listener of listeners) {
		listener();
	}
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useSingleKeys(): boolean {
	return useSyncExternalStore(subscribe, areOn);
}

export function useKey(
	key: SingleKey,
	handler: () => void,
	options?: Pick<UseShortcutOptions, "repeat">,
): void {
	useShortcut(key, handler, {
		...options,
		description: singleKeys.find((item) => item.key === key)?.does,
		when: areOn,
	});
}
