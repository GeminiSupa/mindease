import { cleanTransactionId, type PaymentStatus } from "../../payment-details";
import { getRows, serviceFetch, value, writeAuditLog, type RecordLike } from "./mindease";

/** A session fee typed by the coordinator: a whole amount from 0 to 1,000,000, or null when missing or invalid. */
export function cleanFee(input: unknown) {
  if (input === null || input === undefined || input === "") return null;
  const fee = Number(input);
  return Number.isFinite(fee) && fee >= 0 && fee <= 1_000_000 ? Math.round(fee) : null;
}

/** A session is paid only after MindEase has recorded the payment. */
export function paymentStatus(row: RecordLike): PaymentStatus {
  const status = value(row, ["status"]);
  if (row.payment_recorded_at) return "paid";
  if (["cancelled", "no_show"].includes(status)) return "not_due";
  if ((Number(row.amount) || 0) <= 0) return "no_charge";
  if (value(row, ["payment_reference"])) return "checking";
  return status === "requested" ? "pending" : "due";
}

/**
 * Saves the JazzCash transaction ID a client gives for their own session and
 * tells the coordinator. It never marks the session as paid.
 */
export async function reportPayment(appointment: RecordLike, input: unknown, actorId?: string): Promise<{ error: string; status: number } | { reference: string }> {
  const id = value(appointment, ["id"]);
  const reference = cleanTransactionId(input);
  if (!reference) return { error: "Enter the transaction ID (TID) from your JazzCash message. It has at least 6 letters or numbers.", status: 400 };
  if (!["due", "checking"].includes(paymentStatus(appointment))) return { error: "No payment is due for this session.", status: 409 };
  if (value(appointment, ["payment_reference"]) === reference) return { reference };

  const [used] = await getRows("appointments", `payment_reference=eq.${encodeURIComponent(reference)}&id=neq.${encodeURIComponent(id)}&select=id&limit=1`);
  if (used) return { error: "This transaction ID is already used for another session. Check the number, or message the coordinator.", status: 409 };

  const response = await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(id)}&payment_recorded_at=is.null`, {
    method: "PATCH", headers: { prefer: "return=representation" },
    body: JSON.stringify({ payment_reference: reference, payment_provider: "jazzcash" }),
  });
  const saved = response.ok ? await response.json() : [];
  if (!Array.isArray(saved) || !saved.length) return { error: "Could not save your transaction ID. Please try again.", status: 502 };

  const message = `JazzCash payment of ${value(appointment, ["currency"], "PKR")} ${Number(appointment.amount) || 0} sent. Transaction ID: ${reference}.`;
  const topic = `Payment sent by JazzCash. ${message} Check it, then record the payment in Appointments.`;
  // One open message per session is enough, even when the client corrects the ID.
  const [open] = await getRows("contact_messages", `appointment_id=eq.${encodeURIComponent(id)}&request_type=eq.payment&status=eq.open&select=id&limit=1`);
  if (open) {
    await serviceFetch(`/rest/v1/contact_messages?id=eq.${encodeURIComponent(value(open, ["id"]))}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ topic, message }) });
  } else {
    await serviceFetch("/rest/v1/contact_messages", {
      method: "POST", headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        name: value(appointment, ["client_name"], "Client"), email: value(appointment, ["client_email"]) || null, phone: value(appointment, ["client_phone"]) || null,
        topic, message,
        source: "client_portal", status: "open", appointment_id: id, client_user_id: value(appointment, ["client_id"]) || null, request_type: "payment",
        consent_accepted: true, consent_text: "Sent by the client from their private MindEase page.",
      }),
    });
  }
  await writeAuditLog({ actorId, action: "client_payment_reported", subjectTable: "appointments", subjectId: id, details: { reference } });
  return { reference };
}
