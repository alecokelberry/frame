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

// The heading a date falls under in a list sorted by time, like claude.ai's Recents.
export function dayGroup(iso: string, now = Date.now()) {
	const startOfToday = new Date(now).setHours(0, 0, 0, 0);
	const time = new Date(iso).getTime();
	const days = Math.floor((startOfToday - time) / 86_400_000) + 1;
	if (time >= startOfToday) {
		return "Today";
	}
	if (days <= 1) {
		return "Yesterday";
	}
	if (days <= 7) {
		return "Previous 7 days";
	}
	if (days <= 30) {
		return "Previous 30 days";
	}
	return "Older";
}
