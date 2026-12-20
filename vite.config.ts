import { readFileSync } from "node:fs";
import compression from "compression";
import workersLint from "@cloudflare/oxlint-config/vite-plus";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import type { Connect, Plugin } from "vite";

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

// `vp preview` sends everything uncompressed, but Cloudflare compresses text. Doing the same in
// preview makes local and CI audits (Lighthouse, the size budget's real-world cousin) honest.
const compressPreview: Plugin = {
	name: "frame-compress-preview",
	configurePreviewServer(server) {
		// compression() is typed for Express; Connect, which Vite uses, calls it the same way.
		// oxlint-disable-next-line typescript/no-unsafe-type-assertion, quality/no-chained-type-assertions
		server.middlewares.use(compression() as unknown as Connect.NextHandleFunction);
	},
};

export default defineConfig({
	plugins: [compressPreview, themeBoot, react(), tailwindcss(), cloudflare()],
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
				// fast-check has no default export.
				files: ["**/*.test.ts"],
				rules: { "import/no-namespace": "off" },
			},
			{
				// shadcn generates these files; keep them close to upstream so `shadcn add` updates stay easy.
				files: [
					"src/components/ui/**",
					"src/hooks/use-highlighted-code.ts",
					"src/hooks/use-mobile.ts",
					"src/lib/highlighter.tsx",
				],
				rules: {
					"import/no-namespace": "off",
					"import/consistent-type-specifier-style": "off",
					"typescript/no-import-type-side-effects": "off",
					"typescript/no-unsafe-type-assertion": "off",
					"typescript/no-unsafe-assignment": "off",
					"typescript/no-unsafe-member-access": "off",
					"typescript/no-unsafe-argument": "off",
					"typescript/no-unnecessary-type-assertion": "off",
					"typescript/array-type": "off",
					eqeqeq: "off",
					"unicorn/prefer-string-replace-all": "off",
					"quality/no-conditional-empty-object-spread": "off",
				},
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
