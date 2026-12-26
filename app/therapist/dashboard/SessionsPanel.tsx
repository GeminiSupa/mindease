"use client";

import { useState } from "react";
import { DateTile, Empty, PopMenu, Row, Status, type Tone } from "../../components/DashboardUI";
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

const STATUS: Record<string, { label: string; tone: Tone }> = {
  requested: { label: "Requested", tone: "info" }, payment_pending: { label: "Payment pending", tone: "warn" }, confirmed: { label: "Confirmed", tone: "ok" }, completed: { label: "Completed", tone: "ok" },
  no_show: { label: "Client did not attend", tone: "neutral" }, cancelled: { label: "Cancelled", tone: "danger" }, reschedule_requested: { label: "New time requested", tone: "warn" },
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

/** A past session is finished once attendance is recorded and, if the client attended, the note is signed. */
export const needsOutcome = (item: Appointment) => ["confirmed", "payment_pending"].includes(item.status);
export const needsNote = (item: Appointment) => item.status === "completed" && !item.noteSigned;

export function SessionStatus({ status }: { status: string }) {
  return <Status tone={STATUS[status]?.tone}>{STATUS[status]?.label ?? status}</Status>;
}

function googleEventLink(item: Appointment) {
  const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({ action: "TEMPLATE", text: "MindEase session", dates: `${stamp(startOf(item))}/${stamp(endOf(item))}`, details: "Open your MindEase dashboard for the client and video room." });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export default function SessionsPanel({ appointments, calendarPath, onWriteNote, save, saving }: Props) {
  const now = useNow();
  const [showAll, setShowAll] = useState(false);
  const { upcoming, past } = splitSessions(appointments, now);
  const toFinish = past.filter((item) => needsOutcome(item) || needsNote(item));
  const finished = past.filter((item) => !toFinish.includes(item));
  const visiblePast = showAll ? finished : finished.slice(0, FIRST_PAST);
  const record = (item: Appointment, outcome: "completed" | "no_show") =>
    save("/api/therapist/sessions", "PATCH", { id: item.id, outcome }, outcome === "completed" ? "Session marked as completed. Next, write your session note." : "Saved. The session is marked as not attended.");

  return (
    <article className="admin-panel dash-stack" id="appointments">
      {toFinish.length ? (
        <section className="dash-card dash-past">
          <div className="dash-head"><div><h2>To finish</h2><p>Record whether the client attended, then write your note while the session is fresh.</p></div></div>
          <ul className="dash-rows">{toFinish.map((item) => (
            <Row
              actions={needsOutcome(item) ? <>
                <button disabled={saving} onClick={() => void record(item, "completed")} type="button">Yes, completed</button>
                <button className="secondary" disabled={saving} onClick={() => void record(item, "no_show")} type="button">Did not attend</button>
              </> : <>
                <button onClick={() => onWriteNote(item.id)} type="button">Write session note</button>
                <PopMenu label={`Change the session with ${item.client}`}><button disabled={saving} onClick={() => void record(item, "no_show")} type="button">Change to not attended</button></PopMenu>
              </>}
              key={item.id}
              lead={<DateTile iso={item.time} />}
              title={item.client}
            >
              <small>{formatInZone(item.time)}</small>
              <small>{needsOutcome(item) ? "Did this session take place?" : "Session note not written yet"}</small>
            </Row>
          ))}</ul>
        </section>
      ) : null}

      <section className="dash-card">
        <div className="dash-head"><h2>Upcoming</h2></div>
        {upcoming.length ? (
          <ul className="dash-rows even-actions">{upcoming.map((item) => (
            <Row
              actions={<>
                {item.meetingUrl && item.status === "confirmed" ? <a href={item.meetingUrl} rel="noopener noreferrer" target="_blank">Start video</a> : null}
                {startOf(item) <= now && needsOutcome(item) ? <button className="secondary" onClick={() => onWriteNote(item.id)} type="button">Write note</button> : null}
                {startOf(item) > now ? <PopMenu label={`More for the session with ${item.client}`}><a href={googleEventLink(item)} rel="noopener noreferrer" target="_blank">Add to Google Calendar</a></PopMenu> : null}
              </>}
              cols={[
                <>{formatInZone(item.time)}{startOf(item) ? <small>{item.durationMinutes} minutes</small> : null}</>,
                item.clientTimezone && startOf(item) ? <><small>Client&apos;s time</small> {formatInZone(item.time, item.clientTimezone)}</> : null,
              ]}
              key={item.id}
              lead={<DateTile iso={item.time} />}
              status={<SessionStatus status={item.status} />}
              title={item.client}
            >
              <small>{item.concern}</small>
            </Row>
          ))}</ul>
        ) : <Empty title="No upcoming sessions">Sessions MindEase books with you appear here.</Empty>}
      </section>

      <section className="dash-card dash-past">
        <div className="dash-head"><h2>Past</h2></div>
        {visiblePast.length ? (
          <ul className="dash-rows">{visiblePast.map((item) => (
            <Row
              actions={item.status === "cancelled" ? null : <>
                {item.noteSigned ? <button className="secondary" onClick={() => onWriteNote(item.id)} type="button">Open record</button> : null}
                <PopMenu disabled={saving} label={`Change the session with ${item.client}`}>
                  {item.status === "completed" ? <button onClick={() => void record(item, "no_show")} type="button">Change to not attended</button> : null}
                  {item.status === "no_show" ? <button onClick={() => void record(item, "completed")} type="button">Change to completed</button> : null}
                </PopMenu>
              </>}
              key={item.id}
              lead={<DateTile iso={item.time} />}
              status={<SessionStatus status={item.status} />}
              title={item.client}
            >
              <small>{formatInZone(item.time)}{item.status === "completed" ? " · Note signed" : ""}</small>
            </Row>
          ))}</ul>
        ) : <Empty title={toFinish.length ? "Nothing finished yet" : "No past sessions yet"}>Sessions move here once they are recorded and noted.</Empty>}
        {finished.length > visiblePast.length ? <div className="dash-actions dash-foot"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {finished.length} past sessions</button></div> : null}
      </section>

      {calendarPath ? <CalendarLink path={calendarPath} /> : null}
    </article>
  );
}

function CalendarLink({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const link = `${window.location.origin}${path}`;
  const subscribe = link.replace(/^https?:/, "webcal:");

  return (
    <section className="dash-card">
      <details className="dash-help">
        <summary>See all sessions in your own calendar</summary>
        <p className="account-muted">Add your private calendar link once. New, moved and cancelled sessions then follow automatically. Client names are never included.</p>
        <div className="dash-actions dash-foot">
          <a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(subscribe)}`} rel="noopener noreferrer" target="_blank">Google Calendar</a>
          <a className="secondary" href={subscribe}>Apple or Outlook</a>
          <button className="secondary" onClick={() => void navigator.clipboard.writeText(link).then(() => setMessage("Link copied."), () => setMessage("Could not copy the link. Try another browser."))} type="button">Copy link</button>
        </div>
        <p className="account-muted dash-foot" role="status">{message || "Google can take up to a day to show a change, and the link must be added on a computer. Keep the link private."}</p>
      </details>
    </section>
  );
}
