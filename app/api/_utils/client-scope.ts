// Decides which records a signed-in client may see. Everything the client
// portal returns is filtered through these lists, server-side.
import { getRows, value, type RecordLike, type SupabaseUser } from "./mindease";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ids = (rows: RecordLike[], key = "id") => [...new Set(rows.map((row) => value(row, [key])).filter((id) => UUID.test(id)))];

export async function clientScope(user: SupabaseUser, lead: RecordLike | null) {
  const leadId = lead ? value(lead, ["id"]) : "";
  const owner = UUID.test(leadId) ? `or=(client_id.eq.${user.id},lead_id.eq.${leadId})` : `client_id=eq.${user.id}`;
  const appointments = await getRows("appointments", `${owner}&select=*&order=scheduled_at.desc.nullslast&limit=200`);
  const appointmentIds = ids(appointments);
  const caseFilter = appointmentIds.length ? `or=(client_id.eq.${user.id},appointment_id.in.(${appointmentIds.join(",")}))` : `client_id=eq.${user.id}`;
  const cases = await getRows("clinical_cases", `${caseFilter}&select=*&order=created_at.desc&limit=50`);
  return { leadId: UUID.test(leadId) ? leadId : "", appointments, appointmentIds, cases, caseIds: ids(cases) };
}

export function inList(list: string[]) {
  return `(${list.join(",")})`;
}
