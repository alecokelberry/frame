// Reads Frame's tokens out of src/index.css text: the primitives on :root and each theme's
// semantic block, with var() references resolved to oklch() values. `more` also applies the
// prefers-contrast: more overrides.

export type Theme = "light" | "dark";
export type Contrast = "normal" | "more";

type Block = { selector: string; body: string };

const moreContrast = "@media (prefers-contrast: more)";

// The text of the `{ ... }` that opens at `open`, braces balanced.
function braced(css: string, open: number) {
	let depth = 0;
	for (let i = open; i < css.length; i++) {
		depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
		if (depth === 0) {
			return css.slice(open + 1, i);
		}
	}
	throw new Error("Unbalanced braces in the CSS");
}

// Splits the CSS into the part outside the higher-contrast media query, and the part inside it.
export function splitMoreContrast(css: string) {
	const at = css.indexOf(moreContrast);
	if (at === -1) {
		return { base: css, more: "" };
	}
	const open = css.indexOf("{", at);
	const inner = braced(css, open);
	return { base: css.slice(0, at) + css.slice(open + inner.length + 2), more: inner };
}

function blocks(css: string): Array<Block> {
	const found: Array<Block> = [];
	for (const match of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
		const selector =
			(match[1] ?? "")
				.split(/\*\/|;/)
				.at(-1)
				?.trim() ?? "";
		found.push({ selector, body: match[2] ?? "" });
	}
	return found;
}

function declarations(body: string): Map<string, string> {
	const map = new Map<string, string>();
	for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
		map.set(match[1] ?? "", (match[2] ?? "").trim());
	}
	return map;
}

// The raw declarations that apply to `theme` (`:root` and that theme's block), in file order.
function themed(css: string, theme: Theme, rootToo: boolean) {
	const raw = new Map<string, string>();
	const selects = theme === "light" ? /\[data-theme="light"\]$/ : /^\[data-theme="dark"\]$/;
	for (const { selector, body } of blocks(css)) {
		if ((rootToo && selector === ":root") || selects.test(selector)) {
			for (const [name, value] of declarations(body)) {
				raw.set(name, value);
			}
		}
	}
	return raw;
}

// The declarations as written, with var() references left in.
export function readRawTokens(css: string, theme: Theme, contrast: Contrast = "normal") {
	const { base, more } = splitMoreContrast(css);
	const raw = themed(base, theme, true);
	if (contrast === "more") {
		for (const [name, value] of themed(more, theme, true)) {
			raw.set(name, value);
		}
	}
	return raw;
}

// Only what the higher-contrast media query changes for `theme`.
export function readMoreContrastOverrides(css: string, theme: Theme) {
	return themed(splitMoreContrast(css).more, theme, false);
}

// The `@theme inline` block: fonts, radii and the like.
export function readThemeBlock(css: string) {
	const found = new Map<string, string>();
	for (const { selector, body } of blocks(splitMoreContrast(css).base)) {
		if (selector === "@theme inline") {
			for (const [name, value] of declarations(body)) {
				found.set(name, value);
			}
		}
	}
	return found;
}

// The first `:root { ... }` block: the primitive ramps and motion durations.
export function readPrimitives(css: string) {
	const [first] = blocks(splitMoreContrast(css).base).filter(
		({ selector }) => selector === ":root",
	);
	return declarations(first?.body ?? "");
}

export function readTokens(css: string, theme: Theme, contrast: Contrast = "normal") {
	const raw = readRawTokens(css, theme, contrast);
	const resolve = (value: string, depth = 0): string => {
		const ref = /^var\(--([\w-]+)\)$/.exec(value);
		if (!ref || depth > 8) {
			return value;
		}
		return resolve(raw.get(ref[1] ?? "") ?? value, depth + 1);
	};
	return new Map([...raw].map(([name, value]) => [name, resolve(value)]));
}
