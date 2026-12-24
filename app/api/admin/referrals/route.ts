import { getRows, json, readBody, requireAdmin, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, value, writeAuditLog } from "../../_utils/mindease";
import { claimSlot, openSlotAt, releaseSlot, sessionClash } from "../../_utils/slots";
import { cleanFee } from "../../_utils/payments";
import { cleanEmail, getAuthAccount } from "../../_utils/accounts";
import { cancelMeetEvent, cancelMeetEvents, createMeetEvent, googleStatus, updateMeetEvent, type MeetEventInput } from "../../_utils/google";
import { isValidTimezone } from "../../../session-utils";

export const runtime = "nodejs";

const activeStatuses = ["therapist_review", "therapist_accepted", "awaiting_client_consent", "client_consented", "ready_to_book", "booked"];

async function logReferral(referralId: string, actorId: string, event: string, details: Record<string, unknown> = {}) {
  await serviceFetch("/rest/v1/referral_access_logs", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ referral_id: referralId, actor_id: actorId, actor_role: "admin", event, details }) });
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);
  const [referrals, therapists, leads, messages, sessions, slots, google] = await Promise.all([
    getRows("client_referrals", "select=*&order=updated_at.desc&limit=300"),
    getRows("therapists", "select=id,full_name,title,specialization,languages,session_fee,currency,availability_status,approval_status,is_active,country_code&order=full_name.asc"),
    getRows("leads", "select=id,name,contact_method,contact_value,client_user_id,city,country_code,timezone,lead_status,created_at&order=created_at.desc&limit=500"),
    getRows("referral_messages", "select=*&order=created_at.desc&limit=1000"),
    getRows("appointments", "referral_id=not.is.null&select=id,referral_id,scheduled_at,duration_minutes,status,lifecycle_stage,meeting_url,meeting_provider,join_token,client_timezone,cancelled_reason,amount,currency,payment_recorded_at,payment_reference&order=scheduled_at.desc&limit=300"),
    getRows("availability_slots", `starts_at=gte.${encodeURIComponent(new Date().toISOString())}&is_booked=eq.false&slot_type=eq.available&approval_status=eq.approved&select=id,therapist_id,starts_at,ends_at&order=starts_at.asc&limit=1000`),
    googleStatus(),
  ]);
  return json({ referrals, therapists, leads, messages: messages.reverse(), sessions, slots, google });
}

export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Referral management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);
  const body = await readBody(request);
  const leadId = typeof body.leadId === "string" ? body.leadId : "";
  const therapistId = typeof body.therapistId === "string" ? body.therapistId : "";
  const summary = typeof body.limitedSummary === "string" ? body.limitedSummary.trim().slice(0, 3000) : "";
  const concern = typeof body.presentingConcern === "string" ? body.presentingConcern.trim().slice(0, 200) : "";
  if (!leadId || !therapistId || !summary || !concern) return json({ error: "Lead, therapist, concern and limited summary are required." }, 400);
  const riskLevel = ["not_assessed", "low", "moderate", "high", "imminent"].includes(body.riskLevel) ? body.riskLevel : "not_assessed";
  if (["high", "imminent"].includes(riskLevel)) return json({ error: "High or imminent risk cannot use routine matching. Complete the clinic escalation process first." }, 400);
  const [lead] = await getRows("leads", `id=eq.${encodeURIComponent(leadId)}&select=id,name,lead_status&limit=1`);
  const [therapist] = await getRows("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=id,is_active,approval_status&limit=1`);
  if (!lead) return json({ error: "Lead not found." }, 404);
  if (!therapist || therapist.is_active !== true || therapist.approval_status !== "approved") return json({ error: "Choose an active, approved therapist." }, 400);
  const existing = await getRows("client_referrals", `lead_id=eq.${encodeURIComponent(leadId)}&status=in.(${activeStatuses.join(",")})&select=id&limit=1`);
  if (existing.length) return json({ error: "This lead already has an active referral." }, 409);
  const payload = {
    lead_id: leadId, therapist_id: therapistId, created_by: admin.id, client_display_name: value(lead, ["name"], "New client"),
    presenting_concern: concern, limited_summary: summary,
    urgency: ["routine", "priority", "urgent"].includes(body.urgency) ? body.urgency : "routine", risk_level: riskLevel,
    preferred_language: String(body.preferredLanguage ?? "").slice(0, 100), preferred_format: String(body.preferredFormat ?? "").slice(0, 100),
    preferred_times: String(body.preferredTimes ?? "").slice(0, 300), budget_range: String(body.budgetRange ?? "").slice(0, 100),
    match_reason: String(body.matchReason ?? "").slice(0, 1000), coordinator_note: String(body.coordinatorNote ?? "").slice(0, 2000),
  };
  const response = await serviceFetch("/rest/v1/client_referrals", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not create referral." }, response.status);
  const referral = Array.isArray(result) ? result[0] : result;
  await logReferral(String(referral.id), admin.id, "referral_created", { therapistId, riskLevel });
  await writeAuditLog({ actorId: admin.id, action: "referral_created", subjectTable: "client_referrals", subjectId: String(referral.id), details: { therapistId, leadId } });
  return json({ referral }, 201);
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);
  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return json({ error: "Referral is required." }, 400);
  const [referral] = await getRows("client_referrals", `id=eq.${encodeURIComponent(id)}&select=id,therapist_id&limit=1`);
  if (!referral) return json({ error: "Referral not found." }, 404);
  if (body.action === "message") {
    const message = String(body.message ?? "").trim().slice(0, 2000);
    if (!message) return json({ error: "Write a message first." }, 400);
    const response = await serviceFetch("/rest/v1/referral_messages", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify({ referral_id: id, sender_id: admin.id, sender_role: "admin", message }) });
    if (!response.ok) return json({ error: "Could not send message." }, response.status);
    await logReferral(id, admin.id, "secure_message_sent");
    return json({ ok: true });
  }
  if (body.action === "schedule_session") return scheduleSession(id, admin.id, body);
  if (body.action === "cancel_session") return cancelSession(id, admin.id, body);
  // Other statuses follow from what the therapist, the client and the booking form do. They cannot be set by hand.
  const status = body.status === "closed" ? "closed" : "";
  const therapistId = typeof body.therapistId === "string" ? body.therapistId : "";
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  let event = "referral_updated";
  if (therapistId) {
    const reason = String(body.transferReason ?? "").trim().slice(0, 1000);
    if (!reason) return json({ error: "Add a reason before reassigning." }, 400);
    if (therapistId === referral.therapist_id) return json({ error: "Choose a different therapist." }, 400);
    const [therapist] = await getRows("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=id,is_active,approval_status&limit=1`);
    if (!therapist || therapist.is_active !== true || therapist.approval_status !== "approved") return json({ error: "Choose an active, approved therapist." }, 400);
    if ((await openSessions(id)).length) return json({ error: "This client still has a booked session with the current therapist. Cancel it first, then reassign." }, 409);
    update.therapist_id = therapistId; update.status = "therapist_review"; update.transfer_reason = reason;
    update.therapist_response_note = null; update.therapist_responded_at = null; update.client_consent_at = null;
    update.client_consent_token = crypto.randomUUID(); update.client_consent_expires_at = new Date(Date.now() + 7 * 86400000).toISOString();
    event = "referral_reassigned";
  } else if (status) {
    if ((await openSessions(id)).length) return json({ error: "This referral still has a booked session. Complete or cancel it before closing." }, 409);
    update.status = status; event = `referral_${status}`;
  }
  else return json({ error: "Choose a valid update." }, 400);
  const response = await serviceFetch(`/rest/v1/client_referrals?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(update) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not update referral." }, response.status);
  await logReferral(id, admin.id, event, update);
  return json({ referral: Array.isArray(result) ? result[0] : result });
}

const openSessions = (referralId: string) =>
  getRows("appointments", `referral_id=eq.${encodeURIComponent(referralId)}&status=not.in.(cancelled,completed,no_show)&select=id,availability_slot_id&limit=20`);

const VIDEO_HOSTS = ["meet.google.com", "zoom.us", "teams.microsoft.com", "teams.live.com", "meet.jit.si", "whereby.com", "doxy.me"];

function privateVideoRoom() {
  // 128 bits of randomness: the room name cannot be guessed or enumerated.
  return `https://meet.jit.si/MindEase-${crypto.randomUUID().replaceAll("-", "")}`;
}

function checkedMeetingUrl(input: unknown) {
  try {
    const url = new URL(String(input ?? "").trim());
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:") return "";
    return VIDEO_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`)) ? url.toString() : "";
  } catch {
    return "";
  }
}

async function scheduleSession(id: string, adminId: string, body: Record<string, unknown>) {
  const [referral] = await getRows("client_referrals", `id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!referral) return json({ error: "Referral not found." }, 404);
  if (!["client_consented", "ready_to_book", "booked"].includes(String(referral.status))) {
    return json({ error: "A session can only be scheduled after the client has given consent." }, 409);
  }
  const startsAt = new Date(String(body.scheduledAt ?? ""));
  if (Number.isNaN(startsAt.getTime())) return json({ error: "Choose a valid date and time." }, 400);
  if (startsAt.getTime() < Date.now() - 5 * 60000) return json({ error: "The session time is in the past." }, 400);
  const duration = [30, 45, 50, 60, 75, 90].includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : 50;
  const clientTimezone = isValidTimezone(String(body.clientTimezone ?? "")) ? String(body.clientTimezone) : "Asia/Karachi";
  const provider = body.provider === "custom" || body.provider === "google" ? body.provider : "jitsi";
  // select=* keeps working before the google_calendar_meet migration adds google_event_id.
  const [existing] = await getRows("appointments", `referral_id=eq.${encodeURIComponent(id)}&status=not.in.(cancelled,completed,no_show)&select=*&order=created_at.desc&limit=1`);
  const oldEventId = existing?.meeting_provider === "google" ? value(existing, ["google_event_id"]) : "";

  let meetingUrl = "";
  if (provider === "custom") {
    meetingUrl = checkedMeetingUrl(body.meetingUrl);
    if (!meetingUrl) return json({ error: `Paste a full https link from ${VIDEO_HOSTS.slice(0, 4).join(", ")} or another approved video service.` }, 400);
  } else if (provider === "jitsi") {
    meetingUrl = existing?.meeting_provider === "jitsi" && existing.meeting_url ? String(existing.meeting_url) : privateVideoRoom();
  }

  const [therapist] = await getRows("therapists", `id=eq.${encodeURIComponent(value(referral, ["therapist_id"]))}&select=id,user_id,full_name,session_fee,currency&limit=1`);
  const [lead] = referral.lead_id ? await getRows("leads", `id=eq.${encodeURIComponent(String(referral.lead_id))}&select=*&limit=1`) : [];
  const meetInput: MeetEventInput | null = provider === "google"
    ? { referralId: id, startsAt, durationMinutes: duration, guests: await sessionGuests(therapist, lead, body.inviteClient === true) }
    : null;
  if (meetInput && oldEventId) meetingUrl = value(existing, ["meeting_url"]);

  // The coordinator may set this session's fee; otherwise it keeps its fee, or takes the therapist's usual fee.
  const typedFee = cleanFee(body.amount);
  if (body.amount !== undefined && body.amount !== "" && typedFee === null) return json({ error: "Enter the session fee as a whole number, for example 2500." }, 400);
  const keptFee = existing ? Number(existing.amount) || 0 : Number(therapist?.session_fee) || 0;
  const fee = typedFee ?? keptFee;
  if (existing?.payment_recorded_at && fee !== (Number(existing.amount) || 0)) {
    return json({ error: "This session's payment is already recorded, so its fee cannot change." }, 409);
  }
  const currency = existing ? value(existing, ["currency"], value(therapist ?? {}, ["currency"], "PKR")) : value(therapist ?? {}, ["currency"], "PKR");
  const appointment = {
    referral_id: id, lead_id: referral.lead_id ?? null, therapist_id: referral.therapist_id,
    ...(lead?.client_user_id ? { client_id: lead.client_user_id } : {}),
    therapist_name: value(therapist ?? {}, ["full_name"], "Therapist"),
    client_name: value(lead ?? {}, ["name"], value(referral, ["client_display_name"], "Client")),
    client_phone: lead?.contact_method === "email" ? null : lead?.contact_value ?? null,
    client_email: lead?.contact_method === "email" ? lead.contact_value : null,
    concern: value(referral, ["presenting_concern"]),
    scheduled_at: startsAt.toISOString(), duration_minutes: duration,
    status: "confirmed", lifecycle_stage: "session_confirmed", client_confirmation_status: "confirmed",
    session_mode: "online", meeting_provider: provider, meeting_url: meetingUrl, client_timezone: clientTimezone,
    amount: fee, currency, cancelled_reason: null,
  };

  // Booking one of the therapist's free slots takes it off the list. Keeping the same slot needs no new claim.
  const slotId = typeof body.slotId === "string" ? body.slotId : "";
  const sameTime = Boolean(existing) && new Date(value(existing, ["scheduled_at"])).getTime() === startsAt.getTime();
  const keptSlot = !slotId && sameTime ? value(existing, ["availability_slot_id"]) : "";
  const therapistId = value(referral, ["therapist_id"]);
  const clash = await sessionClash(therapistId, startsAt, duration, value(existing ?? {}, ["id"]));
  if (clash) return json({ error: clash }, 409);
  // A time typed by hand may match a free slot. Taking that slot stops someone else from booking it.
  const chosenSlot = slotId || (keptSlot ? "" : await openSlotAt(therapistId, startsAt));
  const newSlot = chosenSlot && chosenSlot !== value(existing ?? {}, ["availability_slot_id"]) ? chosenSlot : "";
  if (newSlot) {
    const slotError = await claimSlot(newSlot, therapistId, startsAt);
    if (slotError) return json({ error: slotError }, 409);
  }
  const bookedSlot = chosenSlot || keptSlot || null;
  Object.assign(appointment, { availability_slot_id: bookedSlot });

  // A new Google Meet session gets its calendar event (and Meet link) before it is saved.
  let newEventId = "";
  if (meetInput && !oldEventId) {
    const created = await createMeetEvent(meetInput);
    if ("error" in created) {
      if (newSlot) await releaseSlot(newSlot);
      return json({ error: created.error }, 502);
    }
    newEventId = created.eventId;
    Object.assign(appointment, { meeting_url: created.meetingUrl });
  }
  // Only sent when Google is involved, so bookings keep working before the migration is applied.
  if (provider === "google" || oldEventId) Object.assign(appointment, { google_event_id: provider === "google" ? oldEventId || newEventId : null });

  const response = existing
    ? await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(String(existing.id))}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(appointment) })
    : await serviceFetch("/rest/v1/appointments", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify(appointment) });
  const result = await response.json();
  if (!response.ok && newSlot) await releaseSlot(newSlot);
  if (!response.ok && newEventId) await cancelMeetEvent(newEventId);
  if (!response.ok) return json({ error: result?.message ?? `Could not save the session. Has the ${provider === "google" ? "google_calendar_meet" : "referral_online_sessions"} migration been applied?` }, response.status);
  const session = Array.isArray(result) ? result[0] : result;
  if (existing?.availability_slot_id && existing.availability_slot_id !== bookedSlot) await releaseSlot(existing.availability_slot_id, String(existing.id));

  // The booking is saved; a calendar problem after this point is reported, not fatal.
  let warning = "";
  if (meetInput && oldEventId) warning = await updateMeetEvent(oldEventId, meetInput);
  else if (!meetInput && oldEventId) warning = await cancelMeetEvent(oldEventId);

  await serviceFetch(`/rest/v1/client_referrals?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ status: "booked", updated_at: new Date().toISOString() }) });
  if (referral.lead_id) {
    await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(String(referral.lead_id))}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ lead_status: "booked", converted: true, converted_at: lead?.converted_at ?? new Date().toISOString() }) });
  }
  await logReferral(id, adminId, existing ? "session_rescheduled" : "session_scheduled", { appointmentId: session.id, scheduledAt: appointment.scheduled_at, provider });
  await writeAuditLog({ actorId: adminId, action: existing ? "session_rescheduled" : "session_scheduled", subjectTable: "appointments", subjectId: String(session.id), details: { referralId: id, provider, googleEvent: Boolean(meetInput) } });
  return json({ session, ...(warning ? { warning: `The session was saved. ${warning}` } : {}) });
}

/** Who receives the Google Calendar invitation: the therapist, and the client only when the coordinator chose it. */
async function sessionGuests(therapist: Record<string, unknown> | undefined, lead: Record<string, unknown> | undefined, inviteClient: boolean) {
  const therapistAccount = therapist?.user_id ? await getAuthAccount(String(therapist.user_id)) : null;
  const guests = [cleanEmail(therapistAccount?.email)];
  if (inviteClient && lead) {
    const clientAccount = lead.contact_method !== "email" && lead.client_user_id ? await getAuthAccount(String(lead.client_user_id)) : null;
    guests.push(cleanEmail(lead.contact_method === "email" ? lead.contact_value : clientAccount?.email));
  }
  return guests.filter(Boolean);
}

async function cancelSession(id: string, adminId: string, body: Record<string, unknown>) {
  const reason = String(body.reason ?? "").trim().slice(0, 500);
  if (!reason) return json({ error: "Add a short reason for cancelling." }, 400);
  const open = await openSessions(id);
  if (!open.length) return json({ error: "There is no booked session to cancel. Refresh the page." }, 409);
  const response = await serviceFetch(`/rest/v1/appointments?referral_id=eq.${encodeURIComponent(id)}&status=not.in.(cancelled,completed,no_show)`, {
    method: "PATCH", headers: { prefer: "return=representation" },
    body: JSON.stringify({ status: "cancelled", lifecycle_stage: "cancelled", cancelled_reason: reason, availability_slot_id: null }),
  });
  if (!response.ok) return json({ error: "Could not cancel the session." }, response.status);
  const cancelled = await response.json();
  for (const row of open) await releaseSlot(row.availability_slot_id, String(row.id));
  const problems = await cancelMeetEvents(cancelled);
  await serviceFetch(`/rest/v1/client_referrals?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ status: "ready_to_book", updated_at: new Date().toISOString() }) });
  await logReferral(id, adminId, "session_cancelled", { reason });
  return json({ ok: true, ...(problems.length ? { warning: `The session was cancelled. ${problems[0]} Delete the event in Google Calendar by hand.` } : {}) });
}
