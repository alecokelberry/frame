---
paths:
  - "worker/**"
  - "test/**"
  - "migrations/**"
---

- Chain routes on the one Hono app in `worker/index.ts`, so `AppType` stays typed for the app's client. Every `/api/*` route sits behind `requireUser` (Better Auth session; `/api/auth/*` is Better Auth's own). `/mcp` sits behind `requireAccessUser` (Cloudflare Access).
- Parse every row with the Zod schema in `worker/db/issue-schema.ts` before it leaves the Worker. The app imports the same schema, so don't redefine a type.
- Change the database by editing `worker/db/schema.ts` and running `pnpm db:generate --name <change>`. Never edit a migration that exists (a hook blocks it). Applying one to the live database happens only after merge, and Alec confirms it.
- Worker tests run in workerd against a fresh local D1 built from `migrations/`. Use made-up data only.
