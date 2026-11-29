import { checkWebhookLogin, issueWebhookToken, stamp } from '@/lib/urubutopay';

/**
 * UrubutoPay "Authentication URL": it posts { user_name, password } (UPG_WEBHOOK_USER / UPG_WEBHOOK_PASSWORD, which you
 * also give UrubutoPay at onboarding) and sends the returned token with every callback and validation request.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!checkWebhookLogin(body?.user_name, body?.password))
    return Response.json({ timestamp: stamp(), status: 401, message: 'Unauthorized' }, { status: 401 });
  const token = await issueWebhookToken();
  return Response.json({ timestamp: stamp(), status: 200, message: 'Authenticated', data: { token: `Bearer ${token}` } });
}
