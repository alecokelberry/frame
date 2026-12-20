import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
	test: {
		projects: [
			{
				extends: false,
				plugins: [
					cloudflareTest(async () => ({
						config: true,
						// Tests get a fresh local D1 with the real migrations (schema and seed) applied.
						miniflare: {
							bindings: {
								TEST_MIGRATIONS: await readD1Migrations(
									new URL("./migrations", import.meta.url).pathname,
								),
							},
						},
					})),
				],
				test: {
					name: "worker",
					include: ["test/**/*.test.ts"],
					setupFiles: ["./test/apply-migrations.ts"],
				},
			},
			{
				extends: false,
				test: {
					name: "unit",
					include: ["src/**/*.test.ts", "worker/**/*.test.ts"],
					environment: "node",
					css: true,
				},
			},
			{
				extends: false,
				plugins: [react()],
				resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
				test: {
					name: "ui",
					include: ["src/**/*.test.tsx"],
					environment: "jsdom",
					setupFiles: ["./src/test/setup.ts"],
					css: false,
				},
			},
		],
	},
});
