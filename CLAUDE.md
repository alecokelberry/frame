# Frame

You're taking over my project "Frame". Save this brief as CLAUDE.md in the repo and keep it current.

## What it is

My own small version of an internal company app, built to learn. I'm a junior engineer. You write the code; I direct and review.

## How we work

- One small slice at a time. Nothing beyond the slice.
- Explain each decision in one plain sentence.
- Check current docs before each slice. Use latest stable versions.
- If a step fails, show the error and your fix first.
- Stop after each slice and tell me what's next.

## Stack (add each piece only when its slice needs it)

- Platform: Cloudflare Workers, cf CLI, D1
- Language: TypeScript strict, Vite, pnpm
- API: Hono, Drizzle, Zod
- Screens: React, TanStack Router + Query, TanStack DB
- UI: shadcn on the UI SDK base, Tailwind, my own tokens
- Login: Better Auth (passkeys) for the app; Cloudflare Access still guards `/mcp`
- Checks: types, Vitest, Playwright, then fast-check and Stryker
- Agents: MCP server via Cloudflare's Agents SDK

## Slices

1. Hello: Worker returns "Hello from Frame", deployed
2. Shell: sidebar, top bar, empty main area
3. Checks: types, lint, tests, CI, repo rules
4. Handshake: a screen calls the API with shared types
   - Design system pass: gold-on-warm-neutral tokens, light/dark, every component and state, `/design`
5. First table: D1, migrations, one list screen
6. Login
7. MCP

## Rules

- Public GitHub repo named "frame". Never commit secrets, keys or real data. Made-up sample data only.
- Cloudflare free plan. Ask before anything paid. The account is on Zero Trust Free, Workers Free and D1 Free, with a card on file (Zero Trust asked for one), so usage past a free limit could be billed: enable nothing paid and add nothing metered without asking Alec.
- Use the Cloudflare connector for account-side work. Use the cf CLI to build and deploy.
- If something needs me to sign in, stop and tell me what to click. Never ask me to paste a token.

## Checks

| Command              | What it runs                                                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run check`     | Format, lint and types for the Worker, app, tests and configs                                                                                                                                                 |
| `pnpm run typecheck` | Types only                                                                                                                                                                                                    |
| `pnpm test`          | Vitest: the Worker (workerd), the UI (jsdom), contrast (Node)                                                                                                                                                 |
| `pnpm e2e`           | Playwright on the production build, desktop and phone, with axe scans (WCAG 2.2 AA) in light, dark and high contrast                                                                                          |
| `pnpm mutate`        | Stryker mutation tests on auth, initials, time and theme (must score 99%+)                                                                                                                                    |
| `pnpm tokens`        | Regenerate `tokens/frame.tokens.json` (DTCG 2025.10) from `src/index.css`                                                                                                                                     |
| `pnpm knip`          | Unused files, exports and dependencies                                                                                                                                                                        |
| `pnpm budget`        | Fails if a page's first load (gzipped JS and CSS), the Worker's gzipped size or its startup time (`cf workers check`) passes `budgets.json` (run after `pnpm build`)                                          |
| `pnpm lighthouse`    | Builds, serves and audits `/issues` and `/design` on a phone profile; fails below the scores or over the Web Vitals limits in `scripts/lighthouse.ts` (CI runs it; the limits tighten as the app gets faster) |

## Database

D1 database `frame-db`, id `6b6100e6-b11f-4478-be23-5d19fbd2fdad` (an identifier, not a secret), bound as `DB`. The tables live in `worker/db/schema.ts` (issue shapes shared with the app are in `worker/db/issue-schema.ts`, which has no database code so the app can import it); migrations in `migrations/` include a made-up seed.

**Issues** (`issues` table, `worker/issues.ts`) belong to a person: the key is (`user_id`, `number`) and the id the app shows is `FRM-<number>`, numbered from 1 for each person. Every query takes the signed-in user's id, so nobody can reach another's rows. A person with no issues gets the eight made-up sample ones the first time they list them (the samples are dated back from now, so they live in `worker/issues.ts`, not in a migration). API: `GET /api/issues` (`q`, `status`, `priority`, `pinned`, `since`, `sort`, `limit`), `POST /api/issues`, `PATCH /api/issues/:id` (title, description, status, priority, pinned; pinning isn't activity, so it keeps `updatedAt`). The app loads the whole list once (TanStack Query, `src/lib/issues.ts`) and filters Recents and search in the browser; status and pin changes are optimistic and rolled back on an error, filing waits for the server. If one person ever has thousands of issues, move the list to server-side filtering and paging.

| Command                                                                 | What it does                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------- |
| `pnpm db:generate --name <change>`                                      | Write a SQL migration from a schema change         |
| `pnpm db:migrate:local`                                                 | Apply migrations to local D1 (dev, e2e)            |
| `pnpm exec cf d1 migrations apply 6b6100e6-b11f-4478-be23-5d19fbd2fdad` | Apply migrations to the live database, after merge |

Worker tests apply the same migrations to a fresh local D1 on every run.

CI (`.github/workflows/ci.yml`) runs check, skills check, knip, test, mutation tests, e2e, Lighthouse and the budgets on every pull request and push to main; `.github/workflows/secrets.yml` scans the whole history for secrets with gitleaks (`.gitleaks.toml` holds the one allowed false positive). `main` only changes through a pull request whose `checks` job passed.

## Login

Better Auth (`worker/auth.ts`, 1.7.x) signs the app in with passkeys. Users, sessions and passkeys live in D1 (`worker/db/auth-schema.ts`; `user` is the table account features build on). There are no passwords and no public sign-up: the Free plan's 10 ms CPU limit is too small for password hashing, and there is no email service to prove an address.

- **First account:** the `SETUP_CODE` secret lets someone make an account at `/api/auth/setup/claim` (the "First time here? Set up" form), which signs them in so they can add a passkey. Once any passkey exists the endpoint refuses everyone, and the secret should be deleted too. Until then an email can be claimed again, so a half-finished setup can be redone.
- **Secrets:** `BETTER_AUTH_SECRET` and `SETUP_CODE` are Worker secrets (`cf workers secrets update`), never in the repo. `cloudflare.config.ts` gives made-up values only outside production, and CI fails if the production build contains them.
- **API:** every `/api/*` route except `/api/auth/*` needs a session (`requireUser`). `/api/me` returns `{ id, email, name }`; the app shows the sign-in screen when it answers 401 (`AuthGate`).
- **Passkeys:** the site is the host of `APP_URL` (production) or of the request (dev, tests). Add more from the account menu.
- **Dev and tests:** there is no sign-in bypass for `/api` any more. Worker tests use `test/sign-in.ts`; e2e signs in once in `e2e/auth.setup.ts` (made-up `e2e-desktop@frame.test` and `e2e-phone@frame.test`, one account per Playwright project so their issues stay apart; setup code `dev-setup-code`), and the passkey flow runs against Chrome's virtual authenticator.
- **`/mcp`:** still behind Cloudflare Access (`worker/access.ts`: signed token checked against the team's keys, audience `POLICY_AUD`, issuer `TEAM_DOMAIN`). The Access application must cover `/mcp` only, so the app's own sign-in isn't doubled. `DEV_USER_EMAIL` is the local-only `/mcp` bypass. Moving `/mcp` to Better Auth's MCP plugin is a later slice.

## MCP

`/mcp` is an MCP server (Agents SDK `createMcpHandler`, `worker/mcp.ts`) with four tools: read-only `list_projects` (optional `status`) and `get_project` (`id`) over the made-up projects, and `list_issues` (same filters as the API) and `create_issue` (`title`, optional `description` and `priority`) for the issues of the Frame account that has the Access email. It sits behind the Cloudflare Access check (`requireAccessUser`); an Access email with no Frame account gets an error from the issue tools.

How to connect:

- **Claude (or any remote MCP client):** add a custom connector with URL `https://frame.alecokelberry.workers.dev/mcp`. Access signs you in through its Managed OAuth (on for the Frame Access application); the Worker then checks the Access token.
- **Locally:** run `pnpm dev`, then point the MCP Inspector (`npx @modelcontextprotocol/inspector`) at `http://localhost:5173/mcp`. The dev bypass signs you in as `dev@frame.test`.

## Agent bridge

`src/agent.ts` starts ui-sdk's agent bridge at startup (`createAgent`, then `registerTools` for browsers with WebMCP), so a browser agent can read the page's ui-sdk components and call their actions. Nothing is blocked, risky controls included: Alec wants agents to drive the whole app for testing. If a control ever needs a person's OK, mark it `data-agent-confirm="what it does"` and make `allow` in `src/agent.ts` ask them (ui-sdk then waits for the answer instead of refusing). Use ui-sdk components for new controls, since a plain `<a>` or `<div role=...>` is invisible to the bridge.

## Skills

`.claude/skills/` holds agent skills for Cloudflare, UI SDK, shadcn, TanStack Router, React, design, accessibility and Vitest, each copied from a public source with its license. See `.claude/skills/README.md` for what each is, where it came from and how to update it. Frame's own tokens and rules in this file win over any skill's style advice.

## Working in this repo

- A fresh checkout or worktree needs `pnpm install` first.
- `.claude/settings.json` runs hooks: it formats a file after Claude edits it, blocks edits to existing migrations, the lockfile and copied skills, and runs `pnpm run check` and `pnpm test` before Claude can stop. `.claude/rules/` holds rules that load only for the files they name.
- Alec asked on 2026-12-20 that Claude merge its own pull requests (squash) once the required `checks` job passes, so he isn't the bottleneck. Exceptions: a pull request that changes how the UI looks needs a before and after shown to Alec and approved in the thread first, and a deploy or a live database change still needs him.
- Showing UI changes: run `pnpm review` on this Mac (about 80 seconds; `--base <ref>` changes the base, default `origin/main`). It builds the base and your checkout and writes `.ui-review/` (git-ignored): `compare/` has one image per changed screen with before on the left and after on the right (phone and desktop, light and dark), `flows/before` and `flows/after` have MP4 videos (H.264, they play inline on iOS) of the key interactions, and `summary.md` lists them. Attach the changed `compare/` images and the MP4s to the thread reply with `SendUserFile`. Add a new screen to `screens` in `scripts/ui-shots.ts` and a new interaction to `flows` in `scripts/ui-review.ts`. The `UI preview` workflow posts the same screenshots as a PR comment as a backup.
- A live preview URL is not set up: Worker Previews (`cf previews deploy`) are public by default and share the production D1 database unless `cloudflare.config.ts` picks another one for `isPreview`. It needs Alec to turn on Access for preview URLs and a separate preview database first.
- Before opening a pull request, run `/code-review` (it reads `REVIEW.md`). `/ship` opens the pull request and works on review feedback and failing checks.

## Design system

Layered tokens in `src/index.css` (primitives, semantic per `data-theme`, component); `/design` documents every token (`src/design/token-docs.ts`, a test fails if one is missing), layers, breakpoints and every component. `src/design/contrast.test.ts` checks every color pair against WCAG AA in light, dark and the higher-contrast preference; forced-colors mode is handled in CSS. Tests also fail on raw colors in components and on a stale `tokens/frame.tokens.json` (DTCG 2025.10, regenerate with `pnpm tokens`). Components come from `shadcn add` on the `ui-sdk` base; keep unused ones (Alec's rule).

## Status

All seven slices are done and live at https://frame.alecokelberry.workers.dev; Alec confirmed on 2026-12-20 that the `/mcp` connector worked behind Cloudflare Access. Git history has the detail of each slice. The app is deliberately small: the sidebar has New issue, Search (Ctrl/Cmd+K, via ui-sdk `useShortcut`), Issues with Pinned and Recents, and the account menu; `/` redirects to `/issues`. `/design` and `/projects` are reachable by URL but not in the nav. Add a nav item only when its screen exists. Issues are stored in D1 per person and reached through the API above (live since 2026-12-20, migration 0004 applied). Settings (in progress, one slice at a time): `/settings` has Account (full name, email, passkeys, Log out), Appearance (color mode) and Connect (the `/mcp` address with a Copy button, and the two tools), reached from the account menu. Login moved from Cloudflare Access to Better Auth (passkeys) on 2026-12-20 and is live: Alec's account and first passkey exist, `SETUP_CODE` is deleted (only `BETTER_AUTH_SECRET` is set), and Access guards `/mcp` only (not yet re-checked with Claude's own connector), and Settings can build Passkeys on it (the account menu already has Add a passkey). Passkeys can be added and removed under Account, and the Worker refuses to remove the last one (`worker/auth.ts`), since there are no passwords. Team and roles and dev Sign in as are skipped for now (one-person app).
