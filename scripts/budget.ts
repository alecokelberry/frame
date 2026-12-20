// Fails when a page's first load grows past budgets.json: `pnpm budget` (after `pnpm build`).
// Lower a number in budgets.json when a change shrinks a page; raise one only on purpose, in the pull
// request that grows it. First load is the page's scripts, preloaded scripts and stylesheet, gzipped, as the browser fetches them.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { z } from "zod";

const assets = ".cloudflare/output/v1/workers/default/assets";
const budgets = z
	.record(z.string(), z.object({ js: z.number(), css: z.number() }))
	.parse(JSON.parse(readFileSync("budgets.json", "utf8")));

const gzipKb = (file: string) => gzipSync(readFileSync(join(assets, file))).length / 1024;

let failed = false;
for (const [page, budget] of Object.entries(budgets)) {
	const html = readFileSync(join(assets, page), "utf8");
	const urls = (pattern: RegExp) =>
		[...html.matchAll(pattern)].map((match) => (match[1] ?? "").replace(/^\//, ""));
	const js = urls(/<(?:script[^>]*src|link rel="modulepreload"[^>]*href)="([^"]+)"/g);
	const css = urls(/<link rel="stylesheet"[^>]*href="([^"]+)"/g);
	const used = {
		js: js.reduce((sum, file) => sum + gzipKb(file), 0),
		css: css.reduce((sum, file) => sum + gzipKb(file), 0),
	};
	for (const kind of ["js", "css"] as const) {
		const over = used[kind] > budget[kind];
		failed ||= over;
		console.log(
			`${over ? "OVER" : "ok  "} ${page} ${kind}: ${used[kind].toFixed(1)} kB gzip (budget ${budget[kind]} kB)`,
		);
	}
}
if (failed) {
	console.error(
		"A page grew past its budget. Shrink it, or raise the number in budgets.json on purpose.",
	);
	process.exit(1);
}
