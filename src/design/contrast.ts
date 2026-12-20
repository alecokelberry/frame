// WCAG contrast for Frame's tokens: OKLCH to sRGB, relative luminance, and the list of
// foreground/background pairs the design system promises. The test checks them against
// src/index.css; /design shows the same table computed live in the browser.

export type Pair = { fg: string; bg: string; min: 4.5 | 3; use: string };

const text = (fg: string, bgs: Array<string>, use: string): Array<Pair> =>
	bgs.map((bg) => ({ fg, bg, min: 4.5, use }));
const ui = (fg: string, bgs: Array<string>, use: string): Array<Pair> =>
	bgs.map((bg) => ({ fg, bg, min: 3, use }));

const surfaces = ["background", "card", "popover", "sidebar"];

export const pairs: Array<Pair> = [
	...text(
		"foreground",
		[...surfaces, "muted", "accent", "selected", "sidebar-accent", "field", "tab-active"],
		"Body text",
	),
	...text("muted-foreground", [...surfaces, "muted", "accent", "selected"], "Secondary text"),
	...text("subtle-foreground", ["background", "card", "field"], "Hints and placeholders"),
	...text(
		"primary-foreground",
		["primary", "primary-hover", "primary-active"],
		"Gold button label",
	),
	...text("link", ["background", "card", "sidebar", "muted"], "Links and eyebrows"),
	...text("destructive", ["background", "card", "popover", "destructive-soft"], "Danger text"),
	...text("success", ["background", "card", "success-soft"], "Success text"),
	...text("warning", ["background", "card", "warning-soft"], "Warning text"),
	...text("info", ["background", "card", "info-soft"], "Info text"),
	...text("tooltip-foreground", ["tooltip"], "Tooltip"),
	...ui("input", ["background", "card", "popover", "field"], "Field and checkbox edge"),
	...ui("input-hover", ["background", "card", "field"], "Field edge, hovered"),
	...ui("switch-off", ["background", "card"], "Switch track, off"),
	...ui("ring", [...surfaces, "muted", "field"], "Focus ring"),
	...ui("destructive", ["background", "card", "field"], "Error edge"),
	...ui("link", ["sidebar-accent"], "Active nav icon"),
];

type Rgb = [number, number, number];

export function parseOklch(value: string): Rgb {
	const match = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/.exec(value);
	if (!match) {
		throw new Error(`Not an oklch() color: ${value}`);
	}
	const l = Number(match[1]) / (match[2] ? 100 : 1);
	const c = Number(match[3]);
	const h = (Number(match[4]) * Math.PI) / 180;
	return oklabToLinearSrgb(l, c * Math.cos(h), c * Math.sin(h));
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function oklabToLinearSrgb(l: number, a: number, b: number): Rgb {
	const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		clamp(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
		clamp(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
		clamp(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
	];
}

// WCAG defines luminance on linear sRGB, which is what OKLab converts to directly.
export function luminance([r, g, b]: Rgb): number {
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(fg: string, bg: string): number {
	const a = luminance(parseOklch(fg));
	const b = luminance(parseOklch(bg));
	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function toHex(value: string): string {
	return `#${parseOklch(value)
		.map((v) => {
			const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
			return Math.round(s * 255)
				.toString(16)
				.padStart(2, "0");
		})
		.join("")}`;
}
