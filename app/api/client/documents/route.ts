import { clientScope } from "../../_utils/client-scope";
import { getRows, json, requireClient, serviceHeaders, SUPABASE_URL, value, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

/** A short-lived download link for a document the therapist shared with this client. */
export async function GET(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const [document] = await getRows("clinical_documents", `id=eq.${encodeURIComponent(id)}&shared_with_client=eq.true&select=id,case_id,storage_path&limit=1`);
  const scope = document ? await clientScope(session.user, session.lead) : null;
  if (!document || !scope?.caseIds.includes(value(document, ["case_id"]))) return json({ error: "Document not found." }, 404);

  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/mindease-clinical/${encodeURI(value(document, ["storage_path"]))}`, {
    method: "POST", headers: serviceHeaders(), body: JSON.stringify({ expiresIn: 120 }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return json({ error: "Could not open the document. Please try again." }, response.status);
  await writeAuditLog({ actorId: session.user.id, action: "client_document_opened", subjectTable: "clinical_documents", subjectId: id });
  const signed = String(result.signedURL ?? result.signedUrl ?? "");
  return json({ url: signed.startsWith("http") ? signed : `${SUPABASE_URL}/storage/v1${signed}` });
}
