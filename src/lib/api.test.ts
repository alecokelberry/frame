// Type tests: they run in the type checker (`pnpm run typecheck`), so a change to a Worker route
// that would break what the app reads fails to compile, even before any runtime test notices.
import type { InferResponseType } from "hono/client";
import { expectTypeOf, it } from "vite-plus/test";

import { api } from "./api";

it("types /api/me as the signed-in user", () => {
	type Body = InferResponseType<typeof api.api.me.$get, 200>;
	expectTypeOf<Body>().toHaveProperty("email").toBeString();
	expectTypeOf<Body>().toHaveProperty("id").toBeString();
});

it("has no route the app didn't ask for", () => {
	expectTypeOf(api.api).not.toHaveProperty("secrets");
});
