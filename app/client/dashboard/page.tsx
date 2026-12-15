"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatInZone, SESSION_TIMEZONES } from "../../session-utils";
import type { DashboardIconName } from "../../components/DashboardIcon";
import { DashboardNav } from "../../components/DashboardNav";
import PayWithJazzCash from "../../components/PayWithJazzCash";
import { feeWithLocal, type LocalPricing } from "../../local-price";
import { useLocalPricing } from "../../use-local-pricing";
import { useKeepSignedIn } from "../../components/useKeepSignedIn";
import { PAYMENT_LABEL, type PaymentStatus } from "../../payment-details";

type Therapist = { id: string; name: string; title: string; qualifications: string; yearsExperience: number; specialization: string; languages: string[]; methods: string[]; photo: string; country: string };
type Session = { id: string; therapistId: string; therapistName: string; scheduledAt: string; durationMinutes: number; status: string; mode: string; joinPath: string; timezone: string; cancelledReason: string; amount: number; currency: string; paymentStatus: PaymentStatus; paymentReference: string; paymentInstructions: string };
type Care = { id: string; therapistId: string; status: string; goals: string; consentRecordedAt: string; consentScope: string; openedAt: string };
type Assessment = { id: string; instrument: string; status: string; assignedAt: string; dueBy: string; completedAt: string; path: string; score: number | null; severity: string };
type SharedDocument = { id: string; name: string; type: string; size: number; category: string; sharedAt: string };
type Referral = { id: string; status: string; stage: string; concern: string; therapistId: string; consentAt: string; consentScope: string; consentPath: string; createdAt: string };
type PortalRequest = { id: string; type: string; status: string; message: string; createdAt: string };
type Profile = { fullName: string; preferredName: string; pronouns: string; phone: string; timezone: string; preferredLanguage: string; city: string; emergencyContactName: string; emergencyContactRelationship: string; emergencyContactPhone: string; reminderPreference: string };
type PortalData = { account: { email: string; pendingEmail: string }; profile: Profile; therapists: Therapist[]; sessions: Session[]; care: Care[]; assessments: Assessment[]; documents: SharedDocument[]; referrals: Referral[]; requests: PortalRequest[] };

type Section = "overview" | "sessions" | "progress" | "documents" | "billing" | "requests" | "profile" | "privacy" | "security";
const sections: Array<{ id: Section; label: string; tabLabel?: string; icon: DashboardIconName }> = [
  { id: "overview", label: "Overview", tabLabel: "Home", icon: "home" },
  { id: "sessions", label: "Sessions", icon: "calendar" },
  { id: "progress", label: "Care plan & progress", tabLabel: "Progress", icon: "chart" },
  { id: "documents", label: "Shared documents", icon: "document" },
  { id: "billing", label: "Fees & payments", icon: "card" },
  { id: "requests", label: "Requests & messages", tabLabel: "Messages", icon: "chat" },
  { id: "profile", label: "My details", icon: "person" },
  { id: "privacy", label: "Privacy & consent", icon: "shield" },
  { id: "security", label: "Account & security", icon: "lock" },
];
const isSection = (value: string): value is Section => sections.some((item) => item.id === value);

/** Added by the website when a client sends a transaction ID, so it is not a choice in the form. */
const PAYMENT_REQUEST = "payment";
const REQUEST_TYPES: Array<[string, string]> = [
  ["message", "Message to the care team"], ["reschedule", "Reschedule a session"], ["cancel", "Cancel a session"],
  ["therapist_change", "Request a different therapist"], ["billing", "Question about fees or payment"],
  ["records", "Request a copy of my records"], ["consent", "Change or withdraw consent"], ["feedback", "Feedback"],
];
const requestLabel = (type: string) => type === PAYMENT_REQUEST ? "Payment sent" : REQUEST_TYPES.find(([value]) => value === type)?.[1] ?? "Request";
const MAX_SCORE: Record<string, number> = { "PHQ-9": 27, "GAD-7": 21 };
const ABOUT: Record<string, string> = { "PHQ-9": "mood and depression symptoms over the last two weeks", "GAD-7": "worry and anxiety symptoms over the last two weeks" };
const LIVE = (status: string) => !["cancelled", "completed", "no_show"].includes(status);
const pretty = (value: string) => value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
const dateOnly = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const blankProfile: Profile = { fullName: "", preferredName: "", pronouns: "", phone: "", timezone: "Asia/Karachi", preferredLanguage: "", city: "", emergencyContactName: "", emergencyContactRelationship: "", emergencyContactPhone: "", reminderPreference: "whatsapp" };

function relative(iso: string, now: number) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60000);
  if (minutes < -60) return "";
  if (minutes <= 15) return "Starting now";
  if (minutes < 60) return `In ${minutes} minutes`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `In ${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `In ${days} day${days === 1 ? "" : "s"}`;
}

function money(amount: number, currency: string, local: LocalPricing | null) {
  return amount > 0 ? feeWithLocal(amount, currency, local) : "No charge";
}

export default function ClientPortal() {
  const [data, setData] = useState<PortalData | null>(null);
  const local = useLocalPricing();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [section, setSection] = useState<Section>("overview");
  const [now, setNow] = useState(0);
  const [profile, setProfile] = useState<Profile>(blankProfile);
  const [request, setRequest] = useState({ type: "message", appointmentId: "", message: "" });
  const [security, setSecurity] = useState({ newEmail: "", emailPassword: "", currentPassword: "", newPassword: "", confirmPassword: "" });

  const load = useCallback(async () => {
    const response = await fetch("/api/client/me", { cache: "no-store" });
    if (response.status === 401) { window.location.href = "/client/login"; return; }
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Could not load your portal.");
    setData(body);
    setProfile(body.profile);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void fetch("/api/client/session", { cache: "no-store" })
        .then((response) => {
          if (!response.ok) { window.location.href = "/client/login"; return; }
          return load();
        })
        .catch((reason: Error) => setError(reason.message))
        .finally(() => setLoading(false));
    });
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const select = () => { const next = window.location.hash.slice(1); setSection(isSection(next) ? next : "overview"); };
    select();
    window.addEventListener("hashchange", select);
    return () => window.removeEventListener("hashchange", select);
  }, []);

  function go(next: Section) {
    setSection(next); setError(""); setNotice("");
    window.history.pushState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function send(url: string, method: string, payload: unknown, success: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const body = await response.json();
      if (response.status === 401) { window.location.href = "/client/login"; return false; }
      if (!response.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
      setNotice(body.message ?? success);
      await load();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function reportPayment(appointmentId: string, transactionId: string) {
    const response = await fetch("/api/client/payments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ appointmentId, transactionId }) });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) return body.error ?? "Could not send your transaction ID. Please try again.";
    await load();
    return "";
  }

  function startRequest(type: string, appointmentId = "") {
    setRequest({ type, appointmentId, message: "" });
    go("requests");
  }

  async function openDocument(id: string) {
    setError("");
    const response = await fetch(`/api/client/documents?id=${encodeURIComponent(id)}`);
    const body = await response.json();
    if (!response.ok) return setError(body.error ?? "Could not open the document.");
    window.open(body.url, "_blank", "noopener,noreferrer");
  }

  function downloadData() {
    if (!data) return;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `mindease-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  useKeepSignedIn("/api/client/session", Boolean(data));

  function signOut() {
    void fetch("/api/client/logout", { method: "POST" }).finally(() => { window.location.href = "/client/login"; });
  }

  const therapistById = useMemo(() => new Map((data?.therapists ?? []).map((item) => [item.id, item])), [data]);
  if (loading || !data) {
    return <main className="admin-page dash" id="main-content"><section className="admin-login"><p className="admin-kicker">{error || "Loading your portal…"}</p>{error ? <Link href="/client/login">Back to sign in</Link> : null}</section></main>;
  }

  const zone = profile.timezone || data.profile.timezone || "Asia/Karachi";
  const upcoming = data.sessions.filter((item) => LIVE(item.status) && item.scheduledAt && new Date(item.scheduledAt).getTime() > now - (item.durationMinutes + 60) * 60000).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const past = data.sessions.filter((item) => !upcoming.includes(item));
  const next = upcoming[0];
  const toDo = data.assessments.filter((item) => item.status === "to_do");
  const toPay = data.sessions.filter((item) => ["due", "checking"].includes(item.paymentStatus)).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const unpaid = toPay.filter((item) => item.paymentStatus === "due");
  const pendingConsent = data.referrals.filter((item) => item.consentPath);
  const firstName = (data.profile.preferredName || data.profile.fullName || "there").split(" ")[0];
  const counts: Partial<Record<Section, number>> = { sessions: upcoming.length, progress: toDo.length, documents: data.documents.length, billing: unpaid.length, requests: data.requests.filter((item) => item.status === "open").length };
  const careTeam = data.therapists;

  return (
    <main className="admin-shell client-shell dash" id="main-content" aria-busy={busy} data-active-section={section}>
      <DashboardNav
        active={section}
        items={sections.map((item) => ({ ...item, count: counts[item.id], urgent: item.id === "progress" }))}
        label="Client portal sections"
        onSelect={go}
        onSignOut={signOut}
        tabs={["overview", "sessions", "progress", "requests"]}
      />

      <section className="admin-content">
        <header className="admin-topbar">
          <div><span>My MindEase</span><h1>{section === "overview" ? `Hello, ${firstName}` : sections.find((item) => item.id === section)?.label}</h1></div>
          <div className="admin-user-chip"><span>{firstName.slice(0, 1).toUpperCase()}</span><div><strong>{data.account.email}</strong><small>Client portal</small></div></div>
        </header>
        <p className="client-safety-banner" role="note"><strong>Need urgent help?</strong> This portal is not monitored around the clock. If you or someone else is in immediate danger, contact local emergency services or go to the nearest emergency department.</p>
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

        <section className="admin-grid">
          {/* OVERVIEW */}
          <article className="admin-panel wide" id="overview">
            <div className="client-overview">
              <div className={`client-next ${next ? "" : "empty"}`}>
                <span>Next session</span>
                {next ? <>
                  <strong>{formatInZone(next.scheduledAt, next.timezone || zone)}</strong>
                  <p>{next.durationMinutes} minutes with {therapistById.get(next.therapistId)?.name ?? next.therapistName ?? "your therapist"} · {next.mode === "in_person" ? "In person" : "Online"}</p>
                  <em>{relative(next.scheduledAt, now)}</em>
                  <div className="share-row">
                    {next.joinPath ? <a className="whatsapp-share video" href={next.joinPath}>Open join page</a> : null}
                    <button className="secondary" onClick={() => startRequest("reschedule", next.id)} type="button">Reschedule</button>
                    <button className="secondary" onClick={() => startRequest("cancel", next.id)} type="button">Cancel</button>
                  </div>
                  <small>The video room opens 15 minutes before the start. Join from a quiet, private place.</small>
                </> : <><strong>No session booked yet</strong><p>Your care coordinator will share a time with you. You can also send them a message.</p><div className="share-row"><button onClick={() => startRequest("message")} type="button">Message the care team</button></div></>}
              </div>
              <div className="client-todo">
                <span>To do</span>
                {pendingConsent.map((item) => <a className="client-todo-item" href={item.consentPath} key={item.id}><strong>Review your therapist match</strong><small>{item.stage}</small></a>)}
                {toDo.map((item) => <a className="client-todo-item" href={item.path} key={item.id}><strong>Complete the {item.instrument} check-in</strong><small>About 3 minutes · due by {dateOnly(item.dueBy)}</small></a>)}
                {unpaid.map((item) => <button className="client-todo-item" key={item.id} onClick={() => go("billing")} type="button"><strong>Pay {money(item.amount, item.currency, local)} for your session</strong><small>{item.scheduledAt ? formatInZone(item.scheduledAt, zone) : "By JazzCash"}</small></button>)}
                {!data.profile.emergencyContactName ? <button className="client-todo-item" onClick={() => go("profile")} type="button"><strong>Add an emergency contact</strong><small>Your therapist uses it only if they are seriously worried about your safety.</small></button> : null}
                {pendingConsent.length + toDo.length + unpaid.length === 0 && data.profile.emergencyContactName ? <p className="account-muted">You are all caught up.</p> : null}
              </div>
            </div>
            <section className="admin-kpis client-kpis" aria-label="Summary">
              <article><span>Upcoming</span><strong>{upcoming.length}</strong><p>booked sessions</p></article>
              <article><span>Attended</span><strong>{data.sessions.filter((item) => item.status === "completed").length}</strong><p>completed sessions</p></article>
              <article><span>Check-ins</span><strong>{data.assessments.filter((item) => item.status === "completed").length}</strong><p>questionnaires done</p></article>
              <article><span>Documents</span><strong>{data.documents.length}</strong><p>shared with you</p></article>
            </section>
            <h3 className="client-subhead">Your care team</h3>
            <div className="client-team">
              {careTeam.map((item) => <TherapistCard key={item.id} therapist={item} />)}
              {careTeam.length === 0 ? <div className="empty-state compact"><strong>Matching in progress.</strong><p>{data.referrals[0]?.stage ?? "Your care coordinator will introduce your therapist here."}</p></div> : null}
            </div>
          </article>

          {/* SESSIONS */}
          <article className="admin-panel wide" id="sessions">
            <div className="admin-panel-head"><div><span>Appointments</span><h2>Upcoming sessions</h2></div><b>Times in {SESSION_TIMEZONES.find((item) => item.value === zone)?.label ?? zone}</b></div>
            <div className="client-session-list">
              {upcoming.map((item) => <SessionRow key={item.id} now={now} onRequest={startRequest} session={item} therapist={therapistById.get(item.therapistId)} zone={zone} />)}
              {upcoming.length === 0 ? <div className="empty-state compact"><strong>No upcoming sessions.</strong><p>When the coordinator books a session it appears here with your private join page.</p></div> : null}
            </div>
            <h3 className="client-subhead">Past and cancelled</h3>
            <div className="client-session-list">
              {past.map((item) => <SessionRow key={item.id} now={now} onRequest={startRequest} session={item} therapist={therapistById.get(item.therapistId)} zone={zone} />)}
              {past.length === 0 ? <p className="account-muted">No past sessions yet.</p> : null}
            </div>
          </article>

          {/* PROGRESS */}
          <article className="admin-panel wide" id="progress">
            <div className="admin-panel-head"><div><span>Your plan</span><h2>Goals you are working on</h2></div></div>
            {data.care.filter((item) => item.goals).map((item) => <div className="client-goals" key={item.id}><span>With {therapistById.get(item.therapistId)?.name ?? "your therapist"} · {pretty(item.status)}</span><p>{item.goals}</p></div>)}
            {data.care.every((item) => !item.goals) ? <p className="account-muted">Your therapist has not shared written goals yet. You can talk about them in your next session.</p> : null}
            <h3 className="client-subhead">Check-in questionnaires</h3>
            <p className="therapist-panel-intro">Short questionnaires help you and your therapist notice change over time. They are a guide for your conversations, not a diagnosis.</p>
            <div className="admin-list compact">
              {toDo.map((item) => <div key={item.id}><strong>{item.instrument} · to complete</strong><p>Asks about {ABOUT[item.instrument] ?? "how you have been feeling"}.</p><small>Due by {dateOnly(item.dueBy)}</small><a className="whatsapp-share video" href={item.path}>Start now</a></div>)}
            </div>
            {Object.keys(MAX_SCORE).map((instrument) => {
              const done = data.assessments.filter((item) => item.instrument === instrument && item.score !== null).sort((a, b) => a.completedAt.localeCompare(b.completedAt));
              if (!done.length) return null;
              return <div className="client-scores" key={instrument}>
                <h4>{instrument} <small>Lower scores mean fewer symptoms · 0–{MAX_SCORE[instrument]}</small></h4>
                <ol>{done.map((item) => <li key={item.id}><span style={{ height: `${Math.max(6, ((item.score ?? 0) / MAX_SCORE[instrument]) * 100)}%` }} /><b>{item.score}</b><small>{dateOnly(item.completedAt)}</small><em>{item.severity}</em></li>)}</ol>
              </div>;
            })}
            {data.assessments.some((item) => item.status === "expired") ? <p className="account-muted">Some questionnaire links expired before they were completed. Ask your therapist for a new one if you would like to do it.</p> : null}
          </article>

          {/* DOCUMENTS */}
          <article className="admin-panel wide" id="documents">
            <div className="admin-panel-head"><div><span>From your therapist</span><h2>Shared documents</h2></div></div>
            <p className="therapist-panel-intro">Worksheets, exercises and forms your therapist chose to share. Links open for two minutes at a time to keep them private.</p>
            <div className="admin-list compact">
              {data.documents.map((item) => <div key={item.id}><strong>{item.name}</strong><p>{pretty(item.category)} · {Math.max(1, Math.ceil(item.size / 1024))} KB</p><small>Shared {dateOnly(item.sharedAt)}</small><button onClick={() => void openDocument(item.id)} type="button">Open</button></div>)}
              {data.documents.length === 0 ? <div className="empty-state compact"><strong>Nothing shared yet.</strong><p>Documents appear here when your therapist shares them.</p></div> : null}
            </div>
          </article>

          {/* BILLING */}
          <article className="admin-panel wide" id="billing">
            <div className="admin-panel-head"><div><span>Fees</span><h2>Session fees and payments</h2></div></div>
            {toPay.map((item) => <div className="pay-item" key={item.id}>
              <h3 className="client-subhead">Session on {item.scheduledAt ? formatInZone(item.scheduledAt, zone) : "a date to be confirmed"}</h3>
              {item.paymentInstructions ? <p className="client-pay-note"><strong>Note from MindEase:</strong> {item.paymentInstructions}</p> : null}
              <PayWithJazzCash amount={item.amount} currency={item.currency} onReport={(id) => reportPayment(item.id, id)} reference={item.paymentReference} status={item.paymentStatus} />
            </div>)}
            {toPay.length ? <h3 className="client-subhead">All fees</h3> : null}
            {data.sessions.length ? <div className="dash-table-wrap"><table className="admin-table client-table"><thead><tr><th>Session</th><th>Therapist</th><th>Fee</th><th>Payment</th><th>Transaction ID</th></tr></thead><tbody>
              {data.sessions.map((item) => <tr key={item.id}><td data-label="Session">{item.scheduledAt ? formatInZone(item.scheduledAt, zone) : "To be scheduled"}<small>{pretty(item.status)}</small></td><td data-label="Therapist">{therapistById.get(item.therapistId)?.name ?? (item.therapistName || "—")}</td><td data-label="Fee">{money(item.amount, item.currency, local)}</td><td data-label="Payment"><span className={`client-pay client-pay-${item.paymentStatus}`}>{PAYMENT_LABEL[item.paymentStatus]}</span></td><td data-label="Transaction ID">{item.paymentReference || "—"}</td></tr>)}
            </tbody></table></div> : <div className="empty-state compact"><strong>No fees yet.</strong><p>Fees appear here once a session is booked.</p></div>}
            <div className="share-row"><button className="secondary" onClick={() => startRequest("billing")} type="button">Ask about a payment or receipt</button></div>
          </article>

          {/* REQUESTS */}
          <article className="admin-panel wide" id="requests">
            <div className="admin-panel-head"><div><span>Care coordination</span><h2>Send a request</h2></div></div>
            <p className="therapist-panel-intro">Requests go to the MindEase care coordinator, who replies by WhatsApp or email, usually within one working day. Please do not use this for emergencies.</p>
            <form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); void send("/api/client/requests", "POST", request, "Request sent. The coordinator will get back to you.").then((ok) => ok && setRequest({ type: "message", appointmentId: "", message: "" })); }}>
              <label>What is it about?<select onChange={(event) => setRequest({ ...request, type: event.target.value })} value={request.type}>{REQUEST_TYPES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
              {["reschedule", "cancel"].includes(request.type) ? <label>Session<select onChange={(event) => setRequest({ ...request, appointmentId: event.target.value })} required value={request.appointmentId}><option value="">Choose a session</option>{upcoming.map((item) => <option key={item.id} value={item.id}>{formatInZone(item.scheduledAt, zone)}</option>)}</select></label> : <span />}
              <label className="wide-field">Message<textarea maxLength={2000} onChange={(event) => setRequest({ ...request, message: event.target.value })} placeholder={request.type === "reschedule" ? "Which days and times would suit you instead?" : request.type === "records" ? "Which records would you like, and how should we send them?" : "How can we help?"} required value={request.message} /></label>
              <button disabled={busy || !request.message.trim()} type="submit">{busy ? "Sending…" : "Send request"}</button>
            </form>
            <h3 className="client-subhead">Your requests</h3>
            <div className="admin-list compact">
              {data.requests.map((item) => <div key={item.id}><strong>{requestLabel(item.type)}</strong><p>{item.message}</p><small>{dateOnly(item.createdAt)}</small><em>{item.status === "open" ? "Waiting for reply" : item.status === "in_progress" ? "Being handled" : "Closed"}</em></div>)}
              {data.requests.length === 0 ? <p className="account-muted">You have not sent any requests yet.</p> : null}
            </div>
          </article>

          {/* PROFILE */}
          <article className="admin-panel wide" id="profile">
            <div className="admin-panel-head"><div><span>Contact &amp; preferences</span><h2>My details</h2></div></div>
            <form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); void send("/api/client/me", "PATCH", profile, "Your details are saved."); }}>
              <label>Full name<input onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} required value={profile.fullName} /></label>
              <label>Preferred name<input onChange={(event) => setProfile({ ...profile, preferredName: event.target.value })} placeholder="What should we call you?" value={profile.preferredName} /></label>
              <label>Pronouns<input onChange={(event) => setProfile({ ...profile, pronouns: event.target.value })} placeholder="Optional" value={profile.pronouns} /></label>
              <label>Phone / WhatsApp<input inputMode="tel" onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+92 300 1234567" value={profile.phone} /></label>
              <label>City<input onChange={(event) => setProfile({ ...profile, city: event.target.value })} value={profile.city} /></label>
              <label>My timezone<select onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} value={profile.timezone}>{SESSION_TIMEZONES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}{SESSION_TIMEZONES.some((item) => item.value === profile.timezone) ? null : <option value={profile.timezone}>{profile.timezone}</option>}</select></label>
              <label>Preferred language<input onChange={(event) => setProfile({ ...profile, preferredLanguage: event.target.value })} placeholder="Urdu, English…" value={profile.preferredLanguage} /></label>
              <label>Session reminders<select onChange={(event) => setProfile({ ...profile, reminderPreference: event.target.value })} value={profile.reminderPreference}><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="none">No reminders</option></select></label>
              <h3 className="wide-field client-form-head">Emergency contact</h3>
              <label>Name<input onChange={(event) => setProfile({ ...profile, emergencyContactName: event.target.value })} value={profile.emergencyContactName} /></label>
              <label>Relationship<input onChange={(event) => setProfile({ ...profile, emergencyContactRelationship: event.target.value })} placeholder="e.g. sister, friend" value={profile.emergencyContactRelationship} /></label>
              <label>Phone<input inputMode="tel" onChange={(event) => setProfile({ ...profile, emergencyContactPhone: event.target.value })} placeholder="+92 300 1234567" value={profile.emergencyContactPhone} /></label>
              <small className="wide-field form-context">Your therapist contacts this person only if they believe you are at serious risk. Your details update your upcoming sessions and your therapist&apos;s record.</small>
              <button disabled={busy} type="submit">{busy ? "Saving…" : "Save my details"}</button>
            </form>
          </article>

          {/* PRIVACY */}
          <article className="admin-panel wide" id="privacy">
            <div className="admin-panel-head"><div><span>Your information</span><h2>Privacy and consent</h2></div></div>
            <div className="client-privacy-grid">
              <section><h3>What you can see here</h3><ul><li>Your sessions, join pages and fees</li><li>Questionnaires and your scores</li><li>Goals and documents your therapist shares</li><li>Requests you send and their status</li></ul></section>
              <section><h3>What stays with your therapist</h3><ul><li>Session notes and private psychotherapy notes</li><li>Clinical formulation and risk assessments</li><li>Coordinator notes about scheduling</li></ul><p>The MindEase care team can read your goals and treatment plan so your care is well coordinated. They cannot read the items above, except their own scheduling notes. You can ask for a copy of your records at any time.</p></section>
            </div>
            <h3 className="client-subhead">Consents you have given</h3>
            <div className="admin-list compact">
              {data.referrals.filter((item) => item.consentAt).map((item) => <div key={item.id}><strong>Sharing your contact details with {therapistById.get(item.therapistId)?.name ?? "your therapist"}</strong><p>{item.consentScope ? pretty(item.consentScope) : "Matching and scheduling"}</p><small>Given {dateOnly(item.consentAt)}</small></div>)}
              {data.care.filter((item) => item.consentRecordedAt).map((item) => <div key={item.id}><strong>Clinical record with {therapistById.get(item.therapistId)?.name ?? "your therapist"}</strong><p>Session records, questionnaires and documents</p><small>Recorded {dateOnly(item.consentRecordedAt)}</small></div>)}
              {pendingConsent.map((item) => <div key={item.id}><strong>Waiting for your decision</strong><p>{item.stage}</p><a className="whatsapp-share video" href={item.consentPath}>Review match</a></div>)}
              {!data.referrals.some((item) => item.consentAt) && !data.care.some((item) => item.consentRecordedAt) && !pendingConsent.length ? <p className="account-muted">No consents are recorded yet.</p> : null}
            </div>
            <div className="share-row">
              <button className="secondary" onClick={downloadData} type="button">Download my portal data</button>
              <button className="secondary" onClick={() => startRequest("records")} type="button">Request a copy of my records</button>
              <button className="secondary" onClick={() => startRequest("consent")} type="button">Change or withdraw consent</button>
            </div>
            <p className="account-muted">Read the full <Link href="/privacy">privacy notice</Link> and <Link href="/terms">terms</Link>.</p>
          </article>

          {/* SECURITY */}
          <article className="admin-panel wide" id="security">
            <div className="admin-panel-head"><div><span>Sign-in</span><h2>Account and security</h2></div></div>
            <dl className="account-facts"><div><dt>Sign-in email</dt><dd>{data.account.email}{data.account.pendingEmail ? <small>Waiting for confirmation: {data.account.pendingEmail}</small> : null}</dd></div></dl>
            <div className="account-security-grid">
              <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); void send("/api/client/account", "PATCH", { action: "change_email", newEmail: security.newEmail, currentPassword: security.emailPassword }, "Email change started.").then((ok) => ok && setSecurity({ ...security, newEmail: "", emailPassword: "" })); }}>
                <h3>Change sign-in email</h3>
                <label>New email<input autoComplete="email" onChange={(event) => setSecurity({ ...security, newEmail: event.target.value })} required type="email" value={security.newEmail} /></label>
                <label>Current password<input autoComplete="current-password" onChange={(event) => setSecurity({ ...security, emailPassword: event.target.value })} required type="password" value={security.emailPassword} /><small>We send a confirmation link to the new address.</small></label>
                <button disabled={busy} type="submit">Change email</button>
              </form>
              <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); if (security.newPassword !== security.confirmPassword) { setError("New passwords do not match."); return; } void send("/api/client/account", "PATCH", { action: "change_password", currentPassword: security.currentPassword, newPassword: security.newPassword }, "Password changed.").then((ok) => ok && setSecurity({ ...security, currentPassword: "", newPassword: "", confirmPassword: "" })); }}>
                <h3>Change password</h3>
                <label>Current password<input autoComplete="current-password" onChange={(event) => setSecurity({ ...security, currentPassword: event.target.value })} required type="password" value={security.currentPassword} /></label>
                <label>New password<input autoComplete="new-password" minLength={8} onChange={(event) => setSecurity({ ...security, newPassword: event.target.value })} required type="password" value={security.newPassword} /></label>
                <label>Confirm new password<input autoComplete="new-password" minLength={8} onChange={(event) => setSecurity({ ...security, confirmPassword: event.target.value })} required type="password" value={security.confirmPassword} /><small>At least 8 characters, with a letter and a number.</small></label>
                <button disabled={busy} type="submit">Change password</button>
              </form>
            </div>
            <p className="account-muted">Using a shared or public device? Always sign out when you finish. If you think someone else has used your account, change your password and tell the care coordinator.</p>
            <div className="share-row"><button className="secondary" onClick={signOut} type="button">Sign out</button></div>
          </article>
        </section>
      </section>
    </main>
  );
}

function TherapistCard({ therapist }: { therapist: Therapist }) {
  return <div className="client-therapist">
    {therapist.photo ? <Image alt="" height={64} src={therapist.photo} unoptimized width={64} /> : <span className="client-avatar">{therapist.name.slice(0, 1)}</span>}
    <div>
      <strong>{therapist.name}</strong>
      <p>{[therapist.title, therapist.qualifications].filter(Boolean).join(" · ")}</p>
      <small>{[therapist.yearsExperience ? `${therapist.yearsExperience} years' experience` : "", therapist.languages.join(", ")].filter(Boolean).join(" · ")}</small>
      {therapist.specialization ? <small>Focus: {therapist.specialization}</small> : null}
    </div>
  </div>;
}

function SessionRow({ session, therapist, zone, now, onRequest }: { session: Session; therapist?: Therapist; zone: string; now: number; onRequest: (type: string, id?: string) => void }) {
  const live = LIVE(session.status) && session.scheduledAt && new Date(session.scheduledAt).getTime() > now - (session.durationMinutes + 60) * 60000;
  const ownZone = session.timezone && session.timezone !== zone;
  return <div className={`client-session ${live ? "live" : ""}`}>
    <div>
      <strong>{session.scheduledAt ? formatInZone(session.scheduledAt, zone) : "Time to be confirmed"}</strong>
      <p>{session.durationMinutes} min · {therapist?.name ?? (session.therapistName || "Your therapist")} · {session.mode === "in_person" ? "In person" : "Online"}</p>
      {ownZone ? <small>Booked in {session.timezone}: {formatInZone(session.scheduledAt, session.timezone)}</small> : null}
      {session.cancelledReason ? <small>Reason: {session.cancelledReason}</small> : null}
    </div>
    <em className={`client-status client-status-${session.status}`}>{live ? relative(session.scheduledAt, now) || pretty(session.status) : pretty(session.status)}</em>
    {live ? <div className="share-row">
      {session.joinPath ? <a className="whatsapp-share video" href={session.joinPath}>Join page</a> : null}
      <button className="secondary" onClick={() => onRequest("reschedule", session.id)} type="button">Reschedule</button>
      <button className="secondary" onClick={() => onRequest("cancel", session.id)} type="button">Cancel</button>
    </div> : null}
  </div>;
}
