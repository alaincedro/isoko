# Next steps (in order)

1. **Run it locally** and click through: post an ad, approve it in /admin/verification, promote it, submit a request.
2. **Password reset.** Login is username + password; there is no self-service reset yet (users contact support). Add reset by SMS or email once a gateway is in `src/lib/sms.ts`.
3. **Real Mobile Money.** Implement MTN MoMo / Airtel Money collection + webhook in `src/lib/payments.ts`; confirm payments from the webhook, not the redirect.
4. **Production database.** Switch `DATABASE_URL` to Turso (libSQL URL + auth token); run `npm run db:push`.
5. **Photo storage.** Move `/api/upload` and `/api/img` from local disk to S3/R2 with resizing.
6. **Kinyarwanda.** Translate page copy, not just the nav (`src/lib/i18n.ts`).
7. **Search quality.** Add price/bedroom filters, sort, map view.
8. **Notifications.** SMS/email when a listing is approved, a request is matched, or a listing is about to expire.
9. **Deploy.** Vercel or Fly.io (needs a server; Netlify static hosting won't work). Set all `.env` values and a strong `SESSION_SECRET`.
10. **Compliance last:** licensing, Terms, Privacy, data-protection notice.
