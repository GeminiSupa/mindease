"use client";

import { useMemo, useState } from "react";
import { Empty, Segmented, Status } from "../components/DashboardUI";
import { guessFromPhone, SESSION_TIMEZONES } from "../session-utils";
import AccountAccess from "./AccountAccess";
import ClientSessions from "./ClientSessions";

export type ClientLead = {
  id: string; name: string; contactMethod: string; contactValue: string; city: string; countryCode: string;
  timezone: string; notes: string; leadStatus: string; createdAt: string; hasPortal?: boolean;
};

type Props = { token?: string; leads: ClientLead[]; selectedId: string; onSelect: (id: string) => void; onSaved: () => Promise<void> | void };
type Draft = { name: string; contactMethod: string; contactValue: string; city: string; countryCode: string; timezone: string; notes: string };

const draftFrom = (lead: ClientLead): Draft => ({
  name: lead.name, contactMethod: lead.contactMethod === "email" ? "email" : "whatsapp", contactValue: lead.contactValue,
  city: lead.city, countryCode: lead.countryCode, timezone: lead.timezone, notes: lead.notes,
});

export default function ClientManager({ token, leads, selectedId, onSelect, onSaved }: Props) {
  const [search, setSearch] = useState("");
  const [portalFilter, setPortalFilter] = useState<"all" | "portal" | "none">("all");
  const selected = leads.find((lead) => lead.id === selectedId);
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (portalFilter === "portal" && !lead.hasPortal) return false;
      if (portalFilter === "none" && lead.hasPortal) return false;
      return !query || [lead.name, lead.contactValue, lead.city].some((item) => item?.toLowerCase().includes(query));
    });
  }, [leads, portalFilter, search]);

  return (
    <article className="admin-panel" id="clients">
      <div className={`client-manager-layout ${selected ? "has-selection" : ""}`}>
        <aside className="client-manager-list" aria-label="Clients">
          <label className="dash-search"><span className="dash-sr">Find a client</span><input onChange={(event) => setSearch(event.target.value)} placeholder="Name, phone, email or city" type="search" value={search} /></label>
          <Segmented label="Portal filter" onChange={setPortalFilter} options={[{ value: "all", label: "All" }, { value: "portal", label: "Has portal" }, { value: "none", label: "No portal" }]} value={portalFilter} />
          <div className="client-manager-items">
            {visible.slice(0, 200).map((lead) => <button aria-current={lead.id === selectedId} key={lead.id} onClick={() => { onSelect(lead.id); window.scrollTo({ top: 0 }); }} type="button">
              <strong>{lead.name || "Unnamed client"}</strong><small>{lead.contactValue || "No contact"}</small>
              {lead.hasPortal ? <Status tone="ok">Portal</Status> : null}
            </button>)}
            {visible.length === 0 ? <p className="account-muted">{leads.length ? "No clients match." : "No clients yet."}</p> : null}
          </div>
        </aside>
        <div className="client-manager-detail">
          <button className="client-back" onClick={() => onSelect("")} type="button">‹ All clients</button>
          {selected ? <ClientEditor key={selected.id} lead={selected} onSaved={onSaved} token={token} />
            : <Empty title="Choose a client">Their sessions, payments, contact details and portal sign-in open here. New clients come from the website, or from Referrals when you add one yourself.</Empty>}
        </div>
      </div>
    </article>
  );
}

type Page = "sessions" | "details" | "portal";
const PAGES: Array<[Page, string]> = [["sessions", "Sessions and payments"], ["details", "Details"], ["portal", "Portal access"]];

function ClientEditor({ lead, token, onSaved }: { lead: ClientLead; token?: string; onSaved: Props["onSaved"] }) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(lead));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState<Page>("sessions");
  const changed = JSON.stringify(draft) !== JSON.stringify(draftFrom(lead));

  function update(field: keyof Draft, next: string) {
    setDraft((current) => {
      const result = { ...current, [field]: next };
      if (field === "contactValue" && current.contactMethod !== "email" && !current.timezone) {
        const guess = guessFromPhone(next);
        if (guess) { result.timezone = guess.timezone; result.countryCode = result.countryCode || guess.countryCode; }
      }
      return result;
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/leads", { method: "PATCH", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ id: lead.id, action: "edit_details", ...draft }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save client details.");
      setNotice("Client details saved. Upcoming sessions now use the new details.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save client details.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="dash-person"><h2>{lead.name || "Unnamed client"}</h2><p className="account-muted">{lead.contactValue || "No contact"} · added {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"} · {lead.leadStatus.replaceAll("_", " ")}</p></div>
    <div aria-label="Client record" className="clinical-tabs" role="group">
      {PAGES.map(([id, label]) => <button aria-pressed={page === id} key={id} onClick={() => setPage(id)} type="button">{label}{id === "details" && changed ? <b> · unsaved</b> : null}</button>)}
    </div>
    {/* Every page stays in place while hidden, so typed text is kept. */}
    <div className="clinical-page" hidden={page !== "sessions"}><ClientSessions clientName={lead.name || "The client"} leadId={lead.id} onChanged={() => void onSaved()} timezone={lead.timezone} token={token} /></div>
    <div className="clinical-page" hidden={page !== "details"}>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
      <form className="admin-form-grid" onSubmit={save}>
        <label>Client name or reference code<input onChange={(event) => update("name", event.target.value)} required value={draft.name} /></label>
        <label>Contact by<select onChange={(event) => update("contactMethod", event.target.value)} value={draft.contactMethod}><option value="whatsapp">WhatsApp / phone</option><option value="email">Email</option></select></label>
        <label>{draft.contactMethod === "email" ? "Email address" : "Phone (international format)"}<input inputMode={draft.contactMethod === "email" ? "email" : "tel"} onChange={(event) => update("contactValue", event.target.value)} placeholder={draft.contactMethod === "email" ? "name@example.com" : "+92 300 1234567"} required value={draft.contactValue} /></label>
        <label>Client timezone<select onChange={(event) => update("timezone", event.target.value)} value={draft.timezone}><option value="">Not sure</option>{SESSION_TIMEZONES.map((zone) => <option key={zone.value} value={zone.value}>{zone.label}</option>)}{draft.timezone && !SESSION_TIMEZONES.some((zone) => zone.value === draft.timezone) ? <option value={draft.timezone}>{draft.timezone}</option> : null}</select></label>
        <label>City<input onChange={(event) => update("city", event.target.value)} value={draft.city} /></label>
        <label>Country code<input maxLength={2} onChange={(event) => update("countryCode", event.target.value.toUpperCase())} placeholder="PK" value={draft.countryCode} /></label>
        <label className="wide-field">Private coordinator notes<textarea onChange={(event) => update("notes", event.target.value)} placeholder="Never shown to therapists or the client" value={draft.notes} /></label>
        <button disabled={busy || !changed} type="submit">{busy ? "Saving…" : changed ? "Save client details" : "No changes"}</button>
      </form>
    </div>
    <div className="clinical-page" hidden={page !== "portal"}><AccountAccess id={lead.id} kind="client" name={lead.name || "this client"} onChanged={() => void onSaved()} suggestedEmail={lead.contactMethod === "email" ? lead.contactValue : ""} token={token} /></div>
  </>;
}
