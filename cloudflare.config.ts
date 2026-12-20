import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => ({
	worker: {
		name: "frame",
		compatibilityDate: "2026-12-16",
		// The Agents SDK's MCP handler uses AsyncLocalStorage.
		compatibilityFlags: ["nodejs_compat"],
		entrypoint,
		// Pages are a single-page app; only /api (which includes /api/auth) and /mcp reach the Worker.
		assets: { runWorkerFirst: ["/api/*", "/mcp"], notFoundHandling: "single-page-application" },
		env: {
			// Free-plan D1 database. Migrations: `cf d1 migrations apply <id>` (add --local for dev).
			DB: bindings.d1({ id: "6b6100e6-b11f-4478-be23-5d19fbd2fdad", name: "frame-db" }),
			// The live address, for passkeys and cookies. Dev and tests use the address of the request.
			APP_URL: mode === "production" && bindings.text("https://frame.alecokelberry.workers.dev"),
			// DEV ONLY: made-up values so local dev, tests and e2e can sign in. Production gets
			// BETTER_AUTH_SECRET and SETUP_CODE as secrets (`cf workers secrets update`), never from this file.
			BETTER_AUTH_SECRET:
				mode !== "production" && bindings.text("dev-only-secret-not-for-production-0123456789"),
			SETUP_CODE: mode !== "production" && bindings.text("dev-setup-code"),
			// Cloudflare Access, which now guards /mcp only: the team's sign-in domain and this app's audience tag (identifiers, not secrets).
			TEAM_DOMAIN: bindings.text(
				mode === "production"
					? "https://shrill-sound-955c.cloudflareaccess.com"
					: "https://frame-test.cloudflareaccess.com",
			),
			POLICY_AUD: bindings.text(
				mode === "production"
					? "8195c3b5acdfdd74cb4f3ca75c50187699c0f7c95ae4095dac0ad833dc659714"
					: "frame-test-aud",
			),
			// DEV ONLY /mcp sign-in bypass: everyone on localhost is this made-up user. Never set in production.
			DEV_USER_EMAIL: mode !== "production" && bindings.text("dev@frame.test"),
		},
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
	},
}));
