"use client";

import { useEffect, useState } from "react";
import { CLINIC_SHARE_PERCENT, feeTotal, THERAPIST_SHARE_PERCENT } from "../fee-split";

type Row = { id: string; therapistId: string; therapist: string; fee: number; therapistShare: number; clinicShare: number; currency: string; state: string; receivedAt: string };
type Share = "fee" | "therapistShare" | "clinicShare";

const total = (rows: Row[], key: Share) => feeTotal(rows.map((row) => ({ amount: row[key], currency: row.currency })));
const monthOf = (iso: string) => { const date = new Date(iso); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; };
const monthName = (month: string) => new Date(`${month}-01T00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** What clients paid, and how each payment divides between MindEase and the therapist. */
export default function ClinicEarnings({ active }: { active: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [month, setMonth] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active) return;
    queueMicrotask(() => {
      void fetch("/api/admin/earnings", { cache: "no-store" })
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          setError("");
          setRows(body.sessions);
        })
        .catch((reason: Error) => setError(reason.message || "Earnings could not be loaded."));
    });
  }, [active]);

  const received = (rows ?? []).filter((row) => row.state === "received");
  const months = [...new Set(received.map((row) => monthOf(row.receivedAt)))].sort().reverse();
  const shown = month === "all" ? received : received.filter((row) => monthOf(row.receivedAt) === month);
  const keyOf = (row: Row) => row.therapistId || row.therapist;
  const therapists = [...new Set(shown.map(keyOf))].map((key) => shown.filter((row) => keyOf(row) === key));

  return (
    <article className="admin-panel wide" id="earnings">
      <div className="admin-panel-head"><div><span>Fee share</span><h2>Session fees received</h2></div></div>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {rows ? (
        <>
          <label className="earnings-month">Month paid<select onChange={(event) => setMonth(event.target.value)} value={month}><option value="all">All time</option>{months.map((item) => <option key={item} value={item}>{monthName(item)}</option>)}</select></label>
          <section aria-label="Totals" className="admin-kpis earnings-kpis">
            <article><span>Clients paid</span><strong>{total(shown, "fee")}</strong><p>{shown.length} {shown.length === 1 ? "session" : "sessions"}</p></article>
            <article><span>Therapists&apos; {THERAPIST_SHARE_PERCENT}%</span><strong>{total(shown, "therapistShare")}</strong><p>to pay to therapists</p></article>
            <article><span>MindEase {CLINIC_SHARE_PERCENT}%</span><strong>{total(shown, "clinicShare")}</strong><p>stays with the clinic</p></article>
          </section>
          {therapists.length ? (
            <div className="dash-table-wrap"><table className="admin-table client-table earnings-table">
              <thead><tr><th>Therapist</th><th>Paid sessions</th><th>Clients paid</th><th>Therapist {THERAPIST_SHARE_PERCENT}%</th><th>MindEase {CLINIC_SHARE_PERCENT}%</th></tr></thead>
              <tbody>{therapists.map((items) => (
                <tr key={keyOf(items[0])}>
                  <td data-label="Therapist">{items[0].therapist}</td>
                  <td data-label="Paid sessions">{items.length}</td>
                  <td data-label="Clients paid">{total(items, "fee")}</td>
                  <td data-label={`Therapist ${THERAPIST_SHARE_PERCENT}%`}><strong>{total(items, "therapistShare")}</strong></td>
                  <td data-label={`MindEase ${CLINIC_SHARE_PERCENT}%`}>{total(items, "clinicShare")}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <div className="empty-state compact"><strong>No payments recorded yet.</strong><p>Use Record payment in Appointments, or under the client in Clients, when a client pays.</p></div>}
          <p className="earnings-note">Only payments you recorded are counted. Transfers you make to therapists are not tracked here.</p>
        </>
      ) : error ? null : <p className="account-muted">Loading earnings…</p>}
    </article>
  );
}
