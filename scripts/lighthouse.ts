// Lighthouse on the production build: `pnpm lighthouse` (builds, serves, audits, stops).
// Fails when a category score or a Core Web Vital passes its limit in `pages`. Phone settings with
// Lighthouse's default throttling, so the numbers are the slow case. Scores vary a little between
// runs: each page is measured three times and the median counts.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { brotliCompressSync } from "node:zlib";
import { buffer } from "node:stream/consumers";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

// Not 4190: browsers refuse to connect to that port.
const port = 4195;
const upstreamPort = 4196;
// Scores are 0 to 1 (higher is better); the metrics are limits in ms (lower is better).
// No SEO category: Frame sits behind a login and shouldn't be indexed. /design is the style guide,
// a big page nobody waits on, so its limits are looser. Tighten a number when a change earns it.
const pages = [
	{ path: "/issues", performance: 0.9, fcp: 1500, lcp: 3600, tbt: 300 },
	{ path: "/design", performance: 0.85, fcp: 2700, lcp: 2700, tbt: 350 },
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

// `vp preview` sends everything uncompressed, but Cloudflare sends text as Brotli. Put a small
// proxy in front that does the same, so the transfer sizes Lighthouse throttles are the real ones.
const compressible = /^(text\/|application\/(javascript|json)|image\/svg)/;
const proxy = createServer((request, response) => {
	void (async () => {
		const sent = await buffer(request);
		// The host is fixed; only the path after it comes from the request.
		const path = (request.url ?? "/").replace(/^\//, "");
		const upstream = await fetch(`http://localhost:${upstreamPort}/${path}`, {
			method: request.method,
			headers: {
				cookie: request.headers.cookie ?? "",
				"content-type": request.headers["content-type"] ?? "",
			},
			body: request.method === "POST" ? sent : undefined,
			redirect: "manual",
		});
		const body = Buffer.from(await upstream.arrayBuffer());
		const headers = Object.fromEntries(upstream.headers);
		delete headers["content-encoding"];
		delete headers["content-length"];
		const text = compressible.test(headers["content-type"] ?? "");
		const payload = text ? brotliCompressSync(body) : body;
		response.writeHead(upstream.status, {
			...headers,
			"set-cookie": upstream.headers.getSetCookie(),
			...(text ? { "content-encoding": "br" } : null),
			"content-length": payload.length,
		});
		response.end(payload);
	})();
});
proxy.listen(port);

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
const server = spawn(
	"pnpm",
	["exec", "vp", "preview", "--port", String(upstreamPort), "--strictPort"],
	{
		detached: true,
		stdio: "ignore",
	},
);
let failed = false;
try {
	await waitFor(`http://localhost:${upstreamPort}/`);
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
		const floors = { performance: page.performance, accessibility: 0.95, "best-practices": 0.95 };
		const ceilings = {
			"first-contentful-paint": page.fcp,
			"largest-contentful-paint": page.lcp,
			"cumulative-layout-shift": 0.1,
			"total-blocking-time": page.tbt,
		};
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
	proxy.close();
	try {
		if (server.pid !== undefined) {
			process.kill(-server.pid, "SIGTERM");
		}
	} catch {
		// The server already stopped.
	}
}
process.exit(failed ? 1 : 0);
