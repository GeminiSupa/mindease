import { getRows, serviceFetch, value } from "./mindease";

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

/** Opens a slot again, unless another active session still uses it. */
export async function releaseSlot(slotId: unknown, exceptAppointmentId = "") {
  const id = String(slotId ?? "");
  if (!UUID.test(id)) return;
  const except = UUID.test(exceptAppointmentId) ? `&id=neq.${exceptAppointmentId}` : "";
  const inUse = await getRows("appointments", `availability_slot_id=eq.${id}&status=not.in.(cancelled)${except}&select=id&limit=1`);
  if (inUse.length) return;
  await serviceFetch(`/rest/v1/availability_slots?id=eq.${id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ is_booked: false }) });
}
