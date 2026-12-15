import { cookies } from "next/headers";
import { GOOGLE_STATE_COOKIE, googleConfigured, googleConsentUrl } from "../../../_utils/google";
import { isAdminUser } from "../../../_utils/mindease";
import { currentUser } from "../../../_utils/session";

export const runtime = "nodejs";

/** Sends a signed-in admin to Google's consent screen to connect the clinic calendar. */
export async function GET(request: Request) {
  const back = (reason: string) => new Response(null, { status: 303, headers: { location: `/admin?google=${reason}` } });
  const user = await currentUser("admin");
  if (!user || !(await isAdminUser(user))) return back("signin");
  if (!googleConfigured()) return back("not_configured");

  // A random value checked on the way back, so nobody can attach their own Google account to the clinic.
  const state = crypto.randomUUID();
  (await cookies()).set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true, path: "/api/admin/google", sameSite: "lax", maxAge: 600, secure: process.env.NODE_ENV === "production",
  });
  return new Response(null, { status: 303, headers: { location: googleConsentUrl(request, state) } });
}
