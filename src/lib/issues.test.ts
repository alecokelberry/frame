import { expect, it } from "vite-plus/test";

import { defaultRecentsView, recentGroups } from "./issues";
import type { Issue } from "./issues";

function issue(id: string, over: Partial<Issue>): Issue {
	const now = new Date().toISOString();
	return {
		id,
		title: id,
		description: "",
		status: "open",
		priority: "low",
		pinned: false,
		createdAt: now,
		updatedAt: now,
		...over,
	};
}

const old = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
const issues = [
	issue("a", { updatedAt: old, createdAt: old, priority: "high" }),
	issue("b", { status: "done" }),
	issue("c", { pinned: true }),
];
const ids = (view: Partial<typeof defaultRecentsView>) =>
	recentGroups(issues, { ...defaultRecentsView, ...view }).map((group) => [
		group.label,
		group.issues.map((item) => item.id).join(""),
	]);

it("leaves pinned issues out and sorts by last activity", () => {
	expect(ids({})).toEqual([["", "ba"]]);
});

it("filters by status, priority and last activity", () => {
	expect(ids({ status: "done" })).toEqual([["", "b"]]);
	expect(ids({ priority: "high" })).toEqual([["", "a"]]);
	expect(ids({ activity: "7d" })).toEqual([["", "b"]]);
	expect(ids({ activity: "7d", priority: "high" })).toEqual([]);
});

it("sorts by priority and groups, skipping empty groups", () => {
	expect(ids({ sort: "priority" })).toEqual([["", "ab"]]);
	expect(ids({ groupBy: "status" })).toEqual([
		["Open", "a"],
		["Done", "b"],
	]);
});
