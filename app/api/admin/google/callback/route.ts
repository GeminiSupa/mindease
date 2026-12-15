import { cookies } from "next/headers";
import { GOOGLE_STATE_COOKIE, saveGoogleConnection } from "../../../_utils/google";
import { isAdminUser, writeAuditLog } from "../../../_utils/mindease";
import { currentUser } from "../../../_utils/session";

export const runtime = "nodejs";

/** Google sends the admin back here after the consent screen. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (reason: string, detail = "") => new Response(null, { status: 303, headers: { location: `/admin?google=${reason}${detail ? `&detail=${encodeURIComponent(detail.slice(0, 200))}` : ""}` } });
  const store = await cookies();
  const expected = store.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  store.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/admin/google" });

  const user = await currentUser("admin");
  if (!user || !(await isAdminUser(user))) return back("signin");
  if (!expected || url.searchParams.get("state") !== expected) return back("error", "The Google sign-in took too long or was started elsewhere. Try again.");
  if (url.searchParams.get("error")) return back("cancelled");
  const code = url.searchParams.get("code") ?? "";
  if (!code) return back("error", "Google did not send a sign-in code.");

  const saved = await saveGoogleConnection(request, code, user.id);
  if ("error" in saved) return back("error", saved.error);
  await writeAuditLog({ actorId: user.id, action: "google_calendar_connected", subjectTable: "google_calendar_connection", subjectId: "clinic", details: { email: saved.email } });
  return back("connected");
}
