import { describe, expect, it } from "vite-plus/test";

import { layers, tokenDocs } from "./token-docs";
import { readRawTokens } from "./tokens";
import css from "../index.css?raw";

const ramps = ["gold", "stone", "red", "green", "amber", "blue"];

const sources = import.meta.glob<string>(["../**/*.tsx", "!../**/*.test.tsx"], {
	query: "?raw",
	import: "default",
	eager: true,
});

describe("token reference", () => {
	it.each(["light", "dark"] as const)("documents every %s color token, and no others", (theme) => {
		const colorTokens = [...readRawTokens(css, theme)].flatMap(([name, value]) =>
			/^(var\(|oklch)/.test(value) && !ramps.some((ramp) => name.startsWith(`${ramp}-`))
				? [name]
				: [],
		);
		expect(colorTokens.toSorted()).toEqual(Object.keys(tokenDocs).toSorted());
	});

	it("keeps every description a short sentence", () => {
		for (const [name, doc] of Object.entries(tokenDocs)) {
			expect(doc.use, name).toMatch(/^[A-Z].*\.$/);
		}
	});

	it("documents every z-index class the app uses", () => {
		const documented = new Set(layers.map((layer) => layer.name));
		const used = new Set(
			Object.values(sources).flatMap((text) => text.match(/(?<![\w-])z-(?:\d+)(?![\w-])/g) ?? []),
		);
		expect([...used].filter((name) => !documented.has(name))).toEqual([]);
	});
});
