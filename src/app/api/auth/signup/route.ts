import { signUp } from "@/lib/server/auth";
import { readCredentials } from "@/lib/server/http";

export async function POST(request: Request) {
  const body = await readCredentials(request);
  if (!body) return Response.json({ error: "Please fill in your user ID and password." }, { status: 400 });
  const result = await signUp(body.username, body.password);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ user: result.user });
}
