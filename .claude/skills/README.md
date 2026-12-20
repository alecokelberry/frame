# Skills

Agent skills for working on Frame. Claude Code loads them from here on its own when a request matches a skill's description. Every one is copied from a public source whose license allows it; the full license texts are in `LICENSES/`.

Frame's own rules win over any skill. In particular, `CLAUDE.md` and the tokens in `src/index.css` beat the style advice in `frontend-design`.

## What's here

| Skill | Source | License | Use it for |
| --- | --- | --- | --- |
| `ui-sdk` (linked by pnpm) | `@ui-sdk/core` package (vercel-labs/ui) | Apache-2.0 | Building with UI SDK components and behaviors, making them agent-ready, testing them |
| `shadcn` | shadcn-ui/ui, `skills/shadcn` | MIT | shadcn CLI, composition rules, theming, design-system pages |
| `cloudflare` | cloudflare/skills | Apache-2.0 | Choosing and using Cloudflare products (D1, KV, R2, Workers AI) |
| `cf-cli` | cloudflare/skills | Apache-2.0 | The `cf` CLI we build and deploy with |
| `workers-best-practices` | cloudflare/skills | Apache-2.0 | Writing and reviewing Worker code |
| `workers-development` | cloudflare/skills | Apache-2.0 | Running and debugging Workers locally |
| `agents-sdk` | cloudflare/skills | Apache-2.0 | The Agents SDK behind our MCP server |
| `cloudflare-one` | cloudflare/skills | Apache-2.0 | Cloudflare Access (our login) |
| `frameworks-on-cloudflare` | cloudflare/skills | Apache-2.0 | Hono and React SPAs on Workers |
| `web-perf` | cloudflare/skills | Apache-2.0 | Core Web Vitals and Lighthouse |
| `emil-design-eng` | emilkowalski/skill | MIT | UI polish, animation and interaction details |
| `animate` | emilkowalski/skill | MIT | Building an animation from scratch |
| `review-animations` | emilkowalski/skill | MIT | Strict review of existing animations |
| `animation-performance` | emilkowalski/skill | MIT | Keeping motion smooth |
| `interrupt-ui` | emilkowalski/skill | MIT | Making transitions interruptible |
| `fix-layout-shift` | emilkowalski/skill | MIT | Layout shift bugs |
| `break-ui` | emilkowalski/skill | MIT | Stress-testing a screen with worst-case data |
| `mobile-native` | emilkowalski/skill | MIT | Making the web app feel native on a phone |
| `react-router` (linked by pnpm), `router-core`, `router-query` | `@tanstack/react-router` and `@tanstack/router-core` packages (TanStack/router) | MIT | TanStack Router, and its use with TanStack Query |
| `react-best-practices` | vercel-labs/agent-skills | MIT (declared in its README, no license file) | React performance rules (some are Next.js only; ignore those) |
| `composition-patterns` | vercel-labs/agent-skills | MIT (same) | Compound components and React composition |
| `web-design-guidelines` | vercel-labs/agent-skills | MIT (same) | Reviewing UI against the Web Interface Guidelines |
| `frontend-design` | anthropics/skills | Apache-2.0 (`LICENSE.txt` in the folder) | Design direction for new screens |
| `accessibility` | addyosmani/web-quality-skills | MIT | WCAG audit checklist |
| `vitest` | antfu/skills | MIT | Writing Vitest tests |

Some skills link to siblings we didn't add (for example `web-quality-audit`, `gateway-workers`); ignore those links.

## Keeping them current

Three kinds, by where the skill comes from:

- **Linked by pnpm** (`ui-sdk`, `react-router`): pnpm 12 links a skill that an installed package ships into this folder (the `pnpm-*` entries, ignored by Git) once the package is approved in `pnpm-workspace.yaml` under `permissions`. The skill is always the one for the installed version, so bumping the package updates it and nothing is copied. A fresh clone gets them from `pnpm install`.
- **Copied from a package** (`router-core`, `router-query`): pnpm doesn't link nested skills, so `pnpm skills:sync` copies them from `node_modules`.
- **Copied from a GitHub repo** (everything else): `pnpm skills:upstream` re-copies each from its repo's newest commit. It stops if an upstream license file changed, so a person reads it first.

`sources.json` says where each copied skill comes from. `skills.lock.json` records the version (npm version or Git commit) and a hash of every copied folder. Never edit a copied skill by hand: `pnpm skills:check` (it also runs in CI) fails if a folder changed, if a skill isn't listed, or if a package moved on without its skills.

The `Update UI stack` workflow runs every day: it bumps `@ui-sdk/*`, `shadcn` and `@tanstack/react-router`, runs `skills:upstream`, runs the checks, and opens one pull request if anything changed. To add a skill, add it to `sources.json`, run `pnpm skills:upstream`, then add its row above.

## Notes

- `shadcn` runs `npx shadcn@latest info --json` when it loads, to read `components.json`. That's by design.
- Not included on purpose: Hono (the only Hono skill found, yusukebe/skills, has no license), and Drizzle, TanStack Query and Playwright (no maintained skill worth copying).
