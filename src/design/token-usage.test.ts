// Colors come from tokens: no component or page writes a raw color or a Tailwind palette color.
import { describe, expect, it } from "vite-plus/test";

const palette =
	/\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|decoration|divide)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/;
const rawColor = /#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lch|lab)\(/i;
const blackOrWhite = /\b(?:bg|text|border|ring|fill|stroke)-(?:white|black)\b/;

// Not app UI: the code that parses and
// converts the tokens, and the browser-chrome colors in theme.ts (checked against the CSS by
// contrast.test.ts), bubble.tsx (tints derived from --primary) and chart.tsx (selectors that
// match recharts' default #ccc and #fff).
const exempt =
	/use-highlighted-code|highlighter|use-mobile|ui\/bubble|ui\/chart|(?:^|\/)(?:contrast|dtcg|tokens|theme)\.ts$/;

const sources = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.{ts,tsx}"], {
	query: "?raw",
	import: "default",
	eager: true,
});
const files = Object.entries(sources);

describe("colors in source", () => {
	it("scans the app", () => {
		expect(files.length).toBeGreaterThan(50);
	});

	it.each(files)("%s uses no Tailwind palette colors", (_file, text) => {
		expect(text).not.toMatch(palette);
	});

	it.each(files.filter(([file]) => !exempt.test(file)))(
		"%s writes no raw color and no plain black or white",
		(_file, text) => {
			expect(text).not.toMatch(rawColor);
			expect(text).not.toMatch(blackOrWhite);
		},
	);
});
