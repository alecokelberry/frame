// Stop: Claude can't finish while the checks fail. Exit 2 sends the output back to it.
// Skipped when nothing but docs changed. The end-to-end tests stay in CI: they take minutes.
import { spawnSync } from "node:child_process";

const root = process.env["CLAUDE_PROJECT_DIR"] ?? process.cwd();
const status = spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" });
const changed = status.stdout
	.split("\n")
	.filter(Boolean)
	.map((line) => line.slice(3));

if (changed.every((file) => file.endsWith(".md"))) {
	process.exit(0);
}

for (const args of [["run", "check"], ["test"]]) {
	const result = spawnSync("pnpm", args, { cwd: root, encoding: "utf8" });
	if (result.status !== 0) {
		process.stderr.write(`\`pnpm ${args.join(" ")}\` failed:\n${result.stdout}${result.stderr}\n`);
		process.exit(2);
	}
}
