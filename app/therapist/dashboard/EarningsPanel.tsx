"use client";

import { useState } from "react";
import { Empty, StatStrip } from "../../components/DashboardUI";
import { whenLabel } from "../../dashboard-format";
import { CLINIC_SHARE_PERCENT, feeLabel, feeTotal, splitFee, THERAPIST_SHARE_PERCENT } from "../../fee-split";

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

const shareTotal = (sessions: Earning[], currency: string) => feeTotal(sessions.map((item) => ({ amount: item.therapistShare, currency: item.currency })), currency);

/** The therapist's share of client payments received this month. */
export function shareThisMonth(earnings: Earnings | undefined, currency: string, today: Date) {
  return shareTotal((earnings?.sessions ?? []).filter((item) => {
    const date = new Date(item.receivedAt);
    return item.state === "received" && date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
  }), currency);
}

export default function EarningsPanel({ currency, earnings, sessionFee }: { currency: string; earnings?: Earnings; sessionFee: number }) {
  const [today] = useState(() => new Date());
  const [showAll, setShowAll] = useState(false);
  const sessions = earnings?.sessions ?? [];
  const received = sessions.filter((item) => item.state === "received");
  const awaiting = sessions.filter((item) => item.state === "awaiting");
  const example = splitFee(sessionFee);
  const visible = showAll ? sessions : sessions.slice(0, FIRST_ROWS);

  return (
    <article className="admin-panel dash-stack" id="earnings">
      <p className="account-muted">
        You receive {THERAPIST_SHARE_PERCENT}% of each session fee and MindEase keeps {CLINIC_SHARE_PERCENT}%.
        {sessionFee > 0 ? ` At your current fee of ${feeLabel(sessionFee, currency)}, that is ${feeLabel(example.therapist, currency)} for you and ${feeLabel(example.clinic, currency)} for MindEase.` : ""}
      </p>
      {earnings?.unavailable ? (
        <p className="admin-error" role="alert">Your earnings could not be loaded. Refresh the page to try again.</p>
      ) : (
        <>
          <StatStrip className="money" items={[
            { label: `Received in ${today.toLocaleString("en-GB", { month: "long" })}`, value: shareThisMonth(earnings, currency, today) },
            { label: `All time, ${received.length} paid ${received.length === 1 ? "session" : "sessions"}`, value: shareTotal(received, currency) },
            { label: "Waiting for clients to pay", value: shareTotal(awaiting, currency) },
          ]} label="Your share of session fees" />
          <section className="dash-card">
          <div className="dash-head"><h2>Sessions</h2></div>
          {sessions.length ? (
            <div className="dash-table-wrap"><table className="admin-table client-table">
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
          ) : <Empty title="No session fees yet">Your share appears here once a paid session is booked with you.</Empty>}
          {sessions.length > visible.length ? <div className="dash-actions dash-foot"><button className="secondary" onClick={() => setShowAll(true)} type="button">Show all {sessions.length} sessions</button></div> : null}
          </section>
          <p className="account-muted">Payments count once MindEase records them. These totals show your share of client payments, not transfers to your bank account. Cancelled sessions are not counted.</p>
        </>
      )}
    </article>
  );
}
