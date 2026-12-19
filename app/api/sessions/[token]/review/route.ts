import { getRows, getRowsResult, json, serviceFetch, value } from "../../../_utils/mindease";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A client may review a session once, and only after it has been marked as completed. */
export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const [session] = UUID.test(token) ? await getRows("appointments", `join_token=eq.${token}&select=id,therapist_id,status&limit=1`) : [];
  if (!session) return json({ error: "This session link is not valid." }, 404);
  const therapistId = value(session, ["therapist_id"]);
  if (session.status !== "completed" || !therapistId) return json({ error: "You can leave a review after your session is completed." }, 409);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const rating = Number(body.rating);
  const review = typeof body.review === "string" ? body.review.trim().slice(0, 1000) : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 40) : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Choose a rating from 1 to 5." }, 400);
  if (review.length < 10) return json({ error: "Write at least a short sentence." }, 400);
  if (body.consent !== true) return json({ error: "Tick the box to allow MindEase to publish your review." }, 400);

  const id = value(session, ["id"]);
  const existing = await getRowsResult("reviews", `appointment_id=eq.${id}&select=id&limit=1`);
  if (existing.error) return json({ error: "Reviews are not available yet." }, 503);
  if (existing.rows.length) return json({ error: "You have already sent a review for this session. Thank you." }, 409);

  const response = await serviceFetch("/rest/v1/reviews", {
    method: "POST", headers: { prefer: "return=minimal" },
    body: JSON.stringify({
      appointment_id: id, therapist_id: therapistId, client_name: displayName || "MindEase client", rating, body: review,
      is_approved: false, review_status: "pending", publish_consent_at: new Date().toISOString(),
    }),
  });
  if (response.status === 409) return json({ error: "You have already sent a review for this session. Thank you." }, 409);
  if (!response.ok) return json({ error: "Your review could not be sent. Please try again." }, 502);
  return json({ sent: true }, 201);
}
