import { env, exports } from "cloudflare:workers";
import { beforeAll, expect, it } from "vite-plus/test";
import { z } from "zod";

import { issueFilterSchema, issueSchema } from "../worker/db/issue-schema.ts";
import { listIssues } from "../worker/issues.ts";
import { signIn } from "./sign-in.ts";

const origin = "http://localhost";

// A signed-in person, calling the API the way a browser would.
function person(cookie: string) {
	return (path: string, init: { method?: string; body?: unknown } = {}) =>
		exports.default.fetch(
			new Request(`${origin}${path}`, {
				method: init.method ?? "GET",
				headers: { cookie, "content-type": "application/json" },
				body: init.body === undefined ? undefined : JSON.stringify(init.body),
			}),
		);
}
type Person = ReturnType<typeof person>;

let ada: Person;
let bo: Person;
beforeAll(async () => {
	ada = person((await signIn("ada@frame.test")).cookie);
	bo = person((await signIn("bo@frame.test")).cookie);
});

const issuesBody = z.object({ issues: z.array(issueSchema) });
const issueBody = z.object({ issue: issueSchema });

async function list(who: Person) {
	const response = await who("/api/issues");
	expect(response.status).toBe(200);
	return issuesBody.parse(await response.json()).issues;
}
const ids = async (who: Person) => (await list(who)).map((issue) => issue.id);

// The filters belong to the MCP server's list_issues, so they are checked on listIssues itself.
async function find(who: Person, filter: z.input<typeof issueFilterSchema>) {
	const me = z.object({ id: z.string() }).parse(await (await who("/api/me")).json());
	return listIssues(env.DB, me.id, issueFilterSchema.parse(filter));
}
const found = async (who: Person, filter: z.input<typeof issueFilterSchema>) =>
	(await find(who, filter)).map((issue) => issue.id);

async function issueOf(response: Response) {
	return issueBody.parse(await response.json()).issue;
}

const file = (who: Person, body: unknown) => who("/api/issues", { method: "POST", body });
const change = (who: Person, id: string, body: unknown) =>
	who(`/api/issues/${id}`, { method: "PATCH", body });

const all = ["FRM-8", "FRM-7", "FRM-6", "FRM-5", "FRM-4", "FRM-3", "FRM-2", "FRM-1"];

it("needs a sign-in", async () => {
	const response = await exports.default.fetch(`${origin}/api/issues`);
	expect(response.status).toBe(401);
});

it("starts a new account with the made-up sample issues, newest activity first", async () => {
	const issues = await list(ada);
	expect(issues.map((issue) => issue.id)).toEqual(all);
	expect(issues[0]).toMatchObject({
		title: "Badge scanner rejects new hires",
		status: "open",
		priority: "high",
		pinned: true,
	});
	// Signing in again doesn't add them twice.
	await signIn("ada@frame.test");
	expect(await list(ada)).toHaveLength(8);
});

it("filters by status, priority, pinned and last activity", async () => {
	expect(await found(ada, { status: "done" })).toEqual(["FRM-3", "FRM-2", "FRM-1"]);
	expect(await found(ada, { priority: "high" })).toEqual(["FRM-8", "FRM-5"]);
	expect(await found(ada, { pinned: true })).toEqual(["FRM-8", "FRM-5"]);
	expect(await find(ada, { pinned: false })).toHaveLength(6);
	const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
	expect(await found(ada, { since })).toEqual(["FRM-8", "FRM-7", "FRM-6"]);
});

it("searches the id, title and description without case, and treats % and _ as plain text", async () => {
	expect(await found(ada, { q: "DESK" })).toEqual(["FRM-1"]);
	expect(await found(ada, { q: "front door" })).toEqual(["FRM-8"]);
	expect(await found(ada, { q: "frm-3" })).toEqual(["FRM-3"]);
	expect(await find(ada, { q: "%" })).toEqual([]);
	expect(await find(ada, { q: "_" })).toEqual([]);
});

it("sorts by activity, creation or priority, and can stop at a limit", async () => {
	expect(await found(ada, { sort: "created" })).toEqual(all);
	expect(await found(ada, { sort: "priority", limit: 4 })).toEqual([
		"FRM-8",
		"FRM-5",
		"FRM-7",
		"FRM-4",
	]);
});

it("files an issue as the next number, open and unpinned", async () => {
	const response = await file(ada, {
		title: "  Printer is jammed ",
		description: "Tray 2",
		priority: "high",
	});
	expect(response.status).toBe(201);
	const issue = await issueOf(response);
	expect(issue).toMatchObject({
		id: "FRM-9",
		title: "Printer is jammed",
		description: "Tray 2",
		status: "open",
		priority: "high",
		pinned: false,
	});
	expect(issue.createdAt).toBe(issue.updatedAt);
	expect((await ids(ada))[0]).toBe("FRM-9");
});

it("fills in the description and priority when they're left out", async () => {
	const issue = await issueOf(await file(ada, { title: "Just a title" }));
	expect(issue).toMatchObject({ description: "", priority: "medium" });
});

it("numbers issues filed at the same moment differently", async () => {
	const made = await Promise.all(
		["a", "b", "c"].map(async (title) => (await issueOf(await file(ada, { title }))).id),
	);
	expect(new Set(made).size).toBe(3);
});

it("refuses an empty, oversized or incomplete issue", async () => {
	for (const body of [
		{ title: "   " },
		{ title: "x".repeat(121) },
		{ title: "ok", description: "x".repeat(2001) },
		{ title: "ok", priority: "urgent" },
		{},
	]) {
		expect((await file(ada, body)).status).toBe(400);
	}
});

it("changes the status and counts it as activity; pinning is not activity", async () => {
	const before = (await list(ada)).find((issue) => issue.id === "FRM-4");
	const moved = await change(ada, "FRM-4", { status: "done" });
	expect(moved.status).toBe(200);
	const issue = await issueOf(moved);
	expect(issue.status).toBe("done");
	expect(issue.updatedAt > (before?.updatedAt ?? "")).toBe(true);

	const afterPin = await issueOf(await change(ada, "FRM-4", { pinned: true }));
	expect(afterPin.pinned).toBe(true);
	expect(afterPin.updatedAt).toBe(issue.updatedAt);
});

it("edits the title, description and priority", async () => {
	const response = await change(ada, "FRM-6", {
		title: "Order dark roast",
		description: "",
		priority: "medium",
	});
	expect(await issueOf(response)).toMatchObject({
		id: "FRM-6",
		title: "Order dark roast",
		description: "",
		priority: "medium",
	});
});

it("refuses an empty or unknown change, and says when the issue doesn't exist", async () => {
	expect((await change(ada, "FRM-1", {})).status).toBe(400);
	expect((await change(ada, "FRM-1", { status: "lost" })).status).toBe(400);
	expect((await change(ada, "FRM-1", { title: " " })).status).toBe(400);
	for (const id of ["FRM-9999", "FRM-0", "nope", "8"]) {
		expect((await change(ada, id, { pinned: true })).status).toBe(404);
	}
});

it("keeps each person's issues to themselves", async () => {
	expect(await list(bo)).toHaveLength(8);

	// Bo files their own number 9, and edits their own copy of number 5.
	const filed = await file(bo, { title: "Bo only" });
	expect((await issueOf(filed)).id).toBe("FRM-9");
	const edited = await change(bo, "FRM-5", { title: "Bo's edit" });
	expect((await issueOf(edited)).title).toBe("Bo's edit");

	const adas = await list(ada);
	expect(adas.find((issue) => issue.id === "FRM-5")?.title).toBe(
		"Expense form loses the receipt photo",
	);
	expect(adas.find((issue) => issue.id === "FRM-9")?.title).toBe("Printer is jammed");
});
