# Putting IsokoX online at isokox.crt.rw (free)

GitHub Pages can only serve fixed files, so IsokoX runs on free services that all sign in with GitHub and need no card:
- **Vercel** (Hobby plan) runs the site and redeploys on every `git push`.
- **Turso** (free plan) holds the database. Photos and business documents are stored in it too (`FILE_STORE=db`),
  because free hosting has no lasting disk.
- **cron-job.org** (free) runs the 5-minute timer. **Cloudflare** (already used for crt.rw) points `isokox.crt.rw` at Vercel.

Payments run on the mock gateway (no real money), texts go to the logs, and one shared password keeps the demo private.
Each deploy creates or updates the database tables and, the first time only, loads the demo data (`vercel-build` in
package.json). Limits of the free plans: Vercel Hobby is for non-commercial use (fine for a demo) and accepts uploads up
to about 4.5 MB per file (photos are shrunk in the browser first; large PDFs may be refused).

## 1. Database on Turso
1. Sign up at turso.tech with GitHub.
2. Create a database named `isoko`, in the location closest to Rwanda (e.g. Frankfurt).
3. On the database page, copy its **URL** (starts with `libsql://`) and create a **token** (read & write). Keep both for step 2.

## 2. Site on Vercel
1. Sign up at vercel.com with GitHub (Hobby). Allow access to the `isoko` repository only.
2. **Add New › Project**, import `alaincedro/isoko`. Framework: Next.js (detected). Leave the build settings as they are; `vercel.json` runs the site in Frankfurt, next to the database.
3. Before **Deploy**, open **Environment Variables** and add:

| Name | Value |
|---|---|
| `DATABASE_URL` | the Turso URL (`libsql://…`) |
| `DATABASE_AUTH_TOKEN` | the Turso token |
| `FILE_STORE` | `db` |
| `SESSION_SECRET` | a long random string (Terminal: `openssl rand -hex 32`) |
| `CRON_SECRET` | another random string (same command) |
| `PAYMENTS_WEBHOOK_SECRET` | another random string |
| `DEMO_PASSWORD` | the password testers will type |
| `STAFF_PASSWORD` | the password for staff accounts (12+ characters) |
| `PAYMENTS_PROVIDER` | `mock` |
| `PROTECT_MODE` | `live` |
| `SMS_PROVIDER` | `console` |
| `SITE_URL` | `https://isokox.crt.rw` |
| `WHATSAPP_NUMBER` | `250780000000` |

4. Click **Deploy**. The first build creates the tables and loads the demo data (a few minutes).
5. Open the `…vercel.app` address, type any username and the demo password, and check the site.

## 3. isokox.crt.rw (Cloudflare)
1. Vercel › project › **Settings › Domains › Add** `isokox.crt.rw`. Vercel shows the record to add (a CNAME, usually `cname.vercel-dns.com`).
2. Cloudflare › crt.rw › **DNS › Add record**: type `CNAME`, name `isokox`, target as Vercel says, **Proxy status: DNS only** (grey cloud).
3. Vercel checks the record and issues the certificate within minutes. Open https://isokox.crt.rw.

## 4. Timer every 5 minutes
Refunds for unanswered bookings, deals and food orders, host payouts and auction endings run from one address.
At cron-job.org (free), create a job: URL `https://isokox.crt.rw/api/cron/protect`, method **POST**, every **5 minutes**,
header `Authorization` = `Bearer <your CRON_SECRET>`.

## 5. Use it
- Customer logins (password `isoko-dev-2026`): `eric` and `aline` (buyers and sellers), `techhub` (store), `ubuto` (restaurant), `lakeview` (hotel).
- Staff logins (`admin`, `verifier`, `callcentre`, `finance`) use `STAFF_PASSWORD` once it is set in Vercel (12+ characters, applied on the next deploy), so testers who know the demo password can't open the admin console.
- Guide: https://isokox.crt.rw/guide · Staff guide: https://isokox.crt.rw/admin/guide · Fees: https://isokox.crt.rw/pricing
- Updating: `git push`; Vercel redeploys by itself and the data in Turso is kept.
- Start again from fresh demo data: add `DEMO_RESEED` = `1` in Vercel's environment variables, redeploy once, then remove it.

## Before real customers (not for the demo)
Licensed Mobile Money gateway (`src/lib/payments.ts`), a real SMS provider (`src/lib/sms.ts`), file storage on a proper
object store for larger volumes, final legal texts, a paid plan that allows commercial use, and remove `DEMO_PASSWORD`.
