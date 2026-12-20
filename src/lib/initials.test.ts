import * as fc from "fast-check";
import { describe, expect, it } from "vite-plus/test";

import { initials } from "./initials";

// A word with no separators in it.
const word = fc
	.string({ unit: "grapheme", minLength: 1 })
	.filter((value) => !/[\s._@-]/.test(value));

describe("initials", () => {
	it.each([
		["Jo Lee", "JL"],
		["ava.okafor@example.com", "AO"],
		["theo_brandt-smith@example.com", "TB"],
		["  Sam  ", "S"],
		["@example.com", ""],
	])("turns %j into %j", (input, expected) => {
		expect(initials(input)).toBe(expected);
	});

	it("takes the first character of the first two words, whole", async () => {
		await fc.assert(
			fc.asyncProperty(fc.array(word, { minLength: 1, maxLength: 4 }), async (words) => {
				const expected = words
					.slice(0, 2)
					.map((part) => String.fromCodePoint(part.codePointAt(0) ?? 0).toUpperCase())
					.join("");
				expect(initials(words.join(" "))).toBe(expected);
			}),
		);
	});
});
