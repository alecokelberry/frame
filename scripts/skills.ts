// Keeps the vendored skills in .claude/skills in step with their sources.
//   node scripts/skills.ts check              fail if a skill drifted or its package moved on
//   node scripts/skills.ts sync               re-copy skills that ship inside our npm packages
//   node scripts/skills.ts sync --upstream    also pull the newest skills from their GitHub repos
// sources.json says where each skill comes from; skills.lock.json records what is copied.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { z } from "zod";

const Skill = z.object({
	name: z.string(),
	path: z.string(),
	exclude: z.array(z.string()).optional(),
});
type Skill = z.infer<typeof Skill>;
const PackageSource = z.object({
	package: z.string(),
	resolveFrom: z.string().optional(),
	license: z.string(),
	licenseFile: z.string(),
	skills: z.array(Skill),
});
type PackageSource = z.infer<typeof PackageSource>;
const RepoSource = z.object({
	repo: z.string(),
	license: z.string(),
	licenseFile: z.string().optional(),
	upstreamLicense: z.string().optional(),
	skills: z.array(Skill),
});
const Sources = z.object({ packages: z.array(PackageSource), repos: z.array(RepoSource) });
const Lock = z.object({
	licenses: z.record(z.string(), z.string()),
	skills: z.record(
		z.string(),
		z.object({ source: z.string(), version: z.string(), hash: z.string() }),
	),
});
type Lock = z.infer<typeof Lock>;

const root = resolve(import.meta.dirname, "..");
const skillsDir = join(root, ".claude/skills");
const sourcesPath = join(skillsDir, "sources.json");
const lockPath = join(skillsDir, "skills.lock.json");
const ignored = new Set([".DS_Store", ".git"]);

const sources = Sources.parse(JSON.parse(readFileSync(sourcesPath, "utf8")));
const lock: Lock = existsSync(lockPath)
	? Lock.parse(JSON.parse(readFileSync(lockPath, "utf8")))
	: { licenses: {}, skills: {} };

function listFiles(dir: string, exclude: Array<string> = [], base = dir): Array<string> {
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => !ignored.has(entry.name))
		.flatMap((entry) => {
			const full = join(dir, entry.name);
			const rel = relative(base, full);
			if (exclude.includes(rel)) {
				return [];
			}
			return entry.isDirectory() ? listFiles(full, exclude, base) : [rel];
		})
		.toSorted();
}

function hashDir(dir: string, exclude: Array<string> = []): string {
	const hash = createHash("sha256");
	for (const file of listFiles(dir, exclude)) {
		hash.update(`${file}\0`);
		hash.update(readFileSync(join(dir, file)));
		hash.update("\0");
	}
	return hash.digest("hex");
}

function hashFile(path: string): string {
	return createHash("sha256").update(readFileSync(path)).digest("hex");
}

// Walks up from `from` looking for node_modules/<name>, so it also works for pnpm's nested layout.
function findPackageDir(name: string, from: string): string {
	for (let dir = from; ; dir = dirname(dir)) {
		const candidate = join(dir, "node_modules", name);
		if (existsSync(join(candidate, "package.json"))) {
			return realpathSync(candidate);
		}
		if (dirname(dir) === dir) {
			throw new Error(`${name} is not installed. Run pnpm install.`);
		}
	}
}

function packageDir(source: PackageSource): string {
	const from = source.resolveFrom
		? packageDir({ ...source, package: source.resolveFrom, resolveFrom: undefined })
		: root;
	return findPackageDir(source.package, from);
}

function packageVersion(dir: string): string {
	return z
		.object({ version: z.string() })
		.parse(JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))).version;
}

function copySkill(from: string, skill: Skill): void {
	const to = join(skillsDir, skill.name);
	rmSync(to, { recursive: true, force: true });
	cpSync(from, to, {
		recursive: true,
		filter: (path) => {
			const rel = relative(from, path);
			return !ignored.has(rel.split("/").at(-1) ?? "") && !(skill.exclude ?? []).includes(rel);
		},
	});
}

function git(args: Array<string>, cwd?: string): string {
	return execFileSync("git", args, {
		cwd,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "inherit"],
	}).trim();
}

function syncPackages(): void {
	for (const source of sources.packages) {
		const dir = packageDir(source);
		const version = packageVersion(dir);
		for (const skill of source.skills) {
			copySkill(join(dir, skill.path), skill);
			lock.skills[skill.name] = {
				source: source.package,
				version,
				hash: hashDir(join(skillsDir, skill.name)),
			};
			console.log(`${skill.name}: ${source.package}@${version}`);
		}
	}
}

function syncUpstream(): void {
	const tmp = mkdtempSync(join(tmpdir(), "skills-"));
	try {
		for (const source of sources.repos) {
			const clone = join(tmp, source.repo.replace("/", "_"));
			git(["clone", "--quiet", "--depth", "1", `https://github.com/${source.repo}.git`, clone]);
			const commit = git(["rev-parse", "HEAD"], clone);
			if (source.upstreamLicense) {
				const licenseHash = hashFile(join(clone, source.upstreamLicense));
				const known = lock.licenses[source.repo];
				if (known && known !== licenseHash) {
					throw new Error(
						`${source.repo}: its license file changed. Read it, then delete its "licenses" entry in skills.lock.json to accept.`,
					);
				}
				lock.licenses[source.repo] = licenseHash;
			}
			for (const skill of source.skills) {
				copySkill(join(clone, skill.path), skill);
				lock.skills[skill.name] = {
					source: source.repo,
					version: commit,
					hash: hashDir(join(skillsDir, skill.name)),
				};
				console.log(`${skill.name}: ${source.repo}@${commit.slice(0, 7)}`);
			}
		}
	} finally {
		rmSync(tmp, { recursive: true, force: true });
	}
}

function check(): Array<string> {
	const problems: Array<string> = [];
	const expected = new Set<string>();
	const all = [...sources.packages, ...sources.repos];

	for (const source of all) {
		const label = "package" in source ? source.package : source.repo;
		if (source.licenseFile && !existsSync(join(skillsDir, source.licenseFile))) {
			problems.push(`${label}: license file ${source.licenseFile} is missing`);
		}
		for (const skill of source.skills) {
			expected.add(skill.name);
			const entry = lock.skills[skill.name];
			const dir = join(skillsDir, skill.name);
			if (!entry || !existsSync(dir)) {
				problems.push(`${skill.name}: not vendored. Run pnpm skills:sync`);
			} else if (hashDir(dir) !== entry.hash) {
				problems.push(
					`${skill.name}: edited by hand or out of date with skills.lock.json. Revert it with git, or run pnpm skills:upstream`,
				);
			}
		}
	}

	for (const source of sources.packages) {
		const installed = packageVersion(packageDir(source));
		for (const skill of source.skills) {
			const locked = lock.skills[skill.name]?.version;
			if (locked !== installed) {
				problems.push(
					`${skill.name}: ${source.package} is ${installed} but the skill is from ${locked ?? "nothing"}. Run pnpm skills:sync`,
				);
			}
		}
	}

	for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
		const isSkill = entry.isDirectory() && existsSync(join(skillsDir, entry.name, "SKILL.md"));
		if (isSkill && !expected.has(entry.name)) {
			problems.push(`${entry.name}: has a SKILL.md but is not listed in sources.json`);
		}
	}
	return problems;
}

const [command = "check", ...flags] = process.argv.slice(2);

if (command === "sync") {
	syncPackages();
	if (flags.includes("--upstream")) {
		syncUpstream();
	}
	writeFileSync(lockPath, `${JSON.stringify(lock, null, "\t")}\n`);
	const problems = check();
	if (problems.length > 0) {
		console.error(problems.join("\n"));
		process.exit(1);
	}
	console.log("Skills are in sync.");
} else if (command === "check") {
	const problems = check();
	if (problems.length > 0) {
		console.error(problems.join("\n"));
		process.exit(1);
	}
	console.log(
		`All ${Object.keys(lock.skills).length} skills match skills.lock.json and the installed packages.`,
	);
} else {
	console.error(`Unknown command "${command}". Use check or sync [--upstream].`);
	process.exit(1);
}
