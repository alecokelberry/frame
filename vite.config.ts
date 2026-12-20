import { readFileSync } from "node:fs";
import workersLint from "@cloudflare/oxlint-config/vite-plus";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import type { Plugin } from "vite";

// Inlines src/theme/boot.js into every page's <head> so the theme is set before first paint.
const themeBoot: Plugin = {
	name: "frame-theme-boot",
	transformIndexHtml: () => [
		{
			tag: "script",
			children: readFileSync("src/theme/boot.js", "utf8"),
			injectTo: "head",
		},
	],
};

export default defineConfig({
	plugins: [themeBoot, react(), tailwindcss(), cloudflare()],
	// The style guide is a second page, served at /design.
	environments: {
		client: {
			build: { rollupOptions: { input: { main: "index.html", design: "design.html" } } },
		},
	},
	resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
	// Skills are copied from other projects; leave them exactly as published.
	// Before each commit, format and lint just the staged files (the hook is .vite-hooks/pre-commit).
	staged: { "*": "vp check --fix" },
	fmt: { useTabs: true, ignorePatterns: [".claude/skills/**"] },
	lint: {
		extends: [workersLint],
		env: workersLint.env,
		ignorePatterns: [...workersLint.ignorePatterns, ".claude/skills/**"],
		options: { typeAware: true, typeCheck: true },
		overrides: [
			{
				// `import * as entrypoint` lets defineConfig infer the Worker's types.
				// cf only reads the entrypoint's path and doesn't load the module.
				files: ["cloudflare.config.ts"],
				rules: { "import/no-namespace": "off" },
			},
			{
				// shadcn generates these files; keep them close to upstream so `shadcn add` updates stay easy.
				files: ["src/components/ui/**"],
				rules: { "import/no-namespace": "off", "typescript/no-unsafe-type-assertion": "off" },
			},
			{
				// Maintenance scripts talk to the terminal.
				files: ["scripts/**"],
				rules: { "no-console": "off" },
			},
			{
				// Workers Logs captures console output from the Worker.
				files: ["worker/**"],
				rules: {
					"no-console": ["error", { allow: ["log", "warn", "error"] }],
				},
			},
		],
	},
});
