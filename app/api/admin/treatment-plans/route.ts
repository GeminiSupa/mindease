import { getRows, getRowsResult, json, requireAdmin, value, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";

const LIST = "id,therapist_id,client_name,status,consent_recorded_at,created_at,updated_at";

/**
 * Admin oversight of care. Clients are told that session notes, formulation and
 * risk assessments stay with their therapist, so those fields are never read here.
 */
export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);
  const id = new URL(request.url).searchParams.get("id") ?? "";

  if (!id) {
    const result = await getRowsResult("clinical_cases", `select=${LIST}&order=updated_at.desc&limit=500`);
    if (result.error) return json({ error: "Treatment plans could not be loaded. Please try again." }, 502);
    const therapists = await getRows("therapists", "select=id,full_name&limit=500");
    const names = new Map(therapists.map((row) => [row.id, value(row, ["full_name"])]));
    return json({
      plans: result.rows.map((row) => ({
        id: value(row, ["id"]), client: value(row, ["client_name"], "Client"), therapist: names.get(row.therapist_id) || "Therapist",
        status: value(row, ["status"], "active"), updatedAt: value(row, ["updated_at"]),
      })),
    });
  }

  const [row] = await getRows("clinical_cases", `id=eq.${encodeURIComponent(id)}&select=${LIST},goals,treatment_plan&limit=1`);
  if (!row) return json({ error: "Treatment plan not found." }, 404);
  const notes = await getRows("clinical_notes", `case_id=eq.${encodeURIComponent(id)}&signed_at=not.is.null&select=id,signed_at&order=signed_at.desc&limit=500`);
  await writeAuditLog({ actorId: admin.id, action: "treatment_plan_viewed", subjectTable: "clinical_cases", subjectId: id });
  return json({
    plan: {
      id, goals: value(row, ["goals"]), treatmentPlan: value(row, ["treatment_plan"]), openedAt: value(row, ["created_at"]), consentAt: value(row, ["consent_recorded_at"]),
      signedNotes: notes.length, lastNoteAt: value(notes[0] ?? {}, ["signed_at"]),
    },
  });
}
