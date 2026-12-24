import { isValidTimezone, utcToZonedInput, zonedTimeToUtc } from "../../../session-utils";
import { calendarPath } from "../../_utils/calendar";
import { chargedSessions } from "../../_utils/earnings";
import {
  deleteUnusedTherapistPhoto,
  getRows,
  getRowsResult,
  json,
  readBody,
  requireTherapist,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
  writeAuditLog,
} from "../../_utils/mindease";

type SlotDraft = {
  starts: Date;
  ends: Date;
};

const MIN_SLOT_MINUTES = 20;
const MAX_SLOT_MINUTES = 180;
const MAX_RECURRENCE_COUNT = 12;

const PROFILE_FIELDS = [
  "title",
  "qualifications",
  "bio",
  "specialization",
  "languages",
  "profile_image_url",
  "session_fee",
  "country_of_origin",
  "country_code",
];

/** Treats empty, missing and null as the same, and compares lists item by item. */
function sameProfileValue(next: unknown, saved: unknown) {
  const flat = (item: unknown) =>
    Array.isArray(item) ? item.map(String).join("\u0000") : item === null || item === undefined ? "" : String(item).trim();
  return flat(next) === flat(saved);
}

function normalizeProfileChanges(body: Record<string, unknown>) {
  const languages =
    typeof body.languages === "string"
      ? body.languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : undefined;

  // An empty value asks to remove the photo; otherwise only our own therapist uploads are accepted.
  const rawImageUrl = typeof body.profileImageUrl === "string" ? body.profileImageUrl.trim() : undefined;
  const profileImageUrl =
    rawImageUrl === ""
      ? null
      : rawImageUrl?.includes("/storage/v1/object/public/mindease-media/therapists/")
        ? rawImageUrl
        : undefined;

  return {
    title: typeof body.title === "string" ? body.title.trim() : undefined,
    qualifications:
      typeof body.qualifications === "string" ? body.qualifications.trim() : undefined,
    bio: typeof body.bio === "string" ? body.bio.trim() : undefined,
    specialization:
      typeof body.specialization === "string" ? body.specialization.trim() : undefined,
    languages,
    profile_image_url: profileImageUrl,
    session_fee: Number(body.sessionFee) || undefined,
    country_of_origin:
      typeof body.countryOfOrigin === "string" ? body.countryOfOrigin.trim().slice(0, 100) : undefined,
    country_code:
      typeof body.countryCode === "string" && /^[A-Za-z]{2}$/.test(body.countryCode.trim())
        ? body.countryCode.trim().toUpperCase()
        : undefined,
    registration_body: typeof body.registrationBody === "string" ? body.registrationBody.trim().slice(0, 160) : undefined,
    registration_number: typeof body.registrationNumber === "string" ? body.registrationNumber.trim().slice(0, 80) : undefined,
  };
}

/** Repeats keep the same clock time in the therapist's timezone, also when the clocks change. */
function buildSlots(startRaw: string, endRaw: string, recurrence: string, timeZone: string): SlotDraft[] {
  const hasExplicitTimezone = (valueToCheck: string) => /(?:Z|[+-]\d{2}:\d{2})$/i.test(valueToCheck);
  if (!hasExplicitTimezone(startRaw) || !hasExplicitTimezone(endRaw)) return [];
  const starts = new Date(startRaw);
  const ends = new Date(endRaw);
  if (!Number.isFinite(starts.getTime()) || !Number.isFinite(ends.getTime())) return [];

  const count = recurrence === "weekly_4" ? 4 : recurrence === "weekly_8" ? 8 : recurrence === "weekly_12" ? 12 : 1;
  const slots: SlotDraft[] = [];
  for (let index = 0; index < Math.min(count, MAX_RECURRENCE_COUNT); index += 1) {
    const local = new Date(`${utcToZonedInput(starts.toISOString(), timeZone)}:00Z`);
    local.setUTCDate(local.getUTCDate() + index * 7);
    const nextStarts = index === 0 ? starts : zonedTimeToUtc(local.toISOString().slice(0, 16), timeZone) ?? starts;
    const nextEnds = new Date(nextStarts.getTime() + ends.getTime() - starts.getTime());
    slots.push({ starts: nextStarts, ends: nextEnds });
  }
  return slots;
}

function validateSlots(slots: SlotDraft[]) {
  const now = Date.now();
  for (const slot of slots) {
    const durationMinutes = (slot.ends.getTime() - slot.starts.getTime()) / 60000;
    if (slot.starts.getTime() <= now) return "Availability cannot be created in the past.";
    if (durationMinutes < MIN_SLOT_MINUTES || durationMinutes > MAX_SLOT_MINUTES) {
      return `Slots must be ${MIN_SLOT_MINUTES}-${MAX_SLOT_MINUTES} minutes.`;
    }
  }
  return "";
}

async function hasConflict(therapistId: string, slots: SlotDraft[]) {
  if (slots.length === 0) return false;

  const start = new Date(Math.min(...slots.map((slot) => slot.starts.getTime()))).toISOString();
  const end = new Date(Math.max(...slots.map((slot) => slot.ends.getTime()))).toISOString();
  const { rows: existing, error } = await getRowsResult(
    "availability_slots",
    `therapist_id=eq.${encodeURIComponent(therapistId)}&starts_at=lt.${encodeURIComponent(end)}&ends_at=gt.${encodeURIComponent(start)}&select=id,starts_at,ends_at,slot_type,approval_status,is_booked&limit=1000`,
  );

  if (error) throw new Error("Your other slots could not be checked. Please try again.");

  return slots.some((slot) =>
    existing.some((row) => {
      if (row.approval_status === "declined") return false;
      const existingStart = new Date(value(row, ["starts_at"])).getTime();
      const existingEnd = new Date(value(row, ["ends_at"])).getTime();
      return slot.starts.getTime() < existingEnd && slot.ends.getTime() > existingStart;
    }),
  );
}

export async function GET(request: Request) {
  const session = await requireTherapist(request);

  if (!session) {
    return json({ error: "Therapist access required." }, 403);
  }

  const therapistId = value(session.therapist, ["id"]);
  const [appointmentsResult, slotResult, changeRows, earnings, registrationRows] = await Promise.all([
    getRowsResult(
      "appointments",
      `therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,client_name,scheduled_at,duration_minutes,status,concern,lifecycle_stage,client_confirmation_status,client_timezone,meeting_url,referral_id&order=scheduled_at.desc.nullslast&limit=200`,
    ),
    getRowsResult(
      "availability_slots",
      `therapist_id=eq.${encodeURIComponent(therapistId)}&ends_at=gte.${encodeURIComponent(new Date().toISOString())}&select=id,starts_at,ends_at,is_booked,slot_type,approval_status,recurrence_rule,notes&order=starts_at.asc&limit=200`,
    ),
    getRows(
      "therapist_profile_change_requests",
      `therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,status,created_at,admin_note,requested_changes&order=created_at.desc&limit=10`,
    ),
    chargedSessions(therapistId),
    // Read on its own: these columns are missing until their migration is run.
    getRowsResult("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=registration_body,registration_number,registration_checked_at&limit=1`),
  ]);
  // An empty list here would tell the therapist they have no sessions.
  if (appointmentsResult.error || slotResult.error) return json({ error: "Your sessions could not be loaded. Refresh the page to try again." }, 502);
  const appointmentsRows = appointmentsResult.rows;
  const slotRows = slotResult.rows;
  const registration = registrationRows.rows[0];
  const appointmentIds = appointmentsRows.map((row) => value(row, ["id"])).filter(Boolean);
  const noteRows = appointmentIds.length
    ? await getRows("clinical_notes", `appointment_id=in.(${appointmentIds.join(",")})&author_id=eq.${encodeURIComponent(session.user.id)}&signed_at=not.is.null&select=appointment_id&limit=1000`)
    : [];
  const noted = new Set(noteRows.map((row) => row.appointment_id));

  return json({
    user: {
      email: session.user.email,
    },
    therapist: session.therapist,
    registration: registration
      ? { body: value(registration, ["registration_body"]), number: value(registration, ["registration_number"]), checked: Boolean(registration.registration_checked_at) }
      : null,
    earnings,
    calendarPath: calendarPath(session.therapist),
    appointments: appointmentsRows.map((row) => ({
      id: value(row, ["id"]),
      client: value(row, ["client_name"], "Client"),
      time: value(row, ["scheduled_at"], "Not scheduled"),
      status: value(row, ["status"], "requested"),
      lifecycleStage: value(row, ["lifecycle_stage"], "inquiry_received"),
      confirmationStatus: value(row, ["client_confirmation_status"], "pending"),
      concern: value(row, ["concern"], "Intake pending"),
      durationMinutes: Number(row.duration_minutes) || 50,
      clientTimezone: value(row, ["client_timezone"]),
      meetingUrl: value(row, ["meeting_url"]),
      referralId: value(row, ["referral_id"]),
      noteSigned: noted.has(row.id),
    })),
    slots: slotRows.map((row) => ({
      id: value(row, ["id"]),
      startsAt: value(row, ["starts_at"], ""),
      endsAt: value(row, ["ends_at"], ""),
      isBooked: row.is_booked === true,
      slotType: value(row, ["slot_type"], "available"),
      approvalStatus: value(row, ["approval_status"], "pending"),
      recurrenceRule: value(row, ["recurrence_rule"], ""),
      notes: value(row, ["notes"], ""),
    })),
    changeRequests: changeRows.map((row) => ({
      id: value(row, ["id"]),
      status: value(row, ["status"], "pending"),
      createdAt: value(row, ["created_at"], ""),
      adminNote: value(row, ["admin_note"], ""),
      requestedChanges:
        row.requested_changes && typeof row.requested_changes === "object"
          ? row.requested_changes
          : {},
    })),
  });
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update therapist data." }, 500);
  }

  const session = await requireTherapist(request);
  if (!session) {
    return json({ error: "Therapist access required." }, 403);
  }

  const body = (await readBody(request)) as Record<string, unknown>;
  const therapistId = value(session.therapist, ["id"]);

  if (body.action === "set_availability_status") {
    const availabilityStatus = typeof body.availabilityStatus === "string" ? body.availabilityStatus : "";
    const allowedStatuses = ["Available", "Limited availability", "Unavailable"];
    if (!allowedStatuses.includes(availabilityStatus)) {
      return json({ error: "Choose a valid availability status." }, 400);
    }

    const response = await serviceFetch(`/rest/v1/therapists?id=eq.${encodeURIComponent(therapistId)}`, {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({ availability_status: availabilityStatus, updated_at: new Date().toISOString() }),
    });
    const result = await response.json();
    if (!response.ok) return json({ error: result?.message ?? "Could not update availability status." }, response.status);

    await writeAuditLog({
      actorId: session.user.id,
      action: "therapist_availability_status_updated",
      subjectTable: "therapists",
      subjectId: therapistId,
      details: { availabilityStatus },
    });
    return json({ therapist: Array.isArray(result) ? result[0] : result });
  }

  // "2,500" and "PKR 2500" are read as 2500. Anything else that is not a fee is refused, not ignored.
  if (body.sessionFee !== undefined && String(body.sessionFee).trim()) {
    const fee = Number(String(body.sessionFee).replace(/^\s*PKR/i, "").replace(/[,\s]/g, ""));
    if (!Number.isFinite(fee) || fee < 0 || fee > 1000000) return json({ error: "Enter your session fee as a number, for example 2500." }, 400);
    body.sessionFee = fee;
  }

  const profileChanges: Record<string, unknown> = Object.fromEntries(
    Object.entries(normalizeProfileChanges(body)).filter(([, next]) => next !== undefined),
  );
  // The form sends the whole profile. Keep only what differs from the live profile, so the admin
  // reviews just the real edits and an unrelated edit does not undo the registration "checked" mark.
  if (Object.keys(profileChanges).length > 0) {
    const [core, registration] = await Promise.all([
      getRowsResult("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=${PROFILE_FIELDS.join(",")}&limit=1`),
      getRowsResult("therapists", `id=eq.${encodeURIComponent(therapistId)}&select=registration_body,registration_number&limit=1`),
    ]);
    if (core.error) return json({ error: "Your profile could not be read. Try again in a moment." }, 502);
    const live = { ...core.rows[0], ...registration.rows[0] };
    for (const field of Object.keys(profileChanges)) {
      const isRegistration = field === "registration_body" || field === "registration_number";
      if ((isRegistration && !registration.rows[0]) || sameProfileValue(profileChanges[field], live[field])) {
        delete profileChanges[field];
      }
    }
  }
  const slotStartsAt = typeof body.slotStartsAt === "string" ? body.slotStartsAt : "";
  const slotEndsAt = typeof body.slotEndsAt === "string" ? body.slotEndsAt : "";
  const slotType = body.slotType === "blocked" ? "blocked" : "available";
  const recurrenceRule =
    typeof body.recurrenceRule === "string" && ["none", "weekly_4", "weekly_8", "weekly_12"].includes(body.recurrenceRule)
      ? body.recurrenceRule
      : "none";
  const timeZone = typeof body.timeZone === "string" && isValidTimezone(body.timeZone) ? body.timeZone : "Asia/Karachi";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : "";

  const results: Record<string, unknown> = {};

  const isProfileSubmit = body.profileSubmit === true;
  // One waiting request per therapist: a new submit replaces what is still waiting, so the admin
  // sees a single, current set of edits. Fields set back to their live value drop out of it.
  if (isProfileSubmit || Object.keys(profileChanges).length > 0) {
    const { rows: waiting, error: waitingError } = await getRowsResult(
      "therapist_profile_change_requests",
      `therapist_id=eq.${encodeURIComponent(therapistId)}&status=eq.pending&select=id,requested_changes&order=created_at.desc`,
    );
    if (waitingError) return json({ error: "Your waiting edits could not be read. Try again in a moment." }, 502);
    const [current, ...older] = waiting;
    const replacedPhotos = waiting
      .map((row) => (row.requested_changes as Record<string, unknown> | null)?.profile_image_url)
      .filter((url) => url && url !== profileChanges.profile_image_url);

    if (Object.keys(profileChanges).length === 0) {
      if (!current) return json({ error: "Nothing has changed yet. Edit a field, then submit." }, 400);
      // Everything was set back to the live profile: withdraw the waiting edits.
      await serviceFetch(`/rest/v1/therapist_profile_change_requests?therapist_id=eq.${encodeURIComponent(therapistId)}&status=eq.pending`, { method: "DELETE" });
      results.withdrawn = true;
    } else {
      const response = current
        ? await serviceFetch(`/rest/v1/therapist_profile_change_requests?id=eq.${encodeURIComponent(value(current, ["id"]))}`, {
            method: "PATCH",
            headers: { prefer: "return=representation" },
            body: JSON.stringify({ requested_changes: profileChanges, created_at: new Date().toISOString() }),
          })
        : await serviceFetch("/rest/v1/therapist_profile_change_requests", {
            method: "POST",
            headers: { prefer: "return=representation" },
            body: JSON.stringify({
              therapist_id: therapistId,
              user_id: session.user.id,
              requested_changes: profileChanges,
              status: "pending",
            }),
          });
      const result = await response.json();

      if (!response.ok) {
        return json({ error: result?.message ?? "Could not submit profile changes." }, response.status);
      }
      results.profileChangeRequest = Array.isArray(result) ? result[0] : result;
      for (const row of older) {
        await serviceFetch(`/rest/v1/therapist_profile_change_requests?id=eq.${encodeURIComponent(value(row, ["id"]))}`, { method: "DELETE" });
      }
    }
    for (const url of replacedPhotos) await deleteUnusedTherapistPhoto(url, therapistId);
  }

  if (slotStartsAt && slotEndsAt) {
    const slots = buildSlots(slotStartsAt, slotEndsAt, recurrenceRule, timeZone);
    if (slots.length === 0) return json({ error: "The slot time could not be read. Choose the start time again." }, 400);
    const validationError = validateSlots(slots);
    if (validationError) return json({ error: validationError }, 400);

    try {
      if (await hasConflict(therapistId, slots)) {
        return json({ error: "Requested availability overlaps an existing slot or blocked time." }, 409);
      }
    } catch (error) {
      return json({ error: (error as Error).message }, 502);
    }

    const recurrenceGroupId = slots.length > 1 ? crypto.randomUUID() : null;
    const payload = slots.map((slot) => ({
      therapist_id: therapistId,
      starts_at: slot.starts.toISOString(),
      ends_at: slot.ends.toISOString(),
      is_booked: false,
      slot_type: slotType,
      approval_status: "pending",
      recurrence_rule: recurrenceRule === "none" ? null : recurrenceRule,
      recurrence_group_id: recurrenceGroupId,
      notes,
      created_by: session.user.id,
    }));

    const response = await serviceFetch("/rest/v1/availability_slots", {
      method: "POST",
      headers: { prefer: "return=representation" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      return json({ error: result?.message ?? "Could not add availability." }, response.status);
    }
    results.slots = Array.isArray(result) ? result : [result];
    if (!(results.slots as unknown[]).length) return json({ error: "The slot was not saved. Please try again." }, 502);
  }

  if (Object.keys(results).length === 0) {
    return json({ error: "No profile changes or availability were provided." }, 400);
  }

  await writeAuditLog({
    actorId: session.user.id,
    action: "therapist_dashboard_update_submitted",
    subjectTable: "therapists",
    subjectId: therapistId,
    details: {
      profileFields: Object.keys(profileChanges),
      availabilityCount: Array.isArray(results.slots) ? results.slots.length : 0,
      slotType,
      recurrenceRule,
    },
  });

  return json(results);
}

export async function DELETE(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update availability." }, 500);
  }

  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);

  const body = (await readBody(request)) as Record<string, unknown>;
  const slotId = typeof body.slotId === "string" ? body.slotId : "";
  if (!slotId) return json({ error: "Availability slot id is required." }, 400);

  const therapistId = value(session.therapist, ["id"]);
  const rows = await getRows(
    "availability_slots",
    `id=eq.${encodeURIComponent(slotId)}&therapist_id=eq.${encodeURIComponent(therapistId)}&select=id,is_booked,approval_status&limit=1`,
  );
  const slot = rows[0];
  if (!slot) return json({ error: "Availability slot not found." }, 404);
  if (slot.is_booked === true) return json({ error: "Booked availability cannot be removed." }, 409);
  if (slot.approval_status !== "pending") {
    return json({ error: "Only availability awaiting approval can be removed. Contact admin for approved slots." }, 409);
  }

  const response = await serviceFetch(
    `/rest/v1/availability_slots?id=eq.${encodeURIComponent(slotId)}&therapist_id=eq.${encodeURIComponent(therapistId)}`,
    { method: "DELETE", headers: { prefer: "return=representation" } },
  );
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not remove availability." }, response.status);

  await writeAuditLog({
    actorId: session.user.id,
    action: "therapist_availability_removed",
    subjectTable: "availability_slots",
    subjectId: slotId,
    details: { therapistId },
  });
  return json({ deleted: true });
}
