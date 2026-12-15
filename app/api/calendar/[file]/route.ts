import { isCalendarSignature, sessionCalendar } from "../../_utils/calendar";
import { getRows, getRowsResult, SUPABASE_SERVICE_ROLE_KEY } from "../../_utils/mindease";

export const runtime = "nodejs";

const FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([\w-]{43})\.ics$/i;
const notFound = () => new Response("Not found", { status: 404 });

/** Read-only session feed that Google, Apple and Outlook calendars can subscribe to. */
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const match = FILE.exec((await context.params).file);
  if (!match || !SUPABASE_SERVICE_ROLE_KEY) return notFound();
  const [therapist] = await getRows("therapists", `id=eq.${match[1]}&select=id,user_id&limit=1`);
  if (!therapist || !isCalendarSignature(therapist, match[2])) return notFound();

  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const result = await getRowsResult("appointments", `therapist_id=eq.${match[1]}&scheduled_at=gte.${encodeURIComponent(since)}&status=in.(payment_pending,confirmed,completed)&select=id,scheduled_at,duration_minutes&order=scheduled_at.asc&limit=500`);
  // An empty calendar would delete the therapist's events, so fail instead.
  if (result.error) return new Response("Temporarily unavailable", { status: 503 });
  return new Response(sessionCalendar(result.rows), {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'inline; filename="mindease-sessions.ics"', "cache-control": "private, no-store", "x-robots-tag": "noindex" },
  });
}
