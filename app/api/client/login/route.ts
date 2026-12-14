import { cookies } from "next/headers";
import { CLIENT_ACCESS_COOKIE, CLIENT_REFRESH_COOKIE, json, SUPABASE_ANON_KEY, SUPABASE_URL } from "../../_utils/mindease";

export const runtime = "nodejs";

const cookieOptions = { httpOnly: true, path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };

export async function POST(request: Request) {
  if (!SUPABASE_ANON_KEY) return json({ error: "Sign-in is not configured." }, 500);
  const credentials = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const email = typeof credentials.email === "string" ? credentials.email.trim() : "";
  const password = typeof credentials.password === "string" ? credentials.password : "";
  if (!email || !password) return json({ error: "Email and password are required." }, 400);

  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const banned = /banned/i.test(String(body?.error_description ?? body?.msg ?? ""));
    return json({ error: banned ? "Your portal access is paused. Please contact the MindEase care coordinator." : "Email or password is not correct." }, response.status === 400 ? 401 : response.status);
  }

  const role = body?.user?.app_metadata?.role ?? body?.user?.app_metadata?.user_role;
  if (role !== "client") {
    return json({ error: role === "therapist" ? "This is the client portal. Therapists sign in at /therapist/login." : "This account does not have client portal access." }, 403);
  }

  const cookieStore = await cookies();
  cookieStore.set(CLIENT_ACCESS_COOKIE, String(body.access_token), { ...cookieOptions, maxAge: Number(body?.expires_in) || 3600 });
  if (typeof body?.refresh_token === "string") cookieStore.set(CLIENT_REFRESH_COOKIE, body.refresh_token, { ...cookieOptions, maxAge: 60 * 60 * 24 * 14 });
  return json({ signedIn: true });
}
