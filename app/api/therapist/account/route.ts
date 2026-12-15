import { changeOwnCredentials } from "../../_utils/accounts";
import { getRows, json, requestToken, requireTherapist, serviceFetch, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);
  const user = session.user as typeof session.user & { new_email?: string; last_sign_in_at?: string };
  // Keep the profile email in step after a confirmed email change.
  const [profile] = await getRows("profiles", `id=eq.${encodeURIComponent(user.id)}&select=email&limit=1`);
  if (profile && user.email && profile.email !== user.email) {
    await serviceFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ email: user.email, updated_at: new Date().toISOString() }) });
  }
  return json({ email: user.email ?? "", pendingEmail: user.new_email && user.new_email !== user.email ? user.new_email : "", lastSignInAt: user.last_sign_in_at ?? "" });
}

export async function PATCH(request: Request) {
  const session = await requireTherapist(request);
  const token = requestToken(request, "mindease-therapist-access");
  if (!session || !token) return json({ error: "Therapist access required." }, 403);
  const body = (await request.json()) as Record<string, unknown>;
  const result = await changeOwnCredentials({
    token,
    userId: session.user.id,
    currentEmail: session.user.email ?? "",
    body,
    redirectTo: `${new URL(request.url).origin}/therapist/dashboard`,
  });
  if (result.error) return json({ error: result.error }, result.status);
  if (body.action === "change_email" && "email" in result && result.email) {
    await serviceFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ email: result.email, updated_at: new Date().toISOString() }) });
  }
  await writeAuditLog({ actorId: session.user.id, action: `therapist_${String(body.action)}`, subjectTable: "profiles", subjectId: session.user.id });
  return json(result);
}
