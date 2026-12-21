// Sign-in, sign-out and session renewal for the three portals. Each portal has
// its own cookies, so signing in to one never opens another.
import { cookies } from "next/headers";
import { getUser, SUPABASE_ANON_KEY, SUPABASE_URL, type SupabaseUser } from "./mindease";

const PORTALS = {
  admin: { access: "mindease-admin-access", refresh: "mindease-admin-refresh", days: 30 },
  therapist: { access: "mindease-therapist-access", refresh: "mindease-therapist-refresh", days: 30 },
  client: { access: "mindease-client-access", refresh: "mindease-client-refresh", days: 14 },
} as const;

export type Portal = keyof typeof PORTALS;
export type Tokens = { access_token: string; refresh_token?: string; expires_in?: number };

const RENEW_BEFORE_MS = 15 * 60000;
const cookieOptions = { httpOnly: true, path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };

function authRequest(grant: "password" | "refresh_token", body: Record<string, string>) {
  return fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY ?? "", "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}

/** Checks an email and password. The caller must still check the role before calling startSession. */
export async function checkPassword(request: Request): Promise<{ user: SupabaseUser; tokens: Tokens } | { error: string; status: number }> {
  if (!SUPABASE_ANON_KEY) return { error: "Sign-in is not configured.", status: 500 };
  const body = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  // Phones often capitalise the first letter or add a space after autofill.
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return { error: "Email and password are required.", status: 400 };

  const response = await authRequest("password", { email, password });
  const result = await response.json().catch(() => ({}));
  if (response.status === 429) return { error: "Too many sign-in attempts. Wait a few minutes, then try again.", status: 429 };
  if (!response.ok || typeof result?.access_token !== "string" || !result.user?.id) {
    const paused = /banned/i.test(String(result?.error_description ?? result?.msg ?? ""));
    return { error: paused ? "Your access is paused. Please contact the MindEase care coordinator." : "Email or password is not correct.", status: response.status >= 500 ? 502 : 401 };
  }
  return { user: result.user as SupabaseUser, tokens: result as Tokens };
}

export async function startSession(portal: Portal, tokens: Tokens) {
  const { access, refresh, days } = PORTALS[portal];
  const store = await cookies();
  store.set(access, tokens.access_token, { ...cookieOptions, maxAge: Number(tokens.expires_in) || 3600 });
  if (tokens.refresh_token) store.set(refresh, tokens.refresh_token, { ...cookieOptions, maxAge: days * 86400 });
}

/** Ends a session at Supabase, so a copied token stops working too. */
export async function revokeToken(token: string, scope: "local" | "others" = "local") {
  if (!token || !SUPABASE_ANON_KEY) return;
  await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=${scope}`, { method: "POST", headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${token}` } }).catch(() => undefined);
}

export async function clearSession(portal: Portal) {
  const store = await cookies();
  store.delete(PORTALS[portal].access);
  store.delete(PORTALS[portal].refresh);
}

export async function endSession(portal: Portal) {
  const token = (await cookies()).get(PORTALS[portal].access)?.value ?? "";
  await clearSession(portal);
  await revokeToken(token);
}

function expiresSoon(token: string) {
  try {
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { exp?: number };
    return !exp || exp * 1000 - Date.now() < RENEW_BEFORE_MS;
  } catch {
    return true;
  }
}

/** The signed-in user for a portal, renewing the session when it has expired or is about to. */
export async function currentUser(portal: Portal): Promise<SupabaseUser | null> {
  return (await currentSession(portal))?.user ?? null;
}

/** Like currentUser, but also returns the access token in use (the renewed one after a renewal). */
export async function currentSession(portal: Portal): Promise<{ user: SupabaseUser; token: string } | null> {
  const names = PORTALS[portal];
  const store = await cookies();
  const access = store.get(names.access)?.value ?? "";
  const refresh = store.get(names.refresh)?.value ?? "";

  if (refresh && SUPABASE_ANON_KEY && (!access || expiresSoon(access))) {
    const response = await authRequest("refresh_token", { refresh_token: refresh });
    const result = await response.json().catch(() => ({}));
    if (response.ok && typeof result?.access_token === "string") {
      await startSession(portal, result as Tokens);
      const user = await getUser(result.access_token);
      return user ? { user, token: result.access_token } : null;
    }
  }
  const user = access ? await getUser(access) : null;
  return user ? { user, token: access } : null;
}
