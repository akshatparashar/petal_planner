import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "pp_session";
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000; // renew a session at most once a day
const MAX_FAILS = 8;
const LOCK_MS = 15 * 60 * 1000;

export const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;

/* ---------- Passwords ---------- */

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize("NFKC"), salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltB64, hashB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ---------- Sessions ---------- */

function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

async function setCookie(token: string, expires: number) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const expires = now + YEAR_MS;
  const c = await db();
  await c.execute({
    sql: "INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    args: [sha256(token), userId, expires, now],
  });
  await setCookie(token, expires);
}

export interface SessionUser {
  id: string;
  username: string;
}

/**
 * The signed-in user, or null. Sessions last a year and are renewed as they are used,
 * so someone who opens the app now and then stays signed in.
 */
export async function currentUser({ renew = false } = {}): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const c = await db();
  const id = sha256(token);
  const r = await c.execute({
    sql: `SELECT s.expires_at, u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    args: [id],
  });
  const row = r.rows[0];
  if (!row) return null;
  const now = Date.now();
  const expiresAt = Number(row.expires_at);
  if (expiresAt < now) {
    await c.execute({ sql: "DELETE FROM sessions WHERE id = ?", args: [id] });
    return null;
  }
  if (renew && expiresAt - now < YEAR_MS - RENEW_AFTER_MS) {
    const next = now + YEAR_MS;
    await c.execute({ sql: "UPDATE sessions SET expires_at = ? WHERE id = ?", args: [next, id] });
    await setCookie(token, next);
  }
  return { id: String(row.id), username: String(row.username) };
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const c = await db();
    await c.execute({ sql: "DELETE FROM sessions WHERE id = ?", args: [sha256(token)] });
  }
  jar.delete(SESSION_COOKIE);
}

/* ---------- Sign up / sign in ---------- */

export type AuthResult = { ok: true; user: SessionUser } | { ok: false; error: string; status: number };

export async function signUp(usernameRaw: string, password: string): Promise<AuthResult> {
  const username = usernameRaw.trim();
  if (!USERNAME_RE.test(username)) {
    return { ok: false, status: 400, error: "Use 3 to 24 letters, numbers, dots, dashes or underscores." };
  }
  if (password.length < 8) return { ok: false, status: 400, error: "Use at least 8 characters for your password." };
  if (password.length > 200) return { ok: false, status: 400, error: "That password is too long." };

  const c = await db();
  const exists = await c.execute({ sql: "SELECT 1 FROM users WHERE username = ?", args: [username] });
  if (exists.rows.length) return { ok: false, status: 409, error: "That user ID is taken. Try another." };

  const id = randomBytes(12).toString("base64url");
  await c.execute({
    sql: "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)",
    args: [id, username, await hashPassword(password), Date.now()],
  });
  await createSession(id);
  return { ok: true, user: { id, username } };
}

export async function signIn(usernameRaw: string, password: string): Promise<AuthResult> {
  const username = usernameRaw.trim();
  const wrong: AuthResult = { ok: false, status: 401, error: "That user ID and password don't match." };
  if (!username || !password) return wrong;

  const c = await db();
  const r = await c.execute({
    sql: "SELECT id, username, password_hash, failed_attempts, locked_until FROM users WHERE username = ?",
    args: [username],
  });
  const row = r.rows[0];
  if (!row) {
    // Spend the same time as a real check so user IDs can't be guessed by timing.
    await hashPassword(password);
    return wrong;
  }
  const now = Date.now();
  if (Number(row.locked_until) > now) {
    const mins = Math.ceil((Number(row.locked_until) - now) / 60000);
    return { ok: false, status: 429, error: `Too many tries. Please wait ${mins} minute${mins === 1 ? "" : "s"}.` };
  }
  const good = await verifyPassword(password, String(row.password_hash));
  if (!good) {
    const fails = Number(row.failed_attempts) + 1;
    await c.execute({
      sql: "UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?",
      args: [fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now + LOCK_MS : 0, String(row.id)],
    });
    return wrong;
  }
  await c.execute({ sql: "UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?", args: [String(row.id)] });
  await createSession(String(row.id));
  return { ok: true, user: { id: String(row.id), username: String(row.username) } };
}
