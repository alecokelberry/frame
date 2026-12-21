import { defineConfig, devices } from "@playwright/test";

// Another checkout may already be serving 4173; E2E_PORT picks a different one.
const port = Number(process.env.E2E_PORT ?? 4173);
// Saved by e2e/auth.setup.ts: a signed-in browser per project, so each test doesn't sign in again.
const signedIn = (project: string) => `test-results/signed-in-${project}.json`;

export default defineConfig({
	testDir: "e2e",
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? [["github"], ["list"]] : "list",
	use: { baseURL: `http://localhost:${port}`, trace: "off" },
	projects: [
		{ name: "setup", testMatch: /auth\.setup\.ts/ },
		{
			name: "desktop",
			testIgnore: [/auth\.setup\.ts/, /passkeys\.spec\.ts/],
			dependencies: ["setup"],
			use: {
				...devices["Desktop Chrome"],
				viewport: { width: 1440, height: 900 },
				storageState: signedIn("desktop"),
			},
		},
		{
			name: "phone",
			testIgnore: [/auth\.setup\.ts/, /passkeys\.spec\.ts/],
			dependencies: ["setup"],
			use: {
				...devices["Desktop Chrome"],
				viewport: { width: 390, height: 844 },
				isMobile: true,
				hasTouch: true,
				storageState: signedIn("phone"),
			},
		},
		{
			// Adds passkeys, which closes setup for everyone, so it waits for every other test.
			name: "passkeys",
			testMatch: /passkeys\.spec\.ts/,
			dependencies: ["desktop", "phone"],
			use: {
				...devices["Desktop Chrome"],
				viewport: { width: 1440, height: 900 },
				storageState: signedIn("desktop"),
			},
		},
	],
	webServer: {
		// A fresh local database each run: once a passkey exists, setup refuses everyone.
		command: `rm -rf .cloudflare/state/v3/d1 && pnpm db:migrate:local && pnpm build --mode test && pnpm exec vp preview --port ${port} --strictPort`,
		url: `http://localhost:${port}`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
});
