import { chargedSessions } from "../../_utils/earnings";
import { json, requireAdmin } from "../../_utils/mindease";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const earnings = await chargedSessions();
  if (earnings.unavailable) return json({ error: "Earnings could not be loaded. Please try again." }, 502);
  return json({ sessions: earnings.sessions });
}
