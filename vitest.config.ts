import { cloudflareTest } from "@cloudflare/vitest-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
	test: {
		projects: [
			{
				extends: false,
				plugins: [cloudflareTest({ config: true })],
				test: { name: "worker", include: ["test/**/*.test.ts"] },
			},
			{
				extends: false,
				test: { name: "unit", include: ["src/**/*.test.ts"], environment: "node", css: true },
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
