import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { SYNC_KEYS, type SyncEntry } from "@/lib/sync-keys";

const ALLOWED = new Set<string>(SYNC_KEYS);
const MAX_VALUE = 1_000_000; // characters per section

/** Everything this user has saved, one entry per section. */
export async function GET() {
  const user = await currentUser({ renew: true });
  if (!user) return Response.json({ error: "Signed out" }, { status: 401 });
  const c = await db();
  const r = await c.execute({
    sql: "SELECT key, value, updated_at FROM planner_data WHERE user_id = ?",
    args: [user.id],
  });
  const data: Record<string, SyncEntry> = {};
  for (const row of r.rows) {
    try {
      data[String(row.key)] = { value: JSON.parse(String(row.value)), updatedAt: Number(row.updated_at) };
    } catch {
      /* skip a damaged row rather than failing the whole sync */
    }
  }
  return Response.json({ user, data });
}

/** Saves changed sections. A section is only replaced by a newer one. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Signed out" }, { status: 401 });

  let changes: Record<string, SyncEntry>;
  try {
    const body = (await request.json()) as { changes?: Record<string, SyncEntry> };
    changes = body.changes ?? {};
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  const now = Date.now();
  const statements = [];
  for (const [key, entry] of Object.entries(changes)) {
    if (!ALLOWED.has(key) || !entry || typeof entry.updatedAt !== "number") continue;
    const value = JSON.stringify(entry.value ?? null);
    if (value.length > MAX_VALUE) continue;
    // Never accept a clock far in the future, so one device can't lock a section forever.
    const updatedAt = Math.min(entry.updatedAt, now + 60_000);
    statements.push({
      sql: `INSERT INTO planner_data (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
            WHERE excluded.updated_at > planner_data.updated_at`,
      args: [user.id, key, value, updatedAt],
    });
  }
  if (statements.length) {
    const c = await db();
    await c.batch(statements, "write");
  }
  return Response.json({ ok: true, saved: statements.length });
}
