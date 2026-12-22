// A deploy replaces the hashed files, so a tab opened before it can ask for one that is gone.
// Vite reports every failed import as `vite:preloadError`; a reload gets the new build.
const lost = new WeakSet();

addEventListener("vite:preloadError", (event) => lost.add(event.payload));

export function isLostFile(error: unknown): boolean {
	return typeof error === "object" && error !== null && lost.has(error);
}

const key = "frame-reloaded-at";

// Once a minute at most, so a file that is really broken can't reload the page forever.
export function reloadOnce(): void {
	// Offline, a reload would swap the working app for the browser's error page.
	if (!navigator.onLine) {
		return;
	}
	try {
		if (Date.now() - Number(sessionStorage.getItem(key)) < 60_000) {
			return;
		}
		sessionStorage.setItem(key, String(Date.now()));
	} catch {
		// Storage blocked: the person can still reload by hand.
		return;
	}
	location.reload();
}
