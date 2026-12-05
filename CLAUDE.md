# Isoko: guide for Claude Code

Rwanda buy/sell/rent marketplace. Next.js 15 App Router + Server Actions, Drizzle + libSQL (SQLite), Tailwind. Read README.md and DECISIONS.md first.

- Run: `npm install && npm run setup && npm run dev` (http://localhost:3000). Seeded accounts all use the password `isoko-dev-2026` (e.g. username `admin`).
- Check before finishing any change: `npx tsc --noEmit` and `npx next build`.
- Tunable numbers (prices, SLAs, districts) live in `src/lib/config.ts`. Categories live in the database (`categories` table, Admin → Categories); read them through `src/lib/catalog.ts` (`await loadCatalog()` in server components, then `catBySlug`, `catLabel`, `activeCats`…). Never hard-code category lists. Each top category has a `space` (market | stays, the two doors at `/market` and `/stays`; `SPACES` in config); use `tabCats(space)` / `spaceCats(space)` and `doorOf()` from `src/lib/space.ts` (search intent). "How you get it" badges and filter: `src/lib/how.ts`. Stay dates/guests seam: `src/lib/stays.ts`. Products' `sector` and businesses' `sector` hold a top-category slug.
- DB schema: `src/db/schema.ts`; push with `npm run db:push`; reseed with `npm run setup`.
- Provider seams: `src/lib/sms.ts`, `src/lib/payments.ts`. Do not hard-code secrets; use `.env`.
- Owner phone numbers must never appear in page HTML; contact goes through `/api/contact/[ref]`.
- Legal documents are DRAFTS (v0.1, written at Alain's request, not lawyer-reviewed) in `src/content/legal.ts`, shown at `/legal/*` with a draft banner. `[[...]]` marks placeholders. Numbers come from config, so keep them that way. Don't present them as final; licensing and lawyer review are still pending.
