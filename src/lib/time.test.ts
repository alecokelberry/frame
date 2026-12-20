import { expect, it } from "vite-plus/test";

import { relativeTime } from "./time";

const now = Date.parse("2026-12-20T12:00:00Z");
const ago = (ms: number) => new Date(now - ms).toISOString();
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

it("says how long ago in the largest sensible unit", () => {
	expect(relativeTime(ago(20_000), now)).toBe("just now");
	expect(relativeTime(ago(5 * minute), now)).toBe("5 minutes ago");
	expect(relativeTime(ago(2 * hour), now)).toBe("2 hours ago");
	expect(relativeTime(ago(day), now)).toBe("yesterday");
	expect(relativeTime(ago(3 * day), now)).toBe("3 days ago");
});

it("falls back to a date after a month", () => {
	expect(relativeTime(ago(45 * day), now)).toMatch(/Nov/);
});
