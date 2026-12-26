"use client";

import { useEffect, useState } from "react";
import { Empty, Status } from "../components/DashboardUI";
import { whenLabel } from "../dashboard-format";

type PlanRow = { id: string; client: string; therapist: string; status: string; updatedAt: string };
type Plan = { id: string; goals: string; treatmentPlan: string; openedAt: string; consentAt: string; signedNotes: number; lastNoteAt: string };

const sentence = (value: string) => value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

/** Read-only view of every client's goals and treatment plan. Session notes are never loaded here. */
export default function TreatmentPlans({ active }: { active: boolean }) {
  const [plans, setPlans] = useState<PlanRow[] | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active) return;
    queueMicrotask(() => {
      void fetch("/api/admin/treatment-plans", { cache: "no-store" })
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          setError("");
          setPlans(body.plans);
        })
        .catch((reason: Error) => setError(reason.message || "Treatment plans could not be loaded."));
    });
  }, [active]);

  async function open(id: string) {
    setSelectedId(id);
    setPlan(null);
    setError("");
    try {
      const response = await fetch(`/api/admin/treatment-plans?id=${encodeURIComponent(id)}`, { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) return setError(body.error ?? "Could not open this plan.");
      setPlan(body.plan);
    } catch { setError("MindEase could not be reached. Check your internet connection and try again."); }
  }

  const query = search.trim().toLowerCase();
  const visible = (plans ?? []).filter((item) => !query || [item.client, item.therapist].some((text) => text.toLowerCase().includes(query)));
  const selected = plans?.find((item) => item.id === selectedId);
  const shown = plan?.id === selectedId ? plan : null;

  return (
    <article className="admin-panel" id="treatment-plans">
      <div className={`client-manager-layout ${selected ? "has-selection" : ""}`}>
        <aside className="client-manager-list" aria-label="Clients with a case">
          <label className="dash-search"><span className="dash-sr">Find a plan</span><input onChange={(event) => setSearch(event.target.value)} placeholder="Client or therapist" type="search" value={search} /></label>
          <div className="client-manager-items">
            {visible.map((item) => (
              <button aria-current={item.id === selectedId} key={item.id} onClick={() => void open(item.id)} type="button">
                <strong>{item.client}</strong><small>{item.therapist}</small><Status tone={item.status === "active" ? "ok" : "neutral"}>{sentence(item.status)}</Status>
              </button>
            ))}
            {!plans && !error ? <p className="account-muted">Loading plans…</p> : null}
            {plans && visible.length === 0 ? <p className="account-muted">{plans.length ? "No plans match." : "No therapist has opened a case yet."}</p> : null}
          </div>
        </aside>
        <div className="client-manager-detail">
          <button className="client-back" onClick={() => setSelectedId("")} type="button">‹ All plans</button>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          {selected ? (
            <section className="plan-view dash-plan" aria-live="polite">
              <div><h2>{selected.client}</h2><p className="account-muted">With {selected.therapist}. Last updated {whenLabel(selected.updatedAt)}.</p></div>
              {shown ? (
                <>
                  <div><h3>Goals</h3><p className="plan-text">{shown.goals || "The therapist has not added goals yet."}</p></div>
                  <div><h3>Treatment plan</h3><p className="plan-text">{shown.treatmentPlan || "The therapist has not added a treatment plan yet."}</p></div>
                  <dl className="account-facts">
                    <div><dt>Case opened</dt><dd>{whenLabel(shown.openedAt)}</dd></div>
                    <div><dt>Client consent recorded</dt><dd>{whenLabel(shown.consentAt, "Not recorded")}</dd></div>
                    <div><dt>Signed session notes</dt><dd>{shown.signedNotes}</dd></div>
                    <div><dt>Last note signed</dt><dd>{whenLabel(shown.lastNoteAt, "None yet")}</dd></div>
                  </dl>
                </>
              ) : error ? null : <p className="account-muted">Loading plan…</p>}
            </section>
          ) : <Empty title="Choose a client">Their goals and treatment plan open here, read only. Session notes and risk records stay with the therapist.</Empty>}
          <p className="account-muted">Each plan you open is recorded in the audit log.</p>
        </div>
      </div>
      {error && !selected ? <p className="admin-error dash-phone-only" role="alert">{error}</p> : null}
    </article>
  );
}
