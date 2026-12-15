import { getRows, json } from "../../../_utils/mindease";
import { reportPayment } from "../../../_utils/payments";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lets a client without a portal account send their transaction ID from the private session link. */
export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const [appointment] = UUID.test(token)
    ? await getRows("appointments", `join_token=eq.${encodeURIComponent(token)}&session_mode=eq.online&select=id,client_id,client_name,client_email,client_phone,status,amount,currency,payment_reference,payment_recorded_at&limit=1`)
    : [];
  if (!appointment) return json({ error: "This session link is not valid." }, 404);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await reportPayment(appointment, body.transactionId);
  return "error" in result ? json({ error: result.error }, result.status) : json({ reference: result.reference });
}
