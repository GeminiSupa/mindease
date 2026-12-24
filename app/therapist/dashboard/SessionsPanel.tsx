"use client";

import { useState } from "react";
import { formatInZone } from "../../session-utils";
import type { SaveFn } from "./AvailabilityPanel";
import { useNow } from "../../use-now";

export type Appointment = {
  id: string;
  client: string;
  time: string;
  status: string;
  concern: string;
  durationMinutes: number;
  clientTimezone: string;
  meetingUrl: string;
  noteSigned: boolean;
};

type Props = { appointments: Appointment[]; calendarPath: string; onWriteNote: (appointmentId: string) => void; save: SaveFn; saving: boolean };

const STATUS: Record<string, string> = {
  requested: "Requested", payment_pending: "Payment pending", confirmed: "Confirmed", completed: "Completed",
  no_show: "Client did not attend", cancelled: "Cancelled", reschedule_requested: "New time requested",
};
const FIRST_PAST = 10;
const startOf = (item: Appointment) => new Date(item.time).getTime();
const endOf = (item: Appointment) => startOf(item) + item.durationMinutes * 60000;

/** Splits sessions into what is still ahead (soonest first) and what is over (latest first). */
export function splitSessions(appointments: Appointment[], now: number) {
  const closed = (item: Appointment) => ["completed", "no_show", "cancelled"].includes(item.status) || endOf(item) <= now;
  const order = (item: Appointment) => startOf(item) || Number.MAX_SAFE_INTEGER;
  return {
    upcoming: appointments.filter((item) => !closed(item)).sort((a, b) => order(a) - order(b)),
    past: appointments.filter(closed).sort((a, b) => (startOf(b) || 0) - (startOf(a) || 0)),
  };
}

const needsOutcome = (item: Appointment) => ["confirmed", "payment_pending"].includes(item.status);

function googleEventLink(item: Appointment) {
  const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({ action: "TEMPLATE", text: "MindEase session", dates: `${stamp(startOf(item))}/${stamp(endOf(item))}`, details: "Open your MindEase dashboard for the client and video room." });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export default function SessionsPanel({ appointments, calendarPath, onWriteNote, save, saving }: Props) {
  const now = useNow();
  const [showAll, setShowAll] = useState(false);
  const { upcoming, past } = splitSessions(appointments, now);
  const visiblePast = showAll ? past : past.slice(0, FIRST_PAST);
  const record = (item: Appointment, outcome: "completed" | "no_show") =>
    save("/api/therapist/sessions", "PATCH", { id: item.id, outcome }, outcome === "completed" ? "Session marked as completed. Next, write your session note." : "Saved. The session is marked as not attended.");

  return (
    <article className="admin-panel wide" id="appointments">
      <div className="admin-panel-head"><div><span>Caseload</span><h2>Upcoming sessions</h2></div></div>
      <div className="admin-list compact">
        {upcoming.map((item) => (
          <div key={item.id}>
            <strong>{item.client}</strong>
            <p>{item.concern}</p>
            <small>{formatInZone(item.time)}{startOf(item) ? `, ${item.durationMinutes} minutes` : ""}</small>
            {item.clientTimezone && startOf(item) ? <small>Client&apos;s time: {formatInZone(item.time, item.clientTimezone)}</small> : null}
            <em>{STATUS[item.status] ?? item.status}</em>
            <div className="share-row">
              {item.meetingUrl && item.status === "confirmed" ? <a className="whatsapp-share video" href={item.meetingUrl} rel="noopener noreferrer" target="_blank">Start video session</a> : null}
              {startOf(item) <= now && needsOutcome(item) ? <button className="secondary" onClick={() => onWriteNote(item.id)} type="button">Write session note</button> : null}
              {startOf(item) > now ? <a className="whatsapp-share plain" href={googleEventLink(item)} rel="noopener noreferrer" target="_blank">Add to Google Calendar</a> : null}
            </div>
          </div>
        ))}
        {upcoming.length === 0 ? <div className="empty-state compact"><strong>No upcoming sessions.</strong><p>Sessions MindEase books with you appear here.</p></div> : null}
      </div>

      {calendarPath ? <CalendarLink path={calendarPath} /> : null}

      <div className="therapist-section-heading slot-list-heading">
        <span>After each session</span>
        <h3>Past sessions</h3>
        <p>Record whether the client attended, write your session note, then update the treatment plan.</p>
      </div>
      <div className="admin-list compact">
        {visiblePast.map((item) => (
          <div key={item.id}>
            <strong>{item.client}</strong>
            <p>{formatInZone(item.time)}</p>
            <em>{needsOutcome(item) ? "Did this session take place?" : STATUS[item.status] ?? item.status}</em>
            {item.status === "completed" ? <small>{item.noteSigned ? "Session note signed" : "Session note not written yet"}</small> : null}
            {item.status === "cancelled" ? null : (
              <div className="share-row">
                {needsOutcome(item) ? <button disabled={saving} onClick={() => void record(item, "completed")} type="button">Yes, completed</button> : null}
                {needsOutcome(item) ? <button className="secondary" disabled={saving} onClick={() => void record(item, "no_show")} type="button">Client did not attend</button> : null}
                {item.status === "completed" && !item.noteSigned ? <button onClick={() => onWriteNote(item.id)} type="button">Write session note</button> : null}
                {item.noteSigned ? <button className="secondary" onClick={() => onWriteNote(item.id)} type="button">Open client record</button> : null}
                {item.status === "completed" && startOf(item) <= now ? <button className="secondary" disabled={saving} onClick={() => void record(item, "no_show")} type="button">Change to not attended</button> : null}
                {item.status === "no_show" ? <button className="secondary" disabled={saving} onClick={() => void record(item, "completed")} type="button">Change to completed</button> : null}
              </div>
            )}
          </div>
        ))}
        {past.length === 0 ? <div className="empty-state compact"><strong>No past sessions yet.</strong><p>After a session ends, it moves here so you can record it and write your note.</p></div> : null}
      </div>
      {past.length > visiblePast.length ? <div className="share-row"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {past.length} past sessions</button></div> : null}
    </article>
  );
}

function CalendarLink({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const link = `${window.location.origin}${path}`;
  const subscribe = link.replace(/^https?:/, "webcal:");

  return (
    <section className="calendar-link" aria-labelledby="calendar-link-title">
      <h3 id="calendar-link-title">See all sessions in your own calendar</h3>
      <p>Add your private calendar link once. New, moved and cancelled sessions then follow automatically. Client names are never included.</p>
      <div className="share-row">
        <a className="whatsapp-share video" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(subscribe)}`} rel="noopener noreferrer" target="_blank">Google Calendar</a>
        <a className="whatsapp-share plain" href={subscribe}>Apple or Outlook</a>
        <button className="secondary" onClick={() => void navigator.clipboard.writeText(link).then(() => setMessage("Link copied."), () => setMessage("Could not copy the link. Try another browser."))} type="button">Copy link</button>
      </div>
      <small>{message || "Google can take up to a day to show a change, and the link must be added on a computer. Keep the link private."}</small>
    </section>
  );
}
