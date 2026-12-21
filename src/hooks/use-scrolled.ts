// True once the page has scrolled past `offset` pixels.
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
	window.addEventListener("scroll", onChange, { passive: true });
	return () => window.removeEventListener("scroll", onChange);
};

export function useScrolled(offset: number) {
	return useSyncExternalStore(subscribe, () => window.scrollY > offset);
}
