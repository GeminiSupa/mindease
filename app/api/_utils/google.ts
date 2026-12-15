// Google Calendar + Google Meet through one clinic Google account.
// Sessions booked with provider "google" become events on that account's
// calendar, with a Meet link Google creates. Plain fetch keeps this working on
// Cloudflare Workers, where Google's Node client library is too heavy.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getRows, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, type RecordLike } from "./mindease";

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? "";
const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || "primary";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const SCOPES = ["openid", "email", CALENDAR_SCOPE];
const API = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CALENDAR_ID)}/events`;

export const GOOGLE_STATE_COOKIE = "mindease-google-state";

export function googleConfigured() {
  return Boolean(CLIENT_ID && CLIENT_SECRET && SUPABASE_SERVICE_ROLE_KEY);
}

/** Google must list this exact address under the OAuth client's "Authorized redirect URIs". */
export function googleRedirectUri(request: Request) {
  return process.env.GOOGLE_REDIRECT_URI || `${new URL(request.url).origin}/api/admin/google/callback`;
}

export function googleConsentUrl(request: Request, state: string) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: googleRedirectUri(request),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    // Always ask again, so Google returns a refresh token even on a second connect.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

// --- The stored refresh token, encrypted at rest --------------------------------

const key = () => createHash("sha256").update(`mindease-google-token:${CLIENT_SECRET}`).digest();

function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((part) => part.toString("base64url")).join(".");
}

function open(sealed: string) {
  try {
    const [iv, tag, body] = sealed.split(".").map((part) => Buffer.from(part, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

async function connectionRow() {
  const [row] = await getRows("google_calendar_connection", "id=eq.clinic&select=account_email,refresh_token_encrypted,connected_at&limit=1");
  return row ?? null;
}

export async function googleStatus() {
  if (!googleConfigured()) return { configured: false, connected: false, email: "", connectedAt: "" };
  const row = await connectionRow();
  return {
    configured: true,
    connected: Boolean(row),
    email: row ? String(row.account_email ?? "") : "",
    connectedAt: row ? String(row.connected_at ?? "") : "",
  };
}

type TokenResponse = { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; id_token?: string; error?: string; error_description?: string };

async function tokenRequest(body: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...body }),
    cache: "no-store",
  });
  return { ok: response.ok, result: (await response.json().catch(() => ({}))) as TokenResponse };
}

/** Finishes the consent screen: swaps the one-time code for tokens and stores the refresh token. */
export async function saveGoogleConnection(request: Request, code: string, adminId: string) {
  const { ok, result } = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: googleRedirectUri(request) });
  if (!ok || !result.access_token) return { error: result.error_description || result.error || "Google did not accept the sign-in. Try connecting again." };
  if (!String(result.scope ?? "").split(" ").includes(CALENDAR_SCOPE)) {
    return { error: "Google Calendar access was not granted. Connect again and tick the calendar permission." };
  }
  if (!result.refresh_token) return { error: "Google did not return a lasting sign-in. Remove MindEase from the Google account's third-party access, then connect again." };

  // The id_token comes straight from Google's token endpoint over TLS, so its payload can be read as is.
  let email = "";
  try {
    const payload = JSON.parse(Buffer.from(String(result.id_token).split(".")[1], "base64url").toString()) as { email?: string };
    email = payload.email ?? "";
  } catch {
    email = "";
  }

  const response = await serviceFetch("/rest/v1/google_calendar_connection?on_conflict=id", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: "clinic", account_email: email || "Google account", refresh_token_encrypted: seal(result.refresh_token), scope: result.scope ?? "", connected_by: adminId, connected_at: new Date().toISOString() }),
  });
  if (!response.ok) return { error: "The Google connection could not be saved. Has the google_calendar_meet migration been applied?" };
  cached = null;
  return { email };
}

export async function removeGoogleConnection() {
  const row = await connectionRow();
  const refreshToken = row ? open(String(row.refresh_token_encrypted ?? "")) : "";
  // Revoke at Google too, so the stored token stops working even if a copy exists somewhere.
  if (refreshToken) {
    await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: refreshToken }) }).catch(() => undefined);
  }
  cached = null;
  const response = await serviceFetch("/rest/v1/google_calendar_connection?id=eq.clinic", { method: "DELETE", headers: { prefer: "return=minimal" } });
  return response.ok;
}

// --- Access tokens ----------------------------------------------------------------

let cached: { token: string; expiresAt: number } | null = null;

class GoogleError extends Error {}

async function accessToken() {
  if (cached && cached.expiresAt - Date.now() > 60000) return cached.token;
  if (!googleConfigured()) throw new GoogleError("Google Calendar is not set up on the server (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).");
  const row = await connectionRow();
  if (!row) throw new GoogleError("No Google account is connected. Connect one at the top of the Referrals screen.");
  const refreshToken = open(String(row.refresh_token_encrypted ?? ""));
  if (!refreshToken) throw new GoogleError("The saved Google sign-in can no longer be read. Disconnect and connect the Google account again.");
  const { ok, result } = await tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" });
  if (!ok || !result.access_token) {
    throw new GoogleError(result.error === "invalid_grant"
      ? "The Google sign-in has expired or was removed. Disconnect and connect the Google account again."
      : "Google did not respond. Try again in a minute.");
  }
  cached = { token: result.access_token, expiresAt: Date.now() + (Number(result.expires_in) || 3600) * 1000 };
  return cached.token;
}

async function calendar(path: string, init: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const result = (await response.json().catch(() => ({}))) as RecordLike & { error?: { message?: string } };
  return { response, result };
}

// --- Events -----------------------------------------------------------------------

export type MeetEventInput = { referralId: string; startsAt: Date; durationMinutes: number; guests: string[] };

/**
 * The event shows only a generic title. Guests cannot see each other or invite
 * anyone, so a client's email is never shown to anyone outside the clinic account.
 */
function eventBody(input: MeetEventInput) {
  const ends = new Date(input.startsAt.getTime() + input.durationMinutes * 60000);
  return {
    summary: "MindEase session",
    description: "Private online session booked through MindEase. Please join from a quiet, private place. If you need to change the time, contact the MindEase care coordinator.",
    start: { dateTime: input.startsAt.toISOString() },
    end: { dateTime: ends.toISOString() },
    attendees: [...new Set(input.guests.map((email) => email.trim().toLowerCase()).filter(Boolean))].map((email) => ({ email })),
    guestsCanInviteOthers: false,
    guestsCanSeeOtherGuests: false,
    guestsCanModify: false,
    visibility: "private",
    reminders: { useDefault: true },
    extendedProperties: { private: { mindeaseReferral: input.referralId } },
  };
}

function meetLink(event: RecordLike) {
  if (typeof event.hangoutLink === "string" && event.hangoutLink) return event.hangoutLink;
  const entry = ((event.conferenceData as { entryPoints?: Array<{ entryPointType?: string; uri?: string }> } | undefined)?.entryPoints ?? [])
    .find((point) => point.entryPointType === "video");
  return entry?.uri ?? "";
}

const failure = (result: { error?: { message?: string } }, fallback: string) => result.error?.message ? `Google Calendar: ${result.error.message}` : fallback;

/** Creates the calendar event with a new Meet link and emails the guests an invitation. */
export async function createMeetEvent(input: MeetEventInput): Promise<{ eventId: string; meetingUrl: string } | { error: string }> {
  try {
    const { response, result } = await calendar("?conferenceDataVersion=1&sendUpdates=all", {
      method: "POST",
      body: JSON.stringify({ ...eventBody(input), conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } } }),
    });
    if (!response.ok) return { error: failure(result, "Google Calendar could not create the event.") };
    const eventId = String(result.id ?? "");
    let meetingUrl = meetLink(result);
    // Google sometimes finishes making the Meet room a moment after the event.
    for (let attempt = 0; !meetingUrl && attempt < 3; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const again = await calendar(`/${encodeURIComponent(eventId)}`);
      if (again.response.ok) meetingUrl = meetLink(again.result);
    }
    if (!meetingUrl) {
      await cancelMeetEvent(eventId);
      return { error: "Google Calendar made the event but not a Meet link. Check that Google Meet is turned on for the clinic account." };
    }
    return { eventId, meetingUrl };
  } catch (reason) {
    return { error: reason instanceof GoogleError ? reason.message : "Google Calendar could not be reached. Try again in a minute." };
  }
}

/** Moves an existing event. The Meet link stays the same; guests get an updated invitation. */
export async function updateMeetEvent(eventId: string, input: MeetEventInput) {
  try {
    const { response, result } = await calendar(`/${encodeURIComponent(eventId)}?sendUpdates=all`, { method: "PATCH", body: JSON.stringify(eventBody(input)) });
    return response.ok ? "" : failure(result, "Google Calendar could not move the event.");
  } catch (reason) {
    return reason instanceof GoogleError ? reason.message : "Google Calendar could not be reached.";
  }
}

/** Deletes the event and tells the guests. An event that is already gone counts as done. */
export async function cancelMeetEvent(eventId: string) {
  if (!eventId) return "";
  try {
    const { response, result } = await calendar(`/${encodeURIComponent(eventId)}?sendUpdates=all`, { method: "DELETE" });
    return response.ok || response.status === 404 || response.status === 410 ? "" : failure(result, "Google Calendar could not cancel the event.");
  } catch (reason) {
    return reason instanceof GoogleError ? reason.message : "Google Calendar could not be reached.";
  }
}

/** Cancels the Google events of appointments that were just cancelled. Problems are returned, never thrown. */
export async function cancelMeetEvents(rows: unknown) {
  const problems: string[] = [];
  for (const row of Array.isArray(rows) ? (rows as RecordLike[]) : []) {
    const eventId = typeof row.google_event_id === "string" ? row.google_event_id : "";
    const problem = eventId ? await cancelMeetEvent(eventId) : "";
    if (problem) problems.push(problem);
  }
  return problems;
}
