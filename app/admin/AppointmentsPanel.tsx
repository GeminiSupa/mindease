"use client";

import { useState } from "react";
import { appointmentProblem, type AppointmentAction } from "../appointment-rules";
import { whenLabel } from "../dashboard-format";
import type { PaymentStatus } from "../payment-details";
import { formatInZone, utcToZonedInput, zonedTimeToUtc } from "../session-utils";
import RecordPayment, { paidOnLabel } from "./RecordPayment";

export type AdminAppointment = {
  id: string; client: string; contact: string; therapist: string; therapistId: string; time: string; durationMinutes: number;
  status: string; lifecycleStage: string; confirmationStatus: string;
  paymentReference: string; paymentStatus: PaymentStatus; paymentInstructions: string; paymentProvider: string; paidAt: string;
  amount: string; fee: number; currency: string; adminNotes: string; slotId: string; fromReferral: boolean; createdAt: string;
};

/** Saves a change and reloads. Resolves to false when it was refused. */
export type AppointmentUpdate = (id: string, action: AppointmentAction | "save_note", extra?: Record<string, unknown>) => Promise<boolean>;

type Props = {
  appointments: AdminAppointment[]; saving: boolean; token?: string; onUpdate: AppointmentUpdate;
  onPaymentSaved: (message: string, warning: string) => Promise<void>; onOpenClients: () => void;
};

const CLINIC_ZONE = "Asia/Karachi";
const LENGTHS = [30, 45, 50, 60, 75, 90];
const FIRST = 40;
const FILTERS = [["todo", "Needs action"], ["upcoming", "Upcoming"], ["past", "Past"], ["cancelled", "Cancelled"], ["all", "All"]] as const;
type Filter = (typeof FILTERS)[number][0];

const STATUS: Record<string, string> = {
  requested: "Requested", payment_pending: "Payment pending", confirmed: "Confirmed", completed: "Completed",
  no_show: "Did not attend", cancelled: "Cancelled", reschedule_requested: "New time requested",
};
/** Shown next to the fee. Other states need no note. */
const PAYMENT_NOTE: Partial<Record<PaymentStatus, string>> = { paid: "Paid", due: "Not paid", checking: "To check" };

const startOf = (item: AdminAppointment) => new Date(item.time).getTime();
const isOver = (item: AdminAppointment, now: number) => ["completed", "no_show"].includes(item.status) || startOf(item) + item.durationMinutes * 60000 <= now;

function matches(item: AdminAppointment, filter: Filter, now: number) {
  if (filter === "all") return true;
  if (filter === "cancelled") return item.status === "cancelled";
  if (item.status === "cancelled") return false;
  if (filter === "past") return isOver(item, now);
  if (filter === "upcoming") return startOf(item) > 0 && !isOver(item, now);
  if (["requested", "reschedule_requested"].includes(item.status) || item.paymentStatus === "checking") return true;
  if (!(startOf(item) > 0) && !["completed", "no_show"].includes(item.status)) return true;
  // Over, but nobody has recorded what happened, or the client has not paid yet.
  return isOver(item, now) && (!["completed", "no_show"].includes(item.status) || item.paymentStatus === "due");
}

export default function AppointmentsPanel({ appointments, saving, token, onUpdate, onPaymentSaved, onOpenClients }: Props) {
  const [now] = useState(() => Date.now());
  const [filter, setFilter] = useState<Filter>("todo");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [payingId, setPayingId] = useState("");
  const [timingId, setTimingId] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const query = search.trim().toLowerCase();
  // A search looks everywhere, so nobody has to guess which tab a session is in.
  const found = appointments.filter((item) => (query ? [item.client, item.therapist, item.contact, item.paymentReference, item.id].some((text) => text?.toLowerCase().includes(query)) : matches(item, filter, now)));
  if (filter === "upcoming" && !query) found.sort((a, b) => startOf(a) - startOf(b));
  const visible = showAll ? found : found.slice(0, FIRST);

  async function update(item: AdminAppointment, action: AppointmentAction | "save_note", extra: Record<string, unknown> = {}) {
    const saved = await onUpdate(item.id, action, { ...(item.id in notes ? { adminNotes: notes[item.id] } : {}), ...extra });
    if (saved) setNotes((current) => { const next = { ...current }; delete next[item.id]; return next; });
    return saved;
  }

  return (
    <article className="admin-panel wide" id="appointments">
      <div className="admin-panel-head">
        <div><span>Scheduling</span><h2>Appointments</h2></div>
      </div>
      <div className="share-row appointments-hint">
        <span className="account-muted">Session already took place but is not listed here? Open the client and select Record a past session.</span>
        <button className="secondary" onClick={onOpenClients} type="button">Open Clients</button>
      </div>
      <div className="admin-form-grid dash-filters">
        <label>Find a session<input onChange={(event) => setSearch(event.target.value)} placeholder="Name, phone or transaction ID" type="search" value={search} /></label>
        <label>Show<select disabled={Boolean(query)} onChange={(event) => { setFilter(event.target.value as Filter); setShowAll(false); }} value={filter}>
          {FILTERS.map(([id, label]) => <option key={id} value={id}>{label} ({appointments.filter((item) => matches(item, id, now)).length})</option>)}
        </select></label>
      </div>
      <div className="appointment-list">
        {visible.map((item) => {
          const state = { status: item.status, scheduledAt: item.time, paid: item.paymentStatus === "paid", fromReferral: item.fromReferral };
          const can = (action: AppointmentAction) => !appointmentProblem(action, state, now);
          const note = notes[item.id] ?? item.adminNotes;
          return (
            <article className="appointment-card" key={item.id}>
              <header>
                <div><span>{item.client.slice(0, 1).toUpperCase()}</span><div><strong>{item.client}</strong><small>{item.contact || item.id.slice(0, 8)}</small></div></div>
                <em>{STATUS[item.status] ?? item.status}</em>
              </header>
              <div className="appointment-summary">
                <div><span>Therapist</span><strong>{item.therapistId ? item.therapist : "Not assigned"}</strong></div>
                <div><span>Schedule</span><strong>{whenLabel(item.time)}{startOf(item) > 0 ? `, ${item.durationMinutes} min` : ""}</strong></div>
                <div><span>Client confirmation</span><strong>{item.confirmationStatus === "confirmed" ? "Confirmed" : item.confirmationStatus === "declined" ? "Declined" : "Waiting"}</strong></div>
                <div><span>Amount</span><strong>{item.amount}{PAYMENT_NOTE[item.paymentStatus] ? ` · ${PAYMENT_NOTE[item.paymentStatus]}` : ""}{item.paymentStatus === "paid" ? ` ${paidOnLabel(item.paidAt)}` : ""}</strong></div>
              </div>
              {item.paymentStatus === "checking" ? <p className="payment-check">The client says they paid by JazzCash. Transaction ID: <strong>{item.paymentReference}</strong>. Find it in JazzCash, check the amount, then select Record payment.</p> : null}
              <div className="appointment-fields">
                <label>Admin note<input maxLength={1000} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Private internal note" value={note} /></label>
                {note !== item.adminNotes ? <div className="share-row"><button className="secondary" disabled={saving} onClick={() => void update(item, "save_note")} type="button">Save note</button></div> : null}
              </div>
              {payingId === item.id ? <RecordPayment
                adminNotes={note}
                onCancel={() => setPayingId("")}
                onSaved={async (message, warning) => { setPayingId(""); await onPaymentSaved(message, warning); }}
                session={{ ...item, scheduledAt: startOf(item) > 0 ? item.time : "", payment: item.paymentStatus }} token={token}
              /> : null}
              {timingId === item.id ? <SetTime item={item} onCancel={() => setTimingId("")} onSave={async (extra) => { if (await update(item, "set_time", extra)) setTimingId(""); }} saving={saving} /> : null}
              <div className="appointment-actions">
                {can("set_time") && item.therapistId ? <button aria-expanded={timingId === item.id} disabled={saving} onClick={() => { setPayingId(""); setTimingId(timingId === item.id ? "" : item.id); }} type="button">{startOf(item) > 0 ? "Change time" : "Set time"}</button> : null}
                {can("confirm_session") ? <button disabled={saving} onClick={() => void update(item, "confirm_session")} type="button">Confirm session</button> : null}
                {can("mark_payment_pending") ? <button disabled={saving} onClick={() => void update(item, "mark_payment_pending")} type="button">Payment pending</button> : null}
                {item.status !== "cancelled" || item.paymentStatus === "paid" ? <button aria-expanded={payingId === item.id} disabled={saving} onClick={() => { setTimingId(""); setPayingId(payingId === item.id ? "" : item.id); }} type="button">{item.paymentStatus === "paid" ? "Correct payment" : "Record payment"}</button> : null}
                {can("complete") ? <button disabled={saving} onClick={() => { if (window.confirm(`Mark the session with ${item.client} as complete?`)) void update(item, "complete"); }} type="button">{item.status === "no_show" ? "Change to completed" : "Complete"}</button> : null}
                {can("no_show") ? <button disabled={saving} onClick={() => { if (window.confirm(`Record that ${item.client} did not attend?`)) void update(item, "no_show"); }} type="button">Did not attend</button> : null}
                {can("cancel") ? <button className="danger-link" disabled={saving} onClick={() => { if (window.confirm(`Cancel the appointment for ${item.client}?${item.paymentStatus === "paid" ? " It is already paid, so agree a refund or a new session with the client." : ""} No message is sent to the client.`)) void update(item, "cancel"); }} type="button">Cancel session</button> : null}
              </div>
              {!item.therapistId && item.status === "requested" ? <p className="appointment-next">Next: open Inquiries, choose a therapist and a time, then save.</p> : item.fromReferral && ["confirmed", "payment_pending", "reschedule_requested"].includes(item.status) ? <p className="appointment-next">Booked from a referral. To change its time or video link, open Referrals.</p> : null}
            </article>
          );
        })}
        {found.length === 0 ? (
          <div className="empty-state compact">
            <strong>{appointments.length === 0 ? "No appointment requests yet." : query ? "No sessions match your search." : filter === "todo" ? "Nothing needs your action." : "No sessions here."}</strong>
            <p>{appointments.length === 0 ? "New booking requests will appear here." : "Choose another view above to see other sessions."}</p>
          </div>
        ) : null}
      </div>
      {found.length > visible.length ? <div className="share-row"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {found.length} sessions</button></div> : null}
    </article>
  );
}

function SetTime({ item, saving, onSave, onCancel }: { item: AdminAppointment; saving: boolean; onSave: (extra: Record<string, unknown>) => Promise<void>; onCancel: () => void }) {
  const [when, setWhen] = useState(utcToZonedInput(item.time, CLINIC_ZONE));
  const [minutes, setMinutes] = useState(String(item.durationMinutes));
  const at = when ? zonedTimeToUtc(when, CLINIC_ZONE) : null;
  const lengths = [...new Set([...LENGTHS, item.durationMinutes])].sort((a, b) => a - b);

  return (
    <form aria-label="Session time" className="admin-form-grid record-payment" onSubmit={(event) => { event.preventDefault(); if (at) void onSave({ scheduledAt: at.toISOString(), durationMinutes: Number(minutes) }); }}>
      <strong className="wide-field">Session time</strong>
      <label>Date and time (Pakistan time)<input onChange={(event) => setWhen(event.target.value)} required type="datetime-local" value={when} /></label>
      <label>Length<select onChange={(event) => setMinutes(event.target.value)} value={minutes}>{lengths.map((length) => <option key={length} value={length}>{length} minutes</option>)}</select></label>
      {at ? <p className="account-muted wide-field">{formatInZone(at.toISOString(), CLINIC_ZONE)}. No message is sent, so tell the client and the therapist.</p> : null}
      <div className="share-row wide-field">
        <button disabled={saving || !at} type="submit">{saving ? "Saving…" : "Save time"}</button>
        <button className="secondary" disabled={saving} onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  );
}
