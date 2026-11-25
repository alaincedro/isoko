import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

// Stored as "scrypt$<salt hex>$<hash hex>".
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [algo, saltHex, hashHex] = stored.split('$');
  if (algo !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const key = await scrypt(pw, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(key, expected);
}

// 3–20 characters: lowercase letters, digits, dot, underscore. Stored lowercase.
export const normUsername = (raw: string): string | null => {
  const u = raw.trim().replace(/^@/, '').toLowerCase();
  return /^[a-z0-9._]{3,20}$/.test(u) && !/^[._]|[._]$/.test(u) ? u : null;
};
export const USERNAME_HINT = '3 to 20 characters: letters, numbers, dots or underscores.';
export const PASSWORD_MIN = 8;
