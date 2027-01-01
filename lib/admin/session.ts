import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

// Signed with the password hash, so changing the password logs everyone out.
const sign = (expires: string, hash: string) =>
  createHmac("sha256", hash).update(`admin-session:${expires}`).digest("base64url");

export function createToken(hash: string, now = Date.now()): string {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, hash)}`;
}

export function isValidToken(token: string | undefined, hash: string | undefined, now = Date.now()): boolean {
  const [expires, signature] = token?.split(".") ?? [];
  if (!hash || !expires || !signature) return false;
  const expected = Buffer.from(sign(expires, hash));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(expires) > now;
}
