import { googleStatus, removeGoogleConnection } from "../../_utils/google";
import { json, requireAdmin, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  return json({ google: await googleStatus() });
}

/** Disconnects the clinic Google account. Events already made stay in its calendar. */
export async function DELETE(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  if (!(await removeGoogleConnection())) return json({ error: "Could not disconnect the Google account." }, 500);
  await writeAuditLog({ actorId: admin.id, action: "google_calendar_disconnected", subjectTable: "google_calendar_connection", subjectId: "clinic" });
  return json({ google: await googleStatus() });
}
