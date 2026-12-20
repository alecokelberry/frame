import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "frame",
		compatibilityDate: "2026-12-16",
		entrypoint,
		// Pages are a single-page app; only /api reaches the Worker.
		assets: { runWorkerFirst: ["/api/*"], notFoundHandling: "single-page-application" },
		env: {
			// Free-plan D1 database. Migrations: `cf d1 migrations apply <id>` (add --local for dev).
			DB: bindings.d1({ id: "6b6100e6-b11f-4478-be23-5d19fbd2fdad", name: "frame-db" }),
		},
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
	},
});
