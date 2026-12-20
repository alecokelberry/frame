// Type tests: they run in the type checker (`pnpm run typecheck`), so a change to a Worker route
// that would break what the app reads fails to compile, even before any runtime test notices.
import type { InferResponseType } from "hono/client";
import { expectTypeOf, it } from "vite-plus/test";

import type { Project } from "../../worker/db/schema";
import { api } from "./api";

it("types /api/projects from the Worker, not by hand", () => {
	type Body = InferResponseType<typeof api.api.projects.$get, 200>;
	expectTypeOf<Body>().toEqualTypeOf<{ projects: Array<Project> }>();
});

it("types /api/me as the signed-in user", () => {
	type Body = InferResponseType<typeof api.api.me.$get, 200>;
	expectTypeOf<Body>().toHaveProperty("email").toBeString();
	expectTypeOf<Body>().toHaveProperty("id").toBeString();
});

it("keeps a project's status to the known values", () => {
	expectTypeOf<Project["status"]>().toEqualTypeOf<"on_track" | "at_risk" | "blocked" | "done">();
});

it("has no route the app didn't ask for", () => {
	expectTypeOf(api.api).not.toHaveProperty("secrets");
});
