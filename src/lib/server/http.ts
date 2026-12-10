import "server-only";

/** Reads `{ username, password }` from a JSON body, or null if it isn't there. */
export async function readCredentials(request: Request): Promise<{ username: string; password: string } | null> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (typeof body.username !== "string" || typeof body.password !== "string") return null;
    return { username: body.username, password: body.password };
  } catch {
    return null;
  }
}
