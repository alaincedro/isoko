# Isoko: decisions made

All open product, stack and policy questions were decided up front so the build could move. Numbers live in `src/lib/config.ts` and can be changed.

## Product
- **Verified listings.** Homes, land and vehicles need a free verification visit before going live (checklist: ownership, address, photos, price, description). Electronics and furniture are checked by phone.
- **Contact.** Call and WhatsApp go through `/api/contact/[ref]`, which counts the click then redirects. The owner's number is never in page HTML.
- **Requests.** Buyers who can't find an item submit a request; the call centre calls back within 24 h. Agents bring in requests and earn RWF 2,000 per matched request, paid monthly.
- **Listing life.** Free, 30 days, renewable. Max 3 live listings without a Business plan.
- **Revenue.** Premium Express (RWF 5,000+ by duration, Urgent / Quick-deal tags), Business plan (1 year), agent model. A promotion is refunded within 48 h or when the listing is removed.
- **Languages.** English and Kinyarwanda toggle; navigation is translated, page copy is English for now.

## Stack
- Next.js 15 (App Router, Server Actions), React 19, TypeScript, Tailwind.
- **Drizzle + libSQL (SQLite file)** instead of Prisma, because Prisma's engine download is blocked in the build sandbox. Production: Turso (same driver) or Postgres via Drizzle.
- Username + password login (scrypt hashes, 5 tries then a 15-minute lock), JWT cookie session (`jose`). Phone is optional on the account and only pre-fills ads and payments; it is never shown publicly.
- Provider interfaces: SMS (`src/lib/sms.ts`, console) and payments (`src/lib/payments.ts`: mock / manual / MoMo stub).
- Photos on local disk (`uploads/`); move to S3/R2 for production.

## Staff roles
ADMIN (all), VERIFIER (visits, listings, reports), CALLCENTRE (requests), FINANCE (payments, rewards).

## Deferred
- **Compliance** (licensing, final Terms/Privacy text): by your instruction, after the platform is done.
- Real SMS gateway and real MTN MoMo / Airtel Money integration.
- Postgres/Turso and object storage for production; map view; full Kinyarwanda copy; email/push notifications.
