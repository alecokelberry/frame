# Review guide

Read by `/code-review` and Claude's pull request reviews. `CLAUDE.md` has the project rules.

## Flag as important

- A route that skips `requireUser`, anything that could send the dev sign-in bypass (`DEV_USER_EMAIL`) or placeholder Access ids to production, or a secret, key or real data in the repo.
- An edit to a migration that already exists, or a schema change without a new migration.
- A type or schema defined twice instead of imported from `worker/db/issue-schema.ts`.
- A control with no accessible name, a hand-rolled `role=` where a UI SDK component exists, or text and controls below WCAG AA contrast in light or dark.
- A raw color or one-off spacing value instead of a token from `src/index.css`.

## Skip

- Formatting and import order (the formatter owns them).
- Generated or copied files: `.cloudflare/`, `.claude/skills/`, `migrations/meta/`, `pnpm-lock.yaml`.
- Missing comments, and test names or style.

Cap nits at three.
