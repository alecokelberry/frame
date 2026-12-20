// Lighthouse on the production build: `pnpm lighthouse` (builds, serves, audits, stops).
// Fails when a category score or a Core Web Vital passes its limit in `pages`. Phone settings with
// Lighthouse's default throttling, so the numbers are the slow case. Scores vary a little between
// runs: each page is measured three times and the median counts.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

import { freePort } from "./free-port.ts";

// A free port, not a fixed one: other sessions on this Mac may be running servers too.
const port = await freePort();
// Scores are 0 to 1 (higher is better); the metrics are limits in ms (lower is better).
// No SEO category: Frame sits behind a login and shouldn't be indexed. /design is the style guide,
// a big page nobody waits on, and CI machines time it too unevenly, so only its accessibility and
// best practices count. Tighten a number when a change earns it.
const pages = [
	{ path: "/issues", speed: { performance: 0.9, fcp: 1500, lcp: 4000, tbt: 300 } },
	{ path: "/design", speed: null },
];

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

async function runPnpm(args: Array<string>): Promise<void> {
	const child = spawn("pnpm", args, { stdio: "inherit" });
	await new Promise<void>((resolve, reject) => {
		child.on("exit", (code) =>
			code === 0 ? resolve() : reject(new Error(`pnpm ${args.join(" ")} failed`)),
		);
	});
}

// A fresh local database: once any passkey exists (e2e makes one) the setup code is refused.
rmSync(".cloudflare/state/v3/d1", { recursive: true, force: true });
await runPnpm(["db:migrate:local"]);
await runPnpm(["build", "--mode", "test"]);
const server = spawn("pnpm", ["exec", "vp", "preview", "--port", String(port), "--strictPort"], {
	detached: true,
	stdio: "ignore",
});
let failed = false;
try {
	await waitFor(`http://localhost:${port}/`);
	// The app asks for a sign-in, so audit it signed in: claim the made-up dev account, as e2e does.
	const claim = await fetch(`http://localhost:${port}/api/auth/setup/claim`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			code: "dev-setup-code",
			email: "lighthouse@frame.test",
			name: "Lighthouse",
		}),
	});
	if (!claim.ok) {
		throw new Error(`Could not sign in for the audit (${claim.status})`);
	}
	const cookie = claim.headers
		.getSetCookie()
		.map((entry) => entry.split(";")[0])
		.join("; ");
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
					extraHeaders: { Cookie: cookie },
					onlyCategories: ["performance", "accessibility", "best-practices"],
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
		const floors: Record<string, number> = { accessibility: 0.95, "best-practices": 0.95 };
		const ceilings: Record<string, number> = { "cumulative-layout-shift": 0.1 };
		if (page.speed) {
			floors.performance = page.speed.performance;
			ceilings["first-contentful-paint"] = page.speed.fcp;
			ceilings["largest-contentful-paint"] = page.speed.lcp;
			ceilings["total-blocking-time"] = page.speed.tbt;
		}
		for (const [category, floor] of Object.entries(floors)) {
			const score = median(runs.map((run) => run.categories[category]?.score ?? 0));
			const bad = score < floor;
			failed ||= bad;
			console.log(`${bad ? "FAIL" : "ok  "} ${category}: ${score} (at least ${floor})`);
		}
		for (const [audit, ceiling] of Object.entries(ceilings)) {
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
