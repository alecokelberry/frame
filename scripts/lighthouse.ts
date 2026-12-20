// Lighthouse on the production build: `pnpm lighthouse` (builds, serves, audits, stops).
// Fails when a category score or a Core Web Vital passes its limit in `pages`. Phone settings with
// Lighthouse's default throttling, so the numbers are the slow case. Scores vary a little between
// runs: each page is measured three times and the median counts.
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

// Not 4190: browsers refuse to connect to that port.
const port = 4195;
const pages = [{ path: "/issues" }, { path: "/design" }];
// Scores are 0 to 1 (higher is better); the metrics are limits (lower is better).
// No SEO category: Frame sits behind a login and shouldn't be indexed.
const minimum = { performance: 0.9, accessibility: 0.95, "best-practices": 0.95 };
const limit = {
	"first-contentful-paint": 2200,
	"largest-contentful-paint": 2500,
	"cumulative-layout-shift": 0.1,
	"total-blocking-time": 300,
};

async function waitFor(url: string): Promise<void> {
	let last = "no answer";
	for (let i = 0; i < 60; i++) {
		try {
			const response = await fetch(url);
			if (response.ok) {
				return;
			}
			last = `status ${response.status}`;
		} catch (error) {
			last = String(error);
		}
		await sleep(1000);
	}
	throw new Error(`Nothing answered at ${url}: ${last}`);
}

const median = (values: Array<number>) =>
	values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const build = spawn("pnpm", ["build", "--mode", "test"], { stdio: "inherit" });
await new Promise<void>((resolve, reject) => {
	build.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("Build failed"))));
});
const server = spawn("pnpm", ["exec", "vp", "preview", "--port", String(port), "--strictPort"], {
	detached: true,
	stdio: "ignore",
});
let failed = false;
try {
	await waitFor(`http://localhost:${port}/`);
	for (const page of pages) {
		const runs = [];
		for (let i = 0; i < 3; i++) {
			// A fresh Chrome for every run, so nothing carries over: Playwright's own build, headless.
			const chrome = await launch({
				chromePath: chromium.executablePath(),
				chromeFlags: ["--headless=new", "--no-sandbox"],
			});
			let result;
			try {
				result = await lighthouse(`http://localhost:${port}${page.path}`, {
					port: chrome.port,
					output: "json",
					logLevel: "error",
					onlyCategories: Object.keys(minimum),
				});
			} finally {
				chrome.kill();
			}
			if (result?.lhr.runtimeError) {
				throw new Error(
					`Lighthouse could not audit ${page.path}: ${result.lhr.runtimeError.message}`,
				);
			}
			if (result) {
				runs.push(result.lhr);
			}
		}
		console.log(`\n${page.path}`);
		for (const [category, floor] of Object.entries(minimum)) {
			const score = median(runs.map((run) => run.categories[category]?.score ?? 0));
			const bad = score < floor;
			failed ||= bad;
			console.log(`${bad ? "FAIL" : "ok  "} ${category}: ${score} (at least ${floor})`);
		}
		for (const [audit, ceiling] of Object.entries(limit)) {
			const value = median(runs.map((run) => run.audits[audit]?.numericValue ?? 0));
			const bad = value > ceiling;
			failed ||= bad;
			console.log(
				`${bad ? "FAIL" : "ok  "} ${audit}: ${Math.round(value * 1000) / 1000} (at most ${ceiling})`,
			);
		}
	}
} finally {
	try {
		if (server.pid !== undefined) {
			process.kill(-server.pid, "SIGTERM");
		}
	} catch {
		// The server already stopped.
	}
}
process.exit(failed ? 1 : 0);
