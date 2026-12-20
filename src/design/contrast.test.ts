import { describe, expect, it } from "vite-plus/test";

import { contrast, pairs, toHex } from "./contrast";
import { readTokens, splitMoreContrast } from "./tokens";
import css from "../index.css?raw";
import boot from "../theme/boot.js?raw";
import { themeColors } from "../theme/theme";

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
		const names = (theme: "light" | "dark") => [...readTokens(css, theme).keys()].sort();
		expect(names("dark")).toEqual(names("light"));
		const changed = (theme: "light" | "dark") =>
			[...readTokens(css, theme, "more")]
				.filter(([name, value]) => value !== readTokens(css, theme).get(name))
				.map(([name]) => name)
				.sort();
		expect(changed("dark")).toEqual(changed("light"));
		expect(changed("light").length).toBeGreaterThan(0);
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
