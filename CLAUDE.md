# zicha-gear

Household electronics register: what each thing is, its paperwork and warranty, where it is, what it is plugged
into. Decisions and model: `PRD.md`.

## Commands

```bash
podman compose up -d   # local MongoDB on :27018 (docker compose works too)
pnpm dev               # http://localhost:3000, admin at /admin
pnpm seed <file.json> [--dry-run]   # load an inventory bundle through src/lib/gear/import.ts
pnpm test              # vitest (pure helpers)
pnpm lint && pnpm exec tsc --noEmit && pnpm build   # must all pass before a commit
pnpm generate:types    # after any collection change; also generate:importmap after admin component changes
```

## Rules

- **No real inventory in git.** Serials, MACs, invoices, the flat layout and the seed bundle live in the database,
  OneDrive and `~/Library/Application Support/zicha-gear/` (mode 700). `/data/` and `*.seed.json` are ignored.
- **One way in for bulk data:** `importBundle()` in `src/lib/gear/import.ts` (zod-validated, upserts on `key`,
  references by key). Seed, imports and the future Claude connector all use it; don't write a second importer.
- **Single user:** `ALLOWED_EMAILS` is checked at the OAuth callback (`src/app/api/auth/callback`), in
  `requireViewer()` for every page and in the Payload auth strategy. `DEV_AUTH_BYPASS=1` works only outside production.
- Locale lives in the `NEXT_LOCALE` cookie (no URL segment); every UI string is in `messages/cs.json` and
  `messages/en.json`. Data is stored as entered.
- Design tokens are in `src/app/(frontend)/globals.css`: cabinet-grey ground, label-tape yellow only for asset tags,
  place codes and focus; cable colours only on the wiring sheet.
- Wiring sheets are generated (`src/lib/gear/wiring.ts`, `sheet.ts`): AV and network/power are separate sheets.
