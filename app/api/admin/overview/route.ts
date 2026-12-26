import { feeLabel } from "../../../fee-split";
import { heardFromLabel } from "../../../heard-from";
import {
  getRows,
  getRowsResult,
  json,
  requireAdmin,
  SUPABASE_SERVICE_ROLE_KEY,
  type SupabaseUser,
  value,
} from "../../_utils/mindease";
import { paymentStatus } from "../../_utils/payments";
import type { PaymentStatus } from "../../../payment-details";

type AdminOverview = {
  user: {
    email?: string;
    role: "admin";
  };
  stats: {
    appointmentsToday: number;
    pendingRequests: number;
    activeTherapists: number;
    pendingTherapists: number;
    openMessages: number;
    totalLeads: number;
  };
  leads: Array<{
    id: string;
    contactMethod: string;
    contactValue: string;
    source: string;
    createdAt: string;
  }>;
  appointments: Array<{
    id: string;
    client: string;
    therapist: string;
    time: string;
    status: string;
    lifecycleStage: string;
    confirmationStatus: string;
    paymentReference: string;
    paymentStatus: PaymentStatus;
    paymentInstructions: string;
    amount: string;
  }>;
  therapists: Array<{
    id: string;
    name: string;
    role: string;
    focus: string;
    status: string;
    approvalStatus: string;
    isActive: boolean;
    photo?: string;
    qualifications: string;
    languages: string[];
    yearsExperience: number;
    sessionFee: number;
    currency: string;
    bio: string;
    countryOfOrigin: string;
    countryCode: string;
    registrationBody: string;
    registrationNumber: string;
    registrationChecked: boolean;
  }>;
  pendingTherapists: Array<{
    id: string;
    name: string;
    role: string;
    focus: string;
    status: string;
    approvalStatus: string;
    isActive: boolean;
    photo?: string;
    qualifications: string;
    languages: string[];
    yearsExperience: number;
    sessionFee: number;
    currency: string;
    bio: string;
    countryOfOrigin: string;
    countryCode: string;
    registrationBody: string;
    registrationNumber: string;
    registrationChecked: boolean;
  }>;
  messages: Array<{
    id: string;
    name: string;
    topic: string;
    status: string;
    contact: string;
    createdAt: string;
    assignedTo?: string;
    suggestedTherapistId?: string;
    suggestedTherapistName?: string;
    coordinatorNote?: string;
    appointmentId?: string;
    message: string;
    preferredLanguage: string;
    preferredTime: string;
    source: string;
  }>;
  pendingProfileChanges: Array<{
    id: string;
    therapistId: string;
    therapistName: string;
    status: string;
    createdAt: string;
    changes: Record<string, unknown>;
    /** The live value of each changed field, to show before and after. */
    current: Record<string, unknown>;
  }>;
  blogPosts: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    excerpt: string;
    imageUrl: string;
    publishedAt: string;
    fromUx4u?: boolean;
  }>;
  availabilitySlots: Array<{
    id: string;
    therapistId: string;
    therapistName: string;
    startsAt: string;
    endsAt: string;
    slotType: string;
    approvalStatus: string;
    isBooked: boolean;
  }>;
  contactSettings: {
    whatsappNumber: string;
    displayPhone: string;
    contactEmail: string;
    emailIsPlaceholder: boolean;
    registeredName: string;
    businessRegistration: string;
    businessAddress: string;
    /** False until the migration that adds the business columns has been run. */
    identityReady: boolean;
  };
  registrationReady: boolean;
  contactSettingsError?: string;
  loadError?: string;
  availabilityError?: string;
  setupSteps: string[];
};

const setupSteps: string[] = [];

function emptyOverview(user: SupabaseUser): AdminOverview {
  return {
    user: {
      email: user.email,
      role: "admin",
    },
    stats: {
      appointmentsToday: 0,
      pendingRequests: 0,
      activeTherapists: 0,
      pendingTherapists: 0,
      openMessages: 0,
      totalLeads: 0,
    },
    leads: [],
    appointments: [],
    therapists: [],
    pendingTherapists: [],
    messages: [],
    pendingProfileChanges: [],
    blogPosts: [],
    availabilitySlots: [],
    contactSettings: {
      whatsappNumber: "",
      displayPhone: "",
      contactEmail: "",
      emailIsPlaceholder: true,
      registeredName: "",
      businessRegistration: "",
      businessAddress: "",
      identityReady: false,
    },
    registrationReady: false,
    setupSteps,
  };
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return json(
      {
        error: "Your admin session is missing, expired, or not authorized.",
        setupSteps,
      },
      401,
    );
  }
  const user = admin;

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json(emptyOverview(user));
  }

  // A list that could not be read must not look like an empty one, so failures are collected and shown.
  const failed: string[] = [];
  const read = async (name: string, table: string, query: string) => {
    const { rows, error } = await getRowsResult(table, query);
    if (error) failed.push(name);
    return rows;
  };
  // Work that is still waiting is read apart from finished work, so new activity never pushes it off the list.
  const [scheduledRows, unscheduledRows, therapistRows, openMessageRows, closedMessageRows, changeRows, blogRows, slotRows, settingsResult, leadRows, bookingRows] =
    await Promise.all([
      read("appointments", "appointments", "scheduled_at=not.is.null&select=*&order=scheduled_at.desc&limit=500"),
      read("appointment requests", "appointments", "scheduled_at=is.null&select=*&order=created_at.desc&limit=300"),
      read("therapists", "therapists", "select=*&order=created_at.desc&limit=500"),
      read("client inquiries", "contact_messages", "status=in.(open,in_progress)&select=*&order=created_at.desc&limit=300"),
      read("closed inquiries", "contact_messages", "status=in.(closed,spam)&select=*&order=created_at.desc&limit=100"),
      read("profile edits", "therapist_profile_change_requests", "status=eq.pending&select=*&order=created_at.desc&limit=200"),
      read("journal posts", "blog_posts", "select=*&order=created_at.desc&limit=200"),
      getRowsResult("availability_slots", `ends_at=gte.${encodeURIComponent(new Date().toISOString())}&select=*&order=starts_at.asc&limit=1000`),
      getRowsResult("site_settings", "id=eq.clinic&select=*&limit=1"),
      read("leads and clients", "leads", "select=*&order=created_at.desc&limit=1000"),
      getRows("contact_messages", `source=like.booking_page*&created_at=gte.${encodeURIComponent(new Date(Date.now() - 90 * 86400000).toISOString())}&select=source&limit=1000`),
    ]);

  const appointmentsRows = [...unscheduledRows, ...scheduledRows];
  const messageRows = [...openMessageRows, ...closedMessageRows];
  const loadError = failed.length ? `Some information could not be loaded: ${[...new Set(failed)].join(", ")}. What you see may be incomplete. Refresh the page to try again.` : undefined;

  const heard = new Map<string, number>();
  for (const row of bookingRows) {
    const label = heardFromLabel(value(row, ["source"]));
    if (label) heard.set(label, (heard.get(label) ?? 0) + 1);
  }
  const heardFrom = [...heard].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);

  const settingsRows = settingsResult.rows;

  const clinicDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" });
  const today = clinicDay.format(new Date());
  const appointments = appointmentsRows.map((row, index) => ({
    id: value(row, ["id", "appointment_id"], `A-${index + 1}`),
    client: value(row, ["client_name", "patient_name", "name"], "Client"),
    therapist: value(row, ["therapist_name", "doctor_name", "provider_name"], "Therapist"),
    time: value(row, ["scheduled_at", "appointment_time", "time"], "Not scheduled"),
    status: value(row, ["status", "payment_status"], "Pending"),
    lifecycleStage: value(row, ["lifecycle_stage"], "inquiry_received"),
    confirmationStatus: value(row, ["client_confirmation_status"], "pending"),
    paymentReference: value(row, ["payment_reference"], ""),
    paymentStatus: paymentStatus(row),
    paymentInstructions: value(row, ["payment_instructions"], ""),
    amount: feeLabel(Number(row.amount) || 0, value(row, ["currency"], "PKR")),
    fee: Number(row.amount) || 0,
    currency: value(row, ["currency"], "PKR"),
    paymentProvider: value(row, ["payment_provider"]),
    paidAt: value(row, ["payment_recorded_at"]),
    durationMinutes: Number(row.duration_minutes) || 50,
    therapistId: value(row, ["therapist_id"]),
    slotId: value(row, ["availability_slot_id"]),
    adminNotes: value(row, ["admin_notes"]),
    fromReferral: Boolean(row.referral_id),
    contact: value(row, ["client_phone", "client_email"]),
    createdAt: value(row, ["created_at"]),
  }));

  const therapists = therapistRows.map((row) => ({
    id: value(row, ["id"]),
    name: value(row, ["name", "full_name"], "Therapist"),
    role: value(row, ["role", "title"], "Clinical Psychologist"),
    focus: value(row, ["focus", "specialty", "specialization"], "Therapy and assessment"),
    status: value(row, ["status", "availability_status"], "Available"),
    approvalStatus: value(row, ["approval_status"], "approved"),
    isActive: row.is_active === true,
    photo: value(row, ["profile_image_url", "photo_url"]),
    qualifications: value(row, ["qualifications"], ""),
    languages: Array.isArray(row.languages)
      ? row.languages.filter((language): language is string => typeof language === "string")
      : value(row, ["languages"], "Urdu, English")
          .split(",")
          .map((language) => language.trim())
          .filter(Boolean),
    yearsExperience: Number(row.years_experience) || 0,
    sessionFee: Number(row.session_fee) || 0,
    currency: value(row, ["currency"], "PKR"),
    bio: value(row, ["bio"], ""),
    countryOfOrigin: value(row, ["country_of_origin"], "Pakistan"),
    countryCode: value(row, ["country_code"], "PK"),
    userId: value(row, ["user_id"], ""),
    registrationBody: value(row, ["registration_body"], ""),
    registrationNumber: value(row, ["registration_number"], ""),
    registrationChecked: Boolean(row.registration_checked_at),
  }));
  const activeTherapists = therapists.filter((therapist) => therapist.isActive);
  const pendingTherapists = therapists.filter(
    (therapist) => therapist.approvalStatus !== "approved" || !therapist.isActive,
  );
  const therapistById = new Map(therapists.map((therapist) => [therapist.id, therapist]));

  const messages = messageRows.map((row) => ({
    id: value(row, ["id"]),
    name: value(row, ["name", "full_name", "client_name"], "Website visitor"),
    topic: value(row, ["topic", "subject", "message"], "Contact request"),
    status: value(row, ["status"], "Open"),
    contact: value(row, ["email", "phone"], ""),
    phone: value(row, ["phone"]),
    email: value(row, ["email"]),
    createdAt: value(row, ["created_at"], ""),
    assignedTo: value(row, ["assigned_to"], ""),
    suggestedTherapistId: value(row, ["suggested_therapist_id"], ""),
    suggestedTherapistName:
      therapistById.get(value(row, ["suggested_therapist_id"], ""))?.name ?? "",
    coordinatorNote: value(row, ["coordinator_note"], ""),
    appointmentId: value(row, ["appointment_id"], ""),
    message: value(row, ["message"], ""),
    preferredLanguage: value(row, ["preferred_language"], ""),
    preferredTime: value(row, ["preferred_time"], ""),
    source: value(row, ["source"], ""),
  }));

  const therapistRowById = new Map(therapistRows.map((row) => [value(row, ["id"], ""), row]));
  const pendingProfileChanges = changeRows.map((row) => {
    const therapistId = value(row, ["therapist_id"], "");
    const changes =
      row.requested_changes && typeof row.requested_changes === "object"
        ? (row.requested_changes as Record<string, unknown>)
        : {};
    const live = therapistRowById.get(therapistId) ?? {};
    return {
      current: Object.fromEntries(Object.keys(changes).map((field) => [field, live[field] ?? null])),
      id: value(row, ["id"], ""),
      therapistId,
      therapistName: therapistById.get(therapistId)?.name ?? "Therapist",
      status: value(row, ["status"], "pending"),
      createdAt: value(row, ["created_at"], ""),
      changes,
    };
  });

  const blogPosts = blogRows.map((row) => ({
    id: value(row, ["id"], ""),
    title: value(row, ["title"], "Untitled post"),
    slug: value(row, ["slug"], ""),
    status: value(row, ["status"], "draft"),
    excerpt: value(row, ["excerpt"], ""),
    body: value(row, ["body"], ""),
    imageUrl: value(row, ["image_url"], ""),
    publishedAt: value(row, ["published_at"], ""),
    fromUx4u: row.source === "ux4u",
  }));

  // A failed read must not look like "nothing submitted".
  const availabilityError = slotRows.error ? `Therapist time slots could not be loaded: ${slotRows.error}` : undefined;
  const availabilitySlots = slotRows.rows.map((row) => {
    const therapistId = value(row, ["therapist_id"], "");
    return {
      id: value(row, ["id"], ""),
      therapistId,
      therapistName: therapistById.get(therapistId)?.name ?? "Therapist",
      startsAt: value(row, ["starts_at"], ""),
      endsAt: value(row, ["ends_at"], ""),
      slotType: value(row, ["slot_type"], "available"),
      approvalStatus: value(row, ["approval_status"], "approved"),
      isBooked: row.is_booked === true,
    };
  });

  const settingsRow = settingsRows[0];
  const contactSettings = {
    whatsappNumber: settingsRow
      ? value(settingsRow, ["whatsapp_number"], "")
      : "",
    displayPhone: settingsRow
      ? value(settingsRow, ["display_phone"], "")
      : "",
    contactEmail: settingsRow
      ? value(settingsRow, ["contact_email"], "")
      : "",
    emailIsPlaceholder: settingsRow ? settingsRow.email_is_placeholder !== false : true,
    registeredName: settingsRow ? value(settingsRow, ["registered_name"], "") : "",
    businessRegistration: settingsRow ? value(settingsRow, ["business_registration"], "") : "",
    businessAddress: settingsRow ? value(settingsRow, ["business_address"], "") : "",
    identityReady: Boolean(settingsRow && "registered_name" in settingsRow),
  };

  const leads = leadRows.map((row) => ({
    id: value(row, ["id"], ""),
    contactMethod: value(row, ["contact_method"], ""),
    contactValue: value(row, ["contact_value"], ""),
    source: value(row, ["source"], "directory_gate"),
    createdAt: value(row, ["created_at"], ""),
    name: value(row, ["name"], ""), city: value(row, ["city"], ""), inferredCity: value(row, ["inferred_city"], ""), region: value(row, ["region"], ""), countryCode: value(row, ["country_code"], ""),
    ipPrefix: value(row, ["ip_prefix"], ""), ipHash: value(row, ["ip_hash"], ""), referrer: value(row, ["referrer"], ""), landingPage: value(row, ["landing_page", "page_url"], ""),
    utmSource: value(row, ["utm_source"], ""), utmMedium: value(row, ["utm_medium"], ""), utmCampaign: value(row, ["utm_campaign"], ""),
    browserLanguage: value(row, ["browser_language"], ""), timezone: value(row, ["timezone"], ""), deviceType: value(row, ["device_type"], ""),
    consentAccepted: row.consent_accepted === true, leadStatus: value(row, ["lead_status"], "new"), leadScore: Number(row.lead_score) || 0,
    notes: value(row, ["notes"], ""), converted: row.converted === true, hasPortal: Boolean(row.client_user_id),
  }));

  return json({
    user: {
      email: user.email,
      role: "admin",
    },
    stats: {
      appointmentsToday: appointmentsRows.filter((row) =>
        row.scheduled_at && value(row, ["status"]) !== "cancelled" && clinicDay.format(new Date(value(row, ["scheduled_at"]))) === today,
      ).length,
      pendingRequests: appointmentsRows.filter((row) =>
        ["requested", "reschedule_requested"].includes(
          value(row, ["status"], "pending").toLowerCase(),
        ),
      ).length,
      activeTherapists: activeTherapists.length,
      pendingTherapists:
        pendingTherapists.filter((therapist) => therapist.approvalStatus === "pending").length +
        pendingProfileChanges.filter((change) => change.status === "pending").length,
      openMessages: messages.filter((message) => message.status.toLowerCase() === "open").length,
      totalLeads: leadRows.length,
    },
    appointments,
    therapists: activeTherapists,
    pendingTherapists,
    messages,
    heardFrom,
    pendingProfileChanges,
    blogPosts,
    availabilitySlots,
    leads,
    contactSettings,
    registrationReady: Boolean(therapistRows[0] && "registration_body" in therapistRows[0]),
    availabilityError,
    loadError,
    contactSettingsError:
      settingsResult.error ??
      (settingsRow ? undefined : "No live contact settings were found. Run the site settings SQL migration."),
    setupSteps,
  });
}
