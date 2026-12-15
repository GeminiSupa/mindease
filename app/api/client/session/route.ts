import { isClientUser, json } from "../../_utils/mindease";
import { currentUser } from "../../_utils/session";

export const runtime = "nodejs";

/** Confirms the client session, renewing it when it is about to expire. */
export async function GET() {
  const user = await currentUser("client");
  if (!user || !isClientUser(user)) return json({ authenticated: false }, 401);
  return json({ authenticated: true, email: user.email ?? "" });
}
