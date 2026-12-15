import { splitFee } from "../../fee-split";
import { getRowsResult, value, type RecordLike } from "./mindease";

const PAGE = 500;

/** Whether the client has paid for a session, based on the payment date MindEase recorded. */
function earningState(row: RecordLike) {
  const status = value(row, ["status"]);
  if (row.payment_recorded_at) return status === "cancelled" ? "cancelled_paid" : "received";
  if (["cancelled", "no_show"].includes(status)) return "not_due";
  if (["payment_pending", "confirmed", "completed", "reschedule_requested"].includes(status)) return "awaiting";
  return "not_requested";
}

/** Every charged session, newest first, with the fee split. Pass a therapist id to limit it to their own sessions. */
export async function chargedSessions(therapistId?: string) {
  const owner = therapistId ? `therapist_id=eq.${encodeURIComponent(therapistId)}&` : "";
  const rows: RecordLike[] = [];
  for (;;) {
    const page = await getRowsResult(
      "appointments",
      `${owner}amount=gt.0&select=id,therapist_id,therapist_name,client_name,scheduled_at,status,amount,currency,payment_recorded_at&order=scheduled_at.desc.nullslast,id.asc&limit=${PAGE}&offset=${rows.length}`,
    );
    // A partial list would show a wrong total, so report the failure instead.
    if (page.error) return { sessions: [], unavailable: true };
    rows.push(...page.rows);
    if (page.rows.length < PAGE) break;
  }

  return {
    unavailable: false,
    sessions: rows.map((row) => {
      const fee = Number(row.amount) || 0;
      const share = splitFee(fee);
      return {
        id: value(row, ["id"]),
        therapistId: value(row, ["therapist_id"]),
        therapist: value(row, ["therapist_name"], "Therapist"),
        client: value(row, ["client_name"], "Client"),
        scheduledAt: value(row, ["scheduled_at"]),
        fee,
        therapistShare: share.therapist,
        clinicShare: share.clinic,
        currency: value(row, ["currency"], "PKR"),
        state: earningState(row),
        receivedAt: value(row, ["payment_recorded_at"]),
      };
    }),
  };
}
