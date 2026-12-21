// Typed client for Frame's API: hc reads the routes and response types from the Worker's AppType.
import { hc, parseResponse } from "hono/client";

import type { Issue, IssueChange, NewIssue } from "../../worker/db/issue-schema.ts";
import type { AppType } from "../../worker/index.ts";

export const api = hc<AppType>("/");

// parseResponse hands back the typed body, and throws for any answer that isn't a success.
export async function getProjects() {
	return (await parseResponse(api.api.projects.$get())).projects;
}

// Every issue of the signed-in person, most recently updated first.
export async function getIssues(): Promise<Array<Issue>> {
	return (await parseResponse(api.api.issues.$get())).issues;
}

export async function createIssue(input: NewIssue): Promise<Issue> {
	return (await parseResponse(api.api.issues.$post({ json: input }))).issue;
}

export async function patchIssue(id: string, change: IssueChange): Promise<Issue> {
	const request = api.api.issues[":id"].$patch({ param: { id }, json: change });
	return (await parseResponse(request)).issue;
}

// The signed-in user, or null when nobody is.
export async function getMe() {
	const response = await api.api.me.$get();
	// The route only types its 200; the Worker's sign-in check answers 401 before it.
	if ((response.status as number) === 401) {
		return null;
	}
	if (!response.ok) {
		throw new Error(`The API answered ${response.status}`);
	}
	// Not parseResponse: a page answered with 200 must be an error here, not a signed-in user.
	return response.json();
}

// Who is signed in. Checked again when the tab regains focus after a few minutes, so an
// expired or ended session shows the sign-in screen instead of a broken page.
export const meQuery = { queryKey: ["me"], queryFn: getMe, staleTime: 5 * 60_000 } as const;

// The signed-in user's passkeys (Settings → Account). Kept here so the always-loaded account menu can refresh the list without importing the Settings code.
export const passkeysKey = ["passkeys"] as const;
