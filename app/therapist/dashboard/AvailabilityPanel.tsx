"use client";

import { useEffect, useState } from "react";
import { formatInZone, SESSION_TIMEZONES, zonedTimeToUtc } from "../../session-utils";

export type Slot = {
  id: string;
  startsAt: string;
  endsAt: string;
  isBooked: boolean;
  slotType: string;
  approvalStatus: string;
  recurrenceRule: string;
  notes: string;
};

/** Sends a change to the server, reloads the dashboard and shows the message. Resolves to false when it failed. */
export type SaveFn = (url: string, method: "PATCH" | "DELETE", payload: Record<string, unknown>, success: string) => Promise<boolean>;

type Props = { saving: boolean; save: SaveFn; slots: Slot[]; status: string };

const ZONE_KEY = "mindease-slot-timezone";
const CLINIC_ZONE = "Asia/Karachi";
const LENGTHS = [30, 45, 50, 60, 75, 90, 120, 180];
const FIRST_SLOTS = 12;
const REPEATS: Record<string, string> = { weekly_4: "Weekly for 4 weeks", weekly_8: "Weekly for 8 weeks", weekly_12: "Weekly for 12 weeks" };

const zoneName = (zone: string) => SESSION_TIMEZONES.find((item) => item.value === zone)?.label ?? zone.split("/").pop()?.replaceAll("_", " ") ?? zone;

function timeInZone(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
}

function slotState(slot: Slot) {
  if (slot.isBooked) return "Booked";
  if (slot.approvalStatus === "pending") return "Waiting for approval";
  if (slot.approvalStatus === "declined") return "Declined";
  return slot.slotType === "blocked" ? "Blocked" : "Open for booking";
}

export default function AvailabilityPanel({ saving, save, slots, status }: Props) {
  const [deviceZone, setDeviceZone] = useState(CLINIC_ZONE);
  const [zone, setZone] = useState(CLINIC_ZONE);
  const [start, setStart] = useState("");
  const [minutes, setMinutes] = useState("50");
  const [slotType, setSlotType] = useState("available");
  const [repeat, setRepeat] = useState("none");
  const [notes, setNotes] = useState("");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const device = Intl.DateTimeFormat().resolvedOptions().timeZone || CLINIC_ZONE;
      const saved = window.localStorage.getItem(ZONE_KEY);
      setDeviceZone(device);
      setZone(SESSION_TIMEZONES.find((item) => item.value === saved)?.value ?? device);
    });
  }, []);

  function chooseZone(next: string) {
    setZone(next);
    window.localStorage.setItem(ZONE_KEY, next);
  }

  const startsAt = start ? zonedTimeToUtc(start, zone) : null;
  const endsAt = startsAt ? new Date(startsAt.getTime() + Number(minutes) * 60000) : null;
  const otherZones = [...new Set([CLINIC_ZONE, deviceZone])].filter((item) => item !== zone);
  const listed = SESSION_TIMEZONES.some((item) => item.value === deviceZone);
  const visible = showAll ? slots : slots.slice(0, FIRST_SLOTS);

  async function addSlot(event: React.FormEvent) {
    event.preventDefault();
    if (!startsAt || !endsAt) return;
    const saved = await save("/api/therapist/me", "PATCH", {
      slotStartsAt: startsAt.toISOString(), slotEndsAt: endsAt.toISOString(), slotType, recurrenceRule: repeat, notes, timeZone: zone,
    }, "Time slot sent to MindEase for approval.");
    if (!saved) return;
    setStart("");
    setNotes("");
    setRepeat("none");
    setSlotType("available");
  }

  return (
    <article className="admin-panel wide" id="availability">
      <div className="admin-panel-head"><div><span>Scheduling</span><h2>Availability and working hours</h2></div></div>
      <section className="availability-presence" aria-labelledby="availability-status-title">
        <div>
          <span>Current status</span>
          <h3 id="availability-status-title">Are you accepting new appointments?</h3>
          <p>This changes immediately. It does not hide your approved profile or require admin review.</p>
        </div>
        <div className="availability-status-options" role="group" aria-label="Availability status">
          {["Available", "Limited availability", "Unavailable"].map((item) => (
            <button
              aria-pressed={status === item}
              disabled={saving}
              key={item}
              onClick={() => void save("/api/therapist/me", "PATCH", { action: "set_availability_status", availabilityStatus: item }, item === "Unavailable" ? "You are now unavailable for new appointment requests." : `Your status is now ${item.toLowerCase()}.`)}
              type="button"
            >{item}</button>
          ))}
        </div>
      </section>

      <div className="slot-zone">
        <label>
          Time zone
          <select onChange={(event) => chooseZone(event.target.value)} value={zone}>
            {listed ? null : <option value={deviceZone}>{zoneName(deviceZone)} (this device)</option>}
            {SESSION_TIMEZONES.map((item) => <option key={item.value} value={item.value}>{item.label}{item.value === deviceZone ? " (this device)" : ""}</option>)}
          </select>
        </label>
        <p>Choose any country&apos;s time. The form and your list of slots both use it.</p>
      </div>

      <div className="therapist-section-heading">
        <span>Working hours</span>
        <h3>Add a time slot</h3>
        <p>MindEase approves each slot, then books clients into it. Blocked time keeps your calendar clear.</p>
      </div>
      <form className="admin-form-grid availability-slot-form" onSubmit={addSlot}>
        <label>
          Starts ({zoneName(zone)} time)
          <input onChange={(event) => setStart(event.target.value)} required type="datetime-local" value={start} />
        </label>
        <label>
          Length
          <select onChange={(event) => setMinutes(event.target.value)} value={minutes}>{LENGTHS.map((item) => <option key={item} value={item}>{item} minutes</option>)}</select>
        </label>
        <label>
          Type
          <select onChange={(event) => setSlotType(event.target.value)} value={slotType}><option value="available">Free for sessions</option><option value="blocked">Blocked</option></select>
        </label>
        <label>
          Repeat
          <select onChange={(event) => setRepeat(event.target.value)} value={repeat}><option value="none">Does not repeat</option>{Object.entries(REPEATS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </label>
        <label className="wide-field">
          Notes
          <input onChange={(event) => setNotes(event.target.value)} placeholder="Optional note for MindEase" value={notes} />
        </label>
        {startsAt && endsAt ? (
          <p className="slot-preview wide-field">
            <strong>{formatInZone(startsAt.toISOString(), zone, false)} to {timeInZone(endsAt.toISOString(), zone)}</strong> {zoneName(zone)}
            {otherZones.map((item) => <span key={item}>{formatInZone(startsAt.toISOString(), item, false)} in {zoneName(item)}</span>)}
          </p>
        ) : null}
        <button disabled={saving || !startsAt} type="submit">{saving ? "Sending…" : "Send slot for approval"}</button>
      </form>

      <div className="therapist-section-heading slot-list-heading"><span>{zoneName(zone)} time</span><h3>Your upcoming slots</h3></div>
      <div className="admin-list compact">
        {visible.map((slot) => (
          <div key={slot.id}>
            <strong>{formatInZone(slot.startsAt, zone, false)}</strong>
            <p>Until {timeInZone(slot.endsAt, zone)}{slot.slotType === "blocked" ? ", blocked time" : ""}</p>
            {REPEATS[slot.recurrenceRule] ? <small>{REPEATS[slot.recurrenceRule]}</small> : null}
            <em>{slotState(slot)}</em>
            {slot.approvalStatus === "pending" && !slot.isBooked ? (
              <button disabled={saving} onClick={() => { if (window.confirm("Remove this slot?")) void save("/api/therapist/me", "DELETE", { slotId: slot.id }, "Slot removed."); }} type="button">Remove slot</button>
            ) : null}
          </div>
        ))}
        {slots.length === 0 ? <div className="empty-state compact"><strong>No upcoming slots.</strong><p>Add a time above so MindEase can book clients with you.</p></div> : null}
      </div>
      {slots.length > visible.length ? <div className="share-row"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {slots.length} slots</button></div> : null}
    </article>
  );
}
