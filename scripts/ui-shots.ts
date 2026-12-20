// Shared by the CI comment (ui-preview.ts) and the local review (ui-review.ts):
// every screen on a phone and a desktop, in light and dark, and a pixel diff of two sets.
// To cover a new screen, add it to `screens`.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "@playwright/test";
import type { BrowserContext } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

// signedOut screens are shot in a browser with no session; the rest are signed in first.
export const screens: Array<{ name: string; path: string; signedOut?: boolean }> = [
	{ name: "issues", path: "/issues" },
	{ name: "projects", path: "/projects" },
	{ name: "settings-list", path: "/settings" },
	{ name: "settings-appearance", path: "/settings/appearance" },
	{ name: "settings-account", path: "/settings/account" },
	{ name: "settings-connect", path: "/settings/connect" },
	{ name: "design", path: "/design" },
	{ name: "sign-in", path: "/", signedOut: true },
];
export const devices = [
	{ name: "phone", viewport: { width: 390, height: 844 }, scale: 2, mobile: true },
	{ name: "desktop", viewport: { width: 1440, height: 900 }, scale: 1, mobile: false },
] as const;
export const themes = ["light", "dark"] as const;
// Fewer changed pixels than this (as a share of the image) is rendering noise, not a change.
const noise = 0.0002;

export async function shots(baseUrl: string, outDir: string): Promise<void> {
	mkdirSync(outDir, { recursive: true });
	const browser = await chromium.launch();
	try {
		for (const device of devices) {
			for (const theme of themes) {
				const options = {
					viewport: device.viewport,
					deviceScaleFactor: device.scale,
					isMobile: device.mobile,
					hasTouch: device.mobile,
					colorScheme: theme,
					reducedMotion: "reduce",
				} as const;
				const context = await browser.newContext(options);
				const signedOutContext = await browser.newContext(options);
				for (const each of [context, signedOutContext]) {
					await each.addInitScript((value) => localStorage.setItem("frame-theme", value), theme);
				}
				await signIn(context, baseUrl);
				for (const screen of screens) {
					const page = await (screen.signedOut ? signedOutContext : context).newPage();
					await page.goto(new URL(screen.path, baseUrl).href);
					// A screen this build doesn't have yet (a new page in the branch) has no heading: skip it,
					// and the report lists it as new.
					const found = await page
						.getByRole("heading", { level: 1 })
						.waitFor({ timeout: 8000 })
						.then(
							() => true,
							() => false,
						);
					if (!found) {
						await page.close();
						continue;
					}
					await page.waitForLoadState("networkidle");
					await page.screenshot({
						path: join(outDir, `${screen.name}-${device.name}-${theme}.png`),
						fullPage: true,
						animations: "disabled",
						caret: "hide",
						// The API card shows the time it answered.
						mask: [page.getByText(/Answered at/)],
						maskColor: "#808080",
					});
					await page.close();
				}
				await context.close();
				await signedOutContext.close();
			}
		}
	} finally {
		await browser.close();
	}
}

// Signs a browser in with the dev setup code. Builds from before Better Auth have no such
// endpoint and sign localhost in on their own, so the answer doesn't matter.
export async function signIn(context: BrowserContext, baseUrl: string): Promise<void> {
	await context.request.post(new URL("/api/auth/setup/claim", baseUrl).href, {
		data: { code: "dev-setup-code", email: "dev@frame.test", name: "Preview User" },
	});
}

export type Result = { name: string; status: "changed" | "new" | "removed"; changed?: number };

export function compare(beforeDir: string, afterDir: string, diffDir: string): Array<Result> {
	mkdirSync(diffDir, { recursive: true });
	const names = new Set([...readdirSync(beforeDir), ...readdirSync(afterDir)]);
	const results: Array<Result> = [];
	for (const name of [...names].filter((file) => file.endsWith(".png")).toSorted()) {
		const before = join(beforeDir, name);
		const after = join(afterDir, name);
		if (!existsSync(before)) {
			results.push({ name, status: "new" });
		} else if (!existsSync(after)) {
			results.push({ name, status: "removed" });
		} else {
			const a = PNG.sync.read(readFileSync(before));
			const b = PNG.sync.read(readFileSync(after));
			if (a.width !== b.width || a.height !== b.height) {
				results.push({ name, status: "changed", changed: 1 });
				continue;
			}
			const diff = new PNG({ width: a.width, height: a.height });
			const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
			if (pixels / (a.width * a.height) > noise) {
				writeFileSync(join(diffDir, name), PNG.sync.write(diff));
				results.push({ name, status: "changed", changed: pixels / (a.width * a.height) });
			}
		}
	}
	return results;
}

export function report(
	beforeDir: string,
	afterDir: string,
	diffDir: string,
	imageBase: string,
): string {
	const results = compare(beforeDir, afterDir, diffDir);
	const total = readdirSync(afterDir).filter((file) => file.endsWith(".png")).length;
	const lines = ["<!-- ui-preview -->", "## UI before and after", ""];
	if (results.length === 0) {
		lines.push(`No visual change in ${total} screenshots (phone and desktop, light and dark).`);
		return lines.join("\n");
	}
	lines.push(`${results.length} of ${total} screenshots changed. Phone first.`, "");
	const cell = (kind: string, name: string) =>
		`<img src="${imageBase}/${kind}/${name}" width="${name.includes("-phone-") ? 240 : 420}" alt="${kind} ${name}">`;
	for (const device of ["phone", "desktop"]) {
		for (const result of results.filter((item) => item.name.includes(`-${device}-`))) {
			const label = result.name.replace(".png", "").replaceAll("-", " ");
			lines.push(
				`<details${device === "phone" ? " open" : ""}><summary><b>${label}</b> (${result.status})</summary>`,
				"",
			);
			const before = result.status === "new" ? "(none)" : cell("before", result.name);
			const after = result.status === "removed" ? "(removed)" : cell("after", result.name);
			lines.push("| Before | After |", "| --- | --- |", `| ${before} | ${after} |`, "");
			if (result.status === "changed" && existsSync(join(diffDir, result.name))) {
				lines.push(`Changed pixels, in red: ${cell("diff", result.name)}`, "");
			}
			lines.push("</details>", "");
		}
	}
	return lines.join("\n");
}
