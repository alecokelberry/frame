import * as fc from "fast-check";
import { expect, it } from "vite-plus/test";

import { dayGroup, fullDay, relativeTime, shortDay } from "./time";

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

it("switches unit exactly at one minute, one hour, one day and thirty days", () => {
	expect(relativeTime(ago(59_999), now)).toBe("just now");
	expect(relativeTime(ago(minute), now)).toBe("1 minute ago");
	expect(relativeTime(ago(hour - 1000), now)).toBe("60 minutes ago");
	expect(relativeTime(ago(hour), now)).toBe("1 hour ago");
	expect(relativeTime(ago(day - 1000), now)).toBe("24 hours ago");
	expect(relativeTime(ago(day), now)).toBe("yesterday");
	expect(relativeTime(ago(30 * day - 1000), now)).toBe("30 days ago");
	expect(relativeTime(ago(30 * day), now)).toBe(shortDay.format(new Date(ago(30 * day))));
});

it("reads the future the same way", () => {
	expect(relativeTime(ago(-20_000), now)).toBe("just now");
	expect(relativeTime(ago(-5 * minute), now)).toBe("in 5 minutes");
	expect(relativeTime(ago(-2 * hour), now)).toBe("in 2 hours");
	expect(relativeTime(ago(-day), now)).toBe("tomorrow");
	expect(relativeTime(ago(-3 * day), now)).toBe("in 3 days");
});

it("is 'just now' for every gap under a minute and never for a longer one", async () => {
	await fc.assert(
		fc.asyncProperty(fc.integer({ min: -3 * day, max: 3 * day }), async (offset) => {
			const text = relativeTime(ago(offset), now);
			expect(text === "just now").toBe(Math.abs(offset) < minute);
		}),
	);
});

it("never throws, and always answers with some text, for any valid date", async () => {
	await fc.assert(
		fc.asyncProperty(
			fc.date({ min: new Date("2000-01-01"), max: new Date("2100-01-01"), noInvalidDate: true }),
			async (date) => {
				expect(relativeTime(date.toISOString(), now).length).toBeGreaterThan(0);
			},
		),
	);
});

it("formats a full date with the time, and a short one without", () => {
	const date = new Date(2026, 11, 20, 15, 30);
	expect(fullDay.format(date)).toMatch(/Dec 20, 2026.*3:30\sPM/);
	expect(shortDay.format(date)).toBe("Dec 20");
});

it("sorts a date under Today, Yesterday, Previous 7 days, Previous 30 days or Older, exactly at midnight", () => {
	const day = 86_400_000;
	const midnight = new Date(2026, 11, 20).getTime();
	const now = midnight + 12 * 3_600_000;
	const group = (offset: number) => dayGroup(new Date(midnight + offset).toISOString(), now);

	expect(group(11 * 3_600_000)).toBe("Today");
	expect(group(0)).toBe("Today");
	expect(group(-1)).toBe("Yesterday");
	expect(group(-day)).toBe("Yesterday");
	expect(group(-day - 1)).toBe("Previous 7 days");
	expect(group(-7 * day)).toBe("Previous 7 days");
	expect(group(-7 * day - 1)).toBe("Previous 30 days");
	expect(group(-30 * day)).toBe("Previous 30 days");
	expect(group(-30 * day - 1)).toBe("Older");
});

it("defaults to the current time", () => {
	expect(dayGroup(new Date().toISOString())).toBe("Today");
	expect(dayGroup(new Date(Date.now() - 400 * 86_400_000).toISOString())).toBe("Older");
});
