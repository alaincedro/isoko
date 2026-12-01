import { timingSafeEqual } from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { eq } from 'drizzle-orm';
import { db, schema } from './db';
import type { Gateway, MoneyResult } from './payments';

/**
 * UrubutoPay (BK TecHouse) gateway: https://developers.urubutopay.rw/reference
 *  - collect -> POST /payment/initiate: MTN MoMo / Airtel Money prompt on the payer's phone, or for CARD a hosted
 *    checkout (redirectUrl) that sends the payer back to /api/payments/urubutopay/return
 *  - payout / refund -> POST /bulk-disbursement/initiate from the merchant wallet (UrubutoPay has no refund API,
 *    so a refund is a transfer back to the payer). Needs this server's IP whitelisted by UrubutoPay.
 *  - parseWebhook -> callbacks to /api/payments/webhook, authenticated with the Bearer token UrubutoPay gets from
 *    /api/payments/urubutopay/auth. Successful collections are re-checked with /payment/transaction/status.
 * Env: UPG_BASE_URL, UPG_API_KEY, UPG_MERCHANT_CODE, UPG_SERVICE_CODE, UPG_WALLET_ID, UPG_WEBHOOK_USER,
 * UPG_WEBHOOK_PASSWORD, PAYMENTS_WEBHOOK_SECRET (signs the webhook token).
 */

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`${k} is not set (needed for UrubutoPay)`);
  return v;
};
const base = () => (process.env.UPG_BASE_URL || 'https://staging.urubutopay.rw/api/v2').replace(/\/+$/, '');

/** "YYYY-MM-DD HH:mm:ss" in Kigali time, the format UrubutoPay uses. */
export const stamp = () => new Date().toLocaleString('sv-SE', { timeZone: 'Africa/Kigali' });

/** 078…, +250 78…, 78… -> 25078…; throws for anything that isn't a Rwandan mobile number. */
export function msisdn(phone: string) {
  const d = phone.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('2507')) return d;
  if (d.length === 10 && d.startsWith('07')) return '25' + d;
  if (d.length === 9 && d.startsWith('7')) return '250' + d;
  throw new Error(`Not a Rwandan mobile number: ${phone}`);
}
/** MTN numbers start 078/079, Airtel 072/073. The number decides; the chosen method is the fallback. */
function walletChannel(method: string, phone: string) {
  const p = msisdn(phone).slice(3, 5);
  if (p === '78' || p === '79') return 'MOMO';
  if (p === '72' || p === '73') return 'AIRTEL_MONEY';
  return method === 'AIRTEL_MONEY' ? 'AIRTEL_MONEY' : 'MOMO';
}

// UrubutoPay refuses a reused transaction id, but IsokoX retries a payout or payment under the same reference.
// Each attempt gets "<reference>~<attempt>"; callbacks strip the suffix to find the reference again.
const attempt = (reference: string) => `${reference}~${Date.now().toString(36)}`;
const referenceOf = (id: unknown) => String(id ?? '').replace(/~[0-9a-z]+$/, '');

async function call(path: string, body: unknown) {
  const res = await fetch(base() + path, {
    method: 'POST',
    headers: { Authorization: env('UPG_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || Number(json.status) >= 400) throw new Error(`UrubutoPay ${path} failed (${res.status}): ${json?.message ?? 'no response body'}`);
  return json as { status: number; message?: string; data?: Record<string, unknown> };
}

async function payerOf(paymentId: string) {
  const [row] = await db.select({ name: schema.users.name, username: schema.users.username, email: schema.users.email })
    .from(schema.payments).innerJoin(schema.users, eq(schema.users.id, schema.payments.userId))
    .where(eq(schema.payments.id, paymentId)).limit(1);
  const host = (() => { try { return new URL(process.env.SITE_URL || '').hostname; } catch { return ''; } })() || 'isoko.rw';
  return { names: row?.name || row?.username || 'IsokoX customer', email: row?.email || process.env.UPG_PAYER_EMAIL || `payments@${host}` };
}

async function transfer(p: { amount: number; method: string; phone: string; reference: string; description: string }): Promise<MoneyResult> {
  const wallet = env('UPG_WALLET_ID');
  const id = attempt(p.reference);
  const r = await call('/bulk-disbursement/initiate', {
    source_of_funds: wallet,
    source_payment_channel: 'MERCHANT_WALLET',
    destination_payment_channel: walletChannel(p.method, p.phone),
    external_transaction_ref_number: id,
    beneficiary_to_be_charged: 'NO',
    wallet_account_id: wallet,
    beneficiaries: [{ beneficiary_names: 'IsokoX customer', beneficiary_phone_number: msisdn(p.phone), amount: p.amount, beneficiary_code: id, description: p.description.slice(0, 100) }],
  });
  return { status: 'PENDING', providerRef: String(r.data?.internal_transaction_ref_number ?? id) };
}

// Webhook token: UrubutoPay logs in at /api/payments/urubutopay/auth and sends the token with every callback.
const ISSUER = 'isoko:urubutopay';
const key = () => new TextEncoder().encode(env('PAYMENTS_WEBHOOK_SECRET'));
export async function issueWebhookToken() {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setIssuer(ISSUER).setIssuedAt().setExpirationTime('24h').sign(key());
}
export async function verifyWebhookToken(header: string | null) {
  const token = (header ?? '').replace(/^(\s*Bearer\s+)+/i, '').trim();
  if (!token) return false;
  try { await jwtVerify(token, key(), { issuer: ISSUER, algorithms: ['HS256'] }); return true; } catch { return false; }
}
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function checkWebhookLogin(user: unknown, password: unknown) {
  const u = process.env.UPG_WEBHOOK_USER, pw = process.env.UPG_WEBHOOK_PASSWORD;
  return !!u && !!pw && typeof user === 'string' && typeof password === 'string' && same(user, u) && same(password, pw);
}

const PAID_STATES = ['SUCCESSFUL', 'VALID', 'PENDING_SETTLEMENT'];

/**
 * Ask UrubutoPay how a collection ended and check it against the IsokoX payment it is for.
 * transactionId: our transaction id or UrubutoPay's. PAID only when UrubutoPay says so and the amount and currency match.
 */
async function checkCollection(transactionId: string, paymentId: string): Promise<'PAID' | 'FAILED' | 'PENDING'> {
  const st = await call('/payment/transaction/status', { merchant_code: env('UPG_MERCHANT_CODE'), transaction_id: transactionId });
  const s = String(st.data?.transaction_status ?? '').toUpperCase();
  if (s === 'FAILED') return 'FAILED';
  if (!PAID_STATES.includes(s)) return 'PENDING';
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).limit(1);
  if (!pay || Number(st.data?.amount) < pay.amount || String(st.data?.currency ?? 'RWF') !== pay.currency) {
    console.error('UrubutoPay: paid transaction does not match an IsokoX payment', { paymentId, amount: st.data?.amount, expected: pay?.amount });
    return 'PENDING';
  }
  return 'PAID';
}

/** The payer came back from the card checkout: settle the payment now if UrubutoPay already has the result. */
export async function confirmCollection(paymentId: string) {
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).limit(1);
  if (!pay || pay.status !== 'PENDING' || !pay.providerRef) return pay;
  try {
    const result = await checkCollection(pay.providerRef, pay.id);
    const { markPaid, markFailed } = await import('./payments');
    if (result === 'PAID') await markPaid(pay.id);
    if (result === 'FAILED') await markFailed(pay.id);
  } catch (e) { console.error('UrubutoPay: status check after card checkout failed', e); /* the webhook settles it */ }
  return pay;
}
const siteUrl = () => env('SITE_URL').replace(/\/+$/, '');

export const urubutopay: Gateway = {
  async collect(p) {
    const payer = await payerOf(p.reference);
    const id = attempt(p.reference);
    if (p.method === 'CARD') {
      const r = await call('/payment/initiate', {
        merchant_code: env('UPG_MERCHANT_CODE'),
        service_code: env('UPG_SERVICE_CODE'),
        payer_code: p.reference,
        payer_names: payer.names,
        payer_email: payer.email,
        amount: p.amount,
        channel_name: 'CARD',
        phone_number: p.phone.replace(/\D/g, ''), // cards accept local and international numbers
        transaction_id: id,
        redirection_url: `${siteUrl()}/api/payments/urubutopay/return?p=${encodeURIComponent(p.reference)}`,
      });
      const url = r.data?.card_processing_url;
      if (typeof url !== 'string' || !url.startsWith('https://')) throw new Error('UrubutoPay returned no card checkout URL');
      return { status: 'PENDING', providerRef: String(r.data?.internal_transaction_ref_number ?? id), redirectUrl: url };
    }
    const r = await call('/payment/initiate', {
      merchant_code: env('UPG_MERCHANT_CODE'),
      service_code: env('UPG_SERVICE_CODE'),
      payer_code: p.reference,
      payer_names: payer.names,
      payer_email: payer.email,
      amount: p.amount,
      channel_name: walletChannel(p.method, p.phone),
      phone_number: msisdn(p.phone),
      transaction_id: id,
    });
    return { status: 'PENDING', providerRef: String(r.data?.internal_transaction_ref_number ?? id) };
  },
  payout: (p) => transfer(p),
  refund: (p) => transfer(p),

  async parseWebhook(req, raw) {
    if (!(await verifyWebhookToken(req.headers.get('authorization')))) return null;
    let b: Record<string, unknown>;
    try { b = JSON.parse(raw); } catch { return null; }
    const providerRef = String(b.internal_transaction_id ?? b.internal_transaction_ref_number ?? '');
    const ack = { timestamp: stamp(), status: 200, data: { internal_transaction_id: providerRef, external_transaction_id: String(b.transaction_id ?? b.external_transaction_ref_number ?? b.beneficiary_code ?? '') } };
    const ignore = { reference: '', providerRef, status: 'IGNORE' as const, ack };
    const state = String(b.transaction_status ?? '').toUpperCase();

    if (b.callback_type === 'PAYMENT' && b.transaction_id) {
      const reference = referenceOf(b.transaction_id);
      if (state === 'FAILED') return { reference, providerRef, status: 'FAILED', ack };
      if (!PAID_STATES.includes(state)) return ignore;
      // Don't take the callback's word for money in: ask UrubutoPay, and check the amount against what we asked for.
      const result = await checkCollection(String(b.transaction_id), reference);
      return result === 'PENDING' ? ignore : { reference, providerRef, status: result, ack };
    }
    // One beneficiary per transfer, so the individual transfer result settles the payout or refund.
    if (b.callback_type === 'BULK_DISBURSEMENT_PAYMENT' && b.beneficiary_code) {
      const reference = referenceOf(b.beneficiary_code);
      if (state === 'SUCCESSFUL') return { reference, providerRef, status: 'PAID', ack };
      if (state === 'FAILED') return { reference, providerRef, status: 'FAILED', ack };
      return ignore;
    }
    // The debit of our wallet failed (e.g. not enough balance): nothing will be sent.
    if (b.callback_type === 'BULK_DISBURSEMENT_DEBIT' && state === 'FAILED' && b.external_transaction_ref_number)
      return { reference: referenceOf(b.external_transaction_ref_number), providerRef, status: 'FAILED', ack };
    return ignore; // INVOICE, RECURRING, pending updates: acknowledge so UrubutoPay stops retrying
  },
};

/** Bill validation: UrubutoPay asks whether a payer code (an IsokoX payment id) is a payment we're waiting for. */
export async function validatePayer(merchantCode: unknown, payerCode: unknown) {
  if (merchantCode !== process.env.UPG_MERCHANT_CODE || typeof payerCode !== 'string' || !payerCode) return null;
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.id, payerCode)).limit(1);
  if (!pay || pay.status !== 'PENDING') return null;
  const payer = await payerOf(pay.id);
  return { merchant_code: merchantCode, payer_code: pay.id, payer_names: payer.names, currency: pay.currency, payer_must_pay_total_amount: 'YES', amount: pay.amount, comment: `IsokoX ${pay.kind.toLowerCase()} payment` };
}
