"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Empty, FoldRow, PopMenu, Segmented, Status, type Tone } from "../components/DashboardUI";
import { feeLabel } from "../fee-split";
import { JAZZCASH } from "../payment-details";
import { formatInZone, guessFromPhone, SESSION_TIMEZONES, timezoneForCountry, utcToZonedInput, whatsappLink, zonedTimeToUtc } from "../session-utils";

/** `onCount` receives how many referrals wait for the coordinator. */
type Props = { token?: string; initialLeadId?: string; onCount?: (count: number) => void };
type Row = Record<string, unknown>;
type GoogleStatus = { configured: boolean; connected: boolean; email: string; connectedAt: string };
type ConsoleData = { referrals: Row[]; therapists: Row[]; leads: Row[]; messages: Row[]; sessions: Row[]; slots: Row[]; google?: GoogleStatus };
type CallFn = (method: "POST" | "PATCH", payload: Row, success: string) => Promise<boolean>;

const label = (value: unknown) => String(value ?? "").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
const text = (value: unknown, fallback = "") => (value === null || value === undefined || value === "" ? fallback : String(value));
const LENGTHS = [30, 45, 50, 60, 75, 90];
const emptyClient = { name: "", contactMethod: "whatsapp", contactValue: "", city: "", timezone: "", notes: "" };
const PROVIDER_LABELS: Record<string, string> = { jitsi: "MindEase private room", google: "Google Meet", custom: "External video link" };
const GOOGLE_RESULTS: Record<string, [kind: "notice" | "error", message: string]> = {
  connected: ["notice", "Google account connected. Choose “Google Meet (automatic)” when you book a session."],
  cancelled: ["error", "Google sign-in was cancelled. Nothing was connected."],
  not_configured: ["error", "Google Calendar is not set up on the server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, then try again."],
  signin: ["error", "Your admin sign-in had ended. Sign in again, then connect Google."],
};

const OFFLINE = "MindEase could not be reached. Check your internet connection and try again.";
const NOT_REFRESHED = "Your change was saved, but the page could not refresh. Reload it to see the latest details.";

function copy(value: string, onDone: (message: string) => void) {
  void navigator.clipboard.writeText(value).then(() => onDone("Copied to clipboard."), () => onDone("Copy failed. Select the text and copy it manually."));
}

export default function ReferralConsole({ token, initialLeadId = "", onCount }: Props) {
  const [data, setData] = useState<ConsoleData>({ referrals: [], therapists: [], leads: [], messages: [], sessions: [], slots: [] });
  const [form, setForm] = useState({ leadId: initialLeadId, therapistId: "", presentingConcern: "", limitedSummary: "", urgency: "routine", riskLevel: "not_assessed", preferredLanguage: "Urdu / English", preferredFormat: "Online", preferredTimes: "", budgetRange: "", matchReason: "", coordinatorNote: "" });
  const [client, setClient] = useState(emptyClient);
  const [adding, setAdding] = useState<"" | "client" | "referral">("");
  const [openId, setOpenId] = useState("");
  const [shown, setShown] = useState<"open" | "closed">("open");
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(""); const [error, setError] = useState("");
  const headers = useMemo(() => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }), [token]);
  const [origin, setOrigin] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/referrals", { headers, cache: "no-store" }); const body = await response.json();
    if (!response.ok) throw new Error(body.error);
    setData({ sessions: [], slots: [], ...body });
  }, [headers]);
  // Initial server synchronization is intentionally performed after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setOrigin(window.location.origin); void load().catch((reason) => setError(reason.message)); }, [load]);
  // The result of the Google consent screen arrives in the address; show it once, then tidy the address.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("google");
    if (!result) return;
    const [kind, message] = GOOGLE_RESULTS[result] ?? ["error", params.get("detail") || "Google could not be connected. Try again."];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (kind === "notice") setNotice(message); else setError(message);
    window.history.replaceState(null, "", `${window.location.pathname}#referrals`);
  }, []);

  async function disconnectGoogle() {
    if (!confirm("Disconnect the clinic Google account? Sessions already booked keep their Meet links, but new and moved sessions will no longer update Google Calendar.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/google", { method: "DELETE", headers }); const body = await response.json().catch(() => ({}));
      if (!response.ok) { setError(body.error ?? "Could not disconnect Google."); return; }
      setNotice("Google account disconnected."); await load().catch(() => setError(NOT_REFRESHED));
    } catch { setError(OFFLINE); } finally { setBusy(false); }
  }

  const approvedTherapists = data.therapists.filter((item) => item.is_active && item.approval_status === "approved");
  const chosenLead = data.leads.find((item) => item.id === form.leadId);
  const chosenTherapist = data.therapists.find((item) => item.id === form.therapistId);
  const suggestions = [...approvedTherapists].sort((a, b) => {
    const term = form.presentingConcern.toLowerCase();
    return Number(text(b.specialization).toLowerCase().includes(term)) - Number(text(a.specialization).toLowerCase().includes(term));
  }).slice(0, 3);

  const call: CallFn = useCallback(async (method, payload, success) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/referrals", { method, headers, body: JSON.stringify(payload) }); const body = await response.json().catch(() => ({}));
      if (!response.ok) { setError(body.error ?? "Could not save referral."); return false; }
      setNotice(success); if (body.warning) setError(body.warning);
      await load().catch(() => setError(NOT_REFRESHED));
      return true;
    } catch { setError(OFFLINE); return false; } finally { setBusy(false); }
  }, [headers, load]);

  function pickTherapist(id: string) {
    setForm((current) => ({ ...current, therapistId: id, matchReason: current.matchReason || `Matched for ${current.presentingConcern || "the stated concern"}, language, online format and availability.` }));
  }

  async function addClient(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/leads", { method: "POST", headers, body: JSON.stringify(client) }); const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(body.error ?? "Could not add client.");
        // Already on file, so carry on with that client.
        if (body.leadId) { setForm((current) => ({ ...current, leadId: String(body.leadId) })); setAdding("referral"); }
        return;
      }
      await load().catch(() => setError(NOT_REFRESHED));
      setForm((current) => ({ ...current, leadId: String(body.lead.id), preferredFormat: "Online" }));
      setClient(emptyClient); setAdding("referral");
      setNotice(`${text(body.lead.name, "Client")} added and selected. Complete the referral below.`);
    } catch { setError(OFFLINE); } finally { setBusy(false); }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!(await call("POST", form, "Referral sent for private therapist review."))) return;
    setForm((current) => ({ ...current, leadId: "", therapistId: "", presentingConcern: "", limitedSummary: "", matchReason: "", preferredTimes: "", budgetRange: "" }));
    setAdding("");
  }

  function onClientPhone(value: string) {
    const guess = guessFromPhone(value);
    setClient((current) => ({ ...current, contactValue: value, timezone: current.timezone || guess?.timezone || "" }));
  }

  const sessionOf = (id: unknown) => data.sessions.find((row) => row.referral_id === id && !["cancelled", "completed", "no_show"].includes(String(row.status)));
  const open = data.referrals.filter((item) => item.status !== "closed");
  const closed = data.referrals.filter((item) => item.status === "closed");
  const waiting = open.filter((item) => WAITS_FOR_US.includes(String(item.status)) || (item.status === "booked" && !sessionOf(item.id))).length;
  useEffect(() => { onCount?.(waiting); }, [onCount, waiting]);

  return <article className="admin-panel dash-stack" id="referrals">
    {error ? <p className="admin-error" role="alert">{error}</p> : null}{notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

    {/* Both forms stay in place while hidden, so typed text is kept. */}
    <section className="dash-card" hidden={adding !== "client"}>
      <div className="dash-head"><div><h2>Add a client</h2><p>For someone who contacted you by phone, WhatsApp, email or a personal referral.</p></div><button className="secondary" onClick={() => setAdding("")} type="button">Close</button></div>
      <form className="referral-form" onSubmit={addClient}>
        <label>Client name or reference code<input required value={client.name} onChange={(event) => setClient({ ...client, name: event.target.value })} placeholder="e.g. AB1" autoComplete="off" /></label>
        <label>Contact by<select value={client.contactMethod} onChange={(event) => setClient({ ...client, contactMethod: event.target.value })}><option value="whatsapp">WhatsApp / phone</option><option value="email">Email</option></select></label>
        <label>{client.contactMethod === "email" ? "Email address" : "Phone (international format)"}<input required inputMode={client.contactMethod === "email" ? "email" : "tel"} value={client.contactValue} onChange={(event) => client.contactMethod === "email" ? setClient({ ...client, contactValue: event.target.value }) : onClientPhone(event.target.value)} placeholder={client.contactMethod === "email" ? "name@example.com" : "+81 90 1234 5678"} autoComplete="off" /></label>
        <label>Client timezone<select value={client.timezone} onChange={(event) => setClient({ ...client, timezone: event.target.value })}><option value="">Detect from phone / not sure</option>{SESSION_TIMEZONES.map((zone) => <option key={zone.value} value={zone.value}>{zone.label}</option>)}</select></label>
        <label>City / country<input value={client.city} onChange={(event) => setClient({ ...client, city: event.target.value })} placeholder="Optional" /></label>
        <label>Private coordinator notes<input value={client.notes} onChange={(event) => setClient({ ...client, notes: event.target.value })} placeholder="Never shown to the therapist" /></label>
        <button disabled={busy} type="submit">{busy ? "Saving…" : "Save client and continue"}</button>
        <small className="form-context">Contact details stay hidden from the therapist until the client approves the match.</small>
      </form>
    </section>
    <section className="dash-card" hidden={adding !== "referral"}>
      <div className="dash-head"><div><h2>New referral</h2><p>Share only what the therapist needs to decide. Self-test answers and full clinical notes are never included.</p></div><button className="secondary" onClick={() => setAdding("")} type="button">Close</button></div>
      <form className="referral-form" onSubmit={create}>
      <label>Client<select required value={form.leadId} onChange={(event) => setForm({ ...form, leadId: event.target.value })}><option value="">Choose client</option>{data.leads.map((item) => <option key={String(item.id)} value={String(item.id)}>{text(item.name, text(item.contact_value))} · {label(item.lead_status)}</option>)}</select></label>
      <label>Presenting concern<input required value={form.presentingConcern} onChange={(event) => setForm({ ...form, presentingConcern: event.target.value })} placeholder="e.g. anxiety, grief, relationship support" /></label>
      <label>Urgency<select value={form.urgency} onChange={(event) => setForm({ ...form, urgency: event.target.value })}><option value="routine">Routine</option><option value="priority">Priority</option><option value="urgent">Urgent</option></select></label>
      <label>Safety triage<select value={form.riskLevel} onChange={(event) => setForm({ ...form, riskLevel: event.target.value })}><option value="not_assessed">Not assessed</option><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High: escalate, do not refer</option><option value="imminent">Imminent: emergency protocol</option></select></label>
      <label className="wide-field">Limited referral summary<textarea required value={form.limitedSummary} onChange={(event) => setForm({ ...form, limitedSummary: event.target.value })} placeholder="Brief context, goals, preferences and relevant access needs. Avoid unnecessary sensitive detail." /></label>
      <label>Language<input value={form.preferredLanguage} onChange={(event) => setForm({ ...form, preferredLanguage: event.target.value })} /></label><label>Format<select value={form.preferredFormat} onChange={(event) => setForm({ ...form, preferredFormat: event.target.value })}><option>Online</option><option>In-person</option><option>Either</option></select></label>
      <label>Preferred times<input value={form.preferredTimes} onChange={(event) => setForm({ ...form, preferredTimes: event.target.value })} placeholder={chosenLead?.timezone ? `Client time: ${text(chosenLead.timezone)}` : "Evenings, weekends…"} /></label><label>Budget range<input value={form.budgetRange} onChange={(event) => setForm({ ...form, budgetRange: event.target.value })} placeholder="PKR range" /></label>
      <div className="match-suggestions wide-field"><span>Suggested matches</span><div>{suggestions.map((item) => <button className={form.therapistId === item.id ? "selected" : ""} key={String(item.id)} onClick={() => pickTherapist(String(item.id))} type="button"><strong>{text(item.full_name)}</strong><small>{text(item.specialization, text(item.title, "General support"))}</small><em>{text(item.availability_status, "Check availability")}</em></button>)}</div></div>
      <label className="wide-field">Or choose any approved therapist<select value={form.therapistId} onChange={(event) => pickTherapist(event.target.value)}><option value="">Select therapist</option>{approvedTherapists.map((item) => <option key={String(item.id)} value={String(item.id)}>{text(item.full_name)}{item.specialization ? ` · ${text(item.specialization)}` : ""}</option>)}</select></label>
      <label className="wide-field">Why this match?<input required value={form.matchReason} onChange={(event) => setForm({ ...form, matchReason: event.target.value })} placeholder="Clinical fit, language, format and availability" /></label>
      <button disabled={busy || !form.therapistId || ["high", "imminent"].includes(form.riskLevel)} type="submit">{busy ? "Sending…" : chosenTherapist ? `Send limited referral to ${text(chosenTherapist.full_name)}` : "Send limited referral"}</button>
      {chosenLead ? <small className="form-context">Selected: {text(chosenLead.name, text(chosenLead.contact_value))}. Contact details remain hidden from the therapist until consent.</small> : null}
    </form>
    </section>

    <section className="dash-card" aria-label="Referral pipeline">
      <div className="dash-head">
        <Segmented label="Referrals shown" onChange={setShown} options={[{ value: "open", label: `Open ${open.length}` }, { value: "closed", label: `Closed ${closed.length}` }]} value={shown} />
        <div className="dash-tools">
          <button className="secondary" onClick={() => setAdding(adding === "client" ? "" : "client")} type="button">Add client</button>
          <button onClick={() => setAdding(adding === "referral" ? "" : "referral")} type="button">New referral</button>
        </div>
      </div>
      {(shown === "open" ? open : closed).length ? <ul className="dash-rows">{(shown === "open" ? open : closed).map((item) => {
      const therapist = data.therapists.find((row) => row.id === item.therapist_id); const lead = data.leads.find((row) => row.id === item.lead_id); const thread = data.messages.filter((row) => row.referral_id === item.id);
      const session = sessionOf(item.id);
      const lastSession = data.sessions.find((row) => row.referral_id === item.id);
      const clientName = text(item.client_display_name, text(lead?.name, "Client"));
      const consentUrl = `${origin}/referral/consent/${text(item.client_consent_token)}`;
      const phone = lead && lead.contact_method !== "email" ? text(lead.contact_value) : "";
      const consentMessage = `Hello ${clientName}, this is the MindEase care coordinator. We have matched you with ${text(therapist?.full_name, "a MindEase therapist")}. Please review the match and give your consent on this private page (valid for 7 days):\n${consentUrl}\n\nNothing is shared with the therapist until you approve.`;
      const id = String(item.id);
      const status = String(item.status);
      const [state, tone] = status === "booked" && !session ? ["Book next session", "warn" as Tone] : STATES[status] ?? [label(status), "neutral" as Tone];
      return <FoldRow
        cols={[nextStep(status, Boolean(session), text(lastSession?.status), text(therapist?.full_name, "The therapist"))]}
        key={id}
        onToggle={() => setOpenId(openId === id ? "" : id)}
        open={openId === id}
        status={<><Status tone={tone}>{state}</Status>{["high", "imminent"].includes(text(item.risk_level)) ? <Status tone="danger">{label(item.risk_level)} risk</Status> : item.urgency !== "routine" ? <small>{label(item.urgency)}</small> : null}</>}
        title={clientName}
        below={<>
          {status === "awaiting_client_consent" ? <div className="consent-link"><span>Client consent link</span><code>{consentUrl}</code><div className="share-row">
            {phone ? <a className="whatsapp-share" href={whatsappLink(phone, consentMessage)} rel="noopener noreferrer" target="_blank">Send on WhatsApp</a> : null}
            {lead?.contact_method === "email" ? <a className="whatsapp-share email" href={`mailto:${text(lead.contact_value)}?subject=${encodeURIComponent("Your MindEase therapist match")}&body=${encodeURIComponent(consentMessage)}`}>Send by email</a> : null}
            <button className="secondary" onClick={() => copy(consentUrl, setNotice)} type="button">Copy link</button>
            <button className="secondary" onClick={() => copy(consentMessage, setNotice)} type="button">Copy message</button>
          </div></div> : null}
          {["client_consented", "ready_to_book", "booked"].includes(status) ? <SessionPanel busy={busy} call={call} clientName={clientName} googleConnected={Boolean(data.google?.connected)} lead={lead} origin={origin} referralId={id} session={session} setNotice={setNotice} slots={data.slots.filter((row) => row.therapist_id === item.therapist_id)} therapist={therapist} /> : null}
          <dl className="account-facts">
            <div><dt>Therapist</dt><dd>{text(therapist?.full_name, "Not assigned")}</dd></div>
            <div><dt>Safety triage</dt><dd>{label(item.risk_level)}</dd></div>
            <div><dt>Urgency</dt><dd>{label(item.urgency)}</dd></div>
            <div><dt>Language and format</dt><dd>{text(item.preferred_language, "—")} · {text(item.preferred_format, "—")}</dd></div>
            {lead ? <div><dt>Client contact (hidden from therapist)</dt><dd>{text(lead.contact_value)}{lead.timezone ? ` · ${text(lead.timezone)}` : ""}</dd></div> : null}
            <div><dt>Why this match</dt><dd>{text(item.match_reason, "—")}</dd></div>
          </dl>
          <p className="plan-text">{text(item.limited_summary)}</p>
          {item.therapist_response_note ? <p className="plan-text"><strong>Therapist note:</strong> {text(item.therapist_response_note)}</p> : null}
          {thread.length ? <div>{thread.map((message) => <blockquote key={String(message.id)}><b>{label(message.sender_role)}</b> {text(message.message)}</blockquote>)}</div> : null}
          <ReferralActions busy={busy} call={call} clientName={clientName} currentId={text(item.therapist_id)} referralId={id} status={status} therapists={approvedTherapists} />
        </>}
      ><small className="clip">{text(item.presenting_concern)}</small><small>{text(therapist?.full_name, "No therapist yet")}</small></FoldRow>;
      })}</ul> : <Empty title={shown === "open" ? "No open referrals" : "No closed referrals"}>{shown === "open" ? "Add a client or choose one you have, then select New referral." : undefined}</Empty>}
    </section>

    <section className="dash-card">
      <GoogleCard busy={busy} google={data.google} onDisconnect={() => void disconnectGoogle()} />
      <details className="dash-help"><summary>How a referral works</summary><ol className="referral-steps"><li>Add client</li><li>Refer</li><li>Therapist accepts</li><li>Client consents</li><li>Schedule session</li><li>Share join link</li></ol></details>
    </section>
  </article>;
}

/** States where the next step is the coordinator's. */
const WAITS_FOR_US = ["therapist_accepted", "client_consented", "ready_to_book", "therapist_declined", "client_declined"];
const STATES: Record<string, [label: string, tone: Tone]> = {
  therapist_review: ["With therapist", "info"], therapist_accepted: ["Therapist accepted", "warn"], awaiting_client_consent: ["Waiting for consent", "info"], client_consented: ["Ready to book", "warn"], ready_to_book: ["Ready to book", "warn"],
  booked: ["Booked", "ok"], therapist_declined: ["Therapist declined", "danger"], client_declined: ["Client declined", "danger"], closed: ["Closed", "neutral"],
};

/** What happens next, in one sentence. Empty when the referral is closed. */
function nextStep(status: string, hasSession: boolean, lastStatus: string, therapistName: string) {
  const steps: Record<string, string> = {
    therapist_review: `Waiting for ${therapistName} to accept it.`,
    therapist_accepted: "Therapist accepted. Send the consent link to the client.",
    awaiting_client_consent: "Send the consent link to the client on WhatsApp or email.",
    client_consented: "Client approved. Schedule the online session.",
    ready_to_book: "Ready to book. Schedule the online session.",
    booked: hasSession ? "Session booked. Share the join link with the client. The therapist sees it in their inbox." : lastStatus === "completed" ? "Session completed. Book the next session." : lastStatus === "no_show" ? "The client did not attend. Contact them, then book a new time." : "Add the session time.",
    therapist_declined: "Therapist declined. Reassign to another therapist.",
    client_declined: "Client declined this match. Offer another therapist.",
  };
  return steps[status] ?? "";
}

function ReferralActions({ busy, call, clientName, currentId, referralId, status, therapists }: { busy: boolean; call: CallFn; clientName: string; currentId: string; referralId: string; status: string; therapists: Row[] }) {
  const [panel, setPanel] = useState<"" | "message" | "reassign">("");
  const [message, setMessage] = useState("");
  const [therapistId, setTherapistId] = useState("");
  const [reason, setReason] = useState("");
  const canReassign = !["booked", "closed"].includes(status);

  if (panel === "message") return <form className="reassign-box" onSubmit={(event) => { event.preventDefault(); void call("PATCH", { id: referralId, action: "message", message }, "Message sent.").then((ok) => { if (ok) { setMessage(""); setPanel(""); } }); }}>
    <input aria-label="Secure message to therapist" autoFocus onChange={(event) => setMessage(event.target.value)} placeholder="Secure message to therapist" value={message} />
    <button disabled={busy || !message.trim()} type="submit">Send</button>
    <button className="secondary" onClick={() => setPanel("")} type="button">Cancel</button>
  </form>;
  if (panel === "reassign") return <div className="reassign-box">
    <select aria-label="New therapist" value={therapistId} onChange={(event) => setTherapistId(event.target.value)}><option value="">New therapist</option>{therapists.filter((row) => row.id !== currentId).map((row) => <option key={String(row.id)} value={String(row.id)}>{text(row.full_name)}</option>)}</select>
    <input aria-label="Reason for reassignment" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason for reassignment" />
    <button disabled={busy || !therapistId || !reason.trim()} onClick={() => void call("PATCH", { id: referralId, therapistId, transferReason: reason }, "Reassigned. Previous access removed and client consent reset.").then((ok) => ok && setPanel(""))} type="button">Reassign</button>
    <button className="secondary" onClick={() => setPanel("")} type="button">Cancel</button>
  </div>;
  return <div className="referral-actions">
    {canReassign ? <button className={status.endsWith("_declined") ? undefined : "secondary"} disabled={busy} onClick={() => setPanel("reassign")} type="button">Reassign</button> : null}
    <button className="secondary" disabled={busy} onClick={() => setPanel("message")} type="button">Message therapist</button>
    {status === "closed" ? null : <button className="secondary" disabled={busy} onClick={() => { if (confirm(`Close the referral for ${clientName}? Any scheduled session stays in Appointments.`)) void call("PATCH", { id: referralId, status: "closed" }, "Referral closed."); }} type="button">Close referral</button>}
  </div>;
}

function GoogleCard({ busy, google, onDisconnect }: { busy: boolean; google?: GoogleStatus; onDisconnect: () => void }) {
  if (!google) return null;
  if (!google.configured) return <p className="account-muted">Google Calendar and Meet are not set up. Add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> to the server to book sessions with automatic Google Meet links.</p>;
  if (!google.connected) return <div className="dash-head"><div><h2>Google Calendar and Meet</h2><p>Connect the clinic account once. Booked sessions then get a Meet link and a calendar invitation for the therapist.</p></div><div className="dash-actions"><a className="secondary" href="/api/admin/google/connect">Connect Google account</a></div></div>;
  return <div className="dash-head"><div><h2>Google Calendar and Meet</h2><p>Connected as {google.email}. Choose “Google Meet (automatic)” as the video room when you book.</p></div><div className="dash-actions"><button className="danger-text" disabled={busy} onClick={onDisconnect} type="button">Disconnect</button></div></div>;
}

function SessionPanel({ busy, call, clientName, googleConnected, lead, origin, referralId, session, setNotice, slots, therapist }: { busy: boolean; call: CallFn; clientName: string; googleConnected: boolean; lead?: Row; origin: string; referralId: string; session?: Row; setNotice: (message: string) => void; slots: Row[]; therapist?: Row }) {
  const defaultZone = text(session?.client_timezone, text(lead?.timezone, "Asia/Karachi"));
  const therapistZone = timezoneForCountry(therapist?.country_code);
  const [editing, setEditing] = useState(!session);
  const [zone, setZone] = useState(defaultZone);
  const [when, setWhen] = useState(session?.scheduled_at ? utcToZonedInput(text(session.scheduled_at), defaultZone) : "");
  const [duration, setDuration] = useState(text(session?.duration_minutes, "50"));
  const [provider, setProvider] = useState(text(session?.meeting_provider, "jitsi"));
  const [meetingUrl, setMeetingUrl] = useState(session?.meeting_provider === "custom" ? text(session.meeting_url) : "");
  const [fee, setFee] = useState(text(session ? session.amount : therapist?.session_fee, "0"));
  const feeCurrency = text(session?.currency, text(therapist?.currency, "PKR"));
  const feeLocked = Boolean(session?.payment_recorded_at);
  const clientHasEmail = lead?.contact_method === "email" || Boolean(lead?.client_user_id);
  const [inviteClient, setInviteClient] = useState(clientHasEmail);
  const [slotId, setSlotId] = useState("");
  const slot = slots.find((row) => row.id === slotId);

  function pickSlot(id: string) {
    setSlotId(id);
    const chosen = slots.find((row) => row.id === id);
    if (!chosen) return;
    const length = (new Date(text(chosen.ends_at)).getTime() - new Date(text(chosen.starts_at)).getTime()) / 60000;
    setWhen(utcToZonedInput(text(chosen.starts_at), zone));
    if (LENGTHS.includes(length)) setDuration(String(length));
  }

  function changeZone(next: string) {
    setZone(next);
    // A chosen slot is a fixed moment, so only the way it is written changes.
    if (slot) setWhen(utcToZonedInput(text(slot.starts_at), next));
  }
  const preview = when ? zonedTimeToUtc(when, zone) : null;

  async function save() {
    if (!preview) return;
    const ok = await call("PATCH", { id: referralId, action: "schedule_session", scheduledAt: preview.toISOString(), clientTimezone: zone, durationMinutes: Number(duration), provider, meetingUrl, slotId, inviteClient: provider === "google" && inviteClient, amount: fee }, session ? `Session rescheduled. ${provider === "google" ? "Google Calendar guests get the new time automatically; tell" : "Send"} the client the updated time; the join link stays the same.` : `Session scheduled.${provider === "google" ? " The Google Calendar invitation has been sent." : ""} Share the join link with the client.`);
    if (ok) { setEditing(false); setSlotId(""); }
  }

  if (session && !editing) {
    const joinUrl = `${origin}/session/${text(session.join_token)}`;
    const clientTime = formatInZone(text(session.scheduled_at), text(session.client_timezone, defaultZone));
    const therapistTime = formatInZone(text(session.scheduled_at), therapistZone);
    const phone = lead && lead.contact_method !== "email" ? text(lead.contact_value) : "";
    const fee = Number(session.amount) || 0;
    const currency = text(session.currency, "PKR");
    const payment = fee <= 0 ? "No fee" : session.payment_recorded_at ? `${feeLabel(fee, currency)}, paid` : session.payment_reference ? `${feeLabel(fee, currency)}, payment to check in Appointments` : `${feeLabel(fee, currency)}, not paid yet`;
    const payText = fee > 0 && !session.payment_recorded_at && !session.payment_reference
      ? `\n\n💳 Session fee: ${feeLabel(fee, currency)}${currency === "PKR" ? "" : " (we will tell you the amount in rupees)"}\nPay by JazzCash to ${JAZZCASH.internationalNumber}, ${JAZZCASH.accountName}. Then enter the transaction ID on your private link.` : "";
    const invite = `Hello ${clientName}, your online session with ${text(therapist?.full_name, "your MindEase therapist")} is confirmed.\n\n🗓 ${clientTime}\n⏱ ${text(session.duration_minutes, "50")} minutes\n\nJoin from your private link (the room opens 15 minutes before the start):\n${joinUrl}${payText}\n\nPlease join from a quiet, private place with headphones. Do not share this link.\n\nMindEase Care Coordination`;
    const therapistNote = `Session confirmed: ${clientName}\n${therapistTime} (client time: ${clientTime})\nOpen the video room from your MindEase dashboard → Referrals → Start video session.`;
    return <div className="session-box booked">
      <div className="session-box-head"><span>Online session booked</span><strong>{clientTime}</strong><small>{text(therapist?.full_name, "Therapist")}: {therapistTime} · {text(session.duration_minutes)} min · {PROVIDER_LABELS[text(session.meeting_provider)] ?? "External video link"}</small><small>Fee: {payment}</small></div>
      <code>{joinUrl}</code>
      <div className="share-row">
        {phone ? <a className="whatsapp-share" href={whatsappLink(phone, invite)} rel="noopener noreferrer" target="_blank">Send invite on WhatsApp</a> : null}
        {lead?.contact_method === "email" ? <a className="whatsapp-share email" href={`mailto:${text(lead.contact_value)}?subject=${encodeURIComponent("Your MindEase session is confirmed")}&body=${encodeURIComponent(invite)}`}>Send invite by email</a> : null}
        <button className="secondary" onClick={() => copy(joinUrl, setNotice)} type="button">Copy join link</button>
        <button className="secondary" disabled={busy} onClick={() => setEditing(true)} type="button">Reschedule</button>
        <PopMenu disabled={busy} label={`More for the session with ${clientName}`}>
          <button onClick={() => copy(invite, setNotice)} type="button">Copy client message</button>
          <button onClick={() => copy(therapistNote, setNotice)} type="button">Copy therapist note</button>
          <button className="danger" onClick={() => { const reason = prompt("Reason for cancelling this session"); if (reason) void call("PATCH", { id: referralId, action: "cancel_session", reason }, "Session cancelled. Let the client know and schedule a new time."); }} type="button">Cancel session</button>
        </PopMenu>
      </div>
    </div>;
  }

  return <div className="session-box">
    <div className="session-box-head"><span>{session ? "Reschedule online session" : "Schedule online session"}</span><small>Enter the time as agreed with the client, in the client&apos;s timezone.</small></div>
    <div className="session-grid">
      <label className="wide-field">Therapist&apos;s free times<select disabled={!slots.length} onChange={(event) => pickSlot(event.target.value)} value={slot ? slotId : ""}><option value="">{slots.length ? "Choose a free time, or enter one below" : "No approved free times. Enter a time below"}</option>{slots.map((row) => <option key={String(row.id)} value={String(row.id)}>{formatInZone(text(row.starts_at), zone)}{zone === therapistZone ? "" : ` (therapist: ${formatInZone(text(row.starts_at), therapistZone)})`}</option>)}</select></label>
      <label>Client timezone<select value={zone} onChange={(event) => changeZone(event.target.value)}>{SESSION_TIMEZONES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label>Date &amp; time (client&apos;s time)<input type="datetime-local" value={when} onChange={(event) => { setWhen(event.target.value); setSlotId(""); }} /></label>
      <label>Duration<select value={duration} onChange={(event) => setDuration(event.target.value)}>{LENGTHS.map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
      <label>Session fee ({feeCurrency}){feeLocked ? " – paid" : ""}<input disabled={feeLocked} inputMode="numeric" min="0" step="1" type="number" value={fee} onChange={(event) => setFee(event.target.value)} placeholder={text(therapist?.session_fee, "0")} /></label>
      <label>Video room<select value={provider} onChange={(event) => setProvider(event.target.value)}><option value="jitsi">Create private MindEase room (free)</option><option disabled={!googleConnected} value="google">Google Meet (automatic){googleConnected ? "" : " – connect Google first"}</option><option value="custom">Paste our own Google Meet / Zoom link</option></select></label>
      {provider === "google" ? <label className="wide-field google-invite"><span><input checked={inviteClient && clientHasEmail} disabled={!clientHasEmail} onChange={(event) => setInviteClient(event.target.checked)} type="checkbox" /> Also send the client a Google Calendar invitation</span><small>{clientHasEmail ? "Lets the client join straight away when signed in to Google with that email. Anyone not on the invitation has to ask to join, and only the clinic Google account can let them in." : "This client has no email on file, so only the therapist is invited. The client joins from their MindEase link and the clinic Google account has to let them in."}</small></label> : null}
      {provider === "custom" ? <label className="wide-field">Meeting link<input type="url" value={meetingUrl} onChange={(event) => setMeetingUrl(event.target.value)} placeholder="https://meet.google.com/abc-defg-hij" /></label> : null}
    </div>
    {preview ? <p className="session-preview">Client: <b>{formatInZone(preview.toISOString(), zone)}</b> · {text(therapist?.full_name, "Therapist")}: <b>{formatInZone(preview.toISOString(), therapistZone)}</b></p> : null}
    <div className="share-row"><button disabled={busy || !preview || (provider === "custom" && !meetingUrl) || !/^\d+$/.test(fee)} onClick={() => void save()} type="button">{busy ? "Saving…" : session ? "Save new time" : "Book session & create join link"}</button>{session ? <button className="secondary" onClick={() => setEditing(false)} type="button">Cancel</button> : null}</div>
  </div>;
}
