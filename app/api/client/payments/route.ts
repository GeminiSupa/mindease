import { clientScope } from "../../_utils/client-scope";
import { json, requireClient, value } from "../../_utils/mindease";
import { reportPayment } from "../../_utils/payments";

export const runtime = "nodejs";

/** The client gives the transaction ID for one of their own sessions. */
export async function POST(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const scope = await clientScope(session.user, session.lead);
  const appointment = scope.appointments.find((row) => value(row, ["id"]) === body.appointmentId);
  if (!appointment) return json({ error: "Session not found." }, 404);
  const result = await reportPayment(appointment, body.transactionId, session.user.id);
  return "error" in result ? json({ error: result.error }, result.status) : json({ reference: result.reference });
}
