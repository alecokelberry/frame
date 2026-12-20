// PostToolUse: formats the file Claude just edited, so the formatter never needs remembering.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { z } from "zod";

const input = z
	.object({ tool_input: z.object({ file_path: z.string() }) })
	.parse(JSON.parse(readFileSync(0, "utf8")));
const root = process.env["CLAUDE_PROJECT_DIR"] ?? process.cwd();
const file = relative(root, resolve(root, input.tool_input.file_path));

const formatted = /\.(ts|tsx|js|mjs|json|jsonc|css|html|md|yml|yaml)$/;
const skipped = /^(node_modules|\.cloudflare|migrations|\.claude\/skills)\//;

if (!file.startsWith("..") && formatted.test(file) && !skipped.test(file)) {
	try {
		execFileSync("node_modules/.bin/vp", ["fmt", "--no-error-on-unmatched-pattern", file], {
			cwd: root,
			stdio: "ignore",
		});
	} catch {
		// A file that doesn't parse yet is the type check's job to report.
	}
}
