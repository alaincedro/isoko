# Isoko

Buy, sell and rent marketplace for Rwanda: verified listings, request-an-item, agents, a business directory and a staff console.

## Run it
```
npm install
npm run setup     # creates dev.db and seeds demo data
npm run dev       # http://localhost:3000
```
Production check: `npm run build && npm start`.

## Demo logins (code is always 123456)
| Who | Phone |
|---|---|
| Admin | 0780000001 |
| Verifier | 0780000002 |
| Call centre | 0780000003 |
| Finance | 0780000004 |
| Owner / buyer | 0788000011 |
| Approved agent | 0788000020 |

Log in with a username and password. Seeded accounts (admin, verifier, callcentre, finance, aline, jeanclaude, …) all use the dev password `isoko-dev-2026`. Five wrong passwords lock an account for 15 minutes.

## Try these flows
1. Log in as 0788000011, **Post an ad**, book a visit.
2. Log in as admin, **Verification**: assign, tick the checklist, approve. It appears in search.
3. As the owner, **Promote** the listing and pay with the mock provider.
4. Submit a **Request an item**; manage it on the admin **Requests** board.
5. Open any listing and tap Call: the click is counted and redirected.

## Going live
Set in `.env`: `DATABASE_URL` (Turso/libSQL URL), a strong `SESSION_SECRET`, `SMS_PROVIDER`, `PAYMENTS_PROVIDER`, `WHATSAPP_NUMBER`, `SITE_URL`. Implement the real SMS and MoMo calls in `src/lib/sms.ts` and `src/lib/payments.ts`. See DECISIONS.md.

### Switching on Isoko Protect when the payment licence is granted
Everything is built and runs today on the mock gateway (`PAYMENTS_PROVIDER="mock"`, `PROTECT_MODE="live"` in dev). In production it shows as **Coming soon** until you:
1. Add the licensed gateway to `GATEWAYS` in `src/lib/payments.ts`: four functions, `collect`, `payout`, `refund`, `parseWebhook`. Nothing else in the app changes.
2. Set `PAYMENTS_PROVIDER` to that gateway's key, and `PAYMENTS_WEBHOOK_SECRET` to the secret it signs callbacks with.
3. Give the gateway the callback URL `https://<your-domain>/api/payments/webhook`. References it sends back: a payment id, `payout:<dealId>` or `refund:<dealId>`.
4. Schedule `POST /api/cron/protect` every 15 minutes with `Authorization: Bearer $CRON_SECRET` (refunds unaccepted payments, releases completed ones).
5. Check `PROTECT` in `src/lib/config.ts` (fee, min/max amount against the gateway's limits, 24 h accept window, 48 h release window).
6. Have the Protect terms written (compliance work is deferred), then set `PROTECT_MODE="live"`.

Open this folder in Claude Code to keep building.
