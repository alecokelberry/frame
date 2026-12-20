# Skills

Agent skills for working on Frame. Claude Code loads them from here on its own when a request matches a skill's description. Every one is copied from a public source whose license allows it; the full license texts are in `LICENSES/`.

Frame's own rules win over any skill. In particular, `CLAUDE.md` and the tokens in `src/index.css` beat the style advice in `frontend-design`.

## What's here

| Skill | Source | License | Commit or version | Use it for |
| --- | --- | --- | --- | --- |
| `ui-sdk` | `@ui-sdk/core` package, `skills/ui-sdk` (vercel-labs/ui) | Apache-2.0 | `0.1.0-beta.26` | Building with UI SDK components and behaviors, making them agent-ready, testing them |
| `shadcn` | shadcn-ui/ui, `skills/shadcn` | MIT | `b37b8de` | shadcn CLI, composition rules, theming, design-system pages |
| `cloudflare` | cloudflare/skills | Apache-2.0 | `632f781` | Choosing and using Cloudflare products (D1, KV, R2, Workers AI) |
| `cf-cli` | cloudflare/skills | Apache-2.0 | `632f781` | The `cf` CLI we build and deploy with |
| `workers-best-practices` | cloudflare/skills | Apache-2.0 | `632f781` | Writing and reviewing Worker code |
| `workers-development` | cloudflare/skills | Apache-2.0 | `632f781` | Running and debugging Workers locally |
| `agents-sdk` | cloudflare/skills | Apache-2.0 | `632f781` | The Agents SDK behind our MCP server |
| `cloudflare-one` | cloudflare/skills | Apache-2.0 | `632f781` | Cloudflare Access (our login) |
| `frameworks-on-cloudflare` | cloudflare/skills | Apache-2.0 | `632f781` | Hono and React SPAs on Workers |
| `web-perf` | cloudflare/skills | Apache-2.0 | `632f781` | Core Web Vitals and Lighthouse |
| `emil-design-eng` | emilkowalski/skill | MIT | `82d613b` | UI polish, animation and interaction details |
| `animate` | emilkowalski/skill | MIT | `82d613b` | Building an animation from scratch |
| `review-animations` | emilkowalski/skill | MIT | `82d613b` | Strict review of existing animations |
| `animation-performance` | emilkowalski/skill | MIT | `82d613b` | Keeping motion smooth |
| `interrupt-ui` | emilkowalski/skill | MIT | `82d613b` | Making transitions interruptible |
| `fix-layout-shift` | emilkowalski/skill | MIT | `82d613b` | Layout shift bugs |
| `break-ui` | emilkowalski/skill | MIT | `82d613b` | Stress-testing a screen with worst-case data |
| `mobile-native` | emilkowalski/skill | MIT | `82d613b` | Making the web app feel native on a phone |
| `react-router`, `router-core`, `router-query` | `@tanstack/react-router` and `@tanstack/router-core` packages (TanStack/router) | MIT | `1.171.0` / `1.171.15` | TanStack Router, and its use with TanStack Query |
| `react-best-practices` | vercel-labs/agent-skills | MIT (declared in its README, no license file) | `18e8440` | React performance rules (some are Next.js only; ignore those) |
| `composition-patterns` | vercel-labs/agent-skills | MIT (same) | `18e8440` | Compound components and React composition |
| `web-design-guidelines` | vercel-labs/agent-skills | MIT (same) | `18e8440` | Reviewing UI against the Web Interface Guidelines |
| `frontend-design` | anthropics/skills | Apache-2.0 (`LICENSE.txt` in the folder) | `c82f95b` | Design direction for new screens |
| `accessibility` | addyosmani/web-quality-skills | MIT | `afa8da9` | WCAG audit checklist |
| `vitest` | antfu/skills | MIT | `33347c7` | Writing Vitest tests |

Some skills link to siblings we didn't add (for example `web-quality-audit`, `gateway-workers`); ignore those links.

## Updating

- `ui-sdk`, `react-router`, `router-core`, `router-query`: they ship inside our dependencies. After bumping those packages, copy the new folders over (`node_modules/@ui-sdk/core/skills/ui-sdk`, `node_modules/@tanstack/react-router/skills/{react-router,compositions/router-query}`, `node_modules/.pnpm/node_modules/@tanstack/router-core/skills/router-core`) and update the version above.
- Everything else: replace the folder from the source repo at a newer commit, update the commit above, and check the license hasn't changed.

## Notes

- `shadcn` runs `npx shadcn@latest info --json` when it loads, to read `components.json`. That's by design.
- Not included on purpose: Hono (the only Hono skill found, yusukebe/skills, has no license), and Drizzle, TanStack Query and Playwright (no maintained skill worth copying).
