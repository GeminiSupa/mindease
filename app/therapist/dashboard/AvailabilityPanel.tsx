"use client";

import { useEffect, useState } from "react";
import { DateTile, Empty, Row, Segmented, Status, type Tone } from "../../components/DashboardUI";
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

function slotState(slot: Slot): { label: string; tone: Tone } {
  if (slot.isBooked) return { label: "Booked", tone: "info" };
  if (slot.approvalStatus === "pending") return { label: "Waiting for approval", tone: "warn" };
  if (slot.approvalStatus === "declined") return { label: "Declined", tone: "danger" };
  return slot.slotType === "blocked" ? { label: "Blocked", tone: "neutral" } : { label: "Open for booking", tone: "ok" };
}

const STATUSES = [{ value: "Available", label: "Available" }, { value: "Limited availability", label: "Limited" }, { value: "Unavailable", label: "Unavailable" }];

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
    <article className="admin-panel dash-stack" id="availability">
      <section className="dash-card">
        <div className="dash-head" style={{ marginBottom: 0 }}>
          <div><h2>Are you accepting new clients?</h2><p>Changes straight away. Your public profile stays visible.</p></div>
          <Segmented
            disabled={saving}
            label="Availability status"
            onChange={(item) => void save("/api/therapist/me", "PATCH", { action: "set_availability_status", availabilityStatus: item }, item === "Unavailable" ? "You are now unavailable for new appointment requests." : `Your status is now ${item.toLowerCase()}.`)}
            options={STATUSES}
            value={status}
          />
        </div>
      </section>

      <div className="dash-split even">
        <section className="dash-card">
          <div className="dash-head"><div><h2>Add a time slot</h2><p>MindEase approves each slot, then books clients into it. Blocked time keeps your calendar clear.</p></div></div>
          <form className="admin-form-grid two tight" onSubmit={addSlot}>
            <label className="wide-field">
              Time zone
              <select onChange={(event) => chooseZone(event.target.value)} value={zone}>
                {listed ? null : <option value={deviceZone}>{zoneName(deviceZone)} (this device)</option>}
                {SESSION_TIMEZONES.map((item) => <option key={item.value} value={item.value}>{item.label}{item.value === deviceZone ? " (this device)" : ""}</option>)}
              </select>
              <small>Used for this form and your list of slots.</small>
            </label>
            <label>
              Starts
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
            <label className="wide-phone">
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
        </section>

        <section className="dash-card">
          <div className="dash-head"><div><h2>Your upcoming slots</h2><p>{zoneName(zone)} time</p></div></div>
          {slots.length ? (
            <ul className="dash-rows">{visible.map((slot) => (
              <Row
                actions={slot.approvalStatus === "pending" && !slot.isBooked ? <button className="secondary" disabled={saving} onClick={() => { if (window.confirm("Remove this slot?")) void save("/api/therapist/me", "DELETE", { slotId: slot.id }, "Slot removed."); }} type="button">Remove</button> : null}
                key={slot.id}
                lead={<DateTile iso={slot.startsAt} zone={zone} />}
                status={<Status tone={slotState(slot).tone}>{slotState(slot).label}</Status>}
                title={formatInZone(slot.startsAt, zone, false)}
              >
                <small>Until {timeInZone(slot.endsAt, zone)}{REPEATS[slot.recurrenceRule] ? ` · ${REPEATS[slot.recurrenceRule]}` : ""}</small>
              </Row>
            ))}</ul>
          ) : <Empty title="No upcoming slots">Add a time so MindEase can book clients with you.</Empty>}
          {slots.length > visible.length ? <div className="dash-actions dash-foot"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {slots.length} slots</button></div> : null}
        </section>
      </div>
    </article>
  );
}
