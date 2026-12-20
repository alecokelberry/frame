import { describe, expect, it } from "vitest";

import { contrast, pairs, toHex } from "./contrast";
import { readTokens } from "./tokens";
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

describe.each(["light", "dark"] as const)("%s theme", (theme) => {
	const tokens = readTokens(css, theme);

	it("sets the browser chrome to the page background", () => {
		const hex = toHex(tokens.get("background") ?? "");
		expect(themeColors[theme]).toBe(hex);
		expect(boot).toContain(hex);
	});

	it.each(pairs.map((p) => [`${p.fg} on ${p.bg}`, p] as const))("%s passes AA", (_name, p) => {
		const fg = tokens.get(p.fg);
		const bg = tokens.get(p.bg);
		expect(fg, `--${p.fg} is defined`).toMatch(/^oklch/);
		expect(bg, `--${p.bg} is defined`).toMatch(/^oklch/);
		expect(contrast(fg ?? "", bg ?? "")).toBeGreaterThanOrEqual(p.min);
	});
});
