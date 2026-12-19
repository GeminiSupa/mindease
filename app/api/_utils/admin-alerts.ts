import { SITE_URL } from "../../seo";
import { getRows, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, value } from "./mindease";
import { isPushDevice, sendPush } from "./push";

export type AdminAlert = { title: string; body: string };

/**
 * Sends a notification to admin devices and returns how many push services accepted it.
 * It shows on lock screens, so never put a client's name, contact details or concern in it.
 */
export async function alertAdmins(alert: AdminAlert, onlyEndpoint = "") {
  const secret = SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return 0;
  const filter = onlyEndpoint ? `endpoint=eq.${encodeURIComponent(onlyEndpoint)}&` : "";
  const rows = await getRows("admin_alert_devices", `${filter}select=id,endpoint,p256dh,auth&limit=50`);
  const results = await Promise.all(rows.map(async (row) => {
    const device = { endpoint: value(row, ["endpoint"]), p256dh: value(row, ["p256dh"]), auth: value(row, ["auth"]) };
    if (!isPushDevice(device)) return false;
    const status = await sendPush(device, alert, secret, SITE_URL);
    // The browser was uninstalled or its permission was taken away.
    if (status === 404 || status === 410) await serviceFetch(`/rest/v1/admin_alert_devices?id=eq.${encodeURIComponent(value(row, ["id"]))}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
    const sent = status >= 200 && status < 300;
    if (!sent) console.warn(`Admin alert was not accepted by ${new URL(device.endpoint).hostname}: ${status || "no answer"}`);
    return sent;
  }));
  return results.filter(Boolean).length;
}

/** For use after a request has been saved: a failed alert must never affect the client. */
export async function alertNewRequest(alert: AdminAlert) {
  try {
    await alertAdmins(alert);
  } catch (error) {
    console.warn("Admin alert failed.", error instanceof Error ? error.message : error);
  }
}
