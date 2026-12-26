"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatInZone, SESSION_TIMEZONES } from "../../session-utils";
import { DashboardShell, type DashboardNavItem } from "../../components/DashboardShell";
import { Avatar, DateTile, Empty, FoldRow, PopMenu, Row, Status, TaskRow, type Tone } from "../../components/DashboardUI";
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
const navigation: Array<DashboardNavItem<Section>> = [
  { id: "overview", label: "Home", icon: "home" },
  { id: "sessions", label: "Sessions", icon: "calendar" },
  { id: "progress", label: "Care plan", icon: "chart", tabs: [{ id: "progress", label: "Goals and check-ins" }, { id: "documents", label: "Documents" }] },
  { id: "billing", label: "Payments", icon: "card" },
  { id: "requests", label: "Messages", icon: "chat" },
  { id: "profile", label: "Account", icon: "person", inAccountMenu: true, tabs: [{ id: "profile", label: "My details" }, { id: "privacy", label: "Privacy" }, { id: "security", label: "Sign-in and security" }] },
];
const isSection = (value: string): value is Section => navigation.some((item) => item.id === value || item.tabs?.some((tab) => tab.id === value));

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
const STATUS_TONE: Record<string, Tone> = { completed: "ok", confirmed: "ok", cancelled: "danger", no_show: "warn" };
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
  const [openPayment, setOpenPayment] = useState("");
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
    window.scrollTo({ top: 0 });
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
  // The first unpaid session starts open, until the client opens or closes one.
  const shownPayment = openPayment || (unpaid[0] ?? toPay[0])?.id;
  const attended = data.sessions.filter((item) => item.status === "completed").length;
  const nameOf = (id: string, fallback = "your therapist") => therapistById.get(id)?.name ?? fallback;
  const waiting: Partial<Record<Section, number>> = { progress: toDo.length, billing: unpaid.length };
  const nothingToDo = pendingConsent.length + toDo.length + unpaid.length === 0 && Boolean(data.profile.emergencyContactName);
  const openRequests = data.requests.filter((item) => item.status === "open").length;

  return (
    <DashboardShell
      account={{ name: data.profile.fullName || firstName, detail: data.account.email }}
      active={section}
      busy={busy}
      className="client-shell"
      items={navigation.map((item) => ({ ...item, count: waiting[item.id] }))}
      label="Client portal"
      onSelect={go}
      onSignOut={signOut}
      phoneTabs={["overview", "sessions", "progress", "billing", "requests"]}
      title={section === "overview" ? `Hello, ${firstName}` : undefined}
    >
      <p className="client-safety-banner" role="note"><strong>In danger now?</strong> Contact local emergency services or go to the nearest emergency department. This portal is not monitored around the clock.</p>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

      <section className="admin-grid">
        {/* HOME */}
        <article className="admin-panel dash-stack" id="overview">
          {next ? (
            <section className="dash-next">
              <DateTile iso={next.scheduledAt} zone={next.timezone || zone} />
              <div className="dash-next-main">
                <div className="dash-next-top"><small>Next session</small>{relative(next.scheduledAt, now) ? <Status>{relative(next.scheduledAt, now)}</Status> : null}</div>
                <h2>{formatInZone(next.scheduledAt, next.timezone || zone)}</h2>
                <p>{next.durationMinutes} minutes with {nameOf(next.therapistId, next.therapistName || "your therapist")} · {next.mode === "in_person" ? "In person" : "Online"}</p>
              </div>
              <div className="dash-actions">
                {next.joinPath ? <a href={next.joinPath}>Open join page</a> : null}
                <button className="secondary" onClick={() => startRequest("reschedule", next.id)} type="button">Reschedule</button>
                <button className="secondary" onClick={() => startRequest("cancel", next.id)} type="button">Cancel</button>
              </div>
              {next.mode === "in_person" ? null : <small className="hint">The video room opens 15 minutes before the start. Join from a quiet, private place.</small>}
            </section>
          ) : (
            <section className="dash-next">
              <DateTile iso="" />
              <div className="dash-next-main"><h2>No session booked yet</h2><p>Your care coordinator will share a time with you. You can also send them a message.</p></div>
              <div className="dash-actions"><button onClick={() => startRequest("message")} type="button">Message the care team</button></div>
            </section>
          )}

          <div className="dash-split">
            <section className="dash-card">
              <div className="dash-head"><h2>To do</h2></div>
              {nothingToDo ? <p className="account-muted">You are all caught up.</p> : (
                <ul className="dash-tasks">
                  {pendingConsent.map((item) => <TaskRow detail={item.stage} href={item.consentPath} icon="people" key={item.id} title="Review your therapist match" />)}
                  {toDo.map((item) => <TaskRow detail={`About 3 minutes · due by ${dateOnly(item.dueBy)}`} href={item.path} icon="clipboard" key={item.id} title={`Complete the ${item.instrument} check-in`} />)}
                  {unpaid.map((item) => <TaskRow detail={item.scheduledAt ? `Session on ${formatInZone(item.scheduledAt, zone)}` : "By JazzCash"} icon="card" key={item.id} onClick={() => go("billing")} title={`Pay ${money(item.amount, item.currency, local)}`} />)}
                  {data.profile.emergencyContactName ? null : <TaskRow detail="Used only if your therapist is seriously worried about your safety" icon="heart" onClick={() => go("profile")} title="Add an emergency contact" />}
                </ul>
              )}
            </section>

            <div className="dash-side">
              <section className="dash-card">
                <div className="dash-head"><h2>Your care team</h2></div>
                {data.therapists.length ? (
                  <ul className="dash-rows">{data.therapists.map((item) => (
                    <Row key={item.id} lead={<Avatar name={item.name} photo={item.photo} />} title={item.name}>
                      <small>{[item.title, item.qualifications].filter(Boolean).join(" · ")}</small>
                      <small>{[item.yearsExperience ? `${item.yearsExperience} years' experience` : "", item.languages.join(", ")].filter(Boolean).join(" · ")}</small>
                      {item.specialization ? <small>Focus: {item.specialization}</small> : null}
                    </Row>
                  ))}</ul>
                ) : <p className="account-muted">{data.referrals[0]?.stage ?? "Matching is in progress. Your care coordinator will introduce your therapist here."}</p>}
              </section>
              {data.documents.length ? (
                <section className="dash-card">
                  <div className="dash-head"><h2>Shared with you</h2><button className="dash-link" onClick={() => go("documents")} type="button">See all</button></div>
                  <ul className="dash-tasks">{data.documents.slice(0, 2).map((item) => <TaskRow detail={`${pretty(item.category)} · ${dateOnly(item.sharedAt)}`} icon="document" key={item.id} onClick={() => void openDocument(item.id)} title={item.name} />)}</ul>
                </section>
              ) : null}
            </div>
          </div>
        </article>

        {/* SESSIONS */}
        <article className="admin-panel dash-stack" id="sessions">
          <section className="dash-card">
            <div className="dash-head"><div><h2>Upcoming</h2><p>Times in {SESSION_TIMEZONES.find((item) => item.value === zone)?.label ?? zone}</p></div></div>
            {upcoming.length
              ? <ul className="dash-rows">{upcoming.map((item) => <SessionRow key={item.id} now={now} onRequest={startRequest} session={item} therapist={nameOf(item.therapistId, item.therapistName || "Your therapist")} upcoming zone={zone} />)}</ul>
              : <Empty title="No upcoming sessions">When the coordinator books a session it appears here with your private join page.</Empty>}
          </section>
          <section className="dash-card dash-past">
            <div className="dash-head"><div><h2>Past and cancelled</h2>{attended ? <p>{attended} attended</p> : null}</div></div>
            {past.length
              ? <ul className="dash-rows">{past.map((item) => <SessionRow key={item.id} now={now} onRequest={startRequest} session={item} therapist={nameOf(item.therapistId, item.therapistName || "Your therapist")} zone={zone} />)}</ul>
              : <p className="account-muted">No past sessions yet.</p>}
          </section>
        </article>

        {/* CARE PLAN */}
        <article className="admin-panel dash-stack" id="progress">
          {toDo.length ? (
            <section className="dash-card">
              <div className="dash-head"><h2>Check-ins to complete</h2></div>
              <ul className="dash-rows">{toDo.map((item) => (
                <Row actions={<a href={item.path}>Start now</a>} key={item.id} title={item.instrument}>
                  <small>Asks about {ABOUT[item.instrument] ?? "how you have been feeling"}. Due by {dateOnly(item.dueBy)}.</small>
                </Row>
              ))}</ul>
            </section>
          ) : null}
          <div className="dash-split even">
            <section className="dash-card">
              <div className="dash-head"><h2>Goals you are working on</h2></div>
              {data.care.filter((item) => item.goals).map((item) => <div className="client-goals" key={item.id}><span>With {nameOf(item.therapistId)} · {pretty(item.status)}</span><p>{item.goals}</p></div>)}
              {data.care.every((item) => !item.goals) ? <p className="account-muted">Your therapist has not shared written goals yet. You can talk about them in your next session.</p> : null}
            </section>
            <section className="dash-card">
              <div className="dash-head"><div><h2>Your check-in scores</h2><p>A guide for your conversations, not a diagnosis.</p></div></div>
              {Object.keys(MAX_SCORE).map((instrument) => {
                const done = data.assessments.filter((item) => item.instrument === instrument && item.score !== null).sort((a, b) => a.completedAt.localeCompare(b.completedAt));
                if (!done.length) return null;
                return <div className="client-scores" key={instrument}>
                  <h3>{instrument} <small>Out of {MAX_SCORE[instrument]}. Lower scores mean fewer symptoms.</small></h3>
                  <ol>{done.map((item) => <li key={item.id}><div><b>{item.score}</b><span style={{ height: `${Math.max(2, ((item.score ?? 0) / MAX_SCORE[instrument]) * 100)}%` }} /></div><small>{dateOnly(item.completedAt)}</small><em>{item.severity}</em></li>)}</ol>
                </div>;
              })}
              {data.assessments.some((item) => item.score !== null) ? null : <p className="account-muted">Your scores appear here after your first questionnaire.</p>}
              {data.assessments.some((item) => item.status === "expired") ? <p className="account-muted dash-foot">Some questionnaire links expired before they were completed. Ask your therapist for a new one if you would like to do it.</p> : null}
            </section>
          </div>
        </article>

        {/* DOCUMENTS */}
        <article className="admin-panel" id="documents">
          <div className="dash-head"><div><h2>From your therapist</h2><p>Worksheets, exercises and forms. To keep them private, each link opens for two minutes at a time.</p></div></div>
          {data.documents.length ? (
            <ul className="dash-rows">{data.documents.map((item) => (
              <Row actions={<button className="secondary" onClick={() => void openDocument(item.id)} type="button">Open</button>} key={item.id} title={item.name}>
                <small>{pretty(item.category)} · {Math.max(1, Math.ceil(item.size / 1024))} KB · Shared {dateOnly(item.sharedAt)}</small>
              </Row>
            ))}</ul>
          ) : <Empty title="Nothing shared yet">Documents appear here when your therapist shares them.</Empty>}
        </article>

        {/* PAYMENTS */}
        <article className="admin-panel dash-stack" id="billing">
          {toPay.length ? (
            <section className="dash-card">
              <div className="dash-head"><h2>To pay</h2></div>
              <ul className="dash-rows">{toPay.map((item) => (
                <FoldRow
                  below={<>
                    {item.paymentInstructions ? <p className="dash-callout"><strong>Note from MindEase:</strong> {item.paymentInstructions}</p> : null}
                    <PayWithJazzCash amount={item.amount} currency={item.currency} onReport={(id) => reportPayment(item.id, id)} reference={item.paymentReference} status={item.paymentStatus} />
                  </>}
                  key={item.id}
                  lead={<DateTile iso={item.scheduledAt} zone={zone} />}
                  onToggle={() => setOpenPayment(shownPayment === item.id ? "none" : item.id)}
                  open={shownPayment === item.id}
                  status={<PaymentStatusLabel status={item.paymentStatus} />}
                  title={money(item.amount, item.currency, local)}
                >
                  <small>{item.scheduledAt ? `Session on ${formatInZone(item.scheduledAt, zone)}` : "Session date to be confirmed"}</small>
                </FoldRow>
              ))}</ul>
            </section>
          ) : null}
          <section className="dash-card">
            <div className="dash-head"><h2>All fees</h2><button className="secondary" onClick={() => startRequest("billing")} type="button">Ask about a payment</button></div>
            {data.sessions.length ? <div className="dash-table-wrap"><table className="admin-table client-table"><thead><tr><th>Session</th><th>Therapist</th><th>Fee</th><th>Payment</th><th>Transaction ID</th></tr></thead><tbody>
              {data.sessions.map((item) => <tr key={item.id}><td data-label="Session">{item.scheduledAt ? formatInZone(item.scheduledAt, zone) : "To be scheduled"}<small>{pretty(item.status)}</small></td><td data-label="Therapist">{nameOf(item.therapistId, item.therapistName || "—")}</td><td data-label="Fee">{money(item.amount, item.currency, local)}</td><td data-label="Payment"><PaymentStatusLabel status={item.paymentStatus} /></td><td data-label="Transaction ID">{item.paymentReference || "—"}</td></tr>)}
            </tbody></table></div> : <Empty title="No fees yet">Fees appear here once a session is booked.</Empty>}
          </section>
        </article>

        {/* MESSAGES */}
        <article className="admin-panel dash-stack" id="requests">
          <div className="dash-split even">
            <section className="dash-card">
              <div className="dash-head"><div><h2>Write to the care team</h2><p>The coordinator replies by WhatsApp or email, usually within one working day.</p></div></div>
              <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); void send("/api/client/requests", "POST", request, "Request sent. The coordinator will get back to you.").then((ok) => ok && setRequest({ type: "message", appointmentId: "", message: "" })); }}>
                <label>What is it about?<select onChange={(event) => setRequest({ ...request, type: event.target.value })} value={request.type}>{REQUEST_TYPES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
                {["reschedule", "cancel"].includes(request.type) ? <label>Session<select onChange={(event) => setRequest({ ...request, appointmentId: event.target.value })} required value={request.appointmentId}><option value="">Choose a session</option>{upcoming.map((item) => <option key={item.id} value={item.id}>{formatInZone(item.scheduledAt, zone)}</option>)}</select></label> : null}
                <label>Message<textarea maxLength={2000} onChange={(event) => setRequest({ ...request, message: event.target.value })} placeholder={request.type === "reschedule" ? "Which days and times would suit you instead?" : request.type === "records" ? "Which records would you like, and how should we send them?" : "How can we help?"} required value={request.message} /></label>
                <button disabled={busy || !request.message.trim()} type="submit">{busy ? "Sending…" : "Send"}</button>
              </form>
            </section>
            <section className="dash-card">
              <div className="dash-head"><div><h2>Sent</h2>{openRequests ? <p>{openRequests} waiting for a reply</p> : null}</div></div>
              {data.requests.length ? (
                <ul className="dash-rows">{data.requests.map((item) => (
                  <Row key={item.id} status={<><Status tone={item.status === "open" ? "warn" : item.status === "in_progress" ? "info" : "neutral"}>{item.status === "open" ? "Waiting for reply" : item.status === "in_progress" ? "Being handled" : "Closed"}</Status><small>{dateOnly(item.createdAt)}</small></>} title={requestLabel(item.type)}>
                    <p>{item.message}</p>
                  </Row>
                ))}</ul>
              ) : <p className="account-muted">You have not sent any messages yet.</p>}
            </section>
          </div>
        </article>

        {/* MY DETAILS */}
        <article className="admin-panel" id="profile">
          <form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); void send("/api/client/me", "PATCH", profile, "Your details are saved."); }}>
            <h2 className="wide-field">Contact and preferences</h2>
            <label>Full name<input onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} required value={profile.fullName} /></label>
            <label>Preferred name<input onChange={(event) => setProfile({ ...profile, preferredName: event.target.value })} placeholder="What should we call you?" value={profile.preferredName} /></label>
            <label>Pronouns<input onChange={(event) => setProfile({ ...profile, pronouns: event.target.value })} placeholder="Optional" value={profile.pronouns} /></label>
            <label>Phone / WhatsApp<input inputMode="tel" onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+92 300 1234567" value={profile.phone} /></label>
            <label>City<input onChange={(event) => setProfile({ ...profile, city: event.target.value })} value={profile.city} /></label>
            <label>My timezone<select onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} value={profile.timezone}>{SESSION_TIMEZONES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}{SESSION_TIMEZONES.some((item) => item.value === profile.timezone) ? null : <option value={profile.timezone}>{profile.timezone}</option>}</select></label>
            <label>Preferred language<input onChange={(event) => setProfile({ ...profile, preferredLanguage: event.target.value })} placeholder="Urdu, English…" value={profile.preferredLanguage} /></label>
            <label>Session reminders<select onChange={(event) => setProfile({ ...profile, reminderPreference: event.target.value })} value={profile.reminderPreference}><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="none">No reminders</option></select></label>
            <h2 className="wide-field client-form-head">Emergency contact</h2>
            <label>Name<input onChange={(event) => setProfile({ ...profile, emergencyContactName: event.target.value })} value={profile.emergencyContactName} /></label>
            <label>Relationship<input onChange={(event) => setProfile({ ...profile, emergencyContactRelationship: event.target.value })} placeholder="e.g. sister, friend" value={profile.emergencyContactRelationship} /></label>
            <label>Phone<input inputMode="tel" onChange={(event) => setProfile({ ...profile, emergencyContactPhone: event.target.value })} placeholder="+92 300 1234567" value={profile.emergencyContactPhone} /></label>
            <small className="wide-field form-context">Your therapist contacts this person only if they believe you are at serious risk. Your details update your upcoming sessions and your therapist&apos;s record.</small>
            <div className="wide-field profile-submit-bar"><button disabled={busy} type="submit">{busy ? "Saving…" : "Save my details"}</button></div>
          </form>
        </article>

        {/* PRIVACY */}
        <article className="admin-panel dash-stack" id="privacy">
          <section className="dash-card">
            <div className="dash-head"><h2>Consents you have given</h2></div>
            {data.referrals.some((item) => item.consentAt) || data.care.some((item) => item.consentRecordedAt) || pendingConsent.length ? (
              <ul className="dash-rows">
                {pendingConsent.map((item) => <Row actions={<a href={item.consentPath}>Review match</a>} key={item.id} title="Waiting for your decision"><small>{item.stage}</small></Row>)}
                {data.referrals.filter((item) => item.consentAt).map((item) => <Row key={item.id} status={<small>Given {dateOnly(item.consentAt)}</small>} title={`Sharing your contact details with ${nameOf(item.therapistId)}`}><small>{item.consentScope ? pretty(item.consentScope) : "Matching and scheduling"}</small></Row>)}
                {data.care.filter((item) => item.consentRecordedAt).map((item) => <Row key={item.id} status={<small>Recorded {dateOnly(item.consentRecordedAt)}</small>} title={`Clinical record with ${nameOf(item.therapistId)}`}><small>Session records, questionnaires and documents</small></Row>)}
              </ul>
            ) : <p className="account-muted">No consents are recorded yet.</p>}
          </section>
          <section className="dash-card">
            <div className="client-privacy-grid">
              <section><h3>What you can see here</h3><ul><li>Your sessions, join pages and fees</li><li>Questionnaires and your scores</li><li>Goals and documents your therapist shares</li><li>Requests you send and their status</li></ul></section>
              <section><h3>What stays with your therapist</h3><ul><li>Session notes and private psychotherapy notes</li><li>Clinical formulation and risk assessments</li><li>Coordinator notes about scheduling</li></ul><p>The MindEase care team can read your goals and treatment plan so your care is well coordinated. They cannot read the items above, except their own scheduling notes. You can ask for a copy of your records at any time.</p></section>
            </div>
          </section>
          <section className="dash-card">
            <div className="dash-actions">
              <button className="secondary" onClick={downloadData} type="button">Download my portal data</button>
              <button className="secondary" onClick={() => startRequest("records")} type="button">Request a copy of my records</button>
              <button className="secondary" onClick={() => startRequest("consent")} type="button">Change or withdraw consent</button>
            </div>
            <p className="account-muted dash-foot">Read the full <Link href="/privacy">privacy notice</Link> and <Link href="/terms">terms</Link>.</p>
          </section>
        </article>

        {/* SECURITY */}
        <article className="admin-panel dash-stack" id="security">
          <div className="dash-split even">
            <section className="dash-card">
              <div className="dash-head"><div><h2>Sign-in email</h2><p>{data.account.email}{data.account.pendingEmail ? ` · waiting for confirmation: ${data.account.pendingEmail}` : ""}</p></div></div>
              <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); void send("/api/client/account", "PATCH", { action: "change_email", newEmail: security.newEmail, currentPassword: security.emailPassword }, "Email change started.").then((ok) => ok && setSecurity({ ...security, newEmail: "", emailPassword: "" })); }}>
                <label>New email<input autoComplete="email" onChange={(event) => setSecurity({ ...security, newEmail: event.target.value })} required type="email" value={security.newEmail} /></label>
                <label>Current password<input autoComplete="current-password" onChange={(event) => setSecurity({ ...security, emailPassword: event.target.value })} required type="password" value={security.emailPassword} /><small>Your sign-in email changes straight away.</small></label>
                <button disabled={busy} type="submit">Change email</button>
              </form>
            </section>
            <section className="dash-card">
              <div className="dash-head"><div><h2>Password</h2><p>At least 8 characters, with a letter and a number.</p></div></div>
              <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); if (security.newPassword !== security.confirmPassword) { setError("New passwords do not match."); return; } void send("/api/client/account", "PATCH", { action: "change_password", currentPassword: security.currentPassword, newPassword: security.newPassword }, "Password changed.").then((ok) => ok && setSecurity({ ...security, currentPassword: "", newPassword: "", confirmPassword: "" })); }}>
                <label>Current password<input autoComplete="current-password" onChange={(event) => setSecurity({ ...security, currentPassword: event.target.value })} required type="password" value={security.currentPassword} /></label>
                <label>New password<input autoComplete="new-password" minLength={8} onChange={(event) => setSecurity({ ...security, newPassword: event.target.value })} required type="password" value={security.newPassword} /></label>
                <label>Confirm new password<input autoComplete="new-password" minLength={8} onChange={(event) => setSecurity({ ...security, confirmPassword: event.target.value })} required type="password" value={security.confirmPassword} /></label>
                <button disabled={busy} type="submit">Change password</button>
              </form>
            </section>
          </div>
          <p className="account-muted">Using a shared or public device? Always sign out when you finish. If you think someone else has used your account, change your password and tell the care coordinator.</p>
        </article>
      </section>
    </DashboardShell>
  );
}

function PaymentStatusLabel({ status }: { status: PaymentStatus }) {
  return <span className={`client-pay client-pay-${status}`}>{PAYMENT_LABEL[status]}</span>;
}

function SessionRow({ session, therapist, zone, now, upcoming, onRequest }: { session: Session; therapist: string; zone: string; now: number; upcoming?: boolean; onRequest: (type: string, id?: string) => void }) {
  const when = session.scheduledAt ? formatInZone(session.scheduledAt, zone) : "Time to be confirmed";
  return (
    <Row
      actions={upcoming ? <>
        {session.joinPath ? <a href={session.joinPath}>Join page</a> : null}
        <PopMenu label={`Change the session on ${when}`}>
          <button onClick={() => onRequest("reschedule", session.id)} type="button">Ask to reschedule</button>
          <button className="danger" onClick={() => onRequest("cancel", session.id)} type="button">Ask to cancel</button>
        </PopMenu>
      </> : null}
      lead={<DateTile iso={session.scheduledAt} zone={zone} />}
      status={<Status tone={upcoming ? "info" : STATUS_TONE[session.status]}>{(upcoming && relative(session.scheduledAt, now)) || pretty(session.status)}</Status>}
      title={when}
    >
      <small>{therapist} · {session.durationMinutes} min · {session.mode === "in_person" ? "In person" : "Online"}</small>
      {session.scheduledAt && session.timezone && session.timezone !== zone ? <small>Booked in {session.timezone}: {formatInZone(session.scheduledAt, session.timezone)}</small> : null}
      {session.cancelledReason ? <small>Reason: {session.cancelledReason}</small> : null}
    </Row>
  );
}
