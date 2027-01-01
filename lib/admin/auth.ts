import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { matchesPassword } from "./password.ts";
import { createToken, isValidToken, SESSION_SECONDS } from "./session";

const COOKIE = "nyl_admin";
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW = "15 minutes";

const passwordHash = () => process.env.ADMIN_PASSWORD_HASH || undefined;
export const hasPassword = () => Boolean(passwordHash());

export async function isAdmin(): Promise<boolean> {
  return isValidToken((await cookies()).get(COOKIE)?.value, passwordHash());
}

/** Every admin page, action and download calls this (or isAdmin) itself. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Returns an error message, or undefined once logged in. */
export async function logIn(password: string): Promise<string | undefined> {
  const hash = passwordHash();
  if (!hash) return "No admin password has been set up yet.";

  const db = await getDb();
  // Vercel sets this header itself, so visitors can't fake it there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  // Counted before the check, so parallel guesses can't slip past the limit.
  await db.query(`insert into login_attempts (ip) values ($1)`, [ip]);
  const [{ recent }] = await db.query<{ recent: number }>(
    `select count(*)::int as recent from login_attempts
     where ip = $1 and created_at > now() - interval '${ATTEMPT_WINDOW}'`,
    [ip],
  );
  if (recent > MAX_ATTEMPTS) return "Too many attempts. Wait 15 minutes, then try again.";
  if (!(await matchesPassword(password, hash))) return "That password isn't right.";

  await db.query(`delete from login_attempts where ip = $1 or created_at < now() - interval '1 day'`, [ip]);
  (await cookies()).set(COOKIE, createToken(hash), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_SECONDS,
  });
  return undefined;
}

export async function logOut(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
