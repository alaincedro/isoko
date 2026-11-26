# Putting Isoko online at demo.crt.rw

Isoko needs a server that keeps running (not static hosting like GitHub Pages), a database file and a disk for photos.
This sets it up on **Render** with one web service and a 1 GB disk, defined in `render.yaml`. Payments run on the mock
gateway (no real money), texts are written to the logs, and one shared password keeps the demo private.

Cost: Render Starter web service (about US$7 a month) plus the disk (about US$0.25 per GB a month). Check render.com/pricing.

## 1. Put the code on GitHub (private)
1. On github.com, create a **private** repository named `isoko` (no README, no .gitignore).
2. In Terminal, in the isoko folder:
   ```
   git remote add origin https://github.com/<your-account>/isoko.git
   git push -u origin main
   ```
   The database, `.env` and uploads are not pushed (they're in `.gitignore`).

## 2. Create the service on Render
1. Sign up at render.com with your GitHub account and allow it to see the `isoko` repository.
2. **New › Blueprint**, pick the `isoko` repository. Render reads `render.yaml` and shows one web service, `isoko-demo`, with a disk.
3. When it asks for **DEMO_PASSWORD**, type the password testers will use. Add a payment card when asked.
4. Click **Apply**. The first deploy takes a few minutes; the first start creates the database and seeds the demo data.
5. When it shows **Live**, open the `…onrender.com` address, enter any username and the demo password, and check the site.

## 3. Point demo.crt.rw at it (Cloudflare)
1. Render › `isoko-demo` › **Settings › Custom Domains › Add** `demo.crt.rw`. Render shows a target like `isoko-demo.onrender.com`.
2. Cloudflare › crt.rw › **DNS › Add record**: type `CNAME`, name `demo`, target the Render address, **Proxy status: DNS only** (grey cloud).
3. Back in Render, click **Verify**. The certificate is issued within minutes. Then open https://demo.crt.rw.
   (You can switch the Cloudflare record to Proxied later; if you do, set SSL/TLS to **Full (strict)**.)

## 4. Run the timers every 5 minutes
Refunds for unanswered bookings, deals and food orders, host payouts and auction endings run from one URL.
1. Render › `isoko-demo` › **Environment**: copy the value of `CRON_SECRET`.
2. At cron-job.org (free), create a job: URL `https://demo.crt.rw/api/cron/protect`, method **POST**, every **5 minutes**,
   header `Authorization` = `Bearer <CRON_SECRET>`.

## 5. Use it
- Logins (password `isoko-dev-2026`): `admin` (staff), `eric` and `aline` (buyers and sellers), `techhub` (store), `ubuto` (restaurant), `lakeview` (hotel).
- Guide: https://demo.crt.rw/guide · Staff guide: https://demo.crt.rw/admin/guide · Fees: https://demo.crt.rw/pricing
- Updating: push to GitHub (`git push`) and Render redeploys by itself. The data on the disk is kept.
- Start again from fresh demo data: add `DEMO_RESEED=1` in Render › Environment, redeploy once, then remove it.

## Before real customers (not for the demo)
Licensed Mobile Money gateway in `src/lib/payments.ts`, a real SMS provider in `src/lib/sms.ts`, a strong `SESSION_SECRET`
(Render generates one), the final legal texts, and remove `DEMO_PASSWORD`. See README.md and DECISIONS.md.
