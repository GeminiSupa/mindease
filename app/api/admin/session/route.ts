import { isAdminUser, json } from "../../_utils/mindease";
import { clearSession, currentUser } from "../../_utils/session";

export const runtime = "nodejs";

export async function GET() {
  const user = await currentUser("admin");
  if (!user) return json({ authenticated: false }, 401);
  if (!(await isAdminUser(user))) {
    await clearSession("admin");
    return json({ authenticated: false }, 403);
  }
  return json({ authenticated: true, user: { id: user.id, email: user.email } });
}
