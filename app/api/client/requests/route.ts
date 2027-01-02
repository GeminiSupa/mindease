import { clientScope } from "../../_utils/client-scope";
import { getRows, json, readBody, requireClient, serviceFetch, value, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  reschedule: "Reschedule request",
  cancel: "Cancellation request",
  records: "Request for a copy of my records",
  consent: "Change or withdraw consent",
  therapist_change: "Request a different therapist",
  billing: "Billing question",
  message: "Message to the care team",
  feedback: "Feedback",
};
const NEEDS_SESSION = ["reschedule", "cancel"];

/** Client requests go to the coordinator's Client inquiries queue. */
export async function POST(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const { user, lead } = session;
  const body = (await readBody(request)) as Record<string, unknown>;
  const type = typeof body.type === "string" && TYPES[body.type] ? body.type : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!type) return json({ error: "Choose what your request is about." }, 400);
  if (!message) return json({ error: "Add a short message so the coordinator can help." }, 400);

  let appointmentId: string | null = null;
  let when = "";
  if (NEEDS_SESSION.includes(type)) {
    const scope = await clientScope(user, lead);
    const appointment = scope.appointments.find((row) => value(row, ["id"]) === body.appointmentId);
    if (!appointment) return json({ error: "Choose the session this request is about." }, 400);
    if (["cancelled", "completed", "no_show"].includes(value(appointment, ["status"]))) return json({ error: "That session can no longer be changed." }, 409);
    appointmentId = value(appointment, ["id"]);
    when = value(appointment, ["scheduled_at"]);
  }

  const open = await getRows("contact_messages", `client_user_id=eq.${user.id}&status=eq.open&select=id&limit=11`);
  if (open.length >= 10) return json({ error: "You have 10 open requests. Please wait for the coordinator to reply before sending more." }, 429);

  const name = value(lead ?? {}, ["name"], user.email ?? "Client");
  const sessionLabel = when ? ` (session ${new Date(when).toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} PKT)` : "";
  const response = await serviceFetch("/rest/v1/contact_messages", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({
      name, email: user.email ?? null, phone: lead && lead.contact_method !== "email" ? value(lead, ["contact_value"]) || null : null,
      topic: `Client portal · ${TYPES[type]}${sessionLabel}: ${message.slice(0, 160)}`,
      message, source: "client_portal", status: "open", appointment_id: appointmentId,
      client_user_id: user.id, request_type: type, consent_accepted: true,
      consent_text: "Sent by the signed-in client from the MindEase client portal.",
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return json({ error: result?.message ?? "Could not send your request. Please contact the coordinator on WhatsApp." }, response.status);
  const saved = Array.isArray(result) ? result[0] : result;
  await writeAuditLog({ actorId: user.id, action: `client_request_${type}`, subjectTable: "contact_messages", subjectId: String(saved?.id ?? "") });
  return json({ request: { id: saved?.id, type, status: "open" } }, 201);
}
