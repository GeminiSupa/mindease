import {
  getRows,
  getRowsResult,
  json,
  readBody,
  requireTherapist,
  type RecordLike,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
  writeAuditLog,
} from "../../_utils/mindease";

async function ownedAppointment(therapistId: string, appointmentId: string) {
  const rows = await getRows("appointments", `id=eq.${encodeURIComponent(appointmentId)}&therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,therapist_id,client_id,lead_id,referral_id,client_name,client_email,concern&limit=1`);
  return rows[0];
}

/** Sessions belong to the same client when they share a referral, coordinator record or portal account. */
function sameClient(a: RecordLike, b: RecordLike) {
  return a.id === b.id || ["referral_id", "lead_id", "client_id"].some((key) => a[key] && a[key] === b[key]);
}

/** Adds the ids of every session that belongs to each case, oldest session last. */
async function withSessions(therapistId: string, cases: RecordLike[]) {
  if (!cases.length) return [];
  const sessions = await getRows("appointments", `therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,client_id,lead_id,referral_id&order=scheduled_at.desc.nullslast&limit=1000`);
  return cases.map((item) => {
    const first = sessions.find((row) => row.id === item.appointment_id);
    return { ...item, session_ids: first ? sessions.filter((row) => sameClient(first, row)).map((row) => row.id) : [item.appointment_id] };
  });
}

async function ownedCase(therapistId: string, caseId: string) {
  const rows = await getRows("clinical_cases", `id=eq.${encodeURIComponent(caseId)}&therapist_id=eq.${encodeURIComponent(therapistId)}&select=*&limit=1`);
  return rows[0];
}

export async function GET(request: Request) {
  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);
  const therapistId = value(session.therapist, ["id"]);
  const caseId = new URL(request.url).searchParams.get("caseId") ?? "";

  if (!caseId) {
    const { rows: cases, error } = await getRowsResult("clinical_cases", `therapist_id=eq.${encodeURIComponent(therapistId)}&select=*&order=updated_at.desc&limit=500`);
    if (error) return json({ error: "Your client cases could not be loaded. Please try again." }, 502);
    return json({ cases: await withSessions(therapistId, cases) });
  }
  const clinicalCase = await ownedCase(therapistId, caseId);
  if (!clinicalCase) return json({ error: "Clinical case not found." }, 404);

  const [intakes, notes, assignments, documents] = await Promise.all([
    getRowsResult("clinical_intakes", `case_id=eq.${encodeURIComponent(caseId)}&select=*&limit=1`),
    getRowsResult("clinical_notes", `case_id=eq.${encodeURIComponent(caseId)}&select=*&order=created_at.desc&limit=100`),
    getRows("assessment_assignments", `case_id=eq.${encodeURIComponent(caseId)}&select=*,assessment_responses(*)&order=created_at.desc&limit=100`),
    getRows("clinical_documents", `case_id=eq.${encodeURIComponent(caseId)}&select=*&order=created_at.desc&limit=100`),
  ]);
  // An empty form after a failed read could be saved over the real history, so stop here instead.
  if (intakes.error || notes.error) return json({ error: "This record could not be loaded completely. Please try again." }, 502);
  const visibleNotes = notes.rows.filter((note) => note.note_type !== "psychotherapy" || note.author_id === session.user.id);
  const safeDocuments = documents.map((document) => ({ id: document.id, file_name: document.file_name, mime_type: document.mime_type, file_size: document.file_size, category: document.category, created_at: document.created_at, shared_with_client: document.shared_with_client === true }));
  return json({ clinicalCase, intake: intakes.rows[0] ?? null, notes: visibleNotes, assessments: assignments, documents: safeDocuments, portalLinked: Boolean(clinicalCase.client_id) });
}

export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Clinical records are not configured." }, 500);
  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);
  const therapistId = value(session.therapist, ["id"]);
  const body = (await readBody(request)) as Record<string, unknown>;
  const action = typeof body.action === "string" ? body.action : "";
  // Refused, never cut short: part of a clinical note must not disappear without the therapist knowing.
  if (Object.values(body).some((item) => typeof item === "string" && item.length > LONG_TEXT)) return json({ error: "One of the fields is too long to save. Shorten it, or split it into two notes." }, 400);

  if (action === "create_case") {
    if (body.consent !== true) return json({ error: "Record client consent before opening a clinical case." }, 400);
    const appointmentId = typeof body.appointmentId === "string" ? body.appointmentId : "";
    const appointment = await ownedAppointment(therapistId, appointmentId);
    if (!appointment) return json({ error: "Assigned appointment not found." }, 404);
    // A returning client keeps one case, so their history and plan stay together.
    const cases = await getRowsResult("clinical_cases", `therapist_id=eq.${encodeURIComponent(therapistId)}&select=*&limit=1000`);
    if (cases.error) return json({ error: "Your existing cases could not be checked. Please try again." }, 502);
    const existing = (await withSessions(therapistId, cases.rows))
      .find((item) => item.session_ids.includes(appointmentId));
    if (existing) return json({ clinicalCase: existing });
    const response = await serviceFetch("/rest/v1/clinical_cases?on_conflict=appointment_id", {
      method: "POST", headers: { prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({
        appointment_id: appointmentId, therapist_id: therapistId, client_id: appointment.client_id ?? null,
        client_name: value(appointment, ["client_name"], "Client"), client_email: value(appointment, ["client_email"], "") || null,
        presenting_concerns: value(appointment, ["concern"], ""), consent_recorded_at: new Date().toISOString(),
        consent_scope: "clinical_record_assessments_documents",
      }),
    });
    const result = await response.json();
    if (!response.ok) return json({ error: result?.message ?? "Could not create case." }, response.status);
    return json({ clinicalCase: Array.isArray(result) ? result[0] : result }, 201);
  }

  const caseId = typeof body.caseId === "string" ? body.caseId : "";
  const clinicalCase = await ownedCase(therapistId, caseId);
  if (!clinicalCase) return json({ error: "Clinical case not found." }, 404);
  let endpoint = "";
  let payload: Record<string, unknown> = {};

  if (action === "save_intake") {
    endpoint = "clinical_intakes";
    payload = {
      case_id: caseId, current_symptoms: longText(body, "currentSymptoms"), symptom_onset: longText(body, "symptomOnset"),
      previous_treatment: longText(body, "previousTreatment"), medical_history: longText(body, "medicalHistory"), medications: longText(body, "medications"),
      substance_use: longText(body, "substanceUse"), family_history: longText(body, "familyHistory"), social_context: longText(body, "socialContext"),
      strengths_resources: longText(body, "strengthsResources"), risk_assessment: longText(body, "riskAssessment"),
      protective_factors: longText(body, "protectiveFactors"), created_by: session.user.id, updated_at: new Date().toISOString(),
    };
  } else if (action === "add_note") {
    const noteType = ["progress", "psychotherapy", "risk", "consultation", "discharge"].includes(String(body.noteType)) ? body.noteType : "progress";
    const sessionId = typeof body.appointmentId === "string" && body.appointmentId ? body.appointmentId : value(clinicalCase, ["appointment_id"]);
    const [linked] = await withSessions(therapistId, [clinicalCase]);
    if (!linked.session_ids.includes(sessionId)) return json({ error: "Choose one of this client's sessions." }, 400);
    if (![body.subjective, body.objective, body.assessment, body.plan, body.interventions, body.clientResponse].some((item) => typeof item === "string" && item.trim())) {
      return json({ error: "Write something in the note before signing it." }, 400);
    }
    endpoint = "clinical_notes";
    payload = { case_id: caseId, appointment_id: sessionId, author_id: session.user.id, note_type: noteType,
      format: ["DAP", "SOAP", "BIRP", "free"].includes(String(body.format)) ? body.format : "DAP",
      subjective: longText(body, "subjective"), objective: longText(body, "objective"), assessment: longText(body, "assessment"), plan: longText(body, "plan"),
      interventions: longText(body, "interventions"), client_response: longText(body, "clientResponse"), risk_level: RISK_LEVELS.includes(String(body.riskLevel)) ? body.riskLevel : null,
      signed_at: body.sign === true ? new Date().toISOString() : null };
  } else if (action === "assign_assessment") {
    const instrument = body.instrument === "GAD-7" ? "GAD-7" : "PHQ-9";
    endpoint = "assessment_assignments";
    payload = { case_id: caseId, therapist_id: therapistId, instrument };
  } else if (action === "update_client") {
    return updateClientDetails(caseId, session.user.id, body);
  } else if (action === "update_plan") {
    const response = await serviceFetch(`/rest/v1/clinical_cases?id=eq.${encodeURIComponent(caseId)}`, {
      method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ goals: longText(body, "goals"), formulation: longText(body, "formulation"),
        treatment_plan: longText(body, "treatmentPlan"), risk_level: RISK_LEVELS.includes(String(body.riskLevel)) ? body.riskLevel : "not_assessed", risk_plan: longText(body, "riskPlan"), updated_at: new Date().toISOString(),
        ...(typeof body.shareGoalsWithClient === "boolean" ? { share_goals_with_client: body.shareGoalsWithClient } : {}) }),
    });
    const result = await response.json();
    if (!response.ok) return json({ error: result?.message ?? "Could not update treatment plan." }, response.status);
    await writeAuditLog({ actorId: session.user.id, action: "clinical_update_plan", subjectTable: "clinical_cases", subjectId: caseId });
    return json({ clinicalCase: Array.isArray(result) ? result[0] : result });
  } else return json({ error: "Valid clinical action is required." }, 400);

  const response = await serviceFetch(`/rest/v1/${endpoint}${action === "save_intake" ? "?on_conflict=case_id" : ""}`, {
    method: "POST", headers: { prefer: action === "save_intake" ? "resolution=merge-duplicates,return=representation" : "return=representation" }, body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not save clinical record." }, response.status);
  const record = Array.isArray(result) ? result[0] : result;
  await writeAuditLog({ actorId: session.user.id, action: `clinical_${action}`, subjectTable: endpoint, subjectId: record?.id, details: { caseId } });
  return json({ record, assessmentUrl: action === "assign_assessment" && record?.token ? `/assessment/${record.token}` : undefined }, 201);
}

const RISK_LEVELS = ["low", "moderate", "high", "imminent"];
const LONG_TEXT = 50000;

/** Free text for a record: undefined when the form did not send the field, so a missing field never erases saved text. */
function longText(body: Record<string, unknown>, key: string) {
  return typeof body[key] === "string" ? String(body[key]) : undefined;
}

const CASE_STATUSES = ["active", "paused", "discharged", "transferred"];

function field(body: Record<string, unknown>, key: string, max: number) {
  return typeof body[key] === "string" ? String(body[key]).trim().slice(0, max) : "";
}

// The therapist's chart copy of the client's details. It does not change the
// coordinator record or the client's own portal profile.
async function updateClientDetails(caseId: string, actorId: string, body: Record<string, unknown>) {
  const clientName = field(body, "clientName", 120);
  if (!clientName) return json({ error: "Client name is required." }, 400);
  const clientEmail = field(body, "clientEmail", 200).toLowerCase();
  if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) return json({ error: "Enter a valid client email or leave it empty." }, 400);
  const dateOfBirth = field(body, "dateOfBirth", 10);
  if (dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(new Date(dateOfBirth).getTime()) || new Date(dateOfBirth).getTime() > Date.now())) {
    return json({ error: "Enter a valid date of birth." }, 400);
  }
  const status = CASE_STATUSES.includes(String(body.status)) ? String(body.status) : "active";
  const update = {
    client_name: clientName, preferred_name: field(body, "preferredName", 80) || null, pronouns: field(body, "pronouns", 40) || null,
    client_email: clientEmail || null, client_phone: field(body, "clientPhone", 40) || null, date_of_birth: dateOfBirth || null,
    emergency_contact_name: field(body, "emergencyContactName", 120) || null,
    emergency_contact_relationship: field(body, "emergencyContactRelationship", 60) || null,
    emergency_contact_phone: field(body, "emergencyContactPhone", 40) || null,
    status, updated_at: new Date().toISOString(),
  };
  const response = await serviceFetch(`/rest/v1/clinical_cases?id=eq.${encodeURIComponent(caseId)}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(update) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not save client details. Has the client_portal_accounts migration been applied?" }, response.status);
  await writeAuditLog({ actorId, action: "clinical_client_details_updated", subjectTable: "clinical_cases", subjectId: caseId, details: { status } });
  return json({ clinicalCase: Array.isArray(result) ? result[0] : result });
}
