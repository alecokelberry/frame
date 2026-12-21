// Made-up issues and a stand-in for /api/issues, so screens can be tested without a server.
import { vi } from "vite-plus/test";

import type { Issue } from "@/lib/issues";
import { issueSchema } from "../../worker/db/issue-schema";
import { jsonResponse } from "@/test/render";

const dayMs = 24 * 60 * 60 * 1000;
const at = (days: number) => new Date(Date.now() - days * dayMs).toISOString();

type Sample = Pick<Issue, "title" | "description" | "status" | "priority"> & {
	created: number;
	updated: number;
	pinned?: boolean;
};

// The same eight sample issues a new account starts with (FRM-8 first), dated back from now.
const samples: Array<Sample> = [
	{
		title: "Badge scanner rejects new hires",
		description: "The front door reader turns away badges printed this week.",
		status: "open",
		priority: "high",
		created: 3,
		updated: 0.1,
		pinned: true,
	},
	{
		title: "Meeting room display stays dark",
		description: "The screen in the small room does not wake when a laptop is plugged in.",
		status: "in_progress",
		priority: "medium",
		created: 4,
		updated: 0.5,
	},
	{
		title: "Add a dark roast to the coffee order",
		description: "Three people asked. Check the price before the January order.",
		status: "open",
		priority: "low",
		created: 5,
		updated: 2,
	},
	{
		title: "Expense form loses the receipt photo",
		description: "Attaching a photo and then changing the date clears the attachment.",
		status: "in_progress",
		priority: "high",
		created: 9,
		updated: 4,
		pinned: true,
	},
	{
		title: "Order more monitor arms",
		description: "The supply shelf has none left.",
		status: "open",
		priority: "medium",
		created: 10,
		updated: 6,
	},
	{
		title: "Fix the flickering hallway light",
		description: "Third floor, outside the kitchen.",
		status: "done",
		priority: "low",
		created: 14,
		updated: 11,
	},
	{
		title: "Update the holiday calendar",
		description: "Next year's office closures are missing.",
		status: "done",
		priority: "medium",
		created: 26,
		updated: 20,
	},
	{
		title: "Replace the wobbly standing desk",
		description: "Desk 14 shakes when raised.",
		status: "done",
		priority: "low",
		created: 50,
		updated: 42,
	},
];

export function sampleIssues(): Array<Issue> {
	return samples.map(({ created, updated, pinned = false, ...rest }, index) => ({
		...rest,
		id: `FRM-${samples.length - index}`,
		pinned,
		createdAt: at(created),
		updatedAt: at(updated),
	}));
}

const draftSchema = issueSchema.partial();

// Answers /api/issues from `issues` the way the Worker does (list, file, change). With
// `fail`, every change is refused with a 500. Anything else never answers.
export function stubIssuesApi({ issues = sampleIssues(), fail = false } = {}) {
	const stub = vi.fn((input: string | URL, init?: RequestInit) => {
		const { pathname } = new URL(input, "http://localhost");
		const method = init?.method ?? "GET";
		if (pathname === "/api/issues" && method === "GET") {
			return Promise.resolve(jsonResponse({ issues }));
		}
		if (fail && method !== "GET") {
			return Promise.resolve(jsonResponse({ error: "Something went wrong" }, 500));
		}
		const body = draftSchema.parse(JSON.parse(String(init?.body ?? "{}")));
		if (pathname === "/api/issues" && method === "POST") {
			const number = Math.max(0, ...issues.map((issue) => Number(issue.id.slice(4)))) + 1;
			const now = new Date().toISOString();
			const issue: Issue = {
				id: `FRM-${number}`,
				title: body.title ?? "",
				description: body.description ?? "",
				status: "open",
				priority: body.priority ?? "medium",
				pinned: false,
				createdAt: now,
				updatedAt: now,
			};
			issues.unshift(issue);
			return Promise.resolve(jsonResponse({ issue }, 201));
		}
		const id = /^\/api\/issues\/(FRM-\d+)$/.exec(pathname)?.[1];
		const issue = issues.find((item) => item.id === id);
		if (issue && method === "PATCH") {
			Object.assign(issue, body);
			return Promise.resolve(jsonResponse({ issue }));
		}
		return new Promise<Response>(() => {});
	});
	vi.stubGlobal("fetch", stub);
	return { issues, fetch: stub };
}
