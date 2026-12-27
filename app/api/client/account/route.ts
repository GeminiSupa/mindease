import { changeOwnCredentials } from "../../_utils/accounts";
import { json, readBody, requireClient, serviceFetch, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const body = (await readBody(request)) as Record<string, unknown>;
  const result = await changeOwnCredentials({ token: session.token, userId: session.user.id, currentEmail: session.user.email ?? "", body, redirectTo: `${new URL(request.url).origin}/client/dashboard` });
  if (result.error) return json({ error: result.error }, result.status);
  if (body.action === "change_email" && !result.pendingEmail && typeof body.newEmail === "string") {
    await serviceFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ email: body.newEmail.trim().toLowerCase() }) });
  }
  await writeAuditLog({ actorId: session.user.id, action: `client_${String(body.action)}`, subjectTable: "profiles", subjectId: session.user.id });
  return json(result);
}
