import { stamp, validatePayer, verifyWebhookToken } from '@/lib/urubutopay';

/** UrubutoPay "Validation URL" (optional): confirms a payer code is an IsokoX payment still waiting to be paid. */
export async function POST(req: Request) {
  if (!(await verifyWebhookToken(req.headers.get('authorization'))))
    return Response.json({ timestamp: stamp(), status: 401, message: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data = await validatePayer(body?.merchant_code, body?.payer_code);
  if (!data) return Response.json({ timestamp: stamp(), status: 404, message: 'No pending payment for this payer code.' }, { status: 404 });
  return Response.json({ timestamp: stamp(), status: 200, message: 'validated successfully', data });
}
