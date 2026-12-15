"use client";

import { useState } from "react";
import { whenLabel } from "../../dashboard-format";
import { CLINIC_SHARE_PERCENT, feeLabel, splitFee, THERAPIST_SHARE_PERCENT } from "../../fee-split";

export type EarningState = "received" | "awaiting" | "not_requested" | "cancelled_paid" | "not_due";
export type Earning = {
  id: string;
  client: string;
  scheduledAt: string;
  fee: number;
  therapistShare: number;
  clinicShare: number;
  currency: string;
  state: EarningState;
  receivedAt: string;
};
export type Earnings = { sessions: Earning[]; unavailable: boolean };

const STATE: Record<EarningState, { label: string; tone: string }> = {
  received: { label: "Received", tone: "paid" },
  awaiting: { label: "Awaiting payment", tone: "due" },
  not_requested: { label: "Not requested yet", tone: "pending" },
  cancelled_paid: { label: "Cancelled after payment", tone: "due" },
  not_due: { label: "Not due", tone: "not_due" },
};
const FIRST_ROWS = 20;

/** Cancelled and not-due sessions have no share to show. */
const isCounted = (item: Earning) => item.state !== "cancelled_paid" && item.state !== "not_due";

/** Adds up the therapist's share, keeping each currency separate. */
function shareTotal(sessions: Earning[], currency: string) {
  const totals = new Map<string, number>();
  for (const item of sessions) totals.set(item.currency, (totals.get(item.currency) ?? 0) + Math.round(item.therapistShare * 100));
  if (!totals.size) return feeLabel(0, currency);
  return [...totals].map(([code, cents]) => feeLabel(cents / 100, code)).join(" + ");
}

export default function EarningsPanel({ currency, earnings, sessionFee }: { currency: string; earnings?: Earnings; sessionFee: number }) {
  const [today] = useState(() => new Date());
  const [showAll, setShowAll] = useState(false);
  const sessions = earnings?.sessions ?? [];
  const received = sessions.filter((item) => item.state === "received");
  const awaiting = sessions.filter((item) => item.state === "awaiting");
  const thisMonth = received.filter((item) => {
    const date = new Date(item.receivedAt);
    return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
  });
  const example = splitFee(sessionFee);
  const visible = showAll ? sessions : sessions.slice(0, FIRST_ROWS);

  return (
    <article className="admin-panel wide" id="earnings">
      <div className="admin-panel-head"><div><span>Fee share</span><h2>Your share of session fees</h2></div></div>
      <p className="client-pay-note">
        <strong>You receive {THERAPIST_SHARE_PERCENT}% of each session fee.</strong> MindEase keeps {CLINIC_SHARE_PERCENT}%.
        {sessionFee > 0 ? ` At your current fee of ${feeLabel(sessionFee, currency)}, you receive ${feeLabel(example.therapist, currency)} and MindEase keeps ${feeLabel(example.clinic, currency)}.` : ""}
      </p>
      {earnings?.unavailable ? (
        <p className="admin-error" role="alert">Your earnings could not be loaded. Refresh the page to try again.</p>
      ) : (
        <>
          <section aria-label="Earnings totals" className="admin-kpis earnings-kpis">
            <article><span>This month</span><strong>{shareTotal(thisMonth, currency)}</strong><p>your share of payments received in {today.toLocaleString("en-GB", { month: "long" })}</p></article>
            <article><span>All time</span><strong>{shareTotal(received, currency)}</strong><p>your share of {received.length} paid {received.length === 1 ? "session" : "sessions"}</p></article>
            <article><span>Awaiting payment</span><strong>{shareTotal(awaiting, currency)}</strong><p>your share once clients pay</p></article>
          </section>
          {sessions.length ? (
            <div className="dash-table-wrap"><table className="admin-table client-table earnings-table">
              <thead><tr><th>Session</th><th>Session fee</th><th>MindEase {CLINIC_SHARE_PERCENT}%</th><th>Your {THERAPIST_SHARE_PERCENT}%</th><th>Client payment</th></tr></thead>
              <tbody>{visible.map((item) => (
                <tr key={item.id}>
                  <td data-label="Session">{item.client}<small>{whenLabel(item.scheduledAt)}</small></td>
                  <td data-label="Session fee">{feeLabel(item.fee, item.currency)}</td>
                  <td data-label={`MindEase ${CLINIC_SHARE_PERCENT}%`}>{isCounted(item) ? feeLabel(item.clinicShare, item.currency) : "—"}</td>
                  <td data-label={`Your ${THERAPIST_SHARE_PERCENT}%`}>{isCounted(item) ? <strong>{feeLabel(item.therapistShare, item.currency)}</strong> : "—"}</td>
                  <td data-label="Client payment"><span className={`client-pay client-pay-${STATE[item.state].tone}`}>{STATE[item.state].label}</span>{item.state === "received" ? <small>{whenLabel(item.receivedAt)}</small> : null}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <div className="empty-state compact"><strong>No session fees yet.</strong><p>Your share appears here once a paid session is booked with you.</p></div>}
          {sessions.length > visible.length ? <div className="share-row"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {sessions.length} sessions</button></div> : null}
          <p className="earnings-note">Payments count once MindEase records them. These totals show your share of client payments. They do not show transfers to your bank account. Cancelled sessions are not counted.</p>
        </>
      )}
    </article>
  );
}
