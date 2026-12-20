// Frame's tokens as a Design Tokens Community Group file (format 2025.10, the current stable
// version: https://www.designtokens.org/tr/2025.10/format/). src/index.css stays the source;
// this reads it and writes tokens/frame.tokens.json for design tools and other translators.
// `pnpm tokens` regenerates the file and dtcg.test.ts fails if it is stale.
import { toHex } from "./contrast.ts";
import {
	readMoreContrastOverrides,
	readPrimitives,
	readRawTokens,
	readThemeBlock,
} from "./tokens.ts";
import type { Theme } from "./tokens.ts";

type Json = string | number | Array<Json> | { [key: string]: Json };
type Group = { [key: string]: Json };

const themes = ["light", "dark"] as const;
const ramps = ["gold", "stone", "red", "green", "amber", "blue"];

// "oklch(0.74 0.12 80)" or "oklch(0.2 0.01 70 / 0.32)" as a DTCG color value.
function color(value: string): Json {
	const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(value);
	if (!match) {
		throw new Error(`Not an oklch() color: ${value}`);
	}
	const [, l = "", c = "", h = "", alpha] = match;
	return {
		colorSpace: "oklch",
		components: [Number(l), Number(c), Number(h)],
		...(alpha === undefined ? null : { alpha: Number(alpha) }),
		hex: toHex(`oklch(${l} ${c} ${h})`),
	};
}

const px = (value: string, unit: "ms" | "rem") => ({
	value: Number(value.replace(unit, "")),
	unit,
});

// A semantic value is a reference to another token, or a color of its own.
function semantic(theme: Theme, value: string): Json {
	const ref = /^var\(--([\w-]+)\)$/.exec(value);
	if (!ref) {
		return color(value);
	}
	const name = ref[1] ?? "";
	return ramps.some((ramp) => name.startsWith(`${ramp}-`))
		? `{primitive.${name.replace("-", ".")}}`
		: `{semantic.${theme}.${name}}`;
}

export function buildDtcg(css: string): Group {
	const primitives = [...readPrimitives(css)];
	const primitive: Group = { $type: "color" };
	for (const ramp of ramps) {
		const steps = primitives.filter(([name]) => name.startsWith(`${ramp}-`));
		primitive[ramp] = Object.fromEntries(
			steps.map(([name, value]) => [name.slice(ramp.length + 1), { $value: color(value) }]),
		);
	}
	const duration: Group = { $type: "duration" };
	for (const [name, value] of primitives) {
		if (name.startsWith("duration-")) {
			duration[name.slice("duration-".length)] = { $value: px(value, "ms") };
		}
	}

	const semanticGroup: Group = { $type: "color" };
	for (const theme of themes) {
		const tokens: Group = {};
		for (const [name, value] of readRawTokens(css, theme)) {
			if (!ramps.some((prefix) => name.startsWith(`${prefix}-`)) && /^(var\(|oklch)/.test(value)) {
				tokens[name] = { $value: semantic(theme, value) };
			}
		}
		semanticGroup[theme] = tokens;
		const more: Group = {};
		for (const [name, value] of readMoreContrastOverrides(css, theme)) {
			more[name] = { $value: semantic(theme, value) };
		}
		semanticGroup[`${theme}-more-contrast`] = more;
	}

	const block = readThemeBlock(css);
	const radius: Group = { $type: "dimension" };
	for (const [name, value] of block) {
		if (name.startsWith("radius-")) {
			radius[name.slice("radius-".length)] = { $value: px(value, "rem") };
		}
	}
	const bezier = /^cubic-bezier\(([^)]+)\)$/.exec(block.get("ease-out") ?? "");
	const font = (name: string): Json => ({
		$value: (block.get(name) ?? "").split(",").map((family) => family.trim().replaceAll('"', "")),
	});

	return {
		$description: "Frame's design tokens. Generated from src/index.css by `pnpm tokens`.",
		primitive,
		semantic: semanticGroup,
		duration,
		easing: {
			$type: "cubicBezier",
			"ease-out": { $value: (bezier?.[1] ?? "").split(",").map(Number) },
		},
		radius,
		font: { $type: "fontFamily", heading: font("font-heading"), sans: font("font-sans") },
	};
}
