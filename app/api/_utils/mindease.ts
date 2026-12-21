export const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://lhcjubkyyikirliafwfd.supabase.co";
export const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);
const ADMIN_USER_IDS = (process.env.ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export type SupabaseUser = {
  id: string;
  email?: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export type RecordLike = Record<string, unknown>;

const THERAPIST_SELECT =
  "id,user_id,full_name,title,qualifications,years_experience,bio,specialization,languages,therapy_methods,profile_image_url,session_fee,currency,availability_status,approval_status,is_active,country_of_origin,country_code";

function cookieValue(request: Request, name: string) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

export function requestToken(request: Request, cookieName: string) {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  return bearer || cookieValue(request, cookieName);
}

export function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

export function serviceHeaders(extra?: Record<string, string>) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY ?? "",
    authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY ?? ""}`,
    "content-type": "application/json",
    ...extra,
  };
}

export function value(row: RecordLike, keys: string[], fallback = "") {
  for (const key of keys) {
    const next = row[key];
    if (typeof next === "string" && next.trim()) return next;
    if (typeof next === "number") return String(next);
  }
  return fallback;
}

export async function getUser(token: string) {
  if (!SUPABASE_ANON_KEY) return null;

  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) return null;
  return (await response.json()) as SupabaseUser;
}

export async function getRows(table: string, query: string) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return [];

  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      accept: "application/json",
    },
  });

  if (!response.ok) return [];
  return (await response.json()) as RecordLike[];
}

export async function getRowsResult(table: string, query: string): Promise<{
  rows: RecordLike[];
  error?: string;
}> {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return { rows: [], error: "The server database key is not configured." };
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return {
        rows: [],
        error: body?.message ?? `The ${table} table could not be read (${response.status}).`,
      };
    }

    return { rows: (await response.json()) as RecordLike[] };
  } catch {
    return { rows: [], error: `The ${table} table could not be reached.` };
  }
}

export async function serviceFetch(path: string, init: RequestInit = {}) {
  return fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      ...serviceHeaders(),
      ...(init.headers ?? {}),
    },
  });
}

/** The one place that decides who is an admin. Used at sign-in and by every admin route. */
export async function isAdminUser(user: SupabaseUser) {
  const email = user.email?.toLowerCase();
  const appRole = user.app_metadata?.role ?? user.app_metadata?.user_role;

  if (appRole === "admin") return true;
  if (ADMIN_USER_IDS.includes(user.id)) return true;
  if (email && ADMIN_EMAILS.includes(email)) return true;

  const adminUsers = await getRows(
    "admin_users",
    `user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`,
  );
  return adminUsers.length > 0;
}

export async function requireAdmin(request: Request) {
  const token = requestToken(request, "mindease-admin-access");
  const user = token ? await getUser(token) : null;
  return user && (await isAdminUser(user)) ? user : null;
}

/**
 * Find the therapist row linked to an authenticated user. Older therapist
 * accounts can have a profile row that predates their Auth account, leaving
 * therapists.user_id null. Repair that legacy state only when the user has a
 * therapist role and exactly one unlinked profile has the same verified name.
 */
export async function getTherapistForUser(user: SupabaseUser) {
  const linkedTherapists = await getRows(
    "therapists",
    `user_id=eq.${encodeURIComponent(user.id)}&select=${THERAPIST_SELECT}&limit=1`,
  );
  if (linkedTherapists[0]) return linkedTherapists[0];

  const profiles = await getRows(
    "profiles",
    `id=eq.${encodeURIComponent(user.id)}&select=full_name,role&limit=1`,
  );
  const accountProfile = profiles[0];
  const appRole = user.app_metadata?.role ?? user.app_metadata?.user_role;
  const profileRole = accountProfile?.role;
  if (appRole !== "therapist" && profileRole !== "therapist") return null;

  // Never use user_metadata here: people can change their own.
  const fullName = value(accountProfile ?? {}, ["full_name"]);
  if (!fullName) return null;

  const unlinkedTherapists = await getRows(
    "therapists",
    `user_id=is.null&full_name=eq.${encodeURIComponent(fullName)}&select=${THERAPIST_SELECT}&limit=2`,
  );
  if (unlinkedTherapists.length !== 1) return null;

  const therapistId = value(unlinkedTherapists[0], ["id"]);
  const response = await serviceFetch(
    `/rest/v1/therapists?id=eq.${encodeURIComponent(therapistId)}&user_id=is.null`,
    {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({ user_id: user.id }),
    },
  );
  if (!response.ok) return null;

  const repaired = (await response.json()) as RecordLike[];
  if (!repaired[0]) return null;

  await writeAuditLog({
    actorId: user.id,
    action: "therapist_profile_link_repaired",
    subjectTable: "therapists",
    subjectId: therapistId,
    details: { fullName },
  });
  return repaired[0];
}

export async function requireTherapist(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return null;
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  let token = bearer ?? "";
  let user: SupabaseUser | null = null;
  if (bearer) {
    user = await getUser(bearer);
  } else {
    // Cookie sign-in: renew it here when the hour-long access cookie has run out, so a
    // phone that slept with the dashboard open does not get "access required" errors.
    const { currentSession } = await import("./session");
    const current = await currentSession("therapist");
    if (current) ({ user, token } = current);
  }
  if (!user || !token) return null;

  const therapist = await getTherapistForUser(user);
  return therapist ? { user, therapist, token } : null;
}

export const CLIENT_ACCESS_COOKIE = "mindease-client-access";

export function isClientUser(user: SupabaseUser) {
  const role = user.app_metadata?.role ?? user.app_metadata?.user_role;
  return role === "client";
}

/** A signed-in client and the coordinator record (lead) linked to their account. */
export async function requireClient(request: Request) {
  const token = requestToken(request, CLIENT_ACCESS_COOKIE);
  if (!token || !SUPABASE_SERVICE_ROLE_KEY) return null;

  const user = await getUser(token);
  if (!user || !isClientUser(user)) return null;

  const [lead] = await getRows("leads", `client_user_id=eq.${encodeURIComponent(user.id)}&select=*&limit=1`);
  return { user, lead: lead ?? null, token };
}

export async function writeAuditLog(input: {
  actorId?: string;
  action: string;
  subjectTable?: string;
  subjectId?: string;
  details?: Record<string, unknown>;
}) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return;

  await fetch(`${SUPABASE_URL}/rest/v1/admin_audit_logs`, {
    method: "POST",
    headers: serviceHeaders({ prefer: "return=minimal" }),
    body: JSON.stringify({
      actor_id: input.actorId ?? null,
      action: input.action,
      entity_table: input.subjectTable ?? null,
      entity_id: input.subjectId ?? null,
      metadata: input.details ?? {},
      subject_table: input.subjectTable ?? null,
      subject_id: input.subjectId ?? null,
      details: input.details ?? {},
    }),
  }).catch(() => undefined);
}

export function slugify(valueToSlug: string) {
  return valueToSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function money(amount: unknown) {
  if (typeof amount === "number" && Number.isFinite(amount)) {
    return `PKR ${amount.toLocaleString("en-PK")}`;
  }
  if (typeof amount === "string" && amount.trim()) return amount;
  return "PKR 0";
}

const THERAPIST_PHOTO_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/mindease-media/`;

/**
 * Deletes a therapist photo from storage once nothing uses it any more.
 * Only files under therapists/ are touched; a failure is logged and never blocks the caller.
 */
export async function deleteUnusedTherapistPhoto(url: unknown, therapistId: string) {
  if (typeof url !== "string" || !url.startsWith(THERAPIST_PHOTO_PREFIX)) return;
  const path = decodeURI(url.slice(THERAPIST_PHOTO_PREFIX.length));
  if (!path.startsWith("therapists/") || path.includes("..")) return;

  const [live, pending] = await Promise.all([
    getRowsResult("therapists", `profile_image_url=eq.${encodeURIComponent(url)}&select=id&limit=1`),
    getRowsResult(
      "therapist_profile_change_requests",
      `therapist_id=eq.${encodeURIComponent(therapistId)}&status=eq.pending&select=requested_changes`,
    ),
  ]);
  // When in doubt, keep the file.
  if (live.error || pending.error) return;
  const stillWanted = pending.rows.some((row) => {
    const changes = row.requested_changes as RecordLike | null;
    return changes?.profile_image_url === url;
  });
  if (live.rows.length > 0 || stillWanted) return;

  try {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/object/mindease-media/${encodeURI(path)}`, {
      method: "DELETE",
      headers: serviceHeaders(),
    });
    if (!response.ok) console.error("Could not delete old therapist photo", path, response.status);
  } catch (err) {
    console.error("Could not delete old therapist photo", path, err);
  }
}
