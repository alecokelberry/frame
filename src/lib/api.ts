// Typed client for Frame's API: hc reads the routes and response types from the Worker's AppType.
import { hc } from "hono/client";

import type { AppType } from "../../worker/index.ts";

export const api = hc<AppType>("/");

export async function getStatus() {
	const response = await api.api.status.$get();
	if (!response.ok) {
		throw new Error(`The API answered ${response.status}`);
	}
	return response.json();
}
