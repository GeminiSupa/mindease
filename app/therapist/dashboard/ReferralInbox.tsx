"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar, Empty, Status } from "../../components/DashboardUI";
import { formatInZone, JOIN_OPENS_MINUTES_BEFORE } from "../../session-utils";
import { useNow, useOnReturn } from "../../use-now";

type Row = Record<string, unknown>;
const label = (value: unknown) => String(value ?? "").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
const text = (value: unknown, fallback = "") => (value === null || value === undefined || value === "" ? fallback : String(value));

const endOf = (session: Row) => new Date(text(session.scheduled_at)).getTime() + (Number(session.duration_minutes) || 50) * 60000;
const isOver = (session: Row, now: number) => ["completed", "no_show"].includes(text(session.status)) || endOf(session) <= now;

type Links = { onOpenSessions: () => void; onWriteNote: (appointmentId: string) => void };

function SessionCard({ session, now, onOpenSessions, onWriteNote }: { session: Row; now: number } & Links) {
  const startsAt = new Date(text(session.scheduled_at)).getTime();
  if (isOver(session, now)) return <div className="session-box">
    <div className="session-box-head"><span>Last session</span><strong>{formatInZone(text(session.scheduled_at))}</strong><small>{session.status === "no_show" ? "The client did not attend. Message the coordinator to book a new time." : "Write your session note, then update the treatment plan. MindEase books the next session."}</small></div>
    <div className="dash-actions">
      {session.status === "no_show" ? null : <button onClick={() => onWriteNote(text(session.id))} type="button">Write session note</button>}
      <button className="secondary" onClick={onOpenSessions} type="button">{["completed", "no_show"].includes(text(session.status)) ? "See all sessions" : "Record attendance"}</button>
    </div>
  </div>;
  const minutesAway = Math.round((startsAt - now) / 60000);
  const soon = minutesAway <= JOIN_OPENS_MINUTES_BEFORE + 15;
  const clientZone = text(session.client_timezone);
  return <div className={`session-box booked ${soon ? "soon" : ""}`}>
    <div className="session-box-head">
      <span>Online session</span>
      <strong>{formatInZone(text(session.scheduled_at))}</strong>
      <small>{text(session.duration_minutes, "50")} min{clientZone ? ` · Client's time: ${formatInZone(text(session.scheduled_at), clientZone)}` : ""}</small>
    </div>
    <div className="dash-actions">
      <a href={text(session.meeting_url)} rel="noopener noreferrer" target="_blank">Start video session</a>
    </div>
    <small className="session-hint">{session.meeting_provider === "jitsi" ? "Join a few minutes early. You open the private room, so sign in when the video page asks, then admit the client from the lobby." : session.meeting_provider === "google" ? "Join a few minutes early, signed in to Google with the email that received the MindEase calendar invitation. This session is also in your Google Calendar." : "Join a few minutes early and admit the client from the waiting room."} Never share this link; the client has their own secure join page.</small>
  </div>;
}

export default function ReferralInbox({ token, onCount, onOpenSessions, onWriteNote }: { token?: string; /** Told how many referrals wait for an answer. */ onCount: (count: number) => void } & Links) {
  const [data, setData] = useState<{ referrals: Row[]; messages: Row[]; leads: Row[]; sessions: Row[] }>({ referrals: [], messages: [], leads: [], sessions: [] }); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const now = useNow();
  const headers = useMemo(() => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }), [token]);
  const load = useCallback(async () => { const response = await fetch("/api/therapist/referrals", { headers, cache: "no-store" }); const body = await response.json(); if (!response.ok) throw new Error(body.error); setData({ sessions: [], ...body }); onCount(((body.referrals ?? []) as Row[]).filter((item) => item.status === "therapist_review").length); }, [headers, onCount]);
  // Initial server synchronization is intentionally performed after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load().catch((reason) => setError(reason.message)); }, [load]);
  async function act(id: unknown, action: string, note = "") {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/therapist/referrals", { method: "PATCH", headers, body: JSON.stringify({ id, action, note, message: note }) }); const body = await response.json().catch(() => ({}));
      if (!response.ok) return setError(body.error ?? "Could not save your answer. Please try again.");
      await load().catch(() => setError("Saved, but the page could not refresh. Reload it to see the latest details."));
    } catch { setError("MindEase could not be reached. Check your internet connection and try again."); } finally { setBusy(false); }
  }
  useOnReturn(useCallback(() => void load().catch(() => undefined), [load]));

  return <article className="admin-panel dash-stack referral-workspace" id="referrals">
    <p className="account-muted">You see only what you need to decide on fit. Client contact details appear after the client consents.</p>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {data.referrals.map((item) => {
      const lead = data.leads.find((row) => row.id === item.lead_id); const thread = data.messages.filter((row) => row.referral_id === item.id);
      // Sessions arrive oldest first: show the next one, or the latest when none is planned.
      const sessions = data.sessions.filter((row) => row.referral_id === item.id);
      const session = sessions.find((row) => !isOver(row, now)) ?? sessions.at(-1);
      const name = text(item.client_display_name, "New client");
      const toReview = item.status === "therapist_review";
      return <section className="dash-card referral-card" key={String(item.id)}>
        <div className="referral-card-top">
          <Avatar name={name} />
          <div><h2>{name}</h2><p>{text(item.presenting_concern)}</p></div>
          <Status tone={toReview ? "warn" : "neutral"}>{toReview ? "Needs your answer" : label(item.status)}</Status>
        </div>
        <p>{text(item.limited_summary)}</p>
        <dl className="account-facts"><div><dt>Language</dt><dd>{text(item.preferred_language, "—")}</dd></div><div><dt>Format</dt><dd>{text(item.preferred_format, "—")}</dd></div><div><dt>Timing</dt><dd>{text(item.preferred_times, "Flexible")}</dd></div><div><dt>Risk level</dt><dd><span className={`risk-chip risk-${text(item.risk_level)}`}>{label(item.risk_level)}</span></dd></div></dl>
        {session ? <SessionCard now={now} onOpenSessions={onOpenSessions} onWriteNote={onWriteNote} session={session} /> : null}
        {lead ? <div className="consented-contact"><span>Client agreed to share contact details</span><strong>{text(lead.name)}</strong><a href={lead.contact_method === "email" ? `mailto:${text(lead.contact_value)}` : `tel:${text(lead.contact_value)}`}>{text(lead.contact_value)}</a><small>{text(lead.city, "Location not provided")}{lead.timezone ? ` · ${text(lead.timezone)}` : ""}</small></div> : <p className="privacy-hold">🔒 Contact details held until client consent.</p>}
        <details className="dash-help"><summary>Match reason and messages{thread.length ? ` (${thread.length})` : ""}</summary><p>{text(item.match_reason, "Coordinator matched for stated needs and preferences.")}</p>{thread.map((message) => <blockquote key={String(message.id)}><b>{label(message.sender_role)}</b> {text(message.message)}</blockquote>)}</details>
        {toReview
          ? <div className="referral-actions"><button disabled={busy} onClick={() => { const note = prompt("Optional note for coordinator") ?? ""; void act(item.id, "accept", note); }} type="button">Accept fit</button><button className="secondary" disabled={busy} onClick={() => { const note = prompt("Brief reason so the coordinator can rematch safely"); if (note) void act(item.id, "decline", note); }} type="button">Decline / rematch</button></div>
          : <div className="referral-actions"><button className="secondary" disabled={busy} onClick={() => { const note = prompt("Secure message to coordinator"); if (note) void act(item.id, "message", note); }} type="button">Message coordinator</button></div>}
      </section>;
    })}
    {data.referrals.length === 0 ? <Empty title="No referrals waiting">New matching requests appear here without exposing unnecessary client details.</Empty> : null}
  </article>;
}
