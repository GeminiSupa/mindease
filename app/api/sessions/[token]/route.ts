import { getRows, getRowsResult, json, serviceFetch, value } from "../../_utils/mindease";
import { paymentStatus } from "../../_utils/payments";
import { JOIN_CLOSES_MINUTES_AFTER, JOIN_OPENS_MINUTES_BEFORE } from "../../../session-utils";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findSession(token: string) {
  if (!UUID.test(token)) return null;
  const [session] = await getRows("appointments", `join_token=eq.${encodeURIComponent(token)}&session_mode=eq.online&select=id,referral_id,therapist_id,scheduled_at,duration_minutes,status,meeting_url,meeting_provider,client_timezone,amount,currency,payment_reference,payment_recorded_at&limit=1`);
  return session ?? null;
}

function sessionWindow(session: Record<string, unknown>) {
  const startsAt = new Date(String(session.scheduled_at)).getTime();
  const duration = Number(session.duration_minutes) || 50;
  const opensAt = startsAt - JOIN_OPENS_MINUTES_BEFORE * 60000;
  const closesAt = startsAt + (duration + JOIN_CLOSES_MINUTES_AFTER) * 60000;
  const now = Date.now();
  const phase = ["cancelled", "no_show"].includes(String(session.status)) ? "cancelled"
    : String(session.status) === "completed" || now > closesAt ? "ended"
    : now < opensAt ? "upcoming" : "open";
  return { phase, opensAt: new Date(opensAt).toISOString(), endsAt: new Date(startsAt + duration * 60000).toISOString() };
}

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const session = await findSession(token);
  if (!session) return json({ error: "This session link is not valid. Please ask the MindEase coordinator for a new one." }, 404);
  const [therapist] = await getRows("therapists", `id=eq.${encodeURIComponent(value(session, ["therapist_id"]))}&select=full_name,title,qualifications,profile_image_url,languages&limit=1`);
  const { phase, opensAt, endsAt } = sessionWindow(session);
  // Only a completed session can be reviewed. null also covers a database without the review columns.
  const reviews = session.status === "completed" && session.therapist_id ? await getRowsResult("reviews", `appointment_id=eq.${value(session, ["id"])}&select=id&limit=1`) : null;
  return json({
    review: !reviews || reviews.error ? null : reviews.rows.length ? "sent" : "open",
    session: {
      scheduledAt: session.scheduled_at, durationMinutes: Number(session.duration_minutes) || 50, endsAt, opensAt, phase,
      clientTimezone: session.client_timezone ?? null,
      provider: session.meeting_provider === "jitsi" ? "MindEase private video room" : session.meeting_provider === "google" ? "Google Meet" : "Secure video call",
    },
    payment: { amount: Number(session.amount) || 0, currency: value(session, ["currency"], "PKR"), status: paymentStatus(session), reference: value(session, ["payment_reference"]) },
    therapist: therapist ? { name: therapist.full_name, title: therapist.title, qualifications: therapist.qualifications, photo: therapist.profile_image_url, languages: therapist.languages } : null,
  });
}

// The video-room address is released only inside the join window, and every release is logged.
export async function POST(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const session = await findSession(token);
  if (!session) return json({ error: "This session link is not valid." }, 404);
  const { phase, opensAt } = sessionWindow(session);
  if (phase === "cancelled") return json({ error: "This session was cancelled. The coordinator will contact you with a new time." }, 410);
  if (phase === "ended") return json({ error: "This session has ended. Please contact the coordinator to book your next session." }, 410);
  if (phase === "upcoming") return json({ error: "The room opens 15 minutes before your session.", opensAt }, 425);
  if (!session.meeting_url) return json({ error: "The video room is not ready yet. Please contact the coordinator." }, 409);
  if (session.referral_id) {
    await serviceFetch("/rest/v1/referral_access_logs", {
      method: "POST", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ referral_id: session.referral_id, actor_role: "client", event: "session_room_opened", details: { appointmentId: session.id } }),
    });
  }
  return json({ meetingUrl: session.meeting_url });
}
