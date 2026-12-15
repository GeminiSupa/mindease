import { getTherapistForUser, json } from "../../_utils/mindease";
import { currentUser } from "../../_utils/session";

export const runtime = "nodejs";

export async function GET() {
  const user = await currentUser("therapist");
  if (!user) return json({ authenticated: false, error: "Please sign in again." }, 401);
  // The cookies stay: removing them here would send the person round in a sign-in loop.
  if (!(await getTherapistForUser(user))) return json({ authenticated: false, error: "No therapist profile is linked to your account. Please contact MindEase." }, 403);
  return json({ authenticated: true, user: { email: user.email } });
}
