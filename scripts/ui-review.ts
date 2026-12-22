// Review UI changes on this Mac, without waiting for CI: `pnpm review [--base <ref>] [--out <dir>]`.
// It builds the base (default origin/main) and this checkout, then writes to .ui-review/:
//   compare/   one image per changed screen: before on the left, after on the right
//   flows/     short MP4 videos of the key interactions, before and after (phone and desktop)
//   summary.md what changed
// A session attaches these files to its reply. To cover a new screen, add it to `screens` in
// ui-shots.ts; to cover a new interaction, add it to `flows` below.
import { execFileSync, spawn } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	openSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";

import { freePort } from "./free-port.ts";
import { compare, shots, signIn } from "./ui-shots.ts";

type Flow = { name: string; run: (page: Page, mobile: boolean) => Promise<void> };

// Key interactions, recorded on both builds. A flow that fails on the base (say the feature is new)
// just has no "before" video.
// The base build has a theme menu, this checkout a one-tap toggle: handle both.
async function switchTheme(page: Page, mode: "Dark" | "Light") {
	const toggle = page.getByRole("button", { name: "Dark theme", exact: true });
	if (await toggle.count()) {
		await toggle.click();
		return;
	}
	await page.getByRole("button", { name: /^Theme:/ }).click();
	await page.waitForTimeout(400);
	await page.getByRole("menuitemradio", { name: mode }).click();
}

const flows: Array<Flow> = [
	{
		// Open an issue from the list and go back: the title glides between the two.
		name: "open-issue",
		run: async (page) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(900);
			const list = page.getByRole("region", { name: "Issues" });
			await list.getByRole("link", { name: /Meeting room display/ }).click();
			await page.waitForTimeout(1200);
			await page.getByRole("link", { name: "All issues" }).click();
			await page.waitForTimeout(1200);
		},
	},
	{
		// Keys only: move down the list, open, edit, cancel, then start a new issue.
		name: "keyboard",
		run: async (page) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(900);
			for (const key of ["j", "j", "j", "k", "Enter", "e", "Escape", "c"]) {
				await page.keyboard.press(key);
				await page.waitForTimeout(800);
			}
		},
	},
	{
		name: "new-issue",
		run: async (page, mobile) => {
			await page.goto("/");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(600);
			if (mobile) {
				await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
				await page.waitForTimeout(500);
			}
			const sidebar = mobile
				? page.getByRole("dialog", { name: "Sidebar" })
				: page.locator("[data-slot=sidebar]");
			await sidebar.getByRole("button", { name: "New issue" }).click();
			const dialog = page.getByRole("dialog", { name: "New issue" });
			await dialog
				.getByRole("textbox", { name: "Title" })
				.pressSequentially("Printer is jammed", { delay: 50 });
			await page.waitForTimeout(500);
			await dialog.getByRole("button", { name: "Create issue" }).click();
			await page.getByRole("heading", { level: 1, name: "Printer is jammed" }).waitFor();
			await page.waitForTimeout(700);
			await page.getByRole("combobox", { name: "Status" }).click();
			await page.waitForTimeout(500);
			await page.getByRole("option", { name: "Done" }).click();
			await page.waitForTimeout(800);
		},
	},
	{
		// Edit an issue's text and priority in place. The base build has no Edit button, so it has no
		// "before" video.
		name: "edit-issue",
		run: async (page) => {
			await page.goto("/issues/FRM-4");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(700);
			await page.getByRole("button", { name: "Edit", exact: true }).click({ timeout: 3000 });
			await page.waitForTimeout(500);
			const title = page.getByRole("textbox", { name: "Title" });
			await title.fill("");
			await title.pressSequentially("Order wall-mount monitor arms", { delay: 40 });
			await page.getByRole("combobox", { name: "Priority" }).click();
			await page.waitForTimeout(500);
			await page.getByRole("option", { name: "High" }).click();
			await page.waitForTimeout(600);
			await page.getByRole("button", { name: "Save" }).click();
			await page
				.getByRole("heading", { level: 1, name: "Order wall-mount monitor arms" })
				.waitFor();
			await page.waitForTimeout(900);
		},
	},
	{
		name: "search-and-theme",
		run: async (page) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(600);
			await page
				.getByRole("searchbox", { name: "Search issues" })
				.pressSequentially("coffee", { delay: 70 });
			await page.waitForTimeout(800);
			await switchTheme(page, "Dark");
			await page.waitForTimeout(900);
			await switchTheme(page, "Light");
			await page.waitForTimeout(900);
		},
	},
	{
		// The Issues list: filter by status, search, then clear the search.
		name: "issues-list",
		run: async (page) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(700);
			// A tab in the library layout, a toggle button in the old card layout.
			const done = page
				.getByRole("tab", { name: "Done" })
				.or(page.getByRole("button", { name: "Done", exact: true }));
			await done.click();
			await page.waitForTimeout(900);
			const all = page
				.getByRole("tab", { name: "All" })
				.or(page.getByRole("button", { name: "All", exact: true }));
			await all.click();
			await page.waitForTimeout(700);
			await page
				.getByRole("searchbox", { name: "Search issues" })
				.pressSequentially("monitor", { delay: 70 });
			await page.waitForTimeout(900);
		},
	},
	{
		// A row's menu: mark an issue in progress, then done, and watch its status ring fill.
		name: "row-status",
		run: async (page) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(700);
			const trigger = page.getByRole("button", {
				name: "Actions for Add a dark roast to the coffee order",
			});
			for (const item of ["Mark as in progress", "Mark as done", "Mark as open"]) {
				await trigger.click({ force: true });
				await page.waitForTimeout(500);
				await page.getByRole("menuitem", { name: item }).click();
				await page.waitForTimeout(1000);
			}
			// The toast's Undo (new in the after build).
			const undo = page.getByRole("button", { name: "Undo" });
			if (await undo.count()) {
				await undo.first().click();
				await page.waitForTimeout(1200);
			}
		},
	},
	{
		// Search: type, then one Escape. The old build clears the text first and needs a second press.
		name: "search-escape",
		run: async (page, mobile) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(600);
			if (mobile) {
				await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
				await page.waitForTimeout(500);
			}
			await page.getByRole("button", { name: "Search", exact: true }).first().click();
			const box = page.getByRole("dialog", { name: "Search" }).getByRole("combobox");
			await box.waitFor();
			await page.waitForTimeout(500);
			await box.pressSequentially("monitor", { delay: 80 });
			await page.waitForTimeout(700);
			await page.keyboard.press("Escape");
			await page.waitForTimeout(1500);
		},
	},
	{
		// The account menu, then Settings: the list on a phone, Account on desktop, then Appearance.
		name: "account-and-settings",
		run: async (page, mobile) => {
			await page.goto("/issues");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(600);
			if (mobile) {
				await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
				await page.waitForTimeout(500);
			}
			await page.getByRole("button", { name: /^dev@frame\.test/ }).click();
			await page.waitForTimeout(1000);
			await page.getByRole(mobile ? "link" : "menuitem", { name: "Settings" }).click();
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(1000);
			await page.getByRole("link", { name: "Appearance" }).click();
			await page.getByRole("radio", { name: "Dark" }).waitFor();
			await page.waitForTimeout(800);
			await page.getByRole("radio", { name: "Dark" }).click();
			await page.waitForTimeout(1000);
			await page.getByRole("radio", { name: "Light" }).click();
			await page.waitForTimeout(800);
		},
	},
	{
		// Settings, Connect: the MCP address, then Copy.
		name: "connect-copy",
		run: async (page, mobile) => {
			await page.goto(mobile ? "/settings" : "/settings/connect");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(800);
			if (mobile) {
				await page.getByRole("link", { name: "Connect" }).click();
				await page.getByRole("heading", { level: 1, name: "Connect" }).waitFor();
				await page.waitForTimeout(800);
			}
			await page.getByRole("button", { name: "Copy" }).click();
			await page.getByRole("button", { name: "Copied" }).waitFor();
			await page.waitForTimeout(1200);
		},
	},
	{
		// Settings, Account: add passkeys (each a new test security key) until there are two, then
		// remove one. The database is shared by both devices' recordings, so count what is there.
		name: "passkeys",
		run: async (page) => {
			await page.goto("/settings/account");
			const region = page.getByRole("region", { name: "Passkeys" });
			const add = region.getByRole("button", { name: "Add a passkey" });
			await add.waitFor();
			await page.waitForTimeout(1000);
			const rows = region.getByRole("listitem");
			const cdp = await page.context().newCDPSession(page);
			await cdp.send("WebAuthn.enable");
			let key: string | undefined;
			while ((await rows.count()) < 2) {
				// Only the newest security key stays attached: Chrome refuses a passkey a key already has.
				if (key) {
					await cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId: key });
				}
				({ authenticatorId: key } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
					options: {
						protocol: "ctap2",
						transport: "usb",
						hasResidentKey: true,
						hasUserVerification: true,
						isUserVerified: true,
						automaticPresenceSimulation: true,
					},
				}));
				const before = await rows.count();
				await add.click();
				const deadline = Date.now() + 15_000;
				while ((await rows.count()) <= before) {
					if (Date.now() > deadline) {
						throw new Error("The passkey was not added");
					}
					await page.waitForTimeout(200);
				}
				await page.waitForTimeout(1200);
			}
			await rows
				.first()
				.getByRole("button", { name: /^Remove/ })
				.click();
			await page.waitForTimeout(900);
			await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
			await region.getByText("Passkey removed.").waitFor();
			await page.waitForTimeout(1500);
		},
	},
	{
		name: "edit-name",
		// A different name on each device, so the second recording still has a change to save.
		run: async (page, mobile) => {
			await page.goto("/settings/account");
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.waitForTimeout(800);
			const field = page.getByRole("textbox", { name: "Full name" });
			await field.click();
			await field.press("ControlOrMeta+a");
			const target = mobile ? "Pat Preview" : "Sam Sample";
			// Typing the name already saved (a second run on the same database) would change nothing.
			const next = (await field.inputValue()) === target ? `${target} Jr` : target;
			await field.pressSequentially(next, { delay: 80 });
			await page.waitForTimeout(600);
			await page.getByRole("button", { name: "Save" }).click();
			await page.getByText("Saved").waitFor();
			await page.waitForTimeout(1200);
		},
	},
];

const flowDevices = [
	{ name: "phone", viewport: { width: 390, height: 844 }, mobile: true, videoWidth: 390 },
	{ name: "desktop", viewport: { width: 1280, height: 800 }, mobile: false, videoWidth: 960 },
] as const;

const { values } = parseArgs({
	options: {
		base: { type: "string", default: "origin/main" },
		out: { type: "string", default: ".ui-review" },
	},
});
const root = process.cwd();
const out = join(root, values.out);

function run(command: string, args: Array<string>, cwd: string): string {
	return execFileSync(command, args, {
		cwd,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "inherit"],
	});
}

const sleep = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

async function waitFor(url: string): Promise<void> {
	for (let i = 0; i < 60; i++) {
		try {
			if ((await fetch(url)).ok) {
				return;
			}
		} catch {
			// not up yet
		}
		await sleep(1000);
	}
	throw new Error(`Nothing answered at ${url}`);
}

// Builds `dir` and serves it on a free port while `whileUp` runs. One server at a time: both would
// claim the same inspector port.
async function serve(dir: string, whileUp: (baseUrl: string) => Promise<void>): Promise<void> {
	// A fresh database: setup is refused once any passkey exists (an e2e run leaves one).
	rmSync(join(dir, ".cloudflare/state/v3/d1"), { recursive: true, force: true });
	run("pnpm", ["db:migrate:local"], dir);
	run("pnpm", ["build", "--mode", "test"], dir);
	const port = await freePort();
	const server = spawn("pnpm", ["exec", "vp", "preview", "--port", String(port), "--strictPort"], {
		cwd: dir,
		detached: true,
		// The server's log, for when a screenshot can't connect.
		stdio: ["ignore", openSync(join(out, `server-${port}.log`), "w"), "inherit"],
	});
	try {
		const baseUrl = `http://localhost:${port}`;
		await waitFor(baseUrl);
		await whileUp(baseUrl);
	} finally {
		try {
			if (server.pid !== undefined) {
				process.kill(-server.pid, "SIGTERM");
			}
		} catch {
			// The server already stopped (its port was taken, say); the error that matters is above.
		}
		await sleep(1500);
	}
}

// Setup (how each recording signs in) is closed once any passkey exists, so a flow that adds
// passkeys must not leave them behind for the next recording. This clears them from the server's
// local D1 file.
function clearPasskeys(serverDir: string): void {
	const folder = join(serverDir, ".cloudflare/state/v3/d1/miniflare-D1DatabaseObject");
	for (const file of readdirSync(folder)) {
		if (file.endsWith(".sqlite") && file !== "metadata.sqlite") {
			const database = new DatabaseSync(join(folder, file));
			try {
				database.exec("DELETE FROM passkey");
			} finally {
				database.close();
			}
		}
	}
}

async function recordFlows(baseUrl: string, dir: string, serverDir: string): Promise<void> {
	mkdirSync(dir, { recursive: true });
	const browser = await chromium.launch();
	try {
		for (const flow of flows) {
			for (const device of flowDevices) {
				const videos = mkdtempSync(join(tmpdir(), "frame-video-"));
				const context = await browser.newContext({
					baseURL: baseUrl,
					viewport: device.viewport,
					isMobile: device.mobile,
					hasTouch: device.mobile,
					colorScheme: "light",
					permissions: ["clipboard-read", "clipboard-write"],
					recordVideo: { dir: videos, size: device.viewport },
				});
				await context.addInitScript(() => localStorage.setItem("frame-theme", "light"));
				await signIn(context, baseUrl);
				const page = await context.newPage();
				const video = page.video();
				let failure: unknown;
				try {
					await flow.run(page, device.mobile);
				} catch (error) {
					failure = error;
				}
				await context.close();
				clearPasskeys(serverDir);
				const source = await video?.path();
				if (failure === undefined && source !== undefined) {
					// H.264 in yuv420p with the index up front plays inline on iOS; the sizes must be even.
					const filter = `fps=30,scale=${device.videoWidth}:-2:flags=lanczos,format=yuv420p`;
					run(
						"ffmpeg",
						[
							"-y",
							"-loglevel",
							"error",
							"-i",
							source,
							"-vf",
							filter,
							"-c:v",
							"libx264",
							"-crf",
							"23",
							"-movflags",
							"+faststart",
							"-an",
							join(dir, `${flow.name}-${device.name}.mp4`),
						],
						root,
					);
				} else {
					console.warn(
						`Flow ${flow.name} (${device.name}) failed: ${String(failure).split("\n")[0]}`,
					);
				}
				rmSync(videos, { recursive: true, force: true });
			}
		}
	} finally {
		await browser.close();
	}
}

// Before and after side by side, with the image that exists when the screen is new or gone.
function sideBySide(beforeDir: string, afterDir: string, name: string, target: string): void {
	const read = (dir: string) =>
		existsSync(join(dir, name)) ? PNG.sync.read(readFileSync(join(dir, name))) : undefined;
	const images = [read(beforeDir), read(afterDir)];
	const gap = 32;
	const width = images.reduce((sum, image) => sum + (image?.width ?? 0), 0) + gap;
	const height = Math.max(...images.map((image) => image?.height ?? 0));
	const canvas = new PNG({ width, height });
	canvas.data.fill(0x80);
	let x = 0;
	for (const image of images) {
		if (image) {
			PNG.bitblt(image, canvas, 0, 0, image.width, image.height, x, 0);
		}
		x += (image?.width ?? 0) + gap;
	}
	writeFileSync(target, PNG.sync.write(canvas));
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const beforeShots = join(out, "shots", "before");
const afterShots = join(out, "shots", "after");
const base = mkdtempSync(join(tmpdir(), "frame-base-"));
try {
	run("git", ["fetch", "--quiet", "origin"], root);
	console.log(`Base: ${values.base}`);
	run("git", ["worktree", "add", "--detach", base, values.base], root);
	run("pnpm", ["install", "--frozen-lockfile"], base);

	await serve(base, async (url) => {
		await shots(url, beforeShots);
		await recordFlows(url, join(out, "flows", "before"), base);
	});
	await serve(root, async (url) => {
		await shots(url, afterShots);
		await recordFlows(url, join(out, "flows", "after"), root);
	});
} finally {
	try {
		run("git", ["worktree", "remove", "--force", base], root);
	} catch {
		rmSync(base, { recursive: true, force: true });
	}
}

const results = compare(beforeShots, afterShots, join(out, "shots", "diff"));
mkdirSync(join(out, "compare"), { recursive: true });
for (const result of results) {
	sideBySide(beforeShots, afterShots, result.name, join(out, "compare", result.name));
}

const lines = [
	"# UI review",
	"",
	`Base: ${values.base}. Before on the left, after on the right.`,
	"",
];
if (results.length === 0) {
	lines.push("No visual change on any screen.");
} else {
	lines.push("Changed screens (phone first):", "");
	for (const result of results.toSorted(
		(a, b) => Number(a.name.includes("desktop")) - Number(b.name.includes("desktop")),
	)) {
		lines.push(`- compare/${result.name} (${result.status})`);
	}
}
lines.push("", "Interactions (before and after):", "");
for (const kind of ["before", "after"]) {
	const dir = join(out, "flows", kind);
	for (const file of existsSync(dir) ? readdirSync(dir).toSorted() : []) {
		lines.push(`- flows/${kind}/${file}`);
	}
}
writeFileSync(join(out, "summary.md"), `${lines.join("\n")}\n`);
console.log(`\n${lines.join("\n")}\n\nFiles are in ${out}`);
