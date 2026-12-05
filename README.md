# IsokoX

Buy, sell, rent and stay marketplace for Rwanda, behind two doors: **Market** (`/market`: homes, land, vehicles and products to buy or rent by the month) and **Stays** (`/stays`: hotels and homes by the night). Verified listings, request-an-item, agents, a business directory and a staff console. See DECISIONS.md → Site structure v2.

## Run it
```
npm install
npm run setup     # creates dev.db and seeds demo data (market scale: ~150 live listings, 55 stores, 25 live auctions)
npm run dev       # http://localhost:3000
```
Production check: `npm run build && npm start`.

## Demo logins
Every seeded account uses the dev password `isoko-dev-2026`. Five wrong passwords lock an account for 15 minutes.

| Who | Username |
|---|---|
| Staff (admin console only) | `admin`, `verifier`, `callcentre`, `finance` |
| Buyers and private sellers | `eric`, `aline` |
| Electronics store | `techhub` |
| Restaurant (menu and WhatsApp orders) | `ubuto` |
| Hotel | `lakeview` |
| Agent | `jeanclaude` |
| More demo stores, hotels and restaurants | the store name in lower case without spaces, e.g. `kigalihillshotel`, `smartphonesrwanda`, `inzozigrill` |
| More private sellers and guests | `jeanpaul`, `solange`, `emmanuel`, `vestine`, `olivier`… (30 in `prisma/seed-market.ts`) |

## Try these flows
1. Log in as `aline`, tap **Sell or host** and answer "What are you listing?"; log in as `verifier`, open **Verification**, tick the checklist and approve. It appears in search.
2. As `eric`, bid on an auction from **Live auctions** on the **Market** page, or book a stay from **Stays** (pick dates first).
3. As the owner, **Promote** a listing and pay with the mock provider.
4. Submit a **Request an item**; manage it on the admin **Requests** board.
5. Open Ubuto Kitchen, fill a basket and send the order to WhatsApp.

## Going live
Set in `.env`: `DATABASE_URL` (Turso/libSQL URL), a strong `SESSION_SECRET`, `SMS_PROVIDER`, `PAYMENTS_PROVIDER`, `WHATSAPP_NUMBER`, `SITE_URL`. Implement the real SMS and MoMo calls in `src/lib/sms.ts` and `src/lib/payments.ts`. See DECISIONS.md.

### Switching on IsokoX Protect when the payment licence is granted
Everything is built and runs today on the mock gateway (`PAYMENTS_PROVIDER="mock"`, `PROTECT_MODE="live"` in dev). In production it shows as **Coming soon** until you:
1. Add the licensed gateway to `GATEWAYS` in `src/lib/payments.ts`: four functions, `collect`, `payout`, `refund`, `parseWebhook`. Nothing else in the app changes.
2. Set `PAYMENTS_PROVIDER` to that gateway's key, and `PAYMENTS_WEBHOOK_SECRET` to the secret it signs callbacks with.
3. Give the gateway the callback URL `https://<your-domain>/api/payments/webhook`. References it sends back: a payment id, `payout:<dealId>` or `refund:<dealId>`.
4. Schedule `POST /api/cron/protect` every 15 minutes with `Authorization: Bearer $CRON_SECRET` (refunds unaccepted payments, releases completed ones).
5. Check `PROTECT` in `src/lib/config.ts` (fee, min/max amount against the gateway's limits, 24 h accept window, 48 h release window).
6. Have the Protect terms written (compliance work is deferred), then set `PROTECT_MODE="live"`.

Open this folder in Claude Code to keep building.

### UrubutoPay (MTN MoMo / Airtel Money through BK)
The gateway is in `src/lib/urubutopay.ts`. Set `PAYMENTS_PROVIDER="urubutopay"` and the `UPG_*` values from `.env.example`.
On the UrubutoPay onboarding form (Webhooks) enter:
- **Authentication URL:** `https://<your-domain>/api/payments/urubutopay/auth`, plus the username and password from `UPG_WEBHOOK_USER` / `UPG_WEBHOOK_PASSWORD`
- **Callback URL:** `https://<your-domain>/api/payments/webhook`
- **Validation URL** (optional, for payments started outside IsokoX, e.g. USSD with a payer code): `https://<your-domain>/api/payments/urubutopay/validate`

Collections are confirmed with UrubutoPay's status API before an order is marked paid. Payouts and refunds go out from the merchant wallet (`UPG_WALLET_ID`); UrubutoPay only accepts these from a whitelisted server IP, which Vercel doesn't have by default. Card payments send the payer to UrubutoPay's hosted checkout; they come back to `/api/payments/urubutopay/return`, which confirms the payment with UrubutoPay and opens the right page (the webhook confirms it too). `SITE_URL` must be the public https address.
