// Runs inline in <head> before first paint (injected by vite.config.ts), so the page never
// flashes the wrong theme. src/theme/theme.ts takes over once the app loads.
(() => {
	let pref = null;
	try {
		pref = localStorage.getItem("frame-theme");
	} catch {
		// Storage blocked: follow the system.
	}
	const dark =
		pref === "dark" || (pref !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
	document.documentElement.dataset.theme = dark ? "dark" : "light";
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", dark ? "#1c1a19" : "#fcfaf6");
})();
