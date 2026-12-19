import { getRows, getRowsResult, json, requireAdmin, serviceFetch, value, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const result = await getRowsResult("reviews", "appointment_id=not.is.null&select=id,therapist_id,client_name,rating,body,review_status,created_at&order=created_at.desc&limit=200");
  if (result.error) return json({ ready: false, reviews: [] });
  const therapists = result.rows.length ? await getRows("therapists", "select=id,full_name&limit=500") : [];
  const names = new Map(therapists.map((row) => [row.id, value(row, ["full_name"])]));
  return json({
    ready: true,
    reviews: result.rows.map((row) => ({
      id: value(row, ["id"]), therapist: names.get(row.therapist_id) || "Therapist", client: value(row, ["client_name"]),
      rating: Number(row.rating) || 0, text: value(row, ["body"]), status: value(row, ["review_status"], "pending"), createdAt: value(row, ["created_at"]),
    })),
  });
}

/** Publish or hide a review. The client's words and rating can never be edited. */
export async function PATCH(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id ?? "");
  if (!UUID.test(id) || !["approve", "decline"].includes(String(body.action))) return json({ error: "Choose a review and an action." }, 400);
  const approved = body.action === "approve";
  const response = await serviceFetch(`/rest/v1/reviews?id=eq.${id}`, {
    method: "PATCH", headers: { prefer: "return=representation" },
    body: JSON.stringify({ is_approved: approved, review_status: approved ? "approved" : "declined", approved_at: approved ? new Date().toISOString() : null, approved_by: approved ? admin.id : null }),
  });
  const rows = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(rows) || !rows.length) return json({ error: "The review could not be updated." }, 502);
  await writeAuditLog({ actorId: admin.id, action: `review_${approved ? "approved" : "declined"}`, subjectTable: "reviews", subjectId: id });
  return json({ saved: true });
}

/** Used when a client withdraws permission. */
export async function DELETE(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id ?? "");
  if (!UUID.test(id) || body.confirm !== true) return json({ error: "Choose a review to delete." }, 400);
  const response = await serviceFetch(`/rest/v1/reviews?id=eq.${id}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
  if (!response.ok) return json({ error: "The review could not be deleted." }, 502);
  await writeAuditLog({ actorId: admin.id, action: "review_deleted", subjectTable: "reviews", subjectId: id });
  return json({ deleted: true });
}
