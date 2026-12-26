"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DateTile, Empty, PopMenu, Row, Status, type Tone } from "../components/DashboardUI";
import { feeLabel } from "../fee-split";
import { PAYMENT_LABEL, type PaymentStatus } from "../payment-details";
import RecordPayment, { paidOnLabel } from "./RecordPayment";
import { formatInZone, isValidTimezone, zonedTimeToUtc } from "../session-utils";

type Session = {
  id: string; therapistId: string; therapist: string; scheduledAt: string; durationMinutes: number; status: string;
  amount: number; currency: string; payment: PaymentStatus; paymentReference: string; paymentProvider: string; paidAt: string; mode: string; hasReferral: boolean;
};
type Therapist = { id: string; name: string; fee: number; currency: string; active: boolean };
type Props = { leadId: string; clientName: string; timezone: string; token?: string; onChanged?: () => void };

const LENGTHS = [30, 45, 50, 60, 75, 90];
const STATUS: Record<string, { label: string; tone: Tone }> = {
  completed: { label: "Completed", tone: "ok" }, no_show: { label: "Did not attend", tone: "neutral" }, cancelled: { label: "Cancelled", tone: "danger" }, confirmed: { label: "Upcoming", tone: "info" },
  payment_pending: { label: "Upcoming", tone: "info" }, requested: { label: "Requested", tone: "info" }, reschedule_requested: { label: "Reschedule asked", tone: "warn" },
};
const emptyForm = { therapistId: "", when: "", duration: "50", outcome: "completed", mode: "online", amount: "", paid: true, paymentMethod: "jazzcash", paymentReference: "", paidOn: "", note: "", continueWithTherapist: true };

/** A client's sessions and payments, and a form to add a session that already took place. */
export default function ClientSessions({ leadId, clientName, timezone, token, onChanged }: Props) {
  const headers = useMemo(() => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }), [token]);
  const zone = isValidTimezone(timezone) ? timezone : "Asia/Karachi";
  const [sessions, setSessions] = useState<Session[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inFuture, setInFuture] = useState(false);
  const [payingId, setPayingId] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/client-sessions?leadId=${encodeURIComponent(leadId)}`, { headers, cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error ?? "Could not load this client's sessions.");
    setSessions(body.sessions ?? []); setTherapists(body.therapists ?? []); setLoaded(true);
  }, [headers, leadId]);
  // Initial server synchronization is intentionally performed after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load().catch((reason) => { setError(reason.message); setLoaded(true); }); }, [load]);

  const therapist = therapists.find((item) => item.id === form.therapistId);
  const at = form.when ? zonedTimeToUtc(form.when, zone) : null;
  const fee = /^\d+$/.test(form.amount) ? Number(form.amount) : null;
  const paid = form.paid && (fee ?? 0) > 0;
  const paidTotal = sessions.filter((item) => item.payment === "paid").reduce((sum, item) => sum + item.amount, 0);
  const due = sessions.filter((item) => item.payment === "due" || item.payment === "checking");

  function pickTherapist(id: string) {
    const chosen = therapists.find((item) => item.id === id);
    setForm((current) => ({ ...current, therapistId: id, amount: current.amount || (chosen ? String(chosen.fee) : "") }));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!at || fee === null) return;
    setBusy(true); setError(""); setNotice("");
    try {
    const response = await fetch("/api/admin/client-sessions", {
      method: "POST", headers,
      body: JSON.stringify({
        leadId, therapistId: form.therapistId, scheduledAt: at.toISOString(), durationMinutes: Number(form.duration), outcome: form.outcome, mode: form.mode,
        amount: fee, paid, paymentMethod: form.paymentMethod, paymentReference: form.paymentReference,
        paidOn: paid && form.paidOn ? new Date(`${form.paidOn}T12:00:00Z`).toISOString() : undefined, note: form.note, continueWithTherapist: form.continueWithTherapist,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) { setError(body.error ?? "Could not save the session."); return; }
    const next = body.linkedToReferral ? ` To book the next session with ${therapist?.name ?? "this therapist"}, open Referrals: ${clientName}'s card is ready to book.` : "";
    setNotice(`Session saved${paid ? " with its payment" : ""}.${next}`);
    if (body.notice) setError(body.notice);
    setForm(emptyForm); setOpen(false); setInFuture(false);
    await load().catch(() => undefined);
    onChanged?.();
    } catch { setError("MindEase could not be reached. Check the list of sessions before you save again."); } finally { setBusy(false); }
  }

  return <section className="account-access">
    <div className="dash-head">
      <p className="account-muted">{sessions.length ? `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}, ${feeLabel(paidTotal)} paid${due.length ? `. ${due.length} ${due.length === 1 ? "payment" : "payments"} to collect or check` : ""}` : loaded ? "No sessions recorded yet" : "Loading sessions…"}</p>
      {open ? null : <button className="secondary" onClick={() => setOpen(true)} type="button">Record a past session</button>}
    </div>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
    {open ? pastSessionForm() : null}
    {sessions.length ? <ul className="dash-rows">
      {sessions.map((item) => <Row
        actions={item.payment === "no_charge" || payingId === item.id ? null
          : item.payment === "paid" ? <PopMenu label="More for this session"><button onClick={() => pay(item.id)} type="button">Correct payment</button></PopMenu>
          : <button className={["completed", "no_show"].includes(item.status) || item.payment === "checking" ? undefined : "secondary"} onClick={() => pay(item.id)} type="button">Record payment</button>}
        below={payingId === item.id ? <RecordPayment
          onCancel={() => setPayingId("")}
          onSaved={async (message, warning) => { setPayingId(""); setNotice(message); setError(warning); await load().catch(() => undefined); onChanged?.(); }}
          session={{ ...item, fee: item.amount }} token={token} zone={zone}
        /> : null}
        key={item.id}
        lead={<DateTile iso={item.scheduledAt} zone={zone} />}
        status={<Status tone={STATUS[item.status]?.tone}>{STATUS[item.status]?.label ?? item.status.replaceAll("_", " ")}</Status>}
        title={formatInZone(item.scheduledAt, zone)}
      >
        <small>{item.therapist} · {item.durationMinutes} min · {item.mode === "in_person" ? "In person" : "Online"}</small>
        <small>{item.amount > 0 ? feeLabel(item.amount, item.currency) : "No fee"} · {PAYMENT_LABEL[item.payment]}{item.payment === "paid" ? ` ${paidOnLabel(item.paidAt, zone)}` : ""}{item.paymentReference ? ` · Ref ${item.paymentReference}` : ""}</small>
      </Row>)}
    </ul> : loaded && !open ? <Empty title="No sessions yet">Book upcoming sessions from Referrals. Use Record a past session for one that already took place.</Empty> : null}
  </section>;

  function pay(id: string) { setPayingId(id); setNotice(""); setError(""); }

  function pastSessionForm() {
    return <form className="admin-form-grid record-payment" onSubmit={save}>
      <p className="account-muted wide-field">For a session that already took place, for example before {clientName} was added here. Book upcoming sessions from Referrals.{sessions.length ? " If the session is already in the list above, use Record payment there instead, so it is not counted twice." : ""}</p>
      <label>Therapist<select onChange={(event) => pickTherapist(event.target.value)} required value={form.therapistId}><option value="">Choose therapist</option>{therapists.map((item) => <option key={item.id} value={item.id}>{item.name}{item.active ? "" : " (inactive)"}</option>)}</select></label>
      <label>Date &amp; time (client&apos;s time, {zone})<input onChange={(event) => { const next = zonedTimeToUtc(event.target.value, zone); setForm({ ...form, when: event.target.value }); setInFuture(Boolean(next && next.getTime() > Date.now())); }} required type="datetime-local" value={form.when} /></label>
      <label>Duration<select onChange={(event) => setForm({ ...form, duration: event.target.value })} value={form.duration}>{LENGTHS.map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
      <label>What happened<select onChange={(event) => setForm({ ...form, outcome: event.target.value })} value={form.outcome}><option value="completed">Session took place</option><option value="no_show">Client did not attend</option></select></label>
      <label>Where<select onChange={(event) => setForm({ ...form, mode: event.target.value })} value={form.mode}><option value="online">Online</option><option value="in_person">In person</option></select></label>
      <label>Session fee ({therapist?.currency ?? "PKR"})<input inputMode="numeric" min="0" onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="e.g. 2500" required step="1" type="number" value={form.amount} /></label>
      <label className="wide-field client-session-check"><span><input checked={form.paid && fee !== 0} disabled={fee === 0} onChange={(event) => setForm({ ...form, paid: event.target.checked })} type="checkbox" /> The client has paid for this session</span></label>
      {paid ? <>
        <label>Paid by<select onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} value={form.paymentMethod}><option value="jazzcash">JazzCash</option><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="other">Other</option></select></label>
        <label>{form.paymentMethod === "jazzcash" ? "JazzCash transaction ID" : "Receipt or reference (optional)"}<input onChange={(event) => setForm({ ...form, paymentReference: event.target.value })} placeholder={form.paymentMethod === "jazzcash" ? "TID from the JazzCash message" : "Optional"} required={form.paymentMethod === "jazzcash"} value={form.paymentReference} /></label>
        <label>Payment date<input onChange={(event) => setForm({ ...form, paidOn: event.target.value })} type="date" value={form.paidOn} /><small className="account-muted">Leave empty to use the session date.</small></label>
      </> : null}
      <label className="wide-field">Private note (optional)<input onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Never shown to the client" value={form.note} /></label>
      <label className="wide-field client-session-check"><span><input checked={form.continueWithTherapist} onChange={(event) => setForm({ ...form, continueWithTherapist: event.target.checked })} type="checkbox" /> {clientName} wants to continue with {therapist?.name ?? "this therapist"}: get the next session ready to book in Referrals</span><small className="account-muted">Uses their existing referral with this therapist, or creates one that is ready to book.</small></label>
      {inFuture ? <p className="admin-error wide-field">That time is in the future. Book upcoming sessions from Referrals instead.</p> : null}
      <div className="share-row wide-field">
        <button disabled={busy || !at || inFuture || fee === null || !form.therapistId} type="submit">{busy ? "Saving…" : "Save past session"}</button>
        <button className="secondary" onClick={() => { setOpen(false); setForm(emptyForm); }} type="button">Cancel</button>
      </div>
    </form>;
  }
}
