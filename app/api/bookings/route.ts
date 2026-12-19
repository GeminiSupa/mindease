import { after } from "next/server";
import { alertNewRequest } from "../_utils/admin-alerts";
import { getRows, json, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, value } from "../_utils/mindease";
import { bookingSource } from "../../heard-from";
import { normalizePhone } from "../../session-utils";
import { slotLabel } from "../../therapist-format";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LANGUAGES = ["Urdu", "English", "Punjabi", "Sindhi", "Pashto", "Other"];
const PARTS = ["Morning", "Afternoon", "Evening", "Any time"];
const MAX_PER_HOUR = 4;
const CONSENT_TEXT =
  "I agree that MindEase may store these details and contact me to arrange this session. I understand MindEase is not an emergency service.";

function text(input: unknown, max: number) {
  return typeof input === "string" ? input.trim().slice(0, max) : "";
}

/** Local numbers such as 0300 1234567 are read as Pakistani. */
function phoneNumber(input: string) {
  const compact = input.replace(/[\s().-]/g, "");
  if (/^03\d{9}$/.test(compact)) return `+92${compact.slice(1)}`;
  if (/^92\d{10}$/.test(compact)) return `+${compact}`;
  return normalizePhone(compact);
}

/**
 * A booking request from the public page. It never takes the slot itself: the coordinator
 * confirms the time in Client inquiries, which is what marks the slot as booked.
 */
export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Online booking is not available right now. Please contact us instead." }, 503);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  // Hidden field that people never see. Only automated form fillers complete it.
  if (text(body.website, 200)) return json({ reference: "RECEIVED" }, 201);

  const name = text(body.name, 120);
  const phone = phoneNumber(text(body.phone, 40));
  const email = text(body.email, 254).toLowerCase();
  const concern = text(body.concern, 1500);
  const language = LANGUAGES.includes(String(body.language)) ? String(body.language) : "";
  if (name.length < 2) return json({ error: "Enter your name.", field: "name" }, 400);
  if (!phone) return json({ error: "Enter a WhatsApp or phone number. Outside Pakistan, start with + and the country code.", field: "phone" }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Enter a valid email address, or leave it empty.", field: "email" }, 400);
  if (body.consent !== true) return json({ error: "Tick the box so we may contact you about this session.", field: "consent" }, 400);

  let therapist: Record<string, unknown> | undefined;
  const therapistId = text(body.therapistId, 40);
  if (therapistId) {
    if (!UUID.test(therapistId)) return json({ error: "Choose a therapist from the list." }, 400);
    [therapist] = await getRows("therapists", `id=eq.${therapistId}&is_active=eq.true&approval_status=eq.approved&select=id,full_name,availability_status&limit=1`);
    if (!therapist || value(therapist, ["availability_status"]).toLowerCase() === "unavailable") return json({ error: "This therapist is not taking new bookings. Choose another therapist, or ask us to choose for you." }, 409);
  }

  let time = "";
  const slotId = text(body.slotId, 40);
  if (slotId) {
    if (!therapist || !UUID.test(slotId)) return json({ error: "Choose a time from the list." }, 400);
    const [slot] = await getRows("availability_slots", `id=eq.${slotId}&therapist_id=eq.${therapistId}&is_booked=eq.false&slot_type=eq.available&approval_status=eq.approved&select=starts_at&limit=1`);
    if (!slot || new Date(value(slot, ["starts_at"])).getTime() <= Date.now()) return json({ error: "That time has just been taken. Please choose another one.", field: "time" }, 409);
    time = slotLabel(value(slot, ["starts_at"]));
  } else {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(body.day)) ? new Date(`${body.day}T12:00:00Z`) : null;
    const part = PARTS.includes(String(body.part)) ? String(body.part) : "Any time";
    const validDay = day && !Number.isNaN(day.getTime()) ? day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "Any day";
    time = `${validDay}, ${part.toLowerCase()}`;
  }

  const hourAgo = encodeURIComponent(new Date(Date.now() - 3600000).toISOString());
  const recent = await getRows("contact_messages", `phone=eq.${encodeURIComponent(phone)}&created_at=gte.${hourAgo}&select=id&limit=${MAX_PER_HOUR}`);
  if (recent.length >= MAX_PER_HOUR) return json({ error: "We already have your requests and will contact you. Please wait before sending another." }, 429);

  const therapistName = value(therapist ?? {}, ["full_name"]);
  const message = concern || "No details given.";
  const save = (source: string) => serviceFetch("/rest/v1/contact_messages", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({
      name, phone, email: email || null,
      topic: `Booking request · ${therapistName || "Help me choose a therapist"} · ${time}`,
      message, source, status: "open",
      suggested_therapist_id: therapist?.id ?? null,
      preferred_language: language || null, preferred_time: time,
      consent_accepted: true, consent_text: CONSENT_TEXT,
    }),
  });
  const source = bookingSource(body.heardFrom);
  let saved = await save(source);
  // Where someone heard about us must never cost them their booking, so try once more without it.
  if (!saved.ok && source !== bookingSource("")) saved = await save(bookingSource(""));
  const rows = await saved.json().catch(() => null);
  const inquiry = Array.isArray(rows) ? rows[0] : rows;
  if (!saved.ok || !inquiry?.id) return json({ error: "Your request could not be sent. Please try again, or contact us on WhatsApp." }, 502);

  // The same "requested" session the contact form creates, so it also shows under Appointments.
  const created = await serviceFetch("/rest/v1/appointments", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({
      contact_message_id: inquiry.id, client_name: name, client_phone: phone, client_email: email || null, concern: message,
      status: "requested", lifecycle_stage: "inquiry_received", client_confirmation_token: crypto.randomUUID(),
      client_confirmation_status: "pending", payment_provider: "manual_placeholder", notification_status: "not_configured",
    }),
  });
  if (created.ok) {
    const result = await created.json().catch(() => null);
    const appointment = Array.isArray(result) ? result[0] : result;
    if (appointment?.id) {
      await serviceFetch(`/rest/v1/contact_messages?id=eq.${encodeURIComponent(inquiry.id)}`, {
        method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ appointment_id: appointment.id }),
      });
    }
  }

  after(() => alertNewRequest({ title: "New booking request", body: `${time}. Open MindEase to reply.` }));
  return json({ reference: String(inquiry.id).slice(0, 8).toUpperCase(), therapist: therapistName, time }, 201);
}
