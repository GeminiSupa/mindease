"use client";

import { useState } from "react";
import type { PaymentStatus } from "../payment-details";
import { utcToZonedInput, zonedTimeToUtc } from "../session-utils";

type PaidSession = {
  id: string; scheduledAt: string; status: string; fee: number; currency: string;
  payment: PaymentStatus; paymentReference: string; paymentProvider: string; paidAt: string;
};
type Props = {
  session: PaidSession; zone?: string; token?: string; adminNotes?: string;
  onSaved: (message: string, warning: string) => Promise<void> | void; onCancel: () => void;
};

const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi";

/** "on 15 Dec 2026", the day a payment was received. */
export function paidOnLabel(iso: string, zone?: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `on ${date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: zone })}`;
}

/**
 * Records the payment for a booked session, or corrects one already recorded.
 * When the session has taken place, the same form marks it as completed.
 */
export default function RecordPayment({ session, zone = browserZone(), token, adminNotes = "", onSaved, onCancel }: Props) {
  const correcting = session.payment === "paid";
  const [now] = useState(() => Date.now());
  const today = utcToZonedInput(new Date(now).toISOString(), zone).slice(0, 10);
  const bookedFor = utcToZonedInput(session.scheduledAt, zone);
  const isPast = Boolean(bookedFor) && new Date(session.scheduledAt).getTime() <= now;
  const completed = session.status === "completed";
  const canComplete = !completed && !["no_show", "cancelled"].includes(session.status);

  const [tookPlace, setTookPlace] = useState(completed || (canComplete && isPast));
  const [when, setWhen] = useState(isPast ? bookedFor : "");
  const [amount, setAmount] = useState(session.fee > 0 ? String(session.fee) : "");
  const [method, setMethod] = useState(!correcting || session.paymentProvider === "jazzcash" ? "jazzcash" : "");
  const [reference, setReference] = useState(session.paymentReference);
  const [paidOn, setPaidOn] = useState(correcting ? utcToZonedInput(session.paidAt, zone).slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const sessionAt = tookPlace && when ? zonedTimeToUtc(when, zone) : null;
  const inFuture = Boolean(sessionAt && sessionAt.getTime() > now);
  // Most clients pay on the day, so the session date is the starting point until another one is chosen.
  const paidDate = paidOn || (tookPlace && when && !inFuture ? when.slice(0, 10) : today);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PATCH",
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          id: session.id, action: "record_payment", correction: correcting, amount: Number(amount), paymentMethod: method, paymentReference: reference, paidOn: paidDate, adminNotes,
          sessionDone: tookPlace,
          // Sent only when changed, so seconds in the original time are not lost.
          sessionAt: sessionAt && when !== bookedFor ? sessionAt.toISOString() : undefined,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? "Could not save the payment.");
      await onSaved(`${correcting ? "Payment corrected" : "Payment recorded"}${tookPlace && !completed ? " and session marked as completed" : ""}. No message was sent to the client.`, body.warning ?? "");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the payment.");
      setBusy(false);
    }
  }

  return <form aria-label={correcting ? "Correct payment" : "Record payment"} className="admin-form-grid record-payment" onSubmit={save}>
    <strong className="wide-field">{correcting ? "Correct payment" : "Record payment"}</strong>
    {canComplete ? <label className="wide-field client-session-check"><span><input checked={tookPlace} onChange={(event) => setTookPlace(event.target.checked)} type="checkbox" /> The session has taken place</span></label> : null}
    {tookPlace ? <label>When it took place ({zone})<input max={utcToZonedInput(new Date(now).toISOString(), zone)} onChange={(event) => setWhen(event.target.value)} required type="datetime-local" value={when} /></label> : null}
    <label>Payment date<input max={today} onChange={(event) => setPaidOn(event.target.value)} required type="date" value={paidDate} /></label>
    <label>Amount paid ({session.currency})<input inputMode="decimal" min="0.01" onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 2500" required step="0.01" type="number" value={amount} /></label>
    <label>Paid by<select onChange={(event) => setMethod(event.target.value)} required value={method}>{correcting ? <option value="">Choose</option> : null}<option value="jazzcash">JazzCash</option><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="other">Other</option></select></label>
    <label>{method === "jazzcash" ? "JazzCash transaction ID" : "Receipt or reference (optional)"}<input onChange={(event) => setReference(event.target.value)} placeholder={method === "jazzcash" ? "TID from the JazzCash message" : "Optional"} required={method === "jazzcash"} value={reference} /></label>
    {inFuture ? <p className="admin-error wide-field">That time is in the future. Enter when the session took place.</p> : null}
    {error ? <p className="admin-error wide-field" role="alert">{error}</p> : null}
    <div className="share-row wide-field">
      <button disabled={busy || inFuture} type="submit">{busy ? "Saving…" : correcting ? "Save correction" : tookPlace && !completed ? "Save payment and complete session" : "Save payment"}</button>
      <button className="secondary" disabled={busy} onClick={onCancel} type="button">Cancel</button>
    </div>
  </form>;
}
