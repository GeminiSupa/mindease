import {
  deleteUnusedTherapistPhoto,
  getRows,
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  writeAuditLog,
} from "../../_utils/mindease";

function sanitizeChanges(input: unknown) {
  const requested = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const allowed = [
    "title",
    "qualifications",
    "bio",
    "specialization",
    "languages",
    "profile_image_url",
    "session_fee",
    "availability_status",
    "country_of_origin",
    "country_code",
    "registration_body",
    "registration_number",
  ];

  return Object.fromEntries(
    Object.entries(requested).filter(([key]) => allowed.includes(key)),
  );
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to review changes." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const action = typeof body.action === "string" ? body.action : "";
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() : "";

  if (!id || !["approve", "decline"].includes(action)) {
    return json({ error: "Valid change request id and action are required." }, 400);
  }

  const requests = await getRows(
    "therapist_profile_change_requests",
    `id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  );
  const changeRequest = requests[0];

  if (!changeRequest) {
    return json({ error: "Change request not found." }, 404);
  }

  // Applying an old request again would undo newer changes to the live profile.
  if (changeRequest.status !== "pending") return json({ error: "These edits have already been reviewed. Refresh the page." }, 409);

  let changes: Record<string, unknown> = {};
  const therapistId =
    typeof changeRequest.therapist_id === "string" ? changeRequest.therapist_id : "";
  const requested = (changeRequest.requested_changes ?? {}) as Record<string, unknown>;
  let previousPhoto: unknown = null;

  if (action === "approve") {
    changes = sanitizeChanges(changeRequest.requested_changes);
    // New registration details have not been checked yet, whatever was ticked before.
    if ("registration_body" in changes || "registration_number" in changes) changes.registration_checked_at = null;
    if ("profile_image_url" in changes) {
      const [current] = await getRows("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=profile_image_url&limit=1`);
      previousPhoto = current?.profile_image_url ?? null;
    }

    const therapistResponse = await serviceFetch(
      `/rest/v1/therapists?id=eq.${encodeURIComponent(therapistId)}`,
      {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify(changes),
      },
    );

    if (!therapistResponse.ok) {
      const result = await therapistResponse.json();
      return json({ error: result?.message ?? "Could not publish profile changes." }, therapistResponse.status);
    }
  }

  const response = await serviceFetch(
    `/rest/v1/therapist_profile_change_requests?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({
        status: action === "approve" ? "approved" : "declined",
        admin_note: adminNote,
        reviewed_by: admin.id,
        reviewed_at: new Date().toISOString(),
      }),
    },
  );
  const result = await response.json();

  if (!response.ok) {
    return json({ error: result?.message ?? "Could not update change request." }, response.status);
  }

  // A replaced or removed photo, or a declined new one, is deleted from storage once nothing uses it.
  if (action === "approve" && "profile_image_url" in changes && previousPhoto !== changes.profile_image_url) {
    await deleteUnusedTherapistPhoto(previousPhoto, therapistId);
  }
  if (action === "decline") {
    await deleteUnusedTherapistPhoto(requested.profile_image_url, therapistId);
  }

  await writeAuditLog({
    actorId: admin.id,
    action: `profile_change_${action}`,
    subjectTable: "therapist_profile_change_requests",
    subjectId: id,
    details: {
      therapistId: changeRequest.therapist_id,
      changes,
      adminNote,
    },
  });

  return json({ changeRequest: Array.isArray(result) ? result[0] : result });
}
