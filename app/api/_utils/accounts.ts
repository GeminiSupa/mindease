// Sign-in account helpers shared by the admin, therapist and client routes.
// Admin helpers use the service role key and must only run after an admin check.
import { serviceHeaders, SUPABASE_ANON_KEY, SUPABASE_URL } from "./mindease";
import { revokeToken } from "./session";

export type AuthAccount = {
  id: string;
  email?: string;
  new_email?: string;
  created_at?: string;
  last_sign_in_at?: string;
  email_confirmed_at?: string;
  banned_until?: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function cleanEmail(input: unknown) {
  const email = typeof input === "string" ? input.trim().toLowerCase().slice(0, 200) : "";
  return EMAIL_PATTERN.test(email) ? email : "";
}

/** Returns an error message, or "" when the password is acceptable. */
export function passwordProblem(input: unknown) {
  const password = typeof input === "string" ? input : "";
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > 72) return "Password must be 72 characters or fewer.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Use at least one letter and one number.";
  return "";
}

function authError(result: unknown, fallback: string) {
  const body = (result ?? {}) as Record<string, unknown>;
  const message = body.msg ?? body.message ?? body.error_description ?? body.error;
  return typeof message === "string" && message ? message : fallback;
}

export function accountSummary(account: AuthAccount | null) {
  if (!account) return null;
  const banned = account.banned_until ? new Date(account.banned_until).getTime() > Date.now() : false;
  return {
    id: account.id,
    email: account.email ?? "",
    // Emails change immediately now, so only show a leftover pending address if it differs.
    pendingEmail: account.new_email && account.new_email !== account.email ? account.new_email : "",
    createdAt: account.created_at ?? "",
    lastSignInAt: account.last_sign_in_at ?? "",
    emailConfirmed: Boolean(account.email_confirmed_at),
    suspended: banned,
  };
}

export async function getAuthAccount(userId: string) {
  if (!userId) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: serviceHeaders(), cache: "no-store" });
  if (!response.ok) return null;
  const result = await response.json();
  return (result?.user ?? result) as AuthAccount;
}

export async function createAuthAccount(input: { email: string; password: string; fullName: string; role: "client" | "therapist"; extra?: Record<string, unknown> }) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: serviceHeaders(),
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
      app_metadata: { role: input.role, ...(input.extra ?? {}) },
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { error: authError(result, "Could not create the sign-in account.") };
  const account = (result?.user ?? result) as AuthAccount;
  return { account };
}

/** Admin update: applies immediately, without a confirmation email. */
export async function updateAuthAccount(userId: string, attributes: Record<string, unknown>) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    headers: serviceHeaders(),
    body: JSON.stringify(attributes),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { error: authError(result, "Could not update the sign-in account.") };
  return { account: (result?.user ?? result) as AuthAccount };
}

export async function deleteAuthAccount(userId: string) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE", headers: serviceHeaders() });
  return response.ok;
}

/** Sends the standard "reset your password" email. The link opens redirectTo. */
export async function sendPasswordReset(email: string, redirectTo: string) {
  if (!SUPABASE_ANON_KEY) return { error: "Password recovery is not configured." };
  const response = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) return { error: authError(await response.json().catch(() => ({})), "Could not send the password reset email.") };
  return { sent: true };
}

/** Re-checks the current password before a self-service email or password change. */
export async function verifyPassword(email: string, password: string) {
  if (!SUPABASE_ANON_KEY || !email || !password) return false;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  return response.ok;
}

/**
 * Self-service update with the user's own token. An email change is only
 * applied after the user follows the confirmation link sent by Supabase.
 */
export async function updateOwnAccount(token: string, attributes: { email?: string; password?: string }, redirectTo?: string) {
  if (!SUPABASE_ANON_KEY) return { error: "Account changes are not configured." };
  const query = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : "";
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user${query}`, {
    method: "PUT",
    headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(attributes),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { error: authError(result, "Could not update your account.") };
  // A new password signs out every other device.
  if (attributes.password) await revokeToken(token, "others");
  return { account: result as AuthAccount };
}

/** Body handler for PATCH /account routes used by therapists and clients. */
export async function changeOwnCredentials(input: {
  token: string;
  userId: string;
  currentEmail: string;
  body: Record<string, unknown>;
  redirectTo: string;
}) {
  const action = input.body.action;
  const currentPassword = typeof input.body.currentPassword === "string" ? input.body.currentPassword : "";
  if (!currentPassword) return { status: 400, error: "Enter your current password to confirm this change." };
  if (!(await verifyPassword(input.currentEmail, currentPassword))) return { status: 401, error: "Your current password is not correct." };

  if (action === "change_password") {
    const problem = passwordProblem(input.body.newPassword);
    if (problem) return { status: 400, error: problem };
    if (input.body.newPassword === currentPassword) return { status: 400, error: "Choose a password you have not used here before." };
    const result = await updateOwnAccount(input.token, { password: String(input.body.newPassword) });
    return result.error ? { status: 400, error: result.error } : { status: 200, message: "Password changed. Use it the next time you sign in." };
  }

  if (action === "change_email") {
    const email = cleanEmail(input.body.newEmail);
    if (!email) return { status: 400, error: "Enter a valid email address." };
    if (email === input.currentEmail.toLowerCase()) return { status: 400, error: "That is already your sign-in email." };
    // The current password was just verified, so apply the change directly with the
    // admin API: no confirmation email is sent and the new address works right away.
    const result = await updateAuthAccount(input.userId, { email, email_confirm: true });
    if (result.error) return { status: 400, error: result.error };
    return { status: 200, pendingEmail: "", email, message: `Sign-in email changed to ${email}. Use it the next time you sign in.` };
  }

  return { status: 400, error: "Choose a valid account change." };
}
