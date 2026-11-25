// SMS provider interface. Dev uses "console". Add a real provider (e.g. Africa's Talking, Twilio) as another case.
export async function sendSms(phone: string, message: string): Promise<void> {
  const provider = process.env.SMS_PROVIDER || 'console';
  if (provider === 'console') { console.log(`[sms:${phone}] ${message}`); return; }
  throw new Error(`SMS provider "${provider}" is not implemented yet. Add it in src/lib/sms.ts`);
}
