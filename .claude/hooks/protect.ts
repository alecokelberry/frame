// PreToolUse: stops edits to files that must only change through their own tool.
// Exit 2 blocks the edit and sends the message on stderr back to Claude.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { z } from "zod";

const input = z
	.object({ tool_input: z.object({ file_path: z.string() }) })
	.parse(JSON.parse(readFileSync(0, "utf8")));
const root = process.env["CLAUDE_PROJECT_DIR"] ?? process.cwd();
const file = relative(root, resolve(root, input.tool_input.file_path));

const rules: Array<{ matches: (path: string) => boolean; reason: string }> = [
	{
		matches: (path) => path.startsWith("migrations/") && !path.startsWith("migrations/meta/"),
		reason:
			"A migration that exists may already be applied. Change worker/db/schema.ts and run `pnpm db:generate --name <change>` to write a new one.",
	},
	{
		matches: (path) => path === "pnpm-lock.yaml",
		reason: "The lockfile changes through pnpm (`pnpm add`, `pnpm update`), not by hand.",
	},
	{
		matches: (path) =>
			/^\.claude\/skills\/[^/]+\//.test(path) &&
			!path.startsWith(".claude/skills/pnpm-") &&
			!path.startsWith(".claude/skills/LICENSES/"),
		reason:
			"Skills are copied from their source. Change .claude/skills/sources.json and run `pnpm skills:upstream`; do not edit a copy.",
	},
];

function isTracked(path: string): boolean {
	try {
		execFileSync("git", ["ls-files", "--error-unmatch", "--", path], {
			cwd: root,
			stdio: "ignore",
		});
		return true;
	} catch {
		return false;
	}
}

const rule = rules.find((candidate) => candidate.matches(file));
// New files are fine; only files Git already knows are protected.
if (rule && isTracked(file)) {
	process.stderr.write(`Blocked an edit to ${file}. ${rule.reason}\n`);
	process.exit(2);
}
