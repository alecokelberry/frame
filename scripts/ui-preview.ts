// Before and after screenshots for pull requests (the CI comment).
//   node scripts/ui-preview.ts shots <baseUrl> <outDir>
//   node scripts/ui-preview.ts report <beforeDir> <afterDir> <diffDir> <imageBaseUrl>   (prints the comment)
// The screens live in ui-shots.ts. To review a branch on this Mac instead, run `pnpm review`.
import { report, shots } from "./ui-shots.ts";

const [command, ...args] = process.argv.slice(2);
if (command === "shots" && args.length === 2) {
	await shots(args[0] ?? "", args[1] ?? "");
} else if (command === "report" && args.length === 4) {
	console.log(report(args[0] ?? "", args[1] ?? "", args[2] ?? "", args[3] ?? ""));
} else {
	console.error(
		"Usage: ui-preview.ts shots <baseUrl> <outDir> | report <before> <after> <diff> <imageBaseUrl>",
	);
	process.exit(1);
}
