import { alertAdmins } from "../../_utils/admin-alerts";
import { getRowsResult, json, requireAdmin, serviceFetch, SUPABASE_SERVICE_ROLE_KEY } from "../../_utils/mindease";
import { isPushDevice, pushPublicKey } from "../../_utils/push";

export const runtime = "nodejs";

const text = (input: unknown, max: number) => (typeof input === "string" && input.length <= max ? input : "");

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return json({ error: "Admin access required." }, 403);
  const { error } = await getRowsResult("admin_alert_devices", "select=id&limit=1");
  if (error || !SUPABASE_SERVICE_ROLE_KEY) return json({ ready: false });
  return json({ ready: true, publicKey: pushPublicKey(SUPABASE_SERVICE_ROLE_KEY) });
}

/** Saves this device. With `test`, also sends it a sample alert. */
export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const device = { endpoint: text(body.endpoint, 1000), p256dh: text(body.p256dh, 120), auth: text(body.auth, 60) };
  if (!isPushDevice(device)) return json({ error: "This browser is not supported. Try Chrome, Edge, Firefox or Safari." }, 400);
  const saved = await serviceFetch("/rest/v1/admin_alert_devices?on_conflict=endpoint", {
    method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ ...device, user_id: admin.id }),
  });
  if (!saved.ok) return json({ error: "Alerts could not be turned on. Please try again." }, 502);
  if (body.test !== true) return json({ saved: true });
  const sent = await alertAdmins({ title: "MindEase alerts are on", body: "You will see a message like this when a new request arrives." }, device.endpoint);
  return sent ? json({ saved: true }) : json({ error: "The test alert could not be sent. Please try again in a minute." }, 502);
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin(request))) return json({ error: "Admin access required." }, 403);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const endpoint = text(body.endpoint, 1000);
  if (!endpoint) return json({ error: "Choose a device." }, 400);
  const response = await serviceFetch(`/rest/v1/admin_alert_devices?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
  return response.ok ? json({ deleted: true }) : json({ error: "Alerts could not be turned off. Please try again." }, 502);
}
