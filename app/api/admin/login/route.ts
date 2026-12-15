import { isAdminUser, json } from "../../_utils/mindease";
import { checkPassword, revokeToken, startSession } from "../../_utils/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const result = await checkPassword(request);
  if ("error" in result) return json({ error: result.error }, result.status);
  // A correct password is not enough: only admin accounts get an admin session.
  if (!(await isAdminUser(result.user))) {
    await revokeToken(result.tokens.access_token);
    return json({ error: "This account does not have admin access. Therapists and clients have their own sign-in pages." }, 403);
  }
  await startSession("admin", result.tokens);
  return json({ user: { id: result.user.id, email: result.user.email } });
}
