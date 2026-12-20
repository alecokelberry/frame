// The DTCG file is generated from src/index.css; these tests keep it in sync and well formed.
import { describe, expect, it } from "vite-plus/test";

import { toHex } from "./contrast";
import { buildDtcg } from "./dtcg";
import { readTokens } from "./tokens";
import type { Theme } from "./tokens";
import css from "../index.css?raw";
import tokensFile from "../../tokens/frame.tokens.json?raw";

type Json = string | number | Array<Json> | { [key: string]: Json };

const tokens = buildDtcg(css);
const file: Json = JSON.parse(tokensFile);

// Every token path, e.g. "semantic.light.background", with its $value.
function walk(node: Json, path: Array<string> = []): Array<[string, Json]> {
	if (typeof node !== "object" || Array.isArray(node)) {
		return [];
	}
	if ("$value" in node) {
		return [[path.join("."), node.$value ?? ""]];
	}
	return Object.entries(node).flatMap(([key, child]) =>
		key.startsWith("$") ? [] : walk(child, [...path, key]),
	);
}

const all = new Map(walk(tokens));
const aliasOf = (value: Json | undefined) =>
	typeof value === "string" ? /^\{(.+)\}$/.exec(value)?.[1] : undefined;

function resolve(path: string): Json | undefined {
	const value = all.get(path);
	const next = aliasOf(value);
	return next === undefined ? value : resolve(next);
}

const hexOf = (value: Json | undefined) =>
	typeof value === "object" && !Array.isArray(value) ? value.hex : undefined;

describe("tokens/frame.tokens.json", () => {
	it("is what `pnpm tokens` writes from src/index.css", () => {
		expect(file).toEqual(tokens);
	});

	it("has no token or group name the DTCG format forbids", () => {
		for (const path of all.keys()) {
			for (const segment of path.split(".")) {
				expect(segment).toMatch(/^[\w-]+$/);
			}
		}
	});

	it("points every alias at a token that exists", () => {
		const aliases = [...all.values()].flatMap((value) => aliasOf(value) ?? []);
		expect(aliases.length).toBeGreaterThan(100);
		for (const alias of aliases) {
			expect(all.has(alias), alias).toBe(true);
		}
	});

	it.each(["light", "dark"] as const)(
		"resolves every %s token to the color the CSS uses",
		(theme: Theme) => {
			// Primitives and non-colors live in their own groups.
			const semantic = [...readTokens(css, theme)].filter(([name]) =>
				all.has(`semantic.${theme}.${name}`),
			);
			expect(semantic.length).toBeGreaterThan(40);
			for (const [name, expected] of semantic) {
				expect(hexOf(resolve(`semantic.${theme}.${name}`)), name).toBe(toHex(expected));
			}
		},
	);

	it("gives every color a hex a design tool can read", () => {
		const colors = [...all.values()].filter((value) => hexOf(value) !== undefined);
		expect(colors.length).toBeGreaterThan(40);
		for (const value of colors) {
			expect(hexOf(value)).toMatch(/^#[\da-f]{6}$/);
		}
	});
});
