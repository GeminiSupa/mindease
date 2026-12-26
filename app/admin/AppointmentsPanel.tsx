"use client";

import { useState } from "react";
import { appointmentProblem, type AppointmentAction } from "../appointment-rules";
import { DateTile, Empty, PopMenu, Row, Segmented, Status, type Tone } from "../components/DashboardUI";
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
  /** Opens the inquiry a request came from, to choose its therapist and time. */
  onOpenInquiry: (appointmentId: string) => void;
};

const CLINIC_ZONE = "Asia/Karachi";
const LENGTHS = [30, 45, 50, 60, 75, 90];
const FIRST = 40;
const FILTERS = [["todo", "Needs action"], ["upcoming", "Upcoming"], ["past", "Past"], ["cancelled", "Cancelled"], ["all", "All"]] as const;
type Filter = (typeof FILTERS)[number][0];

const STATUS: Record<string, { label: string; tone: Tone }> = {
  requested: { label: "Requested", tone: "info" }, payment_pending: { label: "Payment pending", tone: "warn" }, confirmed: { label: "Confirmed", tone: "ok" }, completed: { label: "Completed", tone: "ok" },
  no_show: { label: "Did not attend", tone: "neutral" }, cancelled: { label: "Cancelled", tone: "danger" }, reschedule_requested: { label: "New time requested", tone: "warn" },
};
/** Shown under the fee. Other states need no note. */
const PAYMENT_NOTE: Partial<Record<PaymentStatus, string>> = { paid: "Paid", due: "Not paid", checking: "Payment to check" };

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

/** Sessions the clinic still has to do something about. */
export const needsAction = (item: AdminAppointment, now: number) => matches(item, "todo", now);

export default function AppointmentsPanel({ appointments, saving, token, onUpdate, onPaymentSaved, onOpenClients, onOpenInquiry }: Props) {
  const [now] = useState(() => Date.now());
  const [filter, setFilter] = useState<Filter>("todo");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [payingId, setPayingId] = useState("");
  const [timingId, setTimingId] = useState("");
  const [notingId, setNotingId] = useState("");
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

  function openForm(form: "pay" | "time" | "note", id: string) {
    setPayingId(form === "pay" && payingId !== id ? id : "");
    setTimingId(form === "time" && timingId !== id ? id : "");
    setNotingId(form === "note" && notingId !== id ? id : "");
  }

  function row(item: AdminAppointment) {
    const state = { status: item.status, scheduledAt: item.time, paid: item.paymentStatus === "paid", fromReferral: item.fromReferral };
    const can = (action: AppointmentAction) => !appointmentProblem(action, state, now);
    const note = notes[item.id] ?? item.adminNotes;
    const hasTime = startOf(item) > 0;
    const over = isOver(item, now);
    const recorded = ["completed", "no_show"].includes(item.status);

    const complete = () => { if (window.confirm(`Mark the session with ${item.client} as complete?`)) void update(item, "complete"); };
    const actions: Record<string, { label: string; run: () => void } | null> = {
      inquiry: !item.therapistId && item.status === "requested" ? { label: "Choose therapist", run: () => onOpenInquiry(item.id) } : null,
      time: can("set_time") && item.therapistId ? { label: hasTime ? "Change time" : "Set time", run: () => openForm("time", item.id) } : null,
      confirm: can("confirm_session") ? { label: "Confirm session", run: () => void update(item, "confirm_session") } : null,
      pending: can("mark_payment_pending") ? { label: "Mark payment pending", run: () => void update(item, "mark_payment_pending") } : null,
      pay: item.status !== "cancelled" || item.paymentStatus === "paid" ? { label: item.paymentStatus === "paid" ? "Correct payment" : "Record payment", run: () => openForm("pay", item.id) } : null,
      complete: can("complete") ? { label: item.status === "no_show" ? "Change to completed" : "Mark as complete", run: complete } : null,
      noShow: can("no_show") ? { label: "Client did not attend", run: () => { if (window.confirm(`Record that ${item.client} did not attend?`)) void update(item, "no_show"); } } : null,
    };
    // The one thing to do next is a button. Everything else that is possible stays in the menu.
    const next = item.paymentStatus === "checking" ? "pay"
      : actions.inquiry ? "inquiry"
      : actions.time && !hasTime && !recorded ? "time"
      : over && item.paymentStatus === "due" ? "pay"
      : over && !recorded && actions.complete ? "complete"
      : !over && actions.confirm ? "confirm" : "";
    const rest = Object.entries(actions).filter(([key, action]) => action && key !== next);

    return (
      <Row
        actions={<>
          {next && actions[next] ? <button disabled={saving} onClick={actions[next].run} type="button">{actions[next].label}</button> : null}
          <PopMenu disabled={saving} label={`More for the session with ${item.client}`}>
            {rest.map(([key, action]) => <button key={key} onClick={action?.run} type="button">{action?.label}</button>)}
            <button onClick={() => openForm("note", item.id)} type="button">{note ? "Edit private note" : "Add private note"}</button>
            {can("cancel") ? <button className="danger" onClick={() => { if (window.confirm(`Cancel the appointment for ${item.client}?${item.paymentStatus === "paid" ? " It is already paid, so agree a refund or a new session with the client." : ""} No message is sent to the client.`)) void update(item, "cancel"); }} type="button">Cancel session</button> : null}
          </PopMenu>
        </>}
        below={item.paymentStatus === "checking" || payingId === item.id || timingId === item.id || notingId === item.id ? <>
          {item.paymentStatus === "checking" ? <p className="dash-callout">The client says they paid by JazzCash. Transaction ID: <strong>{item.paymentReference}</strong>. Find it in JazzCash, check the amount, then select Record payment.</p> : null}
          {payingId === item.id ? <RecordPayment
            adminNotes={note}
            onCancel={() => setPayingId("")}
            onSaved={async (message, warning) => { setPayingId(""); await onPaymentSaved(message, warning); }}
            session={{ ...item, scheduledAt: hasTime ? item.time : "", payment: item.paymentStatus }} token={token}
          /> : null}
          {timingId === item.id ? <SetTime item={item} onCancel={() => setTimingId("")} onSave={async (extra) => { if (await update(item, "set_time", extra)) setTimingId(""); }} saving={saving} /> : null}
          {notingId === item.id ? (
            <form className="admin-form-grid single record-payment" onSubmit={(event) => { event.preventDefault(); void update(item, "save_note").then((saved) => { if (saved) setNotingId(""); }); }}>
              <label>Private note<input maxLength={1000} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Only admins see this" value={note} /></label>
              <div className="share-row">
                <button disabled={saving || note === item.adminNotes} type="submit">{saving ? "Saving…" : "Save note"}</button>
                <button className="secondary" onClick={() => { setNotingId(""); setNotes((current) => { const rest = { ...current }; delete rest[item.id]; return rest; }); }} type="button">Cancel</button>
              </div>
            </form>
          ) : null}
        </> : null}
        cols={[
          <>{whenLabel(item.time)}<small>{item.therapistId ? `With ${item.therapist}` : "No therapist yet"}{hasTime ? ` · ${item.durationMinutes} min` : ""}</small></>,
          <>{item.amount}{PAYMENT_NOTE[item.paymentStatus] ? <small>{PAYMENT_NOTE[item.paymentStatus]}{item.paymentStatus === "paid" ? ` ${paidOnLabel(item.paidAt)}` : ""}</small> : null}</>,
        ]}
        key={item.id}
        lead={<DateTile iso={hasTime ? item.time : ""} />}
        status={<>
          <Status tone={STATUS[item.status]?.tone}>{STATUS[item.status]?.label ?? item.status}</Status>
          {over || item.status === "cancelled" ? null : <small>{item.confirmationStatus === "confirmed" ? "Client confirmed" : item.confirmationStatus === "declined" ? "Client declined" : "Client not confirmed"}</small>}
        </>}
        title={item.client}
      >
        <small>{item.contact || item.id.slice(0, 8)}</small>
        {item.adminNotes ? <small className="clip">Note: {item.adminNotes}</small> : null}
        {item.fromReferral && ["confirmed", "payment_pending", "reschedule_requested"].includes(item.status) && !over ? <small>Change its time or video link in Referrals.</small> : null}
      </Row>
    );
  }

  return (
    <article className="admin-panel" id="appointments">
      <div className="dash-head">
        <label className="dash-search"><span className="dash-sr">Find a session</span><input onChange={(event) => setSearch(event.target.value)} placeholder="Name, phone or transaction ID" type="search" value={search} /></label>
        <Segmented
          disabled={Boolean(query)}
          label="Sessions shown"
          onChange={(value) => { setFilter(value); setShowAll(false); }}
          options={FILTERS.map(([value, label]) => ({ value, label: `${label} ${appointments.filter((item) => matches(item, value, now)).length}` }))}
          value={filter}
        />
      </div>
      {visible.length ? <ul className="dash-rows even-actions">{visible.map(row)}</ul> : (
        <Empty title={appointments.length === 0 ? "No appointment requests yet" : query ? "No sessions match your search" : filter === "todo" ? "Nothing needs your action" : "No sessions here"}>
          {appointments.length === 0 ? "New booking requests will appear here." : "Choose another view above to see other sessions."}
        </Empty>
      )}
      <div className="dash-list-foot">
        {found.length > visible.length ? <button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {found.length} sessions</button> : null}
        <p>Missing a session that already took place? <button className="dash-link" onClick={onOpenClients} type="button">Add it to the client&apos;s record</button></p>
      </div>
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
