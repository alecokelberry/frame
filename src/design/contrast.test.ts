import { describe, expect, it } from "vite-plus/test";

import { contrast, pairs, toHex } from "./contrast";
import { readTokens, splitMoreContrast } from "./tokens";
import type { Theme } from "./tokens";
import css from "../index.css?raw";
import boot from "../theme/boot.js?raw";
import { themeColors } from "../theme/theme";

const tokenNames = (theme: Theme) => [...readTokens(css, theme).keys()].sort();

function changedByMore(theme: Theme) {
	const normal = readTokens(css, theme);
	return [...readTokens(css, theme, "more")]
		.flatMap(([name, value]) => (value === normal.get(name) ? [] : [name]))
		.sort();
}

describe("contrast math", () => {
	it("matches WCAG's black-on-white maximum", () => {
		expect(contrast("oklch(0 0 0)", "oklch(1 0 0)")).toBeCloseTo(21, 1);
		expect(contrast("oklch(0.5 0 0)", "oklch(0.5 0 0)")).toBe(1);
	});

	it("converts to the same hex a browser does", () => {
		expect(toHex("oklch(1 0 0)")).toBe("#ffffff");
		expect(toHex("oklch(0.6279 0.2577 29.23)")).toBe("#ff0000");
	});
});

describe("reading tokens", () => {
	it("keeps the higher-contrast overrides apart from the base tokens", () => {
		const { base, more } = splitMoreContrast(css);
		expect(base).not.toContain("prefers-contrast");
		expect(more).toContain("--muted-foreground");
		expect(readTokens(css, "light").get("muted-foreground")).not.toBe(
			readTokens(css, "light", "more").get("muted-foreground"),
		);
	});

	it("defines the same tokens in both themes, and in the higher-contrast overrides", () => {
		expect(tokenNames("dark")).toEqual(tokenNames("light"));
		expect(changedByMore("dark")).toEqual(changedByMore("light"));
		expect(changedByMore("light").length).toBeGreaterThan(0);
	});
});

describe.each(["light", "dark"] as const)("%s theme", (theme) => {
	it("sets the browser chrome to the page background", () => {
		const hex = toHex(readTokens(css, theme).get("background") ?? "");
		expect(themeColors[theme]).toBe(hex);
		expect(boot).toContain(hex);
	});

	describe.each(["normal", "more"] as const)("with %s contrast", (mode) => {
		const tokens = readTokens(css, theme, mode);

		it.each(pairs.map((p) => [`${p.fg} on ${p.bg}`, p] as const))("%s passes AA", (_name, p) => {
			const fg = tokens.get(p.fg);
			const bg = tokens.get(p.bg);
			expect(fg, `--${p.fg} is defined`).toMatch(/^oklch/);
			expect(bg, `--${p.bg} is defined`).toMatch(/^oklch/);
			expect(contrast(fg ?? "", bg ?? "")).toBeGreaterThanOrEqual(p.min);
		});
	});
});
