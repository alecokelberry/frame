// Reads Frame's tokens out of src/index.css text: the primitives on :root and each theme's
// semantic block, with var() references resolved to oklch() values.

export type Theme = "light" | "dark";

function blocks(css: string): Array<{ selector: string; body: string }> {
	const found: Array<{ selector: string; body: string }> = [];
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

export function readTokens(css: string, theme: Theme): Map<string, string> {
	const raw = new Map<string, string>();
	const themed = theme === "light" ? /\[data-theme="light"\]$/ : /^\[data-theme="dark"\]$/;
	for (const { selector, body } of blocks(css)) {
		if (selector === ":root" || themed.test(selector)) {
			for (const [name, value] of declarations(body)) {
				raw.set(name, value);
			}
		}
	}
	const resolve = (value: string, depth = 0): string => {
		const ref = /^var\(--([\w-]+)\)$/.exec(value);
		if (!ref || depth > 8) {
			return value;
		}
		return resolve(raw.get(ref[1] ?? "") ?? value, depth + 1);
	};
	return new Map([...raw].map(([name, value]) => [name, resolve(value)]));
}
