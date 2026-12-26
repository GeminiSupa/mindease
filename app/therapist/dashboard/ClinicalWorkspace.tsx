"use client";

import { useEffect, useRef, useState } from "react";
import { Empty, Row, Status, TaskRow } from "../../components/DashboardUI";
import { whenLabel } from "../../dashboard-format";
import type { Appointment } from "./SessionsPanel";

const sentence = (value: string) => value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

type CaseSummary = {
  id: string; appointment_id: string; session_ids?: string[]; client_id?: string | null; client_name: string; status: string; risk_level: string; goals?: string; formulation?: string; treatment_plan?: string; risk_plan?: string;
  share_goals_with_client?: boolean; preferred_name?: string | null; pronouns?: string | null; client_email?: string | null; client_phone?: string | null; date_of_birth?: string | null;
  emergency_contact_name?: string | null; emergency_contact_relationship?: string | null; emergency_contact_phone?: string | null;
};
type CaseDetail = { clinicalCase: CaseSummary; intake?: Record<string, string> | null; notes?: Array<Record<string, string>>; assessments?: Array<Record<string, unknown>>; documents?: Array<Record<string, unknown>>; portalLinked?: boolean };

const emptyIntake = { currentSymptoms: "", symptomOnset: "", previousTreatment: "", medicalHistory: "", medications: "", substanceUse: "", familyHistory: "", socialContext: "", strengthsResources: "", riskAssessment: "", protectiveFactors: "" };
/** Field names that match the chosen note format, so DAP and BIRP notes are not labelled as SOAP. */
function noteFieldLabel(key: string, format: string) {
  if (key === "subjective" && format === "DAP") return "Data (what the client reported)";
  if (key === "subjective" && format === "BIRP") return "Behaviour (what the client reported)";
  if (key === "clientResponse") return "Client response";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const emptyClient = { clientName: "", preferredName: "", pronouns: "", clientEmail: "", clientPhone: "", dateOfBirth: "", emergencyContactName: "", emergencyContactRelationship: "", emergencyContactPhone: "", status: "active" };
const clientFields: Array<[keyof typeof emptyClient, string, string]> = [
  ["clientName", "Legal / full name", "text"], ["preferredName", "Preferred name", "text"], ["pronouns", "Pronouns", "text"], ["dateOfBirth", "Date of birth", "date"],
  ["clientEmail", "Email", "email"], ["clientPhone", "Phone / WhatsApp", "tel"], ["emergencyContactName", "Emergency contact", "text"],
  ["emergencyContactRelationship", "Relationship", "text"], ["emergencyContactPhone", "Emergency contact phone", "tel"],
];
/** Every session with the same client belongs to one case. */
const sessionsOf = (item: CaseSummary) => item.session_ids ?? [item.appointment_id];
const documentCategories = ["intake", "assessment", "referral", "medical", "consent", "homework", "other"];
const emptyNote = { noteType: "progress", format: "DAP", subjective: "", objective: "", assessment: "", plan: "", interventions: "", clientResponse: "", riskLevel: "low" };

const noteFields: Array<[string, string]> = [["subjective", "Subjective"], ["objective", "Objective"], ["assessment", "Assessment"], ["plan", "Plan"], ["interventions", "Interventions"], ["client_response", "Client response"]];

type Page = "note" | "timeline" | "plan" | "history" | "measures" | "documents" | "client";
const pages: Array<{ id: Page; label: string }> = [
  { id: "note", label: "Write note" }, { id: "timeline", label: "Past notes" }, { id: "plan", label: "Treatment plan" }, { id: "history", label: "Intake history" },
  { id: "measures", label: "Questionnaires" }, { id: "documents", label: "Documents" }, { id: "client", label: "Client details" },
];

type SavedForms = { plan: { goals: string; formulation: string; treatmentPlan: string; riskLevel: string; riskPlan: string; shareGoalsWithClient: boolean }; client: typeof emptyClient; intake: typeof emptyIntake };

const problemText = (reason: unknown, fallback: string) =>
  reason instanceof TypeError ? "MindEase could not be reached. Your text is still here, so check your connection and try again." : reason instanceof Error && reason.message ? reason.message : fallback;

type Props = { appointments: Appointment[]; onNoteSigned: () => void; /** A session the therapist chose to write a note for. */ target: { appointmentId: string } | null };

export default function ClinicalWorkspace({ appointments, onNoteSigned, target }: Props) {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [caseId, setCaseId] = useState("");
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [intake, setIntake] = useState(emptyIntake);
  const [note, setNote] = useState(emptyNote);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [plan, setPlan] = useState({ goals: "", formulation: "", treatmentPlan: "", riskLevel: "not_assessed", riskPlan: "", shareGoalsWithClient: false });
  const [client, setClient] = useState(emptyClient);
  const [uploadCategory, setUploadCategory] = useState("other");
  const [newCaseFor, setNewCaseFor] = useState("");
  const [noteSession, setNoteSession] = useState("");
  const [jottings, setJottings] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [noteBeforeAi, setNoteBeforeAi] = useState<typeof emptyNote | null>(null);
  const [saved, setSaved] = useState<SavedForms | null>(null);
  const [assessmentLink, setAssessmentLink] = useState("");
  /** The case on screen now. Answers that arrive for another case are ignored. */
  const openCaseId = useRef("");
  const [page, setPage] = useState<Page>("note");
  const [addingCase, setAddingCase] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const currentCase = cases.find((item) => item.id === caseId);
  const caseSessions = currentCase ? appointments.filter((appointment) => sessionsOf(currentCase).includes(appointment.id)) : [];
  const sessionForNote = caseSessions.find((item) => item.id === noteSession) ?? caseSessions.find((item) => !item.noteSigned && item.status !== "cancelled") ?? caseSessions[0];
  const noteStarted = Boolean(jottings.trim()) || (["subjective", "objective", "assessment", "plan", "interventions", "clientResponse"] as const).some((key) => note[key].trim());
  const differs = (form: keyof SavedForms, value: unknown) => Boolean(detail && saved) && JSON.stringify(saved?.[form]) !== JSON.stringify(value);
  /** Pages holding text that is not saved yet. Their tab says so, because only one page shows at a time. */
  const unsavedPages: Partial<Record<Page, boolean>> = { note: Boolean(detail) && noteStarted, plan: differs("plan", plan), client: differs("client", client), history: differs("intake", intake) };
  const unsaved = Object.values(unsavedPages).some(Boolean);

  // Closing the tab with an unsigned note asks first.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  /** Typing fixes the note to the session shown, so a refresh cannot move it to another one. */
  function changeNote(change: Partial<typeof emptyNote>) {
    if (sessionForNote && !noteSession) setNoteSession(sessionForNote.id);
    setNote((current) => ({ ...current, ...change }));
  }

  async function request(body: Record<string, unknown>) {
    const response = await fetch("/api/therapist/clinical", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error ?? "Could not save clinical record.");
    return result;
  }
  async function draftNoteWithAi() {
    const forCase = caseId;
    setAiBusy(true); setError(""); setNotice("");
    setAiMessage({ ok: true, text: "Drafting your note… this can take up to 30 seconds. Please keep this page open." });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch("/api/therapist/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "draft_note", jottings, format: note.format, noteType: note.noteType }), signal: controller.signal });
      const body = (await response.json().catch(() => ({}))) as { fields?: Partial<typeof emptyNote>; error?: string };
      if (response.status === 403) throw new Error("You were signed out. Copy your jottings somewhere safe, refresh the page and sign in again.");
      if (!response.ok || !body.fields) throw new Error(body.error ?? "The AI could not draft this note.");
      // Only fill fields the AI wrote something for, so text you already typed is never wiped.
      const filled = Object.entries(body.fields).filter(([, value]) => typeof value === "string" && value.trim());
      if (!filled.length) throw new Error("The AI found nothing to sort into the note. Add a little more detail to your jottings and try again.");
      if (openCaseId.current !== forCase) return;
      setNoteBeforeAi(note);
      changeNote(Object.fromEntries(filled));
      setAiMessage({ ok: true, text: `Done. ${filled.length} ${filled.length === 1 ? "field was" : "fields were"} filled in below. Read and correct every field before you sign.` });
      window.setTimeout(() => document.getElementById("clinical-note-fields")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (reason) {
      const aborted = reason instanceof DOMException && reason.name === "AbortError";
      setAiMessage({ ok: false, text: aborted ? "The AI took too long. Nothing was changed. Please try again." : reason instanceof TypeError ? "Could not reach MindEase. Check your internet connection; nothing was changed." : reason instanceof Error ? reason.message : "The AI could not draft this note." });
    } finally { window.clearTimeout(timer); setAiBusy(false); }
  }
  async function loadCases() {
    try {
      const response = await fetch("/api/therapist/clinical", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error();
      const list: CaseSummary[] = body.cases ?? [];
      setCases(list); return list;
    } catch { setError("Your client cases could not be loaded. Refresh the page to try again."); return null; }
  }
  async function fetchCase(id: string) {
    const response = await fetch(`/api/therapist/clinical?caseId=${encodeURIComponent(id)}`, { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error ?? "Could not load case.");
    return body as CaseDetail;
  }
  const mayLeaveCase = () => !unsaved || window.confirm("You have unsaved text for this client. Leave it without saving?");

  /** Shows another client's case. The previous record leaves the screen first, so it can never be saved into this one. */
  async function openCase(id: string) {
    openCaseId.current = id;
    setCaseId(id); setDetail(null); setError(""); setNotice(""); setAssessmentLink("");
    setNote(emptyNote); setNoteSession(""); setJottings(""); setNoteBeforeAi(null); setAiMessage(null);
    setSaved(null); setPage("note"); setAddingCase(false);
    if (!id) return;
    try {
      const body = await fetchCase(id);
      // Another client was chosen while this one was loading.
      if (openCaseId.current !== id) return;
      const record = body.clinicalCase;
      const forms: SavedForms = {
        plan: { goals: record.goals ?? "", formulation: record.formulation ?? "", treatmentPlan: record.treatment_plan ?? "", riskLevel: record.risk_level ?? "not_assessed", riskPlan: record.risk_plan ?? "", shareGoalsWithClient: record.share_goals_with_client === true },
        client: { clientName: record.client_name ?? "", preferredName: record.preferred_name ?? "", pronouns: record.pronouns ?? "", clientEmail: record.client_email ?? "", clientPhone: record.client_phone ?? "", dateOfBirth: record.date_of_birth ?? "", emergencyContactName: record.emergency_contact_name ?? "", emergencyContactRelationship: record.emergency_contact_relationship ?? "", emergencyContactPhone: record.emergency_contact_phone ?? "", status: record.status ?? "active" },
        intake: Object.fromEntries(Object.keys(emptyIntake).map((key) => [key, body.intake?.[key.replace(/[A-Z]/g, (letter: string) => `_${letter.toLowerCase()}`)] ?? ""])) as typeof emptyIntake,
      };
      setPlan(forms.plan); setClient(forms.client); setIntake(forms.intake); setSaved(forms);
      setDetail(body);
    } catch (reason) {
      if (openCaseId.current !== id) return;
      openCaseId.current = "";
      setCaseId("");
      setError(problemText(reason, "Could not load case."));
    }
  }
  /** Updates the lists after a save. The forms stay as they are, because they may hold unsaved text. */
  async function refreshCase(id: string) {
    try {
      const body = await fetchCase(id);
      if (openCaseId.current === id) setDetail(body);
    } catch { setError("Saved, but this case could not refresh. Open it again to see the latest details."); }
  }
  useEffect(() => { queueMicrotask(() => void loadCases()); }, []);

  async function openSession(appointmentId: string) {
    setError(""); setNotice("");
    const list = await loadCases();
    if (!list) return;
    const match = list.find((item) => sessionsOf(item).includes(appointmentId));
    if (!match) {
      if (!mayLeaveCase()) return;
      await openCase(""); setNewCaseFor(appointmentId); setAddingCase(true);
      setNotice("This client has no case yet. Confirm their consent below, then open the case to write your note.");
      return;
    }
    if (match.id !== caseId) {
      if (!mayLeaveCase()) return;
      await openCase(match.id);
    } else if (noteStarted && sessionForNote?.id !== appointmentId && !window.confirm("You have an unsaved note for another session with this client. Use that text for the session you chose?")) return;
    setNoteSession(appointmentId); setPage("note");
    requestAnimationFrame(() => document.getElementById("clinical-note")?.scrollIntoView({ block: "start" }));
  }
  // Runs once for each session the therapist picks elsewhere in the dashboard.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (target) queueMicrotask(() => void openSession(target.appointmentId)); }, [target]);

  async function createCase() {
    const appointmentId = newCaseFor;
    if (!appointmentId || !mayLeaveCase()) return;
    setBusy(true); setError("");
    try { const result = await request({ action: "create_case", appointmentId, consent: consentConfirmed }); await loadCases(); await openCase(result.clinicalCase.id); setNoteSession(appointmentId); setNewCaseFor(""); setConsentConfirmed(false); setNotice("Case opened and consent recorded. You can now write your note and treatment plan."); }
    catch (err) { setError(problemText(err, "Could not open case.")); } finally { setBusy(false); }
  }
  async function save(action: string, payload: Record<string, unknown>, form?: Partial<SavedForms>) {
    const id = caseId;
    setBusy(true); setError(""); setNotice(""); setAssessmentLink("");
    try {
      const result = await request({ action, caseId: id, ...payload });
      setNotice(action === "assign_assessment" ? "Secure link created. Copy it below and send it to your client." : action === "add_note" ? "Note signed and saved." : "Clinical record saved.");
      if (action === "add_note") onNoteSigned();
      if (action === "update_client") void loadCases();
      if (openCaseId.current !== id) return;
      if (action === "assign_assessment") setAssessmentLink(`${window.location.origin}${result.assessmentUrl}`);
      if (action === "add_note") { setNote(emptyNote); setJottings(""); setNoteBeforeAi(null); setAiMessage(null); }
      if (form) setSaved((current) => (current ? { ...current, ...form } : current));
      await refreshCase(id);
    } catch (err) { setError(problemText(err, "Could not save record.")); } finally { setBusy(false); }
  }
  async function upload(file: File, category: string) {
    const id = caseId;
    setBusy(true); setError(""); setNotice("");
    const form = new FormData(); form.set("file", file); form.set("caseId", id); form.set("category", category);
    try { const response = await fetch("/api/therapist/clinical-documents", { method: "POST", body: form }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error ?? (response.status === 413 ? "This file is too large. Choose a smaller one." : "Upload failed.")); setNotice("Private document uploaded."); await refreshCase(id); }
    catch (err) { setError(problemText(err, "Upload failed.")); } finally { setBusy(false); }
  }
  async function shareDocument(id: string, shared: boolean) {
    setBusy(true); setError(""); setNotice("");
    try { const response = await fetch("/api/therapist/clinical-documents", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, shared }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); setNotice(shared ? "Document shared. The client can open it in their portal." : "Document is private again."); await refreshCase(caseId); }
    catch (err) { setError(problemText(err, "Could not change sharing.")); } finally { setBusy(false); }
  }
  async function openDocument(id: string) {
    setError("");
    // The tab opens straight away: browsers block one that opens after waiting for the server.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const response = await fetch(`/api/therapist/clinical-documents?id=${encodeURIComponent(id)}`); const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      if (tab) tab.location.href = body.url; else setError("Your browser blocked the new tab. Allow pop-ups for MindEase, then try again.");
    } catch (err) { tab?.close(); setError(problemText(err, "Could not open document.")); }
  }

  const unlinked = appointments.filter((appointment) => appointment.status !== "cancelled" && !cases.some((item) => sessionsOf(item).includes(appointment.id)));
  const sessionTimes = new Map(appointments.map((item) => [item.id, item.time]));
  const caseForm = addingCase || !cases.length;
  return <article className="admin-panel dash-stack" id="clinical-records">
    {error ? <p className="admin-error" role="alert">{error}</p> : null}{notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
    <section className="dash-card">
      <div className="clinical-bar">
        <label>Client<select disabled={busy || aiBusy} onChange={(event) => { if (mayLeaveCase()) void openCase(event.target.value); }} value={caseId}><option value="">{cases.length ? "Choose a client…" : "No cases opened yet"}</option>{cases.map((item) => <option key={item.id} value={item.id}>{item.client_name} ({sentence(item.status).toLowerCase()})</option>)}</select></label>
        {cases.length ? <div className="dash-actions"><button aria-expanded={addingCase} className={addingCase ? "secondary" : undefined} onClick={() => setAddingCase(!addingCase)} type="button">{addingCase ? "Close" : "Open a new case"}</button></div> : null}
      </div>
      {caseForm ? <form className="admin-form-grid single client-form-head dash-foot" onSubmit={(event) => { event.preventDefault(); void createCase(); }}>
        <h2>Open a new case</h2>
        <label>Client and session<select disabled={busy} onChange={(event) => setNewCaseFor(event.target.value)} value={newCaseFor}><option value="">Choose a session…</option>{unlinked.map((appointment) => <option key={appointment.id} value={appointment.id}>{appointment.client}, {whenLabel(appointment.time)}</option>)}</select></label>
        <label className="clinical-consent"><input checked={consentConfirmed} onChange={(event) => setConsentConfirmed(event.target.checked)} type="checkbox" /><span><strong>Client consent confirmed</strong><small>Required for clinical records, assessments and documents.</small></span></label>
        <button disabled={busy || !consentConfirmed || !newCaseFor} type="submit">Open case</button>
      </form> : null}
    </section>

    {detail ? <section className="dash-card">
      <nav aria-label="Client record" className="clinical-tabs">{pages.map((item) => <button aria-pressed={page === item.id} key={item.id} onClick={() => setPage(item.id)} type="button">{item.label}{unsavedPages[item.id] ? <b> · unsaved</b> : null}</button>)}</nav>

      <div className="clinical-page" hidden={page !== "note"} id="clinical-note"><form className="admin-form-grid two tight" onSubmit={(event) => { event.preventDefault(); void save("add_note", { ...note, appointmentId: sessionForNote?.id, sign: true }); }}>
        {caseSessions.length ? <label className="wide-phone">Session<select onChange={(event) => setNoteSession(event.target.value)} value={sessionForNote?.id ?? ""}>{caseSessions.map((item) => <option key={item.id} value={item.id}>{whenLabel(item.time)}{item.noteSigned ? " (note signed)" : ""}</option>)}</select></label> : null}
        <label className="wide-phone">Record type<select value={note.noteType} onChange={(event) => changeNote({ noteType: event.target.value })}><option value="progress">Progress note</option><option value="psychotherapy">Private psychotherapy note</option><option value="risk">Risk review</option><option value="consultation">Consultation</option><option value="discharge">Discharge summary</option></select></label>
        <label>Format<select value={note.format} onChange={(event) => changeNote({ format: event.target.value })}><option>DAP</option><option>SOAP</option><option>BIRP</option><option value="free">Free form</option></select></label>
        <label>Risk level<select value={note.riskLevel} onChange={(event) => changeNote({ riskLevel: event.target.value })}><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="imminent">Imminent</option></select></label>
        <div className="ai-note-box wide-field">
          <label>✨ Quick jottings for AI (optional)<textarea aria-busy={aiBusy} placeholder="e.g. 2nd session. Reports sleeping better, still panics before work meetings. Practised box breathing, engaged well. Homework: thought record x3. No risk concerns." readOnly={aiBusy} value={jottings} onChange={(event) => { setJottings(event.target.value); setAiMessage(null); changeNote({}); }} /></label>
          {jottings.trim().length > 0 && jottings.trim().length < 15 ? <span className="field-meta">Write a little more ({15 - jottings.trim().length} more characters) to use the AI.</span> : null}
          <small>The AI sorts your jottings into the {note.format === "free" ? "note" : note.format} fields below. Leave out names and contact details; emails and phone numbers are removed before sending. It adds nothing you didn&apos;t write, and nothing is saved until you sign.</small>
          <div className="share-row">
            <button className="ai-assist-button" disabled={aiBusy || busy || jottings.trim().length < 15} onClick={() => void draftNoteWithAi()} type="button">{aiBusy ? "Drafting… please wait" : "Draft note fields with AI"}</button>
            {noteBeforeAi && !aiBusy ? <button className="secondary" onClick={() => { setNote(noteBeforeAi); setNoteBeforeAi(null); setAiMessage({ ok: true, text: "The note fields are back to how they were." }); }} type="button">Undo AI draft</button> : null}
          </div>
          {aiMessage ? <p aria-live="polite" className={`inline-message ${aiMessage.ok ? "ok" : "bad"}`} role={aiMessage.ok ? "status" : "alert"}>{aiMessage.text}</p> : null}
        </div>
        <span className="wide-field" id="clinical-note-fields" />
        {(["subjective", "objective", "assessment", "plan", "interventions", "clientResponse"] as const).map((key) => <label key={key}>{noteFieldLabel(key, note.format)}<textarea aria-busy={aiBusy} readOnly={aiBusy} value={note[key]} onChange={(event) => changeNote({ [key]: event.target.value })} /></label>)}
        <div className="profile-submit-bar wide-field"><span className="profile-submit-summary">Only you can read session notes.</span><button disabled={busy} type="submit">Sign and save note</button></div></form></div>

      <div className="clinical-page" hidden={page !== "timeline"}>
        {(detail.notes ?? []).length ? <ul className="dash-rows">{(detail.notes ?? []).map((item) => <Row
          below={<details className="dash-help"><summary>Read note</summary>{noteFields.filter(([key]) => item[key]).map(([key, name]) => <p className="clinical-note-text" key={key}><b>{name}</b>{item[key]}</p>)}</details>}
          key={item.id}
          status={<Status tone={item.signed_at ? "ok" : "warn"}>{item.signed_at ? "Signed" : "Draft"}</Status>}
          title={`${sentence(item.note_type)} note · ${item.format}`}
        ><small>{sessionTimes.has(item.appointment_id) ? `Session on ${whenLabel(sessionTimes.get(item.appointment_id))}. ` : ""}{item.signed_at ? `Signed ${whenLabel(item.signed_at)}` : ""}</small></Row>)}</ul> : <Empty title="No notes yet">Notes you sign appear here.</Empty>}
      </div>

      <div className="clinical-page" hidden={page !== "plan"}>
        <p className="account-muted">The MindEase team can read the goals and treatment plan. They cannot see the formulation, risk level or safety plan.</p>
        <form className="admin-form-grid two" onSubmit={(event) => { event.preventDefault(); void save("update_plan", plan, { plan }); }}>
          <label>Collaborative goals<textarea value={plan.goals} onChange={(event) => setPlan((current) => ({ ...current, goals: event.target.value }))} /></label>
          <label>Treatment plan<textarea value={plan.treatmentPlan} onChange={(event) => setPlan((current) => ({ ...current, treatmentPlan: event.target.value }))} /></label>
          <label>Clinical formulation<textarea value={plan.formulation} onChange={(event) => setPlan((current) => ({ ...current, formulation: event.target.value }))} /></label>
          <label>Safety/risk plan<textarea value={plan.riskPlan} onChange={(event) => setPlan((current) => ({ ...current, riskPlan: event.target.value }))} /></label>
          <label>Current risk level<select value={plan.riskLevel} onChange={(event) => setPlan((current) => ({ ...current, riskLevel: event.target.value }))}><option value="not_assessed">Not assessed</option><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="imminent">Imminent</option></select></label>
          <label className="clinical-consent wide-field"><input checked={plan.shareGoalsWithClient} onChange={(event) => setPlan((current) => ({ ...current, shareGoalsWithClient: event.target.checked }))} type="checkbox" /><span><strong>Show collaborative goals in the client portal</strong><small>Only the goals are shown. Formulation, risk plan and notes stay private.</small></span></label>
          <button disabled={busy} type="submit">Save treatment plan</button></form>
      </div>

      <div className="clinical-page" hidden={page !== "history"}><form className="admin-form-grid two" onSubmit={(event) => { event.preventDefault(); void save("save_intake", intake, { intake }); }}>
        {Object.entries(intake).map(([key, value]) => <label key={key}>{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`).replace(/^./, (letter) => letter.toUpperCase())}<textarea value={value} onChange={(event) => setIntake((current) => ({ ...current, [key]: event.target.value }))} /></label>)}
        <div className="profile-submit-bar wide-field"><button disabled={busy} type="submit">Save intake history</button></div></form></div>

      <div className="clinical-page" hidden={page !== "measures"}>
        <p className="account-muted">Send validated screeners as decision-support, never as a stand-alone diagnosis.</p>
        <div className="dash-actions"><button className="secondary" disabled={busy} onClick={() => void save("assign_assessment", { instrument: "PHQ-9" })} type="button">Create PHQ-9 link</button><button className="secondary" disabled={busy} onClick={() => void save("assign_assessment", { instrument: "GAD-7" })} type="button">Create GAD-7 link</button></div>
        {assessmentLink ? <div className="session-box"><label>Link for your client<input onFocus={(event) => event.target.select()} readOnly value={assessmentLink} /></label><div className="dash-actions"><button onClick={() => void navigator.clipboard.writeText(assessmentLink).then(() => setNotice("Link copied."), () => setError("Copy did not work. Select the link and copy it."))} type="button">Copy link</button></div></div> : null}
        <ul className="dash-rows">{(detail.assessments ?? []).map((item) => {
          const result = Array.isArray(item.assessment_responses) ? (item.assessment_responses[0] as Record<string, unknown> | undefined) : undefined;
          return <Row key={String(item.id)} status={<Status tone={result?.risk_flag ? "danger" : item.completed_at ? "ok" : "warn"}>{result?.risk_flag ? "Risk flag: review promptly" : item.completed_at ? "Completed" : "Awaiting client"}</Status>} title={String(item.instrument)}>
            <small>{result ? `Score ${String(result.total_score)} · ${String(result.severity)} · ` : ""}{item.completed_at ? whenLabel(String(item.completed_at)) : sentence(String(item.status))}</small>
          </Row>;
        })}</ul>
      </div>

      <div className="clinical-page" hidden={page !== "documents"}>
        <p className="account-muted">Documents are private by default. Share homework, worksheets or consent forms with the client portal when appropriate.</p>
        <div className="admin-form-grid two"><label>Category<select value={uploadCategory} onChange={(event) => setUploadCategory(event.target.value)}>{documentCategories.map((item) => <option key={item} value={item}>{item.charAt(0).toUpperCase() + item.slice(1)}</option>)}</select></label><label>Upload PDF, DOCX or image<input accept="application/pdf,.docx,image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, uploadCategory); event.target.value = ""; }} type="file" /></label></div>
        <ul className="dash-rows">{(detail.documents ?? []).map((item) => <Row
          actions={<><button className="secondary" onClick={() => void openDocument(String(item.id))} type="button">Open</button><button className="secondary" disabled={busy} onClick={() => void shareDocument(String(item.id), !item.shared_with_client)} type="button">{item.shared_with_client ? "Stop sharing" : "Share with client"}</button></>}
          key={String(item.id)}
          status={<Status tone={item.shared_with_client ? "info" : "neutral"}>{item.shared_with_client ? "Shared with client" : "Private"}</Status>}
          title={String(item.file_name)}
        ><small>{sentence(String(item.category))} · {Math.ceil(Number(item.file_size) / 1024)} KB</small></Row>)}</ul>
      </div>

      <div className="clinical-page" hidden={page !== "client"}>
        <p className="account-muted">{detail.portalLinked ? "Client portal active: the client sees sessions, questionnaires, and only the goals and documents you share." : "No client portal linked. The clinic coordinator can create one."}</p>
        <form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); void save("update_client", client, { client }); }}>
          {clientFields.map(([key, labelText, type]) => <label key={key}>{labelText}<input required={key === "clientName"} type={type} value={client[key]} onChange={(event) => setClient((current) => ({ ...current, [key]: event.target.value }))} /></label>)}
          <label>Case status<select value={client.status} onChange={(event) => setClient((current) => ({ ...current, status: event.target.value }))}><option value="active">Active</option><option value="paused">Paused</option><option value="discharged">Discharged</option><option value="transferred">Transferred</option></select></label>
          <div className="profile-submit-bar wide-field"><button disabled={busy} type="submit">Save client details</button></div>
        </form>
      </div>
    </section> : caseId ? <p className="account-muted" role="status">Loading this client&apos;s record…</p> : cases.length ? <section className="dash-card">
      <div className="dash-head"><h2>Your clients</h2></div>
      <ul className="dash-tasks">{cases.map((item) => <TaskRow detail={`${sentence(item.status)} · ${sessionsOf(item).length} ${sessionsOf(item).length === 1 ? "session" : "sessions"}`} icon="person" key={item.id} onClick={() => { if (mayLeaveCase()) void openCase(item.id); }} title={item.client_name} />)}</ul>
    </section> : null}
    <p className="account-muted">Open one case for each client. Session notes, history and risk records stay with you. The MindEase team can read only the goals and treatment plan.</p>
  </article>;
}
