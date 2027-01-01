import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))),
  );

/** The format has no "$", which .env files would try to expand. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt.${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}

export async function matchesPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, key] = stored.split(".");
  const expected = Buffer.from(key ?? "", "base64url");
  if (scheme !== "scrypt" || !salt || expected.length !== 32) return false;
  return timingSafeEqual(await derive(password, Buffer.from(salt, "base64url")), expected);
}
