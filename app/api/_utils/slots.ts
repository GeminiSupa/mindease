import { getRows, getRowsResult, serviceFetch, value } from "./mindease";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marks an approved, open slot as booked. Returns an error message when it is no longer free. */
export async function claimSlot(slotId: string, therapistId: string, startsAt: Date) {
  if (!UUID.test(slotId)) return "Choose a valid time slot.";
  const [slot] = await getRows("availability_slots", `id=eq.${slotId}&therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,starts_at,slot_type,approval_status&limit=1`);
  if (!slot || slot.slot_type === "blocked" || slot.approval_status !== "approved") return "This time slot is not available.";
  if (new Date(value(slot, ["starts_at"])).getTime() !== startsAt.getTime()) return "The session time no longer matches the chosen slot. Choose the slot again.";
  // The is_booked filter makes this a single winner if two people book at once.
  const response = await serviceFetch(`/rest/v1/availability_slots?id=eq.${slotId}&is_booked=eq.false`, {
    method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ is_booked: true }),
  });
  const rows = response.ok ? await response.json() : [];
  return Array.isArray(rows) && rows.length ? "" : "This time slot was just booked. Choose another one.";
}

const LONGEST_SESSION = 180;

/** Returns an error message when the therapist already has a session that overlaps this time. */
export async function sessionClash(therapistId: string, startsAt: Date, minutes: number, exceptAppointmentId = "") {
  const start = startsAt.getTime();
  const end = start + minutes * 60000;
  const { rows, error } = await getRowsResult(
    "appointments",
    `therapist_id=eq.${encodeURIComponent(therapistId)}&status=in.(requested,payment_pending,confirmed,reschedule_requested)&scheduled_at=gt.${encodeURIComponent(new Date(start - LONGEST_SESSION * 60000).toISOString())}&scheduled_at=lt.${encodeURIComponent(new Date(end).toISOString())}&select=id,scheduled_at,duration_minutes&limit=50`,
  );
  if (error) return "The therapist's other sessions could not be checked. Please try again.";
  const taken = rows.some((row) => {
    const from = new Date(value(row, ["scheduled_at"])).getTime();
    return row.id !== exceptAppointmentId && from < end && from + (Number(row.duration_minutes) || 50) * 60000 > start;
  });
  return taken ? "The therapist already has a session at that time. Choose another time." : "";
}

/** The therapist's open slot that starts at exactly this time, so a time typed by hand also takes it off the public list. */
export async function openSlotAt(therapistId: string, startsAt: Date) {
  const [slot] = await getRows("availability_slots", `therapist_id=eq.${encodeURIComponent(therapistId)}&starts_at=eq.${encodeURIComponent(startsAt.toISOString())}&is_booked=eq.false&slot_type=eq.available&approval_status=eq.approved&select=id&limit=1`);
  return value(slot ?? {}, ["id"]);
}

/** Opens a slot again, unless another active session still uses it. */
export async function releaseSlot(slotId: unknown, exceptAppointmentId = "") {
  const id = String(slotId ?? "");
  if (!UUID.test(id)) return;
  const except = UUID.test(exceptAppointmentId) ? `&id=neq.${exceptAppointmentId}` : "";
  const inUse = await getRows("appointments", `availability_slot_id=eq.${id}&status=not.in.(cancelled)${except}&select=id&limit=1`);
  if (inUse.length) return;
  await serviceFetch(`/rest/v1/availability_slots?id=eq.${id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ is_booked: false }) });
}
