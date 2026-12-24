import { cleanFee, paymentStatus } from "../../_utils/payments";
import { getRows, json, readBody, requireAdmin, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, value, writeAuditLog, type RecordLike } from "../../_utils/mindease";
import { cleanTransactionId } from "../../../payment-details";
import { isValidTimezone } from "../../../session-utils";

export const runtime = "nodejs";

const PAYMENT_METHODS = ["jazzcash", "cash", "bank", "other"] as const;
const BOOKABLE = ["client_consented", "ready_to_book", "booked"];
const ACTIVE = ["therapist_review", "therapist_accepted", "awaiting_client_consent", "client_consented", "ready_to_book", "booked"];

/** One client's sessions and payments, newest first, for the Clients screen. */
export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const leadId = new URL(request.url).searchParams.get("leadId") ?? "";
  if (!leadId) return json({ error: "Choose a client." }, 400);
  const [rows, therapists] = await Promise.all([
    getRows("appointments", `lead_id=eq.${encodeURIComponent(leadId)}&select=id,therapist_id,therapist_name,scheduled_at,duration_minutes,status,amount,currency,payment_reference,payment_provider,payment_recorded_at,session_mode,referral_id&order=scheduled_at.desc.nullslast&limit=100`),
    getRows("therapists", "select=id,full_name,session_fee,currency,is_active,approval_status&order=full_name.asc&limit=300"),
  ]);
  return json({
    therapists: therapists.map((row) => ({ id: value(row, ["id"]), name: value(row, ["full_name"], "Therapist"), fee: Number(row.session_fee) || 0, currency: value(row, ["currency"], "PKR"), active: row.is_active === true && row.approval_status === "approved" })),
    sessions: rows.map((row) => ({
      id: value(row, ["id"]),
      therapistId: value(row, ["therapist_id"]),
      therapist: value(row, ["therapist_name"], "Therapist"),
      scheduledAt: value(row, ["scheduled_at"]),
      durationMinutes: Number(row.duration_minutes) || 50,
      status: value(row, ["status"]),
      amount: Number(row.amount) || 0,
      currency: value(row, ["currency"], "PKR"),
      payment: paymentStatus(row),
      paymentReference: value(row, ["payment_reference"]),
      paymentProvider: value(row, ["payment_provider"]),
      paidAt: value(row, ["payment_recorded_at"]),
      mode: value(row, ["session_mode"], "online"),
      hasReferral: Boolean(row.referral_id),
    })),
  });
}

/**
 * Records a session that already took place, for example one arranged before
 * the client was added to MindEase, with its fee and payment.
 */
export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Session records are not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await readBody(request)) as Record<string, unknown>;

  const leadId = typeof body.leadId === "string" ? body.leadId : "";
  const therapistId = typeof body.therapistId === "string" ? body.therapistId : "";
  if (!leadId || !therapistId) return json({ error: "Choose the client and the therapist." }, 400);
  const startsAt = new Date(String(body.scheduledAt ?? ""));
  if (Number.isNaN(startsAt.getTime())) return json({ error: "Enter the date and time of the session." }, 400);
  if (startsAt.getTime() > Date.now()) return json({ error: "That time is in the future. Book upcoming sessions from Referrals instead." }, 400);
  if (startsAt.getTime() < Date.now() - 5 * 365 * 86400000) return json({ error: "Check the date: it is more than five years ago." }, 400);
  const duration = [30, 45, 50, 60, 75, 90].includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : 50;
  const outcome = body.outcome === "no_show" ? "no_show" : "completed";
  const mode = body.mode === "in_person" ? "in_person" : "online";
  const fee = cleanFee(body.amount);
  if (fee === null) return json({ error: "Enter the session fee as a whole number, for example 2500. Use 0 for a free session." }, 400);

  const paid = body.paid === true && fee > 0;
  const method = PAYMENT_METHODS.find((item) => item === body.paymentMethod) ?? "jazzcash";
  const reference = paid && method === "jazzcash" ? cleanTransactionId(body.paymentReference) : !paid ? "" : String(body.paymentReference ?? "").trim().slice(0, 160);
  if (paid && method === "jazzcash" && !reference) return json({ error: "Enter the JazzCash transaction ID (at least 6 letters or numbers), or choose another payment method." }, 400);
  const paidOn = paid && body.paidOn ? new Date(String(body.paidOn)) : startsAt;
  if (paid && (Number.isNaN(paidOn.getTime()) || paidOn.getTime() > Date.now() + 86400000)) return json({ error: "Check the payment date." }, 400);
  const note = String(body.note ?? "").trim().slice(0, 1000);

  const [lead] = await getRows("leads", `id=eq.${encodeURIComponent(leadId)}&select=*&limit=1`);
  const [therapist] = await getRows("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=id,full_name,currency,is_active,approval_status&limit=1`);
  if (!lead) return json({ error: "Client not found." }, 404);
  if (!therapist) return json({ error: "Therapist not found." }, 404);
  if (reference) {
    const [used] = await getRows("appointments", `payment_reference=eq.${encodeURIComponent(reference)}&select=id&limit=1`);
    if (used) return json({ error: "This payment reference is already used for another session. Check the number." }, 409);
  }

  // Link the session to the client's referral with this therapist, so the next session can be booked from Referrals.
  const referrals = await getRows("client_referrals", `lead_id=eq.${encodeURIComponent(leadId)}&status=in.(${ACTIVE.join(",")})&select=id,therapist_id,status&order=updated_at.desc&limit=5`);
  let referral = referrals.find((row) => row.therapist_id === therapistId && BOOKABLE.includes(value(row, ["status"]))) ?? null;
  const otherActive = referrals.find((row) => row.therapist_id !== therapistId || !BOOKABLE.includes(value(row, ["status"])));
  let notice = "";
  if (!referral && body.continueWithTherapist === true) {
    if (otherActive) {
      notice = "The client already has another referral in progress, so no booking card was created. Finish or close that referral first.";
    } else {
      referral = await createContinuingReferral(lead, therapist, admin.id, startsAt);
      if (!referral) notice = "The session was saved, but the booking card in Referrals could not be created.";
    }
  }

  const timezone = value(lead, ["timezone"]);
  const appointment: RecordLike = {
    lead_id: leadId, referral_id: referral ? referral.id : null, therapist_id: therapistId,
    ...(lead.client_user_id ? { client_id: lead.client_user_id } : {}),
    therapist_name: value(therapist, ["full_name"], "Therapist"),
    client_name: value(lead, ["name"], "Client"),
    client_phone: lead.contact_method === "email" ? null : lead.contact_value ?? null,
    client_email: lead.contact_method === "email" ? lead.contact_value : null,
    concern: "Session recorded by the coordinator",
    scheduled_at: startsAt.toISOString(), duration_minutes: duration,
    status: outcome, lifecycle_stage: outcome === "completed" ? "completed" : "session_confirmed", client_confirmation_status: "confirmed",
    session_mode: mode, client_timezone: isValidTimezone(timezone) ? timezone : null,
    amount: fee, currency: value(therapist, ["currency"], "PKR"),
    payment_reference: reference || null,
    payment_provider: paid ? (method === "jazzcash" ? "jazzcash" : "manual") : "manual_placeholder",
    payment_recorded_at: paid ? paidOn.toISOString() : null,
    admin_notes: [`Recorded after the session by the coordinator.${paid ? ` Paid by ${method}.` : ""}`, note].filter(Boolean).join(" "),
  };
  const response = await serviceFetch("/rest/v1/appointments", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify(appointment) });
  const result = await response.json().catch(() => null);
  if (!response.ok) return json({ error: (result as { message?: string } | null)?.message ?? "Could not save the session." }, response.status);
  const saved = (Array.isArray(result) ? result[0] : result) as RecordLike;

  if (paid) {
    const ledger = await serviceFetch("/rest/v1/payments", {
      method: "POST", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ appointment_id: saved.id, client_id: lead.client_user_id ?? null, provider: method === "jazzcash" ? "jazzcash" : "manual", provider_payment_id: reference || null, amount: fee, currency: appointment.currency, status: "paid", paid_at: paidOn.toISOString() }),
    });
    if (!ledger.ok) notice = `${notice} The session shows the payment, but its entry in the payments list could not be saved. Select Correct payment and save it again.`.trim();
  }
  if (referral && value(referral, ["status"]) !== "booked") {
    await serviceFetch(`/rest/v1/client_referrals?id=eq.${encodeURIComponent(String(referral.id))}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ status: "booked", updated_at: new Date().toISOString() }) });
  }
  await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ lead_status: "booked", converted: true, converted_at: lead.converted_at ?? new Date().toISOString() }) });
  await writeAuditLog({ actorId: admin.id, action: "past_session_recorded", subjectTable: "appointments", subjectId: String(saved.id), details: { leadId, therapistId, outcome, fee, paid, method: paid ? method : null } });

  return json({ session: saved, linkedToReferral: Boolean(referral), notice }, 201);
}

/**
 * A client who has already seen a therapist and wants to continue with them
 * gets a referral that is ready to book, so the next session is booked the usual way.
 */
async function createContinuingReferral(lead: RecordLike, therapist: RecordLike, adminId: string, startsAt: Date) {
  const day = startsAt.toISOString().slice(0, 10);
  const response = await serviceFetch("/rest/v1/client_referrals", {
    method: "POST", headers: { prefer: "return=representation" },
    body: JSON.stringify({
      lead_id: lead.id, therapist_id: therapist.id, created_by: adminId, status: "ready_to_book",
      client_display_name: value(lead, ["name"], "Client"),
      presenting_concern: "Continuing sessions",
      limited_summary: `Existing client continuing with ${value(therapist, ["full_name"], "this therapist")}. Earlier session on ${day} recorded by the coordinator.`,
      match_reason: "Client chose to continue with the same therapist.",
      coordinator_note: `Created when the coordinator recorded the session of ${day}. The client asked to continue with this therapist.`,
      preferred_format: "Online",
    }),
  });
  if (!response.ok) return null;
  const result = await response.json().catch(() => null);
  const referral = (Array.isArray(result) ? result[0] : result) as RecordLike | null;
  if (!referral?.id) return null;
  await serviceFetch("/rest/v1/referral_access_logs", {
    method: "POST", headers: { prefer: "return=minimal" },
    body: JSON.stringify({ referral_id: referral.id, actor_id: adminId, actor_role: "admin", event: "referral_created_for_continuing_client", details: { sessionDate: day } }),
  });
  return referral;
}
