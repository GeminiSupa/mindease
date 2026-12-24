import { getRows, json, readBody, requireTherapist, serviceFetch, value, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

/** After a session, its therapist records whether it took place. */
export async function PATCH(request: Request) {
  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);
  const therapistId = value(session.therapist, ["id"]);
  const body = (await readBody(request)) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  const outcome = body.outcome === "completed" || body.outcome === "no_show" ? body.outcome : "";
  if (!id || !outcome) return json({ error: "Choose a session and what happened." }, 400);

  const [appointment] = await getRows("appointments", `id=eq.${encodeURIComponent(id)}&therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,referral_id,status,scheduled_at&limit=1`);
  if (!appointment) return json({ error: "Session not found." }, 404);
  const startsAt = new Date(value(appointment, ["scheduled_at"])).getTime();
  if (Number.isNaN(startsAt) || startsAt > Date.now()) return json({ error: "You can record this once the session has started." }, 409);
  // "completed" and "no_show" stay editable so a wrong choice can be corrected.
  if (!["confirmed", "payment_pending", "completed", "no_show"].includes(value(appointment, ["status"]))) {
    return json({ error: "Only a confirmed session can be recorded. Ask the coordinator to confirm it first." }, 409);
  }

  const response = await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(id)}&therapist_id=eq.${encodeURIComponent(therapistId)}`, {
    method: "PATCH", headers: { prefer: "return=minimal" },
    body: JSON.stringify({ status: outcome, lifecycle_stage: outcome === "completed" ? "completed" : "session_confirmed", updated_at: new Date().toISOString() }),
  });
  if (!response.ok) return json({ error: "Could not save the session. Please try again." }, response.status);
  if (appointment.referral_id) {
    await serviceFetch("/rest/v1/referral_access_logs", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ referral_id: appointment.referral_id, actor_id: session.user.id, actor_role: "therapist", event: `session_${outcome}`, details: { appointmentId: id } }) });
  }
  await writeAuditLog({ actorId: session.user.id, action: `session_${outcome}`, subjectTable: "appointments", subjectId: id, details: { previousStatus: appointment.status } });
  return json({ ok: true });
}
