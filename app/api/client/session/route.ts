import { cookies } from "next/headers";
import {
  CLIENT_ACCESS_COOKIE,
  CLIENT_REFRESH_COOKIE,
  getUser,
  isClientUser,
  json,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "../../_utils/mindease";

export const runtime = "nodejs";

const cookieOptions = { httpOnly: true, path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };

/** Confirms the client session, refreshing the access cookie when it has expired. */
export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(CLIENT_ACCESS_COOKIE)?.value ?? "";
  let user = accessToken ? await getUser(accessToken) : null;

  if (!user) {
    const refreshToken = cookieStore.get(CLIENT_REFRESH_COOKIE)?.value;
    if (!refreshToken || !SUPABASE_ANON_KEY) return json({ authenticated: false }, 401);
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || typeof body?.access_token !== "string") {
      cookieStore.delete(CLIENT_ACCESS_COOKIE);
      cookieStore.delete(CLIENT_REFRESH_COOKIE);
      return json({ authenticated: false }, 401);
    }
    user = await getUser(body.access_token);
    cookieStore.set(CLIENT_ACCESS_COOKIE, body.access_token, { ...cookieOptions, maxAge: Number(body?.expires_in) || 3600 });
    if (typeof body?.refresh_token === "string") cookieStore.set(CLIENT_REFRESH_COOKIE, body.refresh_token, { ...cookieOptions, maxAge: 60 * 60 * 24 * 14 });
  }

  if (!user || !isClientUser(user)) return json({ authenticated: false }, 401);
  return json({ authenticated: true, email: user.email ?? "" });
}
