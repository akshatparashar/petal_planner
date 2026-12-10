import { currentUser } from "@/lib/server/auth";

export async function GET() {
  const user = await currentUser({ renew: true });
  if (!user) return Response.json({ user: null }, { status: 401 });
  return Response.json({ user });
}
