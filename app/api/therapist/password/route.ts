import { passwordProblem, sendPasswordReset, updateOwnAccount } from "../../_utils/accounts";
import { json } from "../../_utils/mindease";

export const runtime = "nodejs";

/** "Forgot password": always answers the same way so it does not reveal which emails have accounts. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) return json({ error: "Enter your email address first." }, 400);
  await sendPasswordReset(email, `${new URL(request.url).origin}/therapist/login`);
  return json({ sent: true });
}

/**
 * Finishes recovery with the one-time token from the reset email link. A
 * signed-in therapist changes their password in Account & security, which asks
 * for the current one.
 */
export async function PATCH(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  if (!token) return json({ error: "This reset link has expired. Request a new one." }, 401);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const problem = passwordProblem(body.password);
  if (problem) return json({ error: problem }, 400);
  const result = await updateOwnAccount(token, { password: String(body.password) });
  if (result.error) return json({ error: result.error }, 400);
  return json({ changed: true });
}
