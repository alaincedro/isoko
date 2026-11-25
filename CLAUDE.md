# Isoko: guide for Claude Code

Rwanda buy/sell/rent marketplace. Next.js 15 App Router + Server Actions, Drizzle + libSQL (SQLite), Tailwind. Read README.md and DECISIONS.md first.

- Run: `npm install && npm run setup && npm run dev` (http://localhost:3000). Seeded accounts all use the password `isoko-dev-2026` (e.g. username `admin`).
- Check before finishing any change: `npx tsc --noEmit` and `npx next build`.
- Tunable numbers (prices, SLAs, districts, categories) live in `src/lib/config.ts`.
- DB schema: `src/db/schema.ts`; push with `npm run db:push`; reseed with `npm run setup`.
- Provider seams: `src/lib/sms.ts`, `src/lib/payments.ts`. Do not hard-code secrets; use `.env`.
- Owner phone numbers must never appear in page HTML; contact goes through `/api/contact/[ref]`.
- Compliance (licensing, final Terms/Privacy) is intentionally deferred; do not invent legal text.
