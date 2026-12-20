// The tests Stryker runs against its mutants. They are the fast ones that run in Node or jsdom:
// Stryker can't instrument code running inside workerd.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [react()],
	resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
	test: {
		include: [
			"worker/access.test.ts",
			"worker/auth-rules.test.ts",
			"src/lib/initials.test.ts",
			"src/lib/time.test.ts",
			"src/theme/**/*.test.ts*",
			"src/design/contrast.test.ts",
			"src/components/theme-toggle.test.tsx",
		],
		// The contrast test reads index.css, which also pins the browser chrome colors.
		css: true,
		setupFiles: ["./src/test/setup.ts"],
		environment: "jsdom",
	},
});
