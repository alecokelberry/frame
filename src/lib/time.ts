// "2 hours ago", "yesterday", or a short date once it is a month old.
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
export const shortDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
export const fullDay = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});

export function relativeTime(iso: string, now = Date.now()) {
	const seconds = (new Date(iso).getTime() - now) / 1000;
	const abs = Math.abs(seconds);
	if (abs < 60) {
		return "just now";
	}
	if (abs < 3600) {
		return relative.format(Math.round(seconds / 60), "minute");
	}
	if (abs < 86_400) {
		return relative.format(Math.round(seconds / 3600), "hour");
	}
	if (abs < 30 * 86_400) {
		return relative.format(Math.round(seconds / 86_400), "day");
	}
	return shortDay.format(new Date(iso));
}
