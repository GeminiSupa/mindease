import { json, readBody, requireAdmin, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, writeAuditLog } from "../../_utils/mindease";

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Clinic data service is not configured." }, 503);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";
  if (!id || !["open", "in_progress", "closed", "spam"].includes(status)) {
    return json({ error: "Valid message id and status are required." }, 400);
  }

  const response = await serviceFetch(`/rest/v1/contact_messages?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({ status, assigned_to: status === "in_progress" ? admin.id : undefined }),
  });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not update message." }, response.status);
  if (!Array.isArray(result) || !result[0]) return json({ error: "Message was not found." }, 404);

  await writeAuditLog({ actorId: admin.id, action: `message.${status}`, subjectTable: "contact_messages", subjectId: id });
  return json({ message: result[0] });
}
