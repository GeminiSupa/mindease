import {
  getRows,
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
  writeAuditLog,
  type RecordLike,
} from "../../_utils/mindease";
import {
  accountSummary,
  cleanEmail,
  createAuthAccount,
  deleteAuthAccount,
  getAuthAccount,
  passwordProblem,
  sendPasswordReset,
  updateAuthAccount,
} from "../../_utils/accounts";

export const runtime = "nodejs";

type Kind = "therapist" | "client";

// Clients and therapists are found by their record id, never by an auth user id from the browser.
async function findOwner(kind: Kind, id: string): Promise<{ row: RecordLike; userId: string; name: string } | null> {
  if (!id) return null;
  if (kind === "therapist") {
    const [row] = await getRows("therapists", `id=eq.${encodeURIComponent(id)}&select=id,user_id,full_name&limit=1`);
    return row ? { row, userId: value(row, ["user_id"]), name: value(row, ["full_name"], "Therapist") } : null;
  }
  const [row] = await getRows("leads", `id=eq.${encodeURIComponent(id)}&select=id,name,contact_method,contact_value,client_user_id,timezone,city&limit=1`);
  return row ? { row, userId: value(row, ["client_user_id"]), name: value(row, ["name"], "Client") } : null;
}

function kindOf(input: unknown): Kind | null {
  return input === "therapist" || input === "client" ? input : null;
}

function loginPath(kind: Kind) {
  return kind === "therapist" ? "/therapist/login" : "/client/login";
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const params = new URL(request.url).searchParams;
  const kind = kindOf(params.get("kind"));
  if (!kind) return json({ error: "Account type is required." }, 400);
  const owner = await findOwner(kind, params.get("id") ?? "");
  if (!owner) return json({ error: kind === "therapist" ? "Therapist not found." : "Client not found." }, 404);
  const account = owner.userId ? accountSummary(await getAuthAccount(owner.userId)) : null;
  return json({ account, linked: Boolean(owner.userId), loginPath: loginPath(kind) });
}

/** Creates a client portal account for a coordinator client record (lead). */
export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Account management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await readBody(request)) as RecordLike;
  const owner = await findOwner("client", String(body.id ?? ""));
  if (!owner) return json({ error: "Client not found." }, 404);
  if (owner.userId) return json({ error: "This client already has a portal account." }, 409);

  const email = cleanEmail(body.email);
  if (!email) return json({ error: "Enter the email address the client will sign in with." }, 400);
  const problem = passwordProblem(body.password);
  if (problem) return json({ error: problem }, 400);

  const created = await createAuthAccount({ email, password: String(body.password), fullName: owner.name, role: "client", extra: { lead_id: owner.row.id } });
  if (created.error || !created.account?.id) {
    const duplicate = /already|registered|exists/i.test(created.error ?? "");
    return json({ error: duplicate ? "That email already has a MindEase sign-in. Use a different email for the client portal." : created.error ?? "Could not create the account." }, duplicate ? 409 : 400);
  }
  const userId = created.account.id;

  const leadId = String(owner.row.id);
  const linkResponse = await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}&client_user_id=is.null`, {
    method: "PATCH",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({ client_user_id: userId, portal_invited_at: new Date().toISOString() }),
  });
  const linked = linkResponse.ok ? ((await linkResponse.json()) as RecordLike[]) : [];
  if (!linked[0]) {
    await deleteAuthAccount(userId);
    return json({ error: "Could not link the account to this client. Has the client_portal_accounts migration been applied?" }, 500);
  }

  const phone = owner.row.contact_method === "email" ? null : value(owner.row, ["contact_value"]) || null;
  await serviceFetch("/rest/v1/profiles", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: userId, full_name: owner.name, email, phone, role: "client", timezone: value(owner.row, ["timezone"], "Asia/Karachi") }),
  });
  await linkClientRecords(leadId, userId);

  await writeAuditLog({ actorId: admin.id, action: "client_portal_account_created", subjectTable: "leads", subjectId: leadId, details: { email } });
  return json({ account: accountSummary(created.account), loginPath: loginPath("client") }, 201);
}

/** Connects existing sessions and clinical cases to the client's new sign-in. */
async function linkClientRecords(leadId: string, userId: string) {
  await serviceFetch(`/rest/v1/appointments?lead_id=eq.${encodeURIComponent(leadId)}&client_id=is.null`, {
    method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ client_id: userId }),
  });
  const appointments = await getRows("appointments", `lead_id=eq.${encodeURIComponent(leadId)}&select=id&limit=200`);
  const ids = appointments.map((row) => value(row, ["id"])).filter(Boolean);
  if (ids.length) {
    await serviceFetch(`/rest/v1/clinical_cases?appointment_id=in.(${ids.join(",")})&client_id=is.null`, {
      method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ client_id: userId }),
    });
  }
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Account management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await readBody(request)) as RecordLike;
  const kind = kindOf(body.kind);
  if (!kind) return json({ error: "Account type is required." }, 400);
  const owner = await findOwner(kind, String(body.id ?? ""));
  if (!owner) return json({ error: "Record not found." }, 404);
  if (!owner.userId) return json({ error: "This record has no sign-in account yet." }, 409);

  const action = String(body.action ?? "");
  let message = "";

  if (action === "set_email") {
    const email = cleanEmail(body.email);
    if (!email) return json({ error: "Enter a valid email address." }, 400);
    const result = await updateAuthAccount(owner.userId, { email, email_confirm: true });
    if (result.error) return json({ error: /already|registered|exists/i.test(result.error) ? "That email is already used by another MindEase sign-in." : result.error }, 400);
    await serviceFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(owner.userId)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ email, updated_at: new Date().toISOString() }) });
    message = `Sign-in email changed to ${email}. Let ${owner.name} know before their next sign-in.`;
  } else if (action === "set_password") {
    const problem = passwordProblem(body.password);
    if (problem) return json({ error: problem }, 400);
    const result = await updateAuthAccount(owner.userId, { password: String(body.password) });
    if (result.error) return json({ error: result.error }, 400);
    message = `Temporary password set. Share it with ${owner.name} privately and ask them to change it after signing in.`;
  } else if (action === "send_reset") {
    const account = await getAuthAccount(owner.userId);
    if (!account?.email) return json({ error: "The account has no email address." }, 409);
    const origin = new URL(request.url).origin;
    const result = await sendPasswordReset(account.email, `${origin}${loginPath(kind)}`);
    if (result.error) return json({ error: result.error }, 400);
    message = `Password reset email sent to ${account.email}.`;
  } else if (action === "suspend" || action === "restore") {
    const result = await updateAuthAccount(owner.userId, { ban_duration: action === "suspend" ? "876000h" : "none" });
    if (result.error) return json({ error: result.error }, 400);
    message = action === "suspend" ? `${owner.name} can no longer sign in. Their records are kept.` : `${owner.name} can sign in again.`;
  } else {
    return json({ error: "Choose a valid account action." }, 400);
  }

  await writeAuditLog({ actorId: admin.id, action: `${kind}_account_${action}`, subjectTable: kind === "therapist" ? "therapists" : "leads", subjectId: String(owner.row.id), details: { userId: owner.userId } });
  return json({ message, account: accountSummary(await getAuthAccount(owner.userId)) });
}

/** Removes a client's portal sign-in. Their sessions, cases and records are kept. */
export async function DELETE(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Account management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const body = (await readBody(request)) as RecordLike;
  if (body.confirm !== true) return json({ error: "Confirmation is required." }, 400);
  const owner = await findOwner("client", String(body.id ?? ""));
  if (!owner?.userId) return json({ error: "This client has no portal account." }, 404);

  await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(String(owner.row.id))}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ client_user_id: null }) });
  const deleted = await deleteAuthAccount(owner.userId);
  await writeAuditLog({ actorId: admin.id, action: "client_portal_account_removed", subjectTable: "leads", subjectId: String(owner.row.id), details: { userId: owner.userId, deleted } });
  return json({ removed: true });
}
