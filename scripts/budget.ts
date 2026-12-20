// Fails when a page's first load, or the Worker, grows past budgets.json: `pnpm budget` (after `pnpm build`).
// Lower a number in budgets.json when a change shrinks a page; raise one only on purpose, in the pull
// request that grows it. First load is the page's scripts, preloaded scripts and stylesheet, gzipped, as the browser fetches them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { z } from "zod";

const assets = ".cloudflare/output/v1/workers/default/assets";
const { pages, worker } = z
	.object({
		pages: z.record(z.string(), z.object({ js: z.number(), css: z.number() })),
		worker: z.object({ gzipKb: z.number(), startupMs: z.number() }),
	})
	.parse(JSON.parse(readFileSync("budgets.json", "utf8")));

const gzipKb = (file: string) => gzipSync(readFileSync(join(assets, file))).length / 1024;

let failed = false;
for (const [page, budget] of Object.entries(pages)) {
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

// The Worker: its gzipped size (the free plan allows 3 MB) and how long it takes to start (the limit
// is 1 s on Cloudflare; this is a local measurement, so the budget leaves room for slow machines).
const check = z
	.object({
		bundle: z.object({ gzipSizeBytes: z.number() }),
		startup: z.object({ activeTimeMs: z.number() }),
	})
	.parse(
		JSON.parse(
			execFileSync(
				"pnpm",
				[
					"exec",
					"cf",
					"workers",
					"check",
					"--prebuilt",
					"--outfile",
					".cloudflare/startup.cpuprofile",
				],
				{ encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
			),
		),
	);
const workerUsed = {
	gzipKb: check.bundle.gzipSizeBytes / 1024,
	startupMs: check.startup.activeTimeMs,
};
for (const [name, unit] of [
	["gzipKb", "kB gzip"],
	["startupMs", "ms to start"],
] as const) {
	const over = workerUsed[name] > worker[name];
	failed ||= over;
	console.log(
		`${over ? "OVER" : "ok  "} worker: ${workerUsed[name].toFixed(1)} ${unit} (budget ${worker[name]})`,
	);
}

if (failed) {
	console.error(
		"Something grew past its budget. Shrink it, or raise the number in budgets.json on purpose.",
	);
	process.exit(1);
}
