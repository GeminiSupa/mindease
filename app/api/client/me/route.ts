import { clientScope, inList } from "../../_utils/client-scope";
import { getRows, json, readBody, requireClient, serviceFetch, value, writeAuditLog, type RecordLike } from "../../_utils/mindease";
import { paymentStatus } from "../../_utils/payments";
import { isValidTimezone, normalizePhone } from "../../../session-utils";

export const runtime = "nodejs";

// Referral stages after which the matched therapist has been introduced to the client.
const INTRODUCED = ["awaiting_client_consent", "client_consented", "client_declined", "ready_to_book", "booked", "closed"];
const CLIENT_STAGE: Record<string, string> = {
  therapist_review: "We are confirming the best therapist for you",
  therapist_accepted: "Your therapist is ready. Watch for your consent link",
  therapist_declined: "We are finding another therapist for you",
  awaiting_client_consent: "Please review and approve your match",
  client_consented: "Match approved. We will schedule your first session",
  client_declined: "You declined this match. We will offer another therapist",
  ready_to_book: "Match approved. We will schedule your first session",
  booked: "Sessions are booked",
  transferred: "Transferred to another therapist",
  closed: "Closed",
};

/** A note the coordinator wrote for this client. Older rows hold placeholder text, which is skipped. */
function instructions(row: RecordLike) {
  const note = value(row, ["payment_instructions"]);
  return note.startsWith("Payment integration is not configured") ? "" : note;
}

export async function GET(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const { user, lead } = session;
  const scope = await clientScope(user, lead);

  const [profiles, referrals, requests, assessments, documents] = await Promise.all([
    getRows("profiles", `id=eq.${user.id}&select=*&limit=1`),
    scope.leadId ? getRows("client_referrals", `lead_id=eq.${scope.leadId}&select=*&order=created_at.desc&limit=20`) : Promise.resolve([]),
    getRows("contact_messages", `client_user_id=eq.${user.id}&select=*&order=created_at.desc&limit=50`),
    scope.caseIds.length ? getRows("assessment_assignments", `case_id=in.${inList(scope.caseIds)}&select=id,case_id,instrument,token,status,expires_at,completed_at,created_at,assessment_responses(total_score,severity,submitted_at)&order=created_at.desc&limit=100`) : Promise.resolve([]),
    scope.caseIds.length ? getRows("clinical_documents", `case_id=in.${inList(scope.caseIds)}&shared_with_client=eq.true&select=id,case_id,file_name,mime_type,file_size,category,shared_at,created_at&order=created_at.desc&limit=100`) : Promise.resolve([]),
  ]);

  const therapistIds = new Set<string>();
  scope.appointments.forEach((row) => value(row, ["therapist_id"]) && therapistIds.add(value(row, ["therapist_id"])));
  scope.cases.forEach((row) => value(row, ["therapist_id"]) && therapistIds.add(value(row, ["therapist_id"])));
  referrals.filter((row) => INTRODUCED.includes(value(row, ["status"]))).forEach((row) => therapistIds.add(value(row, ["therapist_id"])));
  const therapists = therapistIds.size
    ? await getRows("therapists", `id=in.${inList([...therapistIds])}&select=id,full_name,title,qualifications,years_experience,specialization,languages,therapy_methods,profile_image_url,country_of_origin,country_code`)
    : [];

  const profile = profiles[0] ?? {};
  const now = Date.now();
  return json({
    account: { email: user.email ?? "", pendingEmail: ((user as { new_email?: string }).new_email ?? "") === user.email ? "" : (user as { new_email?: string }).new_email ?? "" },
    profile: {
      fullName: value(profile, ["full_name"], value(lead ?? {}, ["name"], "")),
      preferredName: value(profile, ["preferred_name"]),
      pronouns: value(profile, ["pronouns"]),
      phone: value(profile, ["phone"], lead?.contact_method === "email" ? "" : value(lead ?? {}, ["contact_value"])),
      timezone: value(profile, ["timezone"], value(lead ?? {}, ["timezone"], "Asia/Karachi")),
      preferredLanguage: value(profile, ["preferred_language"]),
      city: value(lead ?? {}, ["city"]),
      emergencyContactName: value(profile, ["emergency_contact_name"]),
      emergencyContactRelationship: value(profile, ["emergency_contact_relationship"]),
      emergencyContactPhone: value(profile, ["emergency_contact_phone"]),
      reminderPreference: value(profile, ["reminder_preference"], "whatsapp"),
    },
    therapists: therapists.map((row) => ({
      id: value(row, ["id"]), name: value(row, ["full_name"], "Therapist"), title: value(row, ["title"]), qualifications: value(row, ["qualifications"]),
      yearsExperience: Number(row.years_experience) || 0, specialization: value(row, ["specialization"]),
      languages: Array.isArray(row.languages) ? row.languages : [], methods: Array.isArray(row.therapy_methods) ? row.therapy_methods : [],
      photo: value(row, ["profile_image_url"]), country: value(row, ["country_of_origin"]),
    })),
    sessions: scope.appointments.map((row) => {
      const status = value(row, ["status"], "requested");
      const live = !["cancelled", "completed", "no_show"].includes(status);
      const token = value(row, ["join_token"]);
      return {
        id: value(row, ["id"]), therapistId: value(row, ["therapist_id"]), therapistName: value(row, ["therapist_name"]),
        scheduledAt: value(row, ["scheduled_at"]), durationMinutes: Number(row.duration_minutes) || 50, status,
        mode: value(row, ["session_mode"], "online"), joinPath: live && token ? `/session/${token}` : "",
        timezone: value(row, ["client_timezone"]), cancelledReason: value(row, ["cancelled_reason"]),
        amount: Number(row.amount) || 0, currency: value(row, ["currency"], "PKR"), paymentStatus: paymentStatus(row),
        paymentReference: value(row, ["payment_reference"]), paymentInstructions: paymentStatus(row) === "due" ? instructions(row) : "",
      };
    }),
    care: scope.cases.map((row) => ({
      id: value(row, ["id"]), therapistId: value(row, ["therapist_id"]), status: value(row, ["status"], "active"),
      goals: row.share_goals_with_client === true ? value(row, ["goals"]) : "",
      consentRecordedAt: value(row, ["consent_recorded_at"]), consentScope: value(row, ["consent_scope"]), openedAt: value(row, ["created_at"]),
    })),
    assessments: assessments.map((row) => {
      const response = Array.isArray(row.assessment_responses) ? (row.assessment_responses[0] as RecordLike | undefined) : undefined;
      const expired = new Date(value(row, ["expires_at"])).getTime() < now;
      const open = value(row, ["status"]) === "sent" && !expired;
      return {
        id: value(row, ["id"]), instrument: value(row, ["instrument"]), status: response ? "completed" : open ? "to_do" : expired ? "expired" : value(row, ["status"]),
        assignedAt: value(row, ["created_at"]), dueBy: value(row, ["expires_at"]), completedAt: value(row, ["completed_at"], value(response ?? {}, ["submitted_at"])),
        path: open && !response ? `/assessment/${value(row, ["token"])}` : "",
        score: response ? Number(response.total_score) : null, severity: response ? value(response, ["severity"]) : "",
      };
    }),
    documents: documents.map((row) => ({ id: value(row, ["id"]), name: value(row, ["file_name"]), type: value(row, ["mime_type"]), size: Number(row.file_size) || 0, category: value(row, ["category"]), sharedAt: value(row, ["shared_at"], value(row, ["created_at"])) })),
    referrals: referrals.map((row) => {
      const status = value(row, ["status"]);
      const consentOpen = status === "awaiting_client_consent" && new Date(value(row, ["client_consent_expires_at"])).getTime() > now;
      return {
        id: value(row, ["id"]), status, stage: CLIENT_STAGE[status] ?? status.replaceAll("_", " "), concern: value(row, ["presenting_concern"]),
        therapistId: INTRODUCED.includes(status) ? value(row, ["therapist_id"]) : "",
        consentAt: value(row, ["client_consent_at"]), consentScope: value(row, ["client_consent_scope"]),
        consentPath: consentOpen ? `/referral/consent/${value(row, ["client_consent_token"])}` : "", createdAt: value(row, ["created_at"]),
      };
    }),
    requests: requests.map((row) => ({ id: value(row, ["id"]), type: value(row, ["request_type"], "message"), status: value(row, ["status"], "open"), message: value(row, ["message"]), createdAt: value(row, ["created_at"]) })),
  });
}

function text(body: RecordLike, key: string, max: number) {
  return typeof body[key] === "string" ? String(body[key]).trim().slice(0, max) : "";
}

/** The client updates their own contact, emergency contact and reminder preferences. */
export async function PATCH(request: Request) {
  const session = await requireClient(request);
  if (!session) return json({ error: "Please sign in again." }, 401);
  const { user, lead } = session;
  const body = (await readBody(request)) as RecordLike;
  // An empty or broken request would otherwise blank out the phone and emergency contact.
  if (!Object.keys(body).length) return json({ error: "Your details did not arrive. Please try again." }, 400);

  const rawPhone = text(body, "phone", 40);
  const phone = rawPhone ? normalizePhone(rawPhone) : "";
  if (rawPhone && !phone) return json({ error: "Enter your phone number with + and the country code, for example +92 300 1234567." }, 400);
  const rawEmergency = text(body, "emergencyContactPhone", 40);
  const emergencyPhone = rawEmergency ? normalizePhone(rawEmergency) : "";
  if (rawEmergency && !emergencyPhone) return json({ error: "Enter the emergency contact's number with + and the country code." }, 400);
  const timezone = text(body, "timezone", 60);
  if (timezone && !isValidTimezone(timezone)) return json({ error: "Choose a valid timezone." }, 400);
  const reminder = ["whatsapp", "email", "none"].includes(String(body.reminderPreference)) ? String(body.reminderPreference) : "whatsapp";

  const profile = {
    id: user.id, role: "client", email: user.email ?? null,
    full_name: text(body, "fullName", 120) || value(lead ?? {}, ["name"], "Client"),
    preferred_name: text(body, "preferredName", 80) || null, pronouns: text(body, "pronouns", 40) || null,
    phone: phone || null, preferred_language: text(body, "preferredLanguage", 60) || "Urdu",
    emergency_contact_name: text(body, "emergencyContactName", 120) || null,
    emergency_contact_relationship: text(body, "emergencyContactRelationship", 60) || null,
    emergency_contact_phone: emergencyPhone || null, reminder_preference: reminder,
    ...(timezone ? { timezone } : {}), updated_at: new Date().toISOString(),
  };
  const response = await serviceFetch("/rest/v1/profiles?on_conflict=id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(profile) });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    return json({ error: result?.message ?? "Could not save your details." }, response.status);
  }

  // Keep the coordinator record, the therapist's chart and upcoming sessions in step.
  if (lead) {
    const leadUpdate: RecordLike = { ...(timezone ? { timezone } : {}), ...(typeof body.city === "string" ? { city: text(body, "city", 120) || null } : {}) };
    if (phone && lead.contact_method !== "email") {
      const taken = await getRows("leads", `contact_value=eq.${encodeURIComponent(phone)}&id=neq.${encodeURIComponent(String(lead.id))}&select=id&limit=1`);
      if (!taken.length) leadUpdate.contact_value = phone;
    }
    if (Object.keys(leadUpdate).length) await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(String(lead.id))}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify(leadUpdate) });
  }
  await serviceFetch(`/rest/v1/clinical_cases?client_id=eq.${user.id}`, {
    method: "PATCH", headers: { prefer: "return=minimal" },
    // Only values the client filled in; an empty field never erases the therapist's chart.
    body: JSON.stringify(Object.fromEntries(Object.entries({
      preferred_name: profile.preferred_name, pronouns: profile.pronouns, client_phone: phone || null,
      emergency_contact_name: profile.emergency_contact_name, emergency_contact_relationship: profile.emergency_contact_relationship, emergency_contact_phone: profile.emergency_contact_phone,
    }).filter(([, next]) => next))),
  });
  if (phone || timezone) {
    await serviceFetch(`/rest/v1/appointments?client_id=eq.${user.id}&status=not.in.(completed,cancelled,no_show)`, {
      method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ ...(phone ? { client_phone: phone } : {}), ...(timezone ? { client_timezone: timezone } : {}) }),
    });
  }
  await writeAuditLog({ actorId: user.id, action: "client_profile_updated", subjectTable: "profiles", subjectId: user.id });
  return json({ saved: true });
}
