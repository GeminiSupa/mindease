"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AccountAccess, { temporaryPassword } from "./AccountAccess";
import ClientManager from "./ClientManager";
import ClinicEarnings from "./ClinicEarnings";
import AlertsBar from "./AlertsBar";
import AppointmentsPanel, { type AdminAppointment, type AppointmentUpdate } from "./AppointmentsPanel";
import ReviewsPanel from "./ReviewsPanel";
import ReferralConsole from "./ReferralConsole";
import TreatmentPlans from "./TreatmentPlans";
import { THERAPIST_COUNTRIES, countryFlag } from "../countries";
import { DashboardIcon, type DashboardIconName } from "../components/DashboardIcon";
import { DashboardNav } from "../components/DashboardNav";
import { PasswordInput } from "../components/PasswordInput";
import { useKeepSignedIn } from "../components/useKeepSignedIn";
import { whenLabel } from "../dashboard-format";
import { heardFromLabel, isBooking } from "../heard-from";
import { formatInZone } from "../session-utils";
import { slotLabel } from "../therapist-format";
import { BrandMark, BrandName } from "../components/Brand";

type AdminSession = {
  access_token?: string;
  user?: {
    id?: string;
    email?: string;
  };
};

function apiHeaders(accessToken?: string, json = false) {
  return {
    ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    ...(json ? { "content-type": "application/json" } : {}),
  };
}

type AdminTherapist = {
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
  userId?: string;
  registrationBody?: string;
  registrationNumber?: string;
  registrationChecked?: boolean;
};

type ContactSettingsForm = {
  whatsappNumber: string;
  displayPhone: string;
  contactEmail: string;
  emailIsPlaceholder: boolean;
  registeredName: string;
  businessRegistration: string;
  businessAddress: string;
  identityReady?: boolean;
};

const defaultContactSettings: ContactSettingsForm = {
  whatsappNumber: "",
  displayPhone: "",
  contactEmail: "",
  emailIsPlaceholder: true,
  registeredName: "",
  businessRegistration: "",
  businessAddress: "",
};

type Overview = {
  user?: {
    email?: string;
    role?: string;
  };
  stats?: {
    appointmentsToday: number;
    pendingRequests: number;
    activeTherapists: number;
    pendingTherapists: number;
    openMessages: number;
    totalLeads: number;
  };
  appointments?: AdminAppointment[];
  therapists?: AdminTherapist[];
  pendingTherapists?: AdminTherapist[];
  messages?: Array<{
    id: string;
    name: string;
    topic: string;
    status: string;
    contact: string;
    phone?: string;
    email?: string;
    createdAt: string;
    suggestedTherapistId?: string;
    suggestedTherapistName?: string;
    coordinatorNote?: string;
    appointmentId?: string;
    message?: string;
    preferredLanguage?: string;
    preferredTime?: string;
    source?: string;
  }>;
  /** How bookings from the last 90 days heard about MindEase, most common first. */
  heardFrom?: Array<{ label: string; count: number }>;
  pendingProfileChanges?: Array<{
    id: string;
    therapistId: string;
    therapistName: string;
    status: string;
    createdAt: string;
    changes: Record<string, unknown>;
    current?: Record<string, unknown>;
  }>;
  blogPosts?: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    excerpt: string;
    body?: string;
    imageUrl: string;
    publishedAt: string;
    fromUx4u?: boolean;
  }>;
  availabilityError?: string;
  loadError?: string;
  availabilitySlots?: Array<{
    id: string;
    therapistId: string;
    therapistName: string;
    startsAt: string;
    endsAt: string;
    slotType: string;
    approvalStatus: string;
    isBooked: boolean;
  }>;
  leads?: Array<{
    id: string;
    contactMethod: string;
    contactValue: string;
    source: string;
    createdAt: string;
    name: string; city: string; inferredCity: string; region: string; countryCode: string; ipPrefix: string; ipHash: string;
    referrer: string; landingPage: string; utmSource: string; utmMedium: string; utmCampaign: string;
    browserLanguage: string; timezone: string; deviceType: string;
    consentAccepted: boolean; leadStatus: string; leadScore: number; notes: string; converted: boolean; hasPortal?: boolean;
  }>;
  contactSettings?: ContactSettingsForm;
  contactSettingsError?: string;
  registrationReady?: boolean;
  setupSteps?: string[];
};

const emptyOverview: Overview = {
  stats: {
    appointmentsToday: 0,
    pendingRequests: 0,
    activeTherapists: 0,
    pendingTherapists: 0,
    openMessages: 0,
    totalLeads: 0,
  },
  appointments: [],
  therapists: [],
  pendingTherapists: [],
  messages: [],
  pendingProfileChanges: [],
  blogPosts: [],
  availabilitySlots: [],
  leads: [],
  contactSettings: defaultContactSettings,
  setupSteps: [
    "Create therapist profiles from this admin panel.",
    "Therapists stay hidden until admin approval.",
    "Approved therapists become live on the public website.",
    "Contact form submissions appear in Client messages.",
  ],
};

type TherapistForm = {
  fullName: string;
  email: string;
  password: string;
  title: string;
  qualifications: string;
  specialization: string;
  languages: string;
  yearsExperience: string;
  sessionFee: string;
  profileImageUrl: string;
  bio: string;
  countryOfOrigin: string;
  countryCode: string;
};

type TherapistEditForm = {
  fullName: string;
  title: string;
  qualifications: string;
  specialization: string;
  languages: string;
  yearsExperience: string;
  sessionFee: string;
  profileImageUrl: string;
  bio: string;
  availabilityStatus: string;
  countryOfOrigin: string;
  countryCode: string;
  registrationBody: string;
  registrationNumber: string;
  registrationChecked: boolean;
};

const blankTherapistEditForm: TherapistEditForm = {
  fullName: "",
  title: "",
  qualifications: "",
  specialization: "",
  languages: "Urdu, English",
  yearsExperience: "",
  sessionFee: "",
  profileImageUrl: "",
  bio: "",
  availabilityStatus: "Available",
  countryOfOrigin: "Pakistan",
  countryCode: "PK",
  registrationBody: "",
  registrationNumber: "",
  registrationChecked: false,
};

const blankTherapistForm: TherapistForm = {
  fullName: "",
  email: "",
  password: "",
  title: "Clinical Psychologist",
  qualifications: "",
  specialization: "",
  languages: "Urdu, English",
  yearsExperience: "",
  sessionFee: "",
  profileImageUrl: "",
  bio: "",
  countryOfOrigin: "Pakistan",
  countryCode: "PK",
};

type BlogForm = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  imageUrl: string;
  status: "draft" | "published";
};

const blankBlogForm: BlogForm = {
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  imageUrl: "",
  status: "draft",
};

const profileFieldNames: Record<string, string> = {
  title: "Professional title",
  qualifications: "Qualifications",
  bio: "Professional bio",
  specialization: "Focus areas",
  languages: "Languages",
  profile_image_url: "Profile photo",
  session_fee: "Session fee",
  availability_status: "Availability",
  country_of_origin: "Country of origin",
  country_code: "Country code",
  registration_body: "Registered with",
  registration_number: "Registration number",
};

function friendlyLabel(value: string) {
  const spaced = value.replace(/_/g, " ").trim();
  return spaced ? `${spaced.charAt(0).toUpperCase()}${spaced.slice(1)}` : "Not set";
}

function displayProfileChange(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "Not set";
  return String(value);
}

/** One changed profile field: photos side by side, short text inline, long text folded. */
function ProfileDiffRow({ field, before, next, name }: { field: string; before: unknown; next: unknown; name: string }) {
  const label = profileFieldNames[field] ?? friendlyLabel(field);
  if (field === "profile_image_url") {
    const photo = (src: unknown, alt: string) =>
      src ? <Image alt={alt} height={64} src={String(src)} unoptimized width={64} /> : <span className="profile-diff-none">No photo</span>;
    return (
      <div>
        <dt>{label}</dt>
        <dd className="profile-diff-photos">{photo(before, `Current photo of ${name}`)}<span aria-label="changes to">→</span>{photo(next, `New photo for ${name}`)}</dd>
      </div>
    );
  }
  const oldText = displayProfileChange(before);
  const newText = displayProfileChange(next);
  if (newText.length > 90 || oldText.length > 90) {
    return (
      <div>
        <dt>{label}</dt>
        <dd>
          <details>
            <summary>{newText.slice(0, 90)}{newText.length > 90 ? "…" : ""}</summary>
            <p><b>New:</b> {newText}</p>
            <p className="profile-diff-old"><b>Now:</b> {oldText}</p>
          </details>
        </dd>
      </div>
    );
  }
  return (
    <div>
      <dt>{label}</dt>
      <dd><span className="profile-diff-old">{oldText}</span> → <strong>{newText}</strong></dd>
    </div>
  );
}

const FIRST_ROWS = 50;
const deleteWarning = (name: string) => `Permanently delete ${name}, their reviews, time slots and sign-in account? Finished appointments stay in the clinic's records. This cannot be undone.`;

/** "Wed, 16 Dec 2026, 7:00 pm to 7:50 pm", in the clinic's time. */
function slotTimes(startsAt: string, endsAt: string) {
  const end = new Date(endsAt);
  const until = Number.isNaN(end.getTime()) ? "" : ` to ${end.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" })}`;
  return `${formatInZone(startsAt, "Asia/Karachi", false)}${until}`;
}

const isAdminSection = (value: string): value is AdminSection => adminSections.some((section) => section.id === value);

function confirmAction(message: string, action: () => void) {
  if (window.confirm(message)) action();
}

type AdminSection = "overview" | "leads" | "clients" | "referrals" | "messages" | "create-therapist" | "approvals" | "profile-changes" | "therapists" | "appointments" | "treatment-plans" | "earnings" | "availability" | "reviews" | "site-settings" | "blog";

const adminSections: Array<{ id: AdminSection; label: string; shortLabel: string; icon: DashboardIconName }> = [
  { id: "overview", label: "Overview", shortLabel: "Overview", icon: "home" },
  { id: "leads", label: "Captured leads", shortLabel: "Leads", icon: "people" },
  { id: "clients", label: "Client records & portal", shortLabel: "Clients", icon: "person" },
  { id: "referrals", label: "Referral pipeline", shortLabel: "Referrals", icon: "arrows" },
  { id: "messages", label: "Client inquiries", shortLabel: "Inquiries", icon: "chat" },
  { id: "appointments", label: "Appointments", shortLabel: "Appointments", icon: "calendar" },
  { id: "treatment-plans", label: "Treatment plans", shortLabel: "Treatment plans", icon: "clipboard" },
  { id: "earnings", label: "Earnings", shortLabel: "Earnings", icon: "chart" },
  { id: "therapists", label: "Live therapists", shortLabel: "Therapists", icon: "star" },
  { id: "create-therapist", label: "Create therapist", shortLabel: "Create therapist", icon: "personAdd" },
  { id: "approvals", label: "Approval queue", shortLabel: "Approvals", icon: "check" },
  { id: "profile-changes", label: "Profile edits", shortLabel: "Profile edits", icon: "pencil" },
  { id: "availability", label: "Availability", shortLabel: "Availability", icon: "clock" },
  { id: "reviews", label: "Client reviews", shortLabel: "Reviews", icon: "star" },
  { id: "site-settings", label: "Contact and business details", shortLabel: "Site contact", icon: "globe" },
  { id: "blog", label: "Wellbeing journal", shortLabel: "Blog", icon: "document" },
];

export function AdminConsole() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [overview, setOverview] = useState<Overview>(emptyOverview);
  const [therapistForm, setTherapistForm] = useState<TherapistForm>(blankTherapistForm);
  const [editingTherapistId, setEditingTherapistId] = useState<string | null>(null);
  const [therapistEditForm, setTherapistEditForm] = useState<TherapistEditForm>(blankTherapistEditForm);
  const [blogForm, setBlogForm] = useState<BlogForm>(blankBlogForm);
  const [contactSettings, setContactSettings] = useState<ContactSettingsForm>(defaultContactSettings);
  const [uploading, setUploading] = useState(false);
  const [lastCreatedTherapist, setLastCreatedTherapist] = useState<{ email: string; loginUrl: string } | null>(null);
  const [messageDrafts, setMessageDrafts] = useState<Record<string, { therapistId: string; note: string; status: string; slotId: string; paymentInstructions: string }>>({});
  const [messageFilter, setMessageFilter] = useState<"active" | "done">("active");
  const [showAllLeads, setShowAllLeads] = useState(false);
  const [showAllSlots, setShowAllSlots] = useState(false);
  const [editingPostId, setEditingPostId] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadProblem, setLoadProblem] = useState("");
  // Refreshing the page data must not replace contact details that are being typed.
  const settingsEdited = useRef(false);
  const [leadsFilter, setLeadsFilter] = useState<"all" | "email" | "whatsapp">("all");
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [leadSearch, setLeadSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [leadDrafts, setLeadDrafts] = useState<Record<string, { leadStatus: string; notes: string }>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  // Coming back from Google's consent screen opens Referrals, where the Google Calendar card is.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (new URLSearchParams(window.location.search).has("google")) setActiveSection("referrals"); }, []);
  // The address names the open section, so refresh, Back and new-request alerts land in the right place.
  useEffect(() => {
    const follow = () => {
      const section = window.location.hash.slice(1);
      if (isAdminSection(section)) setActiveSection(section);
      else if (!new URLSearchParams(window.location.search).has("google")) setActiveSection("overview");
    };
    follow();
    window.addEventListener("hashchange", follow);
    window.addEventListener("popstate", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("popstate", follow);
    };
  }, []);

  const firstName = useMemo(() => {
    return session?.user?.email?.split("@")[0] ?? "Admin";
  }, [session?.user?.email]);

  const loadOverview = useCallback(async (accessToken = session?.access_token) => {
    const load = async () => {
    const read = () => fetch("/api/admin/overview", { headers: apiHeaders(accessToken), cache: "no-store" });
    let response = await read();
    if (response.status === 401 || response.status === 403) {
      // The sign-in may only need renewing. If it cannot be renewed, show the sign-in page, never an empty dashboard.
      const renewed = await fetch("/api/admin/session", { cache: "no-store" });
      if (!renewed.ok) {
        if (renewed.status >= 500) throw new Error("The clinic dashboard could not be refreshed. Please try again.");
        setSession(null);
        setNotice("");
        setError("Your admin session has ended. Please sign in again.");
        return;
      }
      response = await read();
    }
    const body = (await response.json()) as Overview & { error?: string };

    if (!response.ok) throw new Error(body.error ?? "The clinic dashboard could not be refreshed. Please try again.");

    setOverview(body);
    setLoaded(true);
    setLoadProblem(body.loadError ?? "");
    if (!settingsEdited.current) setContactSettings(body.contactSettings ?? defaultContactSettings);
    };
    // A failed refresh keeps what is already on screen. It must never look like an empty clinic.
    try {
      await load();
    } catch (reason) {
      setLoadProblem(reason instanceof TypeError || reason instanceof SyntaxError || !(reason instanceof Error) ? "MindEase could not be reached. Check your internet connection, then try again." : reason.message);
    }
  }, [session?.access_token]);

  useEffect(() => {
    void fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { user?: AdminSession["user"] };
      })
      .then((body) => {
        if (body?.user) setSession({ user: body.user });
      })
      .catch(() => setError("MindEase could not be reached. Check your internet connection, then refresh the page."))
      .finally(() => setCheckingSession(false));
  }, []);

  async function signIn() {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Login failed");
      }

      const nextSession = body as AdminSession;
      setSession(nextSession);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function createTherapist() {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/therapists", {
        method: "POST",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify(therapistForm),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not create therapist.");
      }

      setLastCreatedTherapist({
        email: therapistForm.email,
        loginUrl: String(body?.loginUrl ?? "/therapist/login"),
      });
      setTherapistForm(blankTherapistForm);
      setNotice("Therapist login and pending profile created. Share the temporary password securely.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create therapist.");
    } finally {
      setSaving(false);
    }
  }

  async function updateTherapist(id: string, action: "approve" | "reject" | "hide") {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/therapists", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, action }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not update therapist.");
      }

      setNotice(action === "approve" ? "Therapist approved and published." : "Therapist updated.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update therapist.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteTherapist(id: string) {
    if (!session) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/therapists", {
        method: "DELETE",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, confirm: true }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "Could not delete therapist.");
      setNotice(body.accountDeleted === false ? "Therapist profile deleted. The sign-in account could not be removed automatically." : "Therapist profile and sign-in account deleted.");
      if (editingTherapistId === id) cancelTherapistEdit();
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete therapist.");
    } finally {
      setSaving(false);
    }
  }

  function startTherapistEdit(therapist: AdminTherapist) {
    setEditingTherapistId(therapist.id);
    setTherapistEditForm({
      fullName: therapist.name,
      title: therapist.role,
      qualifications: therapist.qualifications,
      specialization: therapist.focus,
      languages: therapist.languages.join(", "),
      yearsExperience: therapist.yearsExperience ? String(therapist.yearsExperience) : "",
      sessionFee: therapist.sessionFee ? String(therapist.sessionFee) : "",
      profileImageUrl: therapist.photo ?? "",
      bio: therapist.bio,
      availabilityStatus: therapist.status,
      countryOfOrigin: therapist.countryOfOrigin || "Pakistan",
      countryCode: therapist.countryCode || "PK",
      registrationBody: therapist.registrationBody ?? "",
      registrationNumber: therapist.registrationNumber ?? "",
      registrationChecked: therapist.registrationChecked === true,
    });
    setError("");
    setNotice("");
  }

  function cancelTherapistEdit() {
    setEditingTherapistId(null);
    setTherapistEditForm(blankTherapistEditForm);
  }

  function updateTherapistEditField(field: keyof TherapistEditForm, value: string | boolean) {
    setTherapistEditForm((current) => ({ ...current, [field]: value }));
  }

  async function saveTherapistProfile(id: string) {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/therapists", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, action: "edit", ...therapistEditForm }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not save therapist profile.");
      }

      setEditingTherapistId(null);
      setTherapistEditForm(blankTherapistEditForm);
      setNotice("Therapist profile saved. Public details have been refreshed.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save therapist profile.");
    } finally {
      setSaving(false);
    }
  }

  // Therapists and clients change things while this page is open, so refresh when the admin comes back to it.
  useEffect(() => {
    if (!session) return;
    const refresh = () => { if (document.visibilityState === "visible") void loadOverview(); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [loadOverview, session]);

  // The alerts worker tells an open admin page when a request arrives or its alert is tapped.
  useEffect(() => {
    if (!session || !("serviceWorker" in navigator)) return;
    const receive = (event: MessageEvent) => {
      const type = (event.data as { type?: string } | null)?.type;
      if (type === "mindease-open-inquiries") { setActiveSection("messages"); setMessageFilter("active"); }
      if (type === "mindease-open-inquiries" || type === "mindease-new-request") void loadOverview();
    };
    navigator.serviceWorker.addEventListener("message", receive);
    return () => navigator.serviceWorker.removeEventListener("message", receive);
  }, [loadOverview, session]);

  function openSection(id: AdminSection) {
    setActiveSection(id);
    setError("");
    setNotice("");
    if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
    window.scrollTo({ top: 0 });
    if (session) void loadOverview();
  }

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      void loadOverview(session.access_token);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOverview, session]);

  useKeepSignedIn("/api/admin/session", Boolean(session));

  function signOut() {
    // Loading the page afresh also clears client details and unsaved notes from this device's memory.
    void fetch("/api/admin/logout", { method: "POST" })
      .then((response) => { if (!response.ok) throw new Error(); window.location.href = "/admin"; })
      .catch(() => setError("You are still signed in, because MindEase could not be reached. Try signing out again."));
  }

  async function updateLead(id: string, currentStatus: string, currentNotes: string) {
    const draft = leadDrafts[id] ?? { leadStatus: currentStatus, notes: currentNotes };
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/leads", { method: "PATCH", headers: apiHeaders(session?.access_token, true), body: JSON.stringify({ id, ...draft }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "Could not update lead.");
      setNotice("Lead follow-up updated.");
      setLeadDrafts((current) => { const next = { ...current }; delete next[id]; return next; });
      await loadOverview();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update lead."); }
    finally { setSaving(false); }
  }

  function updateTherapistField(field: keyof TherapistForm, value: string) {
    setTherapistForm((current) => ({ ...current, [field]: value }));
  }

  function updateBlogField(field: keyof BlogForm, value: string) {
    setBlogForm((current) => ({ ...current, [field]: value }));
  }

  function updateContactSetting(field: keyof ContactSettingsForm, value: string | boolean) {
    settingsEdited.current = true;
    setContactSettings((current) => ({ ...current, [field]: value }));
  }

  /** What the inquiry form shows: the admin's unsaved edits, or else what is already saved or was asked for. */
  function messageDraft(id: string) {
    if (messageDrafts[id]) return messageDrafts[id];
    const message = overview.messages?.find((item) => item.id === id);
    const therapistId = message?.suggestedTherapistId ?? "";
    const asked = message && isBooking(message.source) && message.status.toLowerCase() === "open" && therapistId
      ? overview.availabilitySlots?.find((slot) => slot.therapistId === therapistId && slot.approvalStatus === "approved" && slot.slotType === "available" && !slot.isBooked && slotLabel(slot.startsAt) === message.preferredTime)
      : undefined;
    const linked = overview.appointments?.find((item) => item.id === message?.appointmentId);
    const heldSlotId = linked && linked.status !== "cancelled" ? linked.slotId : "";
    return { therapistId, note: message?.coordinatorNote ?? "", status: message?.status.toLowerCase() === "open" ? "in_progress" : message?.status ?? "in_progress", slotId: heldSlotId || (asked?.id ?? ""), paymentInstructions: linked?.paymentInstructions ?? "" };
  }

  function updateMessageDraft(id: string, field: "therapistId" | "note" | "status" | "slotId" | "paymentInstructions", value: string) {
    const base = messageDraft(id);
    const slot = field === "slotId" && value ? overview.availabilitySlots?.find((item) => item.id === value) : undefined;
    setMessageDrafts((current) => ({
      ...current,
      // A time belongs to one therapist, so choosing another therapist clears it.
      [id]: { ...(current[id] ?? base), ...(field === "therapistId" ? { slotId: "" } : {}), ...(slot ? { therapistId: slot.therapistId } : {}), [field]: value },
    }));
  }

  async function uploadImage(file: File, purpose: "therapist-photo" | "blog-image", therapistId = "") {
    if (!session) return "";

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("purpose", purpose);
      if (therapistId) formData.set("therapistId", therapistId);

      const response = await fetch("/api/uploads", {
        method: "POST",
        headers: apiHeaders(session.access_token),
        body: formData,
      });
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(body?.error ?? (response.status === 413 ? "This image is too large. Choose a smaller one." : "Upload failed."));
      }

      return String(body?.url ?? "");
    } finally {
      setUploading(false);
    }
  }

  function renderTherapistEditor(therapist: AdminTherapist) {
    if (editingTherapistId !== therapist.id) return null;

    return (
      <>
      <form
        className="admin-form-grid admin-therapist-editor"
        onSubmit={(event) => {
          event.preventDefault();
          void saveTherapistProfile(therapist.id);
        }}
      >
        <div className="admin-editor-heading wide-field">
          <div>
            <span>Editing profile</span>
            <strong>Update the public therapist details</strong>
          </div>
          <button className="admin-editor-close" onClick={cancelTherapistEdit} type="button">
            Close
          </button>
        </div>
        <label>
          Full name
          <input
            required
            value={therapistEditForm.fullName}
            onChange={(event) => updateTherapistEditField("fullName", event.target.value)}
          />
        </label>
        <label>
          Professional title
          <input
            required
            value={therapistEditForm.title}
            onChange={(event) => updateTherapistEditField("title", event.target.value)}
          />
        </label>
        <label>
          Qualifications
          <input
            value={therapistEditForm.qualifications}
            onChange={(event) => updateTherapistEditField("qualifications", event.target.value)}
            placeholder="MS Clinical Psychology"
          />
        </label>
        {overview.registrationReady ? <>
          <label>
            Registered with
            <input maxLength={160} value={therapistEditForm.registrationBody} onChange={(event) => updateTherapistEditField("registrationBody", event.target.value)} placeholder="Council or association" />
          </label>
          <label>
            Registration number
            <input maxLength={80} value={therapistEditForm.registrationNumber} onChange={(event) => updateTherapistEditField("registrationNumber", event.target.value)} />
          </label>
          <label className="wide-field consent-check">
            <input checked={therapistEditForm.registrationChecked} disabled={!therapistEditForm.registrationBody.trim() && !therapistEditForm.registrationNumber.trim()} onChange={(event) => updateTherapistEditField("registrationChecked", event.target.checked)} type="checkbox" />
            <span>I have checked this registration with the body that issued it. The public profile will say &ldquo;Registration checked by MindEase&rdquo;.</span>
          </label>
        </> : null}
        <label>
          Country of origin
          <select value={therapistEditForm.countryCode} onChange={(event) => {
            const code = event.target.value;
            const name = THERAPIST_COUNTRIES.find(([itemCode]) => itemCode === code)?.[1] ?? "International";
            setTherapistEditForm((current) => ({ ...current, countryCode: code, countryOfOrigin: name }));
          }}>{THERAPIST_COUNTRIES.map(([code, name]) => <option key={code} value={code}>{countryFlag(code)} {name}</option>)}</select>
        </label>
        <label>
          Languages
          <input
            value={therapistEditForm.languages}
            onChange={(event) => updateTherapistEditField("languages", event.target.value)}
            placeholder="Urdu, English"
          />
        </label>
        <label>
          Experience years
          <input
            inputMode="numeric"
            min="0"
            max="80"
            type="number"
            value={therapistEditForm.yearsExperience}
            onChange={(event) => updateTherapistEditField("yearsExperience", event.target.value)}
          />
        </label>
        <label>
          Session fee (PKR)
          <input
            inputMode="numeric"
            min="0"
            type="number"
            value={therapistEditForm.sessionFee}
            onChange={(event) => updateTherapistEditField("sessionFee", event.target.value)}
          />
        </label>
        <label>
          Availability label
          <input
            value={therapistEditForm.availabilityStatus}
            onChange={(event) => updateTherapistEditField("availabilityStatus", event.target.value)}
            placeholder="Available evenings"
          />
        </label>
        <label>
          Focus areas
          <input
            value={therapistEditForm.specialization}
            onChange={(event) => updateTherapistEditField("specialization", event.target.value)}
            placeholder="Anxiety, depression, relationships"
          />
        </label>
        <label className="wide-field image-upload-field">
          <span>Profile photo</span>
          {therapistEditForm.profileImageUrl ? (
            <Image
              src={therapistEditForm.profileImageUrl}
              alt={`${therapistEditForm.fullName} profile preview`}
              width={124}
              height={124}
              unoptimized
            />
          ) : (
            <span className="upload-placeholder">JPG, PNG or WebP / maximum 5 MB</span>
          )}
          <input
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void uploadImage(file, "therapist-photo", therapist.id)
                .then((url) => {
                  if (url) updateTherapistEditField("profileImageUrl", url);
                })
                .catch((err) => setError(err instanceof Error ? err.message : "Upload failed."));
            }}
            type="file"
          />
          <strong>{uploading ? "Uploading photo..." : "Replace photo from device"}</strong>
        </label>
        <label className="wide-field">
          Professional bio
          <textarea
            value={therapistEditForm.bio}
            onChange={(event) => updateTherapistEditField("bio", event.target.value)}
            placeholder="Short professional bio shown on the public profile"
          />
        </label>
        <div className="admin-editor-actions wide-field">
          <button disabled={saving || uploading || !therapistEditForm.fullName.trim() || !therapistEditForm.title.trim()} type="submit">
            {saving ? "Saving changes..." : "Save profile changes"}
          </button>
          <button className="admin-secondary-action" disabled={saving} onClick={cancelTherapistEdit} type="button">
            Cancel
          </button>
        </div>
      </form>
      <AccountAccess id={therapist.id} kind="therapist" name={therapist.name} token={session?.access_token} />
      </>
    );
  }

  function renderUnpublishedTherapist(therapist: AdminTherapist) {
    const waiting = therapist.approvalStatus === "pending";
    const hidden = therapist.approvalStatus === "approved";
    return (
      <div className="admin-therapist-record" key={therapist.id}>
        <strong>{therapist.name}</strong>
        <p>{therapist.role}</p>
        <small>{therapist.focus}</small>
        <em>{waiting ? "Waiting for approval" : hidden ? "Hidden" : friendlyLabel(therapist.approvalStatus)}</em>
        <div className="admin-actions">
          <button disabled={saving} onClick={() => startTherapistEdit(therapist)} type="button">Edit profile &amp; login</button>
          <button className="primary-action" disabled={saving} onClick={() => confirmAction(`${hidden ? "Show" : "Approve and publish"} ${therapist.name} on the public site?`, () => void updateTherapist(therapist.id, "approve"))} type="button">{hidden ? "Show on site again" : "Approve live"}</button>
          {waiting ? <button className="danger-link" disabled={saving} onClick={() => confirmAction(`Reject ${therapist.name}? This keeps the profile off the public site.`, () => void updateTherapist(therapist.id, "reject"))} type="button">Reject</button> : null}
          <button className="danger-link destructive-action" disabled={saving} onClick={() => confirmAction(deleteWarning(therapist.name), () => void deleteTherapist(therapist.id))} type="button">Delete</button>
        </div>
        {renderTherapistEditor(therapist)}
      </div>
    );
  }

  async function updateInquiry(id: string, statusOverride?: "open" | "in_progress" | "closed" | "spam") {
    if (!session) return;

    const draft = messageDraft(id);
    // Close, Reopen and Spam change only the status and keep a typed note. Booking a time takes Save changes.
    const statusOnly = Boolean(statusOverride);
    const message = overview.messages?.find((item) => item.id === id);
    const savedPayment = overview.appointments?.find((item) => item.id === message?.appointmentId)?.paymentInstructions ?? "";
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({
          id,
          status: (statusOverride ?? draft.status) || "in_progress",
          suggestedTherapistId: statusOnly ? message?.suggestedTherapistId ?? "" : draft.therapistId,
          coordinatorNote: draft.note,
          slotId: statusOnly ? "" : draft.slotId,
          paymentInstructions: !statusOnly && draft.paymentInstructions !== savedPayment ? draft.paymentInstructions : undefined,
          statusOnly,
        }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not update inquiry.");
      }

      setNotice(statusOverride === "closed" ? "Inquiry closed. Find it under Closed or spam." : statusOverride === "spam" ? "Marked as spam. Find it under Closed or spam." : "Inquiry updated. No message was sent to the client.");
      // Show the saved values again, not the old edits.
      setMessageDrafts((current) => { const next = { ...current }; delete next[id]; return next; });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update inquiry.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteInquiry(id: string) {
    if (!session) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/inquiries", {
        method: "DELETE",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, confirm: true }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "Could not delete inquiry.");
      setNotice("Inquiry permanently deleted. Any linked appointment was retained and detached.");
      setMessageDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete inquiry.");
    } finally {
      setSaving(false);
    }
  }

  async function reviewProfileChange(id: string, action: "approve" | "decline") {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/profile-change-requests", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, action }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not review profile change.");
      }

      setNotice(action === "approve" ? "Profile changes approved and published." : "Profile changes declined.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not review profile change.");
    } finally {
      setSaving(false);
    }
  }

  async function saveBlogPost(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/blog-posts", {
        method: editingPostId ? "PATCH" : "POST",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify(editingPostId ? { ...blogForm, id: editingPostId, action: "edit" } : blogForm),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not save blog post.");
      }

      setBlogForm(blankBlogForm);
      setEditingPostId("");
      setNotice(blogForm.status === "published" ? "Blog post published." : "Blog post saved as draft.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save blog post.");
    } finally {
      setSaving(false);
    }
  }

  async function updateBlogPost(id: string, action: "publish" | "draft") {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/blog-posts", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, action }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not update blog post.");
      }

      setNotice(action === "publish" ? "Blog post published." : "Blog post moved to draft.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update blog post.");
    } finally {
      setSaving(false);
    }
  }

  const updateAppointment: AppointmentUpdate = async (id, action, extra = {}) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PATCH",
        headers: apiHeaders(session?.access_token, true),
        body: JSON.stringify({ id, action, ...extra }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "Could not update appointment.");
      await loadOverview();
      setNotice(action === "save_note" ? "Note saved." : "Appointment updated. No message was sent to the client automatically.");
      if (body?.warning) setError(body.warning);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update appointment.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  async function reviewAvailability(id: string, action: "approve" | "decline", override = false) {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/availability", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ id, action, override }),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not review availability.");
      }

      setNotice(action === "approve" ? "Availability approved." : "Availability declined.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not review availability.");
    } finally {
      setSaving(false);
    }
  }

  async function approveAllSlots(ids: string[]) {
    if (!session) return;
    setSaving(true);
    setError("");
    setNotice("");
    const failed: string[] = [];
    for (const id of ids) {
      const response = await fetch("/api/admin/availability", { method: "PATCH", headers: apiHeaders(session.access_token, true), body: JSON.stringify({ id, action: "approve" }) }).catch(() => null);
      if (!response?.ok) failed.push(((await response?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Could not approve a slot.");
    }
    await loadOverview();
    if (failed.length) setError(`${failed.length} of ${ids.length} slots were not approved. ${failed[0]}`);
    else setNotice(`${ids.length} slots approved.`);
    setSaving(false);
  }

  async function saveContactSettings(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/site-settings", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify(contactSettings),
      });
      const body = (await response.json()) as { error?: string; settings?: ContactSettingsForm };

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not update public contact settings.");
      }

      const verifiedSettings = body.settings ?? contactSettings;
      settingsEdited.current = false;
      setContactSettings(verifiedSettings);
      setOverview((current) => ({
        ...current,
        contactSettings: verifiedSettings,
        contactSettingsError: undefined,
      }));
      setNotice(
        `Published and verified: WhatsApp ${verifiedSettings.whatsappNumber}${
          verifiedSettings.contactEmail ? `, ${verifiedSettings.contactEmail}` : ""
        }.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update public contact settings.");
    } finally {
      setSaving(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="admin-page dash" id="main-content">
        <section className="admin-login" aria-live="polite">
          <p className="admin-kicker">Checking secure admin session…</p>
        </section>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="admin-page dash" id="main-content">
        <section className="admin-login">
          <div className="admin-login-copy">
            <Link className="admin-mini-brand" href="/">
              <BrandMark />
              <span><BrandName /> Admin</span>
            </Link>
            <p className="admin-kicker">Clinic operations</p>
            <h1>Manage therapist approvals, messages, and bookings.</h1>
            <div className="admin-feature-list">
              <span>Secure sign in</span>
              <span>Review therapist profiles</span>
              <span>Manage messages and bookings</span>
            </div>
          </div>

          <form
            className="admin-login-card"
            onSubmit={(event) => {
              event.preventDefault();
              void signIn();
            }}
          >
            <div>
              <span>Secure login</span>
              <h2>Admin sign in</h2>
              <p>Use your MindEase admin email and password.</p>
            </div>
            <label>
              Email
              <input
                autoComplete="email"
                inputMode="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@mindease.pk"
                type="email"
                value={email}
              />
            </label>
            <label>
              Password
              <PasswordInput
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                value={password}
              />
            </label>
            {error ? <p className="admin-error" role="alert">{error}</p> : null}
            {notice ? <p className="admin-notice" role="status">{notice}</p> : null}
            <button disabled={loading || !email || !password} type="submit">
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  const stats = overview.stats ?? emptyOverview.stats;
  const appointments = overview.appointments ?? [];
  const therapists = overview.therapists ?? [];
  const pendingTherapists = overview.pendingTherapists ?? [];
  const waitingTherapists = pendingTherapists.filter((therapist) => therapist.approvalStatus === "pending");
  const offlineTherapists = pendingTherapists.filter((therapist) => therapist.approvalStatus !== "pending");
  const messages = overview.messages ?? [];
  const isDone = (message: { status: string }) => ["closed", "spam"].includes(message.status.toLowerCase());
  const activeMessages = messages.filter((message) => !isDone(message));
  const shownMessages = messageFilter === "active" ? activeMessages : messages.filter(isDone);
  const pendingProfileChanges = overview.pendingProfileChanges ?? [];
  const blogPosts = overview.blogPosts ?? [];
  const availabilitySlots = overview.availabilitySlots ?? [];
  const pendingSlots = availabilitySlots.filter((slot) => slot.approvalStatus === "pending");
  const sortedSlots = [...pendingSlots, ...availabilitySlots.filter((slot) => slot.approvalStatus !== "pending")];
  const paymentsToCheck = appointments.filter((item) => item.paymentStatus === "checking").length;
  const leads = overview.leads ?? [];
  const filteredLeads = leads.filter((lead) => {
    if (leadsFilter !== "all" && lead.contactMethod !== leadsFilter) return false;
    if (leadStatusFilter !== "all" && lead.leadStatus !== leadStatusFilter) return false;
    const query = leadSearch.trim().toLowerCase();
    return !query || [lead.name, lead.contactValue, lead.city, lead.inferredCity, lead.utmCampaign].some((value) => value?.toLowerCase().includes(query));
  });
  const visibleLeads = showAllLeads ? filteredLeads : filteredLeads.slice(0, FIRST_ROWS);
  const openMessageCount = messages.filter((message) => message.status.toLowerCase() === "open").length;
  const pendingEditCount = pendingProfileChanges.filter((change) => change.status === "pending").length;
  const activeSectionLabel = adminSections.find((section) => section.id === activeSection)?.label ?? "Overview";

  return (
    <main className="admin-shell dash" id="main-content" aria-busy={saving} data-active-section={activeSection}>
      <DashboardNav
        active={activeSection}
        items={adminSections.map((section) => ({
          id: section.id,
          label: section.shortLabel,
          tabLabel: section.id === "appointments" ? "Bookings" : undefined,
          icon: section.icon,
          count: section.id === "leads" ? leads.length : section.id === "messages" ? openMessageCount : section.id === "approvals" ? waitingTherapists.length : section.id === "profile-changes" ? pendingEditCount : section.id === "appointments" ? paymentsToCheck : section.id === "availability" ? pendingSlots.length : 0,
          urgent: ["messages", "approvals", "profile-changes", "appointments", "availability"].includes(section.id),
        }))}
        label="Admin sections"
        onSelect={openSection}
        onSignOut={signOut}
        tabs={["overview", "messages", "appointments", "clients"]}
      />

      <section className="admin-content" id="overview">
        <header className="admin-topbar">
          <div>
            <span>MindEase workspace</span>
            <h1>{activeSectionLabel}</h1>
          </div>
          <div className="admin-user-chip"><span>{firstName.slice(0, 1).toUpperCase()}</span><div><strong>{firstName}</strong><small>Administrator</small></div></div>
        </header>

        {error ? (
          <section className="admin-warning" role="alert">
            <strong>{error}</strong>
          </section>
        ) : null}
        {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

        {loadProblem ? (
          <section className="admin-warning" role="alert">
            <strong>{loadProblem}</strong>
            <div className="share-row"><button className="secondary" onClick={() => void loadOverview()} type="button">Try again</button></div>
          </section>
        ) : null}
        {!loaded && !loadProblem ? <p className="account-muted" role="status">Loading the clinic dashboard…</p> : null}

        {activeSection === "overview" || activeSection === "messages" ? <AlertsBar quietWhenOn={activeSection === "overview"} /> : null}

        {loaded && activeSection === "overview" ? <section className="admin-kpis" aria-label="Clinic metrics">
          <article>
            <span>Today</span>
            <strong>{stats?.appointmentsToday ?? 0}</strong>
            <p>appointments</p>
          </article>
          <article>
            <span>Approval queue</span>
            <strong>{stats?.pendingTherapists ?? 0}</strong>
            <p>therapists and edits pending</p>
          </article>
          <article>
            <span>Live team</span>
            <strong>{stats?.activeTherapists ?? 0}</strong>
            <p>published therapists</p>
          </article>
          <article>
            <span>Open queries</span>
            <strong>{stats?.openMessages ?? 0}</strong>
            <p>client inquiries</p>
          </article>
          <article>
            <span>Captured leads</span>
            <strong>{stats?.totalLeads ?? 0}</strong>
            <p>directory signups</p>
          </article>
        </section> : null}

        {loaded && activeSection === "overview" ? (
          <section className="admin-command-grid" aria-label="Common admin tasks">
            <button onClick={() => openSection("messages")} type="button"><DashboardIcon name="chat" /><strong>Review inquiries</strong><small>{openMessageCount} currently open</small></button>
            <button onClick={() => openSection("appointments")} type="button"><DashboardIcon name="calendar" /><strong>Manage appointments</strong><small>{paymentsToCheck ? `${paymentsToCheck} ${paymentsToCheck === 1 ? "payment" : "payments"} to check` : `${appointments.length} in view`}</small></button>
            <button onClick={() => openSection(waitingTherapists.length || !pendingEditCount ? "approvals" : "profile-changes")} type="button"><DashboardIcon name="check" /><strong>Clear approval queue</strong><small>{waitingTherapists.length} new {waitingTherapists.length === 1 ? "profile" : "profiles"} · {pendingEditCount} profile {pendingEditCount === 1 ? "edit" : "edits"}</small></button>
            <button onClick={() => openSection("create-therapist")} type="button"><DashboardIcon name="personAdd" /><strong>Add a therapist</strong><small>Create secure portal access</small></button>
          </section>
        ) : null}

        <section className="admin-grid" hidden={!loaded}>

          <ReferralConsole token={session?.access_token} />
          <ClientManager leads={leads} onSaved={() => loadOverview()} onSelect={setSelectedClientId} selectedId={selectedClientId} token={session?.access_token} />

          {/* ── LEADS PANEL ── */}
          <article className="admin-panel wide" id="leads">
            <div className="admin-panel-head">
              <div>
                <span>Directory signups</span>
                <h2>Captured leads</h2>
              </div>
              <div className="dash-segmented" role="group" aria-label="Contact method">
                <button
                  type="button"
                  aria-pressed={leadsFilter === 'all'}
                  onClick={() => setLeadsFilter('all')}
                >All ({leads.length})</button>
                <button
                  type="button"
                  aria-pressed={leadsFilter === 'email'}
                  onClick={() => setLeadsFilter('email')}
                >Email</button>
                <button
                  type="button"
                  aria-pressed={leadsFilter === 'whatsapp'}
                  onClick={() => setLeadsFilter('whatsapp')}
                >WhatsApp</button>
              </div>
            </div>
            <section className="admin-kpis" aria-label="Lead funnel summary">
              <article><span>New</span><strong>{leads.filter((lead) => lead.leadStatus === "new").length}</strong><p>awaiting follow-up</p></article>
              <article><span>Qualified</span><strong>{leads.filter((lead) => lead.leadStatus === "qualified").length}</strong><p>ready for matching</p></article>
              <article><span>Booked</span><strong>{leads.filter((lead) => lead.converted || lead.leadStatus === "booked").length}</strong><p>converted leads</p></article>
              <article><span>Conversion</span><strong>{leads.length ? `${Math.round((leads.filter((lead) => lead.converted || lead.leadStatus === "booked").length / leads.length) * 100)}%` : "0%"}</strong><p>lead to booking</p></article>
            </section>
            <div className="admin-form-grid dash-filters">
              <label>Search leads<input value={leadSearch} onChange={(event) => setLeadSearch(event.target.value)} placeholder="Name, contact, city, campaign or test" /></label>
              <label>Funnel stage<select value={leadStatusFilter} onChange={(event) => setLeadStatusFilter(event.target.value)}><option value="all">All stages</option><option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option><option value="booked">Booked</option><option value="not_interested">Not interested</option></select></label>
            </div>
            {filteredLeads.length > 0 ? (
              <div className="dash-table-wrap">
                <table className="admin-table leads-table">
                  <thead>
                    <tr>
                      <th>Lead</th><th>Contact</th><th>Location</th><th>Intent & attribution</th><th>Score</th><th>Follow-up</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLeads.map((lead, i) => (
                      <tr key={lead.id}>
                        <td data-label="Lead">
                          <strong>{lead.name || `Lead ${filteredLeads.length - i}`}</strong><small>{lead.createdAt ? new Date(lead.createdAt).toLocaleString('en-GB', {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'}</small>
                        </td>
                        <td data-label="Contact"><span className={`admin-badge ${lead.contactMethod === 'email' ? 'badge-teal' : 'badge-coral'}`}>{lead.contactMethod === 'email' ? '✉ Email' : '💬 WhatsApp'}</span><strong>{lead.contactValue}</strong><small>{lead.consentAccepted ? 'Consent recorded' : 'Legacy lead'}</small></td>
                        <td data-label="Location"><strong>{[lead.city, lead.region, lead.countryCode].filter(Boolean).join(', ') || 'Unknown'}</strong><small>{lead.inferredCity && lead.inferredCity !== lead.city ? `Network suggests ${lead.inferredCity}` : lead.timezone || 'Timezone unknown'} · {lead.deviceType || 'Device unknown'}</small><small title={lead.ipHash}>{lead.ipPrefix ? `Network ${lead.ipPrefix}` : 'Network unavailable'}</small></td>
                        <td data-label="Intent and attribution"><strong>{friendlyLabel(lead.source)}</strong><small>{lead.utmCampaign ? `Campaign: ${lead.utmCampaign}` : lead.utmSource ? `Source: ${lead.utmSource}` : 'Direct / untagged'}</small><details><summary>Attribution</summary><small>{lead.landingPage || 'No landing page'}</small><small>{lead.referrer || 'No referrer'}</small></details></td>
                        <td data-label="Score"><strong>{lead.leadScore}/100</strong><small>{lead.leadScore >= 70 ? 'High intent' : lead.leadScore >= 50 ? 'Warm' : 'Early stage'}</small></td>
                        <td data-label="Follow-up"><select aria-label="Funnel stage" value={leadDrafts[lead.id]?.leadStatus ?? lead.leadStatus} onChange={(event) => setLeadDrafts((current) => ({ ...current, [lead.id]: { leadStatus: event.target.value, notes: current[lead.id]?.notes ?? lead.notes } }))}><option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option><option value="booked">Booked</option><option value="not_interested">Not interested</option></select><textarea aria-label="Follow-up notes" value={leadDrafts[lead.id]?.notes ?? lead.notes} onChange={(event) => setLeadDrafts((current) => ({ ...current, [lead.id]: { leadStatus: current[lead.id]?.leadStatus ?? lead.leadStatus, notes: event.target.value } }))} placeholder="Follow-up notes" /><button disabled={saving} onClick={() => void updateLead(lead.id, lead.leadStatus, lead.notes)} type="button">Save</button><button className="admin-secondary-action" onClick={() => { setSelectedClientId(lead.id); openSection("clients"); }} type="button">{lead.hasPortal ? "Edit / portal ✓" : "Edit details & portal"}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredLeads.length > visibleLeads.length ? <div className="share-row"><button className="secondary" onClick={() => setShowAllLeads(true)} type="button">Show all {filteredLeads.length} leads</button></div> : null}
              </div>
            ) : leads.length > 0 ? (
              <div className="empty-state compact">
                <strong>No leads match your search or filters.</strong>
                <p>Clear the search, or choose All stages.</p>
              </div>
            ) : (
              <div className="empty-state compact">
                <strong>No leads captured yet.</strong>
                <p>Leads appear here when visitors submit their contact on the therapist directory page.</p>
              </div>
            )}
          </article>

          {/* ── CREATE THERAPIST PANEL ── */}
          <article className="admin-panel wide" id="create-therapist">
            <div className="admin-panel-head">
              <div>
                <span>Account and profile</span>
                <h2>Create therapist login</h2>
              </div>
            </div>
            <div className="workflow-strip" aria-label="Therapist onboarding steps">
              <div><span>01</span><strong>Set login</strong><small>Email and temporary password</small></div>
              <div><span>02</span><strong>Add profile</strong><small>Details and device photo</small></div>
              <div><span>03</span><strong>Share sign-in</strong><small>Send the secure sign-in page</small></div>
            </div>
            {lastCreatedTherapist ? (
              <div className="credential-success">
                <div>
                  <span>Therapist account ready</span>
                  <strong>{lastCreatedTherapist.email}</strong>
                  <small>Share the temporary password separately. It cannot be viewed again.</small>
                </div>
                <Link href={lastCreatedTherapist.loginUrl}>Open therapist sign in</Link>
              </div>
            ) : null}
            <form
              className="admin-form-grid"
              onSubmit={(event) => {
                event.preventDefault();
                void createTherapist();
              }}
            >
              <label>
                Full name
                <input
                  required
                  value={therapistForm.fullName}
                  onChange={(event) => updateTherapistField("fullName", event.target.value)}
                  placeholder="Therapist full name"
                />
              </label>
              <label>
                Therapist login email
                <input
                  required
                  type="email"
                  value={therapistForm.email}
                  onChange={(event) => updateTherapistField("email", event.target.value)}
                  placeholder="therapist@example.com"
                />
              </label>
              <label>
                Temporary password
                <PasswordInput
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={therapistForm.password}
                  onChange={(event) => updateTherapistField("password", event.target.value)}
                  placeholder="At least 8 characters"
                />
                <small>At least 8 characters, with a letter and a number. Copy it before you save, then share it with the therapist privately.</small>
                <button className="admin-secondary-action" onClick={() => updateTherapistField("password", temporaryPassword())} type="button">Suggest a password</button>
              </label>
              <label>
                Title
                <input
                  value={therapistForm.title}
                  onChange={(event) => updateTherapistField("title", event.target.value)}
                  placeholder="Clinical Psychologist"
                />
              </label>
              <label>
                Qualifications
                <input
                  value={therapistForm.qualifications}
                  onChange={(event) => updateTherapistField("qualifications", event.target.value)}
                  placeholder="MS Clinical Psychology"
                />
              </label>
              <label>
                Country of origin
                <select value={therapistForm.countryCode} onChange={(event) => {
                  const code = event.target.value;
                  const name = THERAPIST_COUNTRIES.find(([itemCode]) => itemCode === code)?.[1] ?? "International";
                  setTherapistForm((current) => ({ ...current, countryCode: code, countryOfOrigin: name }));
                }}>{THERAPIST_COUNTRIES.map(([code, name]) => <option key={code} value={code}>{countryFlag(code)} {name}</option>)}</select>
              </label>
              <label>
                Languages
                <input
                  value={therapistForm.languages}
                  onChange={(event) => updateTherapistField("languages", event.target.value)}
                  placeholder="Urdu, English"
                />
              </label>
              <label>
                Experience years
                <input
                  inputMode="numeric"
                  value={therapistForm.yearsExperience}
                  onChange={(event) => updateTherapistField("yearsExperience", event.target.value)}
                  placeholder="5"
                />
              </label>
              <label>
                Session fee
                <input
                  inputMode="numeric"
                  value={therapistForm.sessionFee}
                  onChange={(event) => updateTherapistField("sessionFee", event.target.value)}
                  placeholder="4500"
                />
              </label>
              <label>
                Focus areas
                <input
                  value={therapistForm.specialization}
                  onChange={(event) => updateTherapistField("specialization", event.target.value)}
                  placeholder="Anxiety, depression, relationships"
                />
              </label>
              <label className="wide-field image-upload-field">
                <span>Profile photo from device</span>
                {therapistForm.profileImageUrl ? (
                  <Image
                    src={therapistForm.profileImageUrl}
                    alt="New therapist profile preview"
                    width={124}
                    height={124}
                    unoptimized
                  />
                ) : (
                  <span className="upload-placeholder">JPG, PNG or WebP / maximum 5 MB</span>
                )}
                <input
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    void uploadImage(file, "therapist-photo", therapistForm.fullName ? "new-profile" : "")
                      .then((url) => {
                        if (url) updateTherapistField("profileImageUrl", url);
                      })
                      .catch((err) => setError(err instanceof Error ? err.message : "Upload failed."));
                  }}
                  type="file"
                />
                <strong>{uploading ? "Uploading photo..." : "Choose photo from device"}</strong>
              </label>
              <label className="wide-field">
                Bio
                <textarea
                  value={therapistForm.bio}
                  onChange={(event) => updateTherapistField("bio", event.target.value)}
                  placeholder="Short professional bio for admin review"
                />
              </label>
              <button
                disabled={saving || uploading || !therapistForm.fullName || !therapistForm.email || therapistForm.password.length < 8}
                type="submit"
              >
                {saving ? "Saving..." : "Create pending profile"}
              </button>
            </form>
          </article>

          <article className="admin-panel wide" id="approvals">
            <div className="admin-panel-head">
              <div>
                <span>Approval queue</span>
                <h2>Therapist profiles waiting for admin</h2>
              </div>
            </div>
            <div className="admin-list">
              {waitingTherapists.map((therapist) => renderUnpublishedTherapist(therapist))}
              {waitingTherapists.length === 0 ? (
                <div className="empty-state compact">
                  <strong>No therapist approvals waiting.</strong>
                  <p>Created therapist profiles will appear here before going live.</p>
                </div>
              ) : null}
            </div>
            {offlineTherapists.length ? <>
              <div className="therapist-section-heading slot-list-heading"><span>Not on the website</span><h3>Hidden and rejected profiles</h3></div>
              <div className="admin-list">{offlineTherapists.map((therapist) => renderUnpublishedTherapist(therapist))}</div>
            </> : null}
          </article>

          <article className="admin-panel wide" id="profile-changes">
            <div className="admin-panel-head">
              <div>
                <span>Therapist-originated edits</span>
                <h2>Pending public profile changes</h2>
              </div>
            </div>
            <div className="admin-list">
              {pendingProfileChanges
                .filter((change) => change.status === "pending")
                .map((change) => (
                  <div key={change.id}>
                    <strong>{change.therapistName}</strong>
                    <small>{Object.keys(change.changes).length} {Object.keys(change.changes).length === 1 ? "field" : "fields"} changed · {change.createdAt ? whenLabel(change.createdAt) : "Submitted"}</small>
                    <dl className="profile-diff">
                      {Object.entries(change.changes).map(([field, next]) => (
                        <ProfileDiffRow before={change.current?.[field]} field={field} key={field} name={change.therapistName} next={next} />
                      ))}
                    </dl>
                    <div className="admin-actions">
                      <button
                        className="primary-action"
                        disabled={saving}
                        onClick={() => confirmAction(
                          `Approve and publish ${change.therapistName}'s pending profile edits?`,
                          () => void reviewProfileChange(change.id, "approve"),
                        )}
                        type="button"
                      >
                        Approve and publish
                      </button>
                      <button
                        className="danger-link"
                        disabled={saving}
                        onClick={() => confirmAction(
                          `Decline the pending profile edits from ${change.therapistName}?`,
                          () => void reviewProfileChange(change.id, "decline"),
                        )}
                        type="button"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              {pendingProfileChanges.filter((change) => change.status === "pending").length === 0 ? (
                <div className="empty-state compact">
                  <strong>No therapist edits waiting.</strong>
                  <p>Therapist dashboard submissions will appear here before public publication.</p>
                </div>
              ) : null}
            </div>
          </article>

          <AppointmentsPanel
            appointments={appointments}
            onOpenClients={() => openSection("clients")}
            onPaymentSaved={async (message, warning) => { await loadOverview(); setNotice(message); setError(warning); }}
            onUpdate={updateAppointment}
            saving={saving}
            token={session?.access_token}
          />

          <TreatmentPlans active={activeSection === "treatment-plans"} />
          <ClinicEarnings active={activeSection === "earnings"} />

          <article className="admin-panel wide" id="therapists">
            <div className="admin-panel-head">
              <div>
                <span>Live website</span>
                <h2>Published therapists</h2>
              </div>
            </div>
            <div className="admin-list">
              {therapists.map((therapist) => (
                <div className="admin-therapist-record" key={therapist.id}>
                  <strong>{therapist.name}</strong>
                  <p>{therapist.role}</p>
                  <small>{therapist.focus}</small>
                  <em>{therapist.status}</em>
                  <div className="admin-actions">
                    <button disabled={saving} onClick={() => startTherapistEdit(therapist)} type="button">
                      Edit profile &amp; login
                    </button>
                    <button
                      className="danger-link"
                      disabled={saving}
                      onClick={() => confirmAction(
                        `Hide ${therapist.name} from the public directory?`,
                        () => void updateTherapist(therapist.id, "hide"),
                      )}
                      type="button"
                    >
                      Hide from site
                    </button>
                    <button className="danger-link destructive-action" disabled={saving} onClick={() => confirmAction(deleteWarning(therapist.name), () => void deleteTherapist(therapist.id))} type="button">
                      Delete
                    </button>
                  </div>
                  {renderTherapistEditor(therapist)}
                </div>
              ))}
              {therapists.length === 0 ? (
                <div className="empty-state compact">
                  <strong>No therapists are live.</strong>
                  <p>Approve a therapist profile to publish it on the landing page.</p>
                </div>
              ) : null}
            </div>
          </article>

          <article className="admin-panel wide" id="messages">
            <div className="admin-panel-head">
              <div>
                <span>Inquiry desk</span>
                <h2>Client inquiries</h2>
              </div>
              <div className="dash-segmented" role="group" aria-label="Inquiries shown">
                <button aria-pressed={messageFilter === "active"} onClick={() => setMessageFilter("active")} type="button">Active ({activeMessages.length})</button>
                <button aria-pressed={messageFilter === "done"} onClick={() => setMessageFilter("done")} type="button">Closed or spam</button>
              </div>
            </div>
            {overview.heardFrom?.length ? <p className="inquiry-heard"><strong>How bookings heard about us (last 90 days):</strong> {overview.heardFrom.map((item) => `${item.label} ${item.count}`).join(" · ")}</p> : null}
            <div className="inquiry-list">
              {shownMessages.map((message) => (
                <article className="inquiry-card" key={message.id}>
                  <header className="inquiry-card-head">
                    <div className="inquiry-person">
                      <span className="inquiry-avatar" aria-hidden="true">{message.name.trim().charAt(0).toUpperCase() || "?"}</span>
                      <div>
                        <strong>{message.name}</strong>
                        {message.phone ? <a href={`tel:${message.phone.replace(/\s/g, "")}`}>{message.phone}</a> : null}
                        {message.email ? <a href={`mailto:${message.email}`}>{message.email}</a> : null}
                        {!message.phone && !message.email ? <small>No contact details given</small> : null}
                      </div>
                    </div>
                    <div className="inquiry-card-meta">
                      <span className={`inquiry-status status-${message.status.toLowerCase().replace("_", "-")}`}>{friendlyLabel(message.status)}</span>
                      <time dateTime={message.createdAt}>{message.createdAt ? new Date(message.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Date unavailable"}</time>
                    </div>
                  </header>

                  <div className="inquiry-brief">
                    <span>Inquiry</span>
                    <p>{message.topic || "General website inquiry"}</p>
                    {message.message && message.message !== message.topic ? <p className="inquiry-message">{message.message}</p> : null}
                    {message.preferredLanguage || message.preferredTime ? <small>{[message.preferredLanguage ? `Language: ${message.preferredLanguage}` : "", message.preferredTime ? `Time: ${message.preferredTime}` : ""].filter(Boolean).join(" · ")}</small> : null}
                    {heardFromLabel(message.source) ? <small>Heard about us: {heardFromLabel(message.source)}</small> : null}
                    {message.suggestedTherapistName ? <small>Current match: {message.suggestedTherapistName}</small> : null}
                    {message.coordinatorNote ? <small>Last note: {message.coordinatorNote}</small> : null}
                  </div>

                  <div className="inquiry-fields">
                    <label>
                      Therapist
                      <select value={messageDraft(message.id).therapistId} onChange={(event) => updateMessageDraft(message.id, "therapistId", event.target.value)}>
                        <option value="">Not assigned</option>
                        {therapists.map((therapist) => <option key={therapist.id} value={therapist.id}>{therapist.name} — {therapist.status}</option>)}
                        {pendingTherapists.filter((therapist) => therapist.id === messageDraft(message.id).therapistId).map((therapist) => <option key={therapist.id} value={therapist.id}>{therapist.name} — not on the website</option>)}
                      </select>
                    </label>
                    <label>
                      Available slot
                      <select value={messageDraft(message.id).slotId} onChange={(event) => updateMessageDraft(message.id, "slotId", event.target.value)}>
                        <option value="">Not selected</option>
                        {availabilitySlots.filter((slot) => slot.approvalStatus === "approved" && slot.slotType === "available" && (!slot.isBooked || slot.id === messageDraft(message.id).slotId) && (!messageDraft(message.id).therapistId || slot.therapistId === messageDraft(message.id).therapistId)).slice(0, 60).map((slot) => (
                          <option key={slot.id} value={slot.id}>{slot.therapistName} — {slotTimes(slot.startsAt, slot.endsAt)}{slot.isBooked ? " (held for this client)" : ""}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Status
                      <select value={messageDraft(message.id).status} onChange={(event) => updateMessageDraft(message.id, "status", event.target.value)}>
                        <option value="open">Open</option><option value="in_progress">In progress</option><option value="closed">Closed</option><option value="spam">Spam</option>
                      </select>
                    </label>
                  </div>

                  <details className="inquiry-notes">
                    <summary>Coordinator notes &amp; payment</summary>
                    <div>
                      <label>Coordinator note<textarea value={messageDraft(message.id).note} onChange={(event) => updateMessageDraft(message.id, "note", event.target.value)} placeholder="Add a concise internal note…" /></label>
                      <label>Extra payment note<textarea value={messageDraft(message.id).paymentInstructions} onChange={(event) => updateMessageDraft(message.id, "paymentInstructions", event.target.value)} placeholder="Optional. Clients already see the JazzCash steps." /></label>
                    </div>
                  </details>

                  <div className="inquiry-actions">
                    <span>Changes stay private until saved.</span>
                    {isDone(message) ? (
                      <button className="secondary-action" disabled={saving} onClick={() => void updateInquiry(message.id, "open")} type="button">Reopen</button>
                    ) : (
                      <button className="secondary-action" disabled={saving} onClick={() => void updateInquiry(message.id, "closed")} type="button">Close</button>
                    )}
                    {message.status.toLowerCase() === "spam" ? null : <button className="secondary-action" disabled={saving} onClick={() => confirmAction(`Mark the inquiry from ${message.name} as spam? A session request that is not booked yet is cancelled too.`, () => void updateInquiry(message.id, "spam"))} type="button">Spam</button>}
                    <button disabled={saving} onClick={() => void updateInquiry(message.id)} type="button">Save changes</button>
                    <button className="destructive-action" disabled={saving} onClick={() => confirmAction(`Permanently delete the inquiry from ${message.name}? Linked appointments will be retained. This cannot be undone.`, () => void deleteInquiry(message.id))} type="button">Delete</button>
                  </div>
                </article>
              ))}
              {shownMessages.length === 0 ? (
                <div className="empty-state compact">
                  <strong>{messages.length === 0 ? "No contact messages yet." : messageFilter === "active" ? "No inquiries waiting." : "No closed inquiries."}</strong>
                  <p>{messages.length > 0 && messageFilter === "active" ? "Everything is answered. Older inquiries are under Closed or spam." : "Booking requests and contact form messages appear here."}</p>
                </div>
              ) : null}
            </div>
          </article>

          <article className="admin-panel wide" id="availability">
            <div className="admin-panel-head">
              <div>
                <span>Availability approval</span>
                <h2>Therapist time slots</h2>
                <small className="account-muted">All times are Pakistan time.</small>
              </div>
              {pendingSlots.length > 1 ? <button disabled={saving} onClick={() => confirmAction(`Approve all ${pendingSlots.length} waiting slots?`, () => void approveAllSlots(pendingSlots.map((slot) => slot.id)))} type="button">Approve all {pendingSlots.length}</button> : null}
            </div>
            <div className="admin-list">
              {(showAllSlots ? sortedSlots : sortedSlots.slice(0, Math.max(FIRST_ROWS, pendingSlots.length))).map((slot) => (
                <div key={slot.id}>
                  <strong>{slot.therapistName}</strong>
                  <p>{slotTimes(slot.startsAt, slot.endsAt)}</p>
                  <small>{slot.slotType === "blocked" ? "Blocked time" : slot.isBooked ? "Booked" : "Free for sessions"}</small>
                  <em>{friendlyLabel(slot.approvalStatus)}</em>
                  {slot.isBooked ? null : <div className="admin-actions">
                    {slot.approvalStatus === "approved" ? null : <button className="primary-action" disabled={saving} onClick={() => void reviewAvailability(slot.id, "approve")} type="button">
                      Approve
                    </button>}
                    {slot.approvalStatus === "approved" ? null : <button
                      disabled={saving}
                      onClick={() => confirmAction(
                        `Override conflict checks and approve this slot for ${slot.therapistName}?`,
                        () => void reviewAvailability(slot.id, "approve", true),
                      )}
                      type="button"
                    >
                      Approve even if it overlaps
                    </button>}
                    {slot.approvalStatus === "declined" ? null : <button
                      className="danger-link"
                      disabled={saving}
                      onClick={() => confirmAction(
                        slot.approvalStatus === "approved" ? `Close this approved time of ${slot.therapistName}? Clients can no longer book it.` : `Decline this availability submission from ${slot.therapistName}?`,
                        () => void reviewAvailability(slot.id, "decline"),
                      )}
                      type="button"
                    >
                      {slot.approvalStatus === "approved" ? "Close this time" : "Decline"}
                    </button>}
                  </div>}
                </div>
              ))}
              {overview.availabilityError ? <p className="admin-error">{overview.availabilityError}</p> : null}
              {availabilitySlots.length === 0 && !overview.availabilityError ? (
                <div className="empty-state compact">
                  <strong>No availability submitted.</strong>
                  <p>Therapist recurring slots and blocked times will appear here for admin approval.</p>
                </div>
              ) : null}
            </div>
            {!showAllSlots && sortedSlots.length > Math.max(FIRST_ROWS, pendingSlots.length) ? <div className="share-row"><button className="secondary" onClick={() => setShowAllSlots(true)} type="button">Show all {sortedSlots.length} slots</button></div> : null}
          </article>

          <ReviewsPanel active={activeSection === "reviews"} />

          <article className="admin-panel wide" id="site-settings">
            <div className="admin-panel-head">
              <div>
                <span>Public website</span>
                <h2>Contact and business details</h2>
              </div>
            </div>
            <form className="admin-form-grid" onSubmit={saveContactSettings}>
              {overview.contactSettingsError ? (
                <p className="admin-error wide-field">{overview.contactSettingsError}</p>
              ) : null}
              <label>
                WhatsApp number
                <input
                  inputMode="tel"
                  onChange={(event) => updateContactSetting("whatsappNumber", event.target.value)}
                  placeholder="923001234567"
                  value={contactSettings.whatsappNumber}
                />
                <small>Include country code and digits only. This builds the wa.me link.</small>
              </label>
              <label>
                Public phone display
                <input
                  inputMode="tel"
                  onChange={(event) => updateContactSetting("displayPhone", event.target.value)}
                  placeholder="+92 300 1234567"
                  value={contactSettings.displayPhone}
                />
                <small>This formatted version is shown to visitors.</small>
              </label>
              <label className="wide-field">
                Contact email
                <input
                  onChange={(event) => updateContactSetting("contactEmail", event.target.value)}
                  placeholder="hello@example.com"
                  type="email"
                  value={contactSettings.contactEmail}
                />
              </label>
              <label className="wide-field consent-check">
                <input
                  checked={contactSettings.emailIsPlaceholder}
                  onChange={(event) => updateContactSetting("emailIsPlaceholder", event.target.checked)}
                  type="checkbox"
                />
                <span>
                  Mark this email as temporary. Temporary addresses are displayed as a notice and are not clickable.
                </span>
              </label>
              {contactSettings.identityReady ? <>
                <label>
                  Registered business name
                  <input maxLength={200} onChange={(event) => updateContactSetting("registeredName", event.target.value)} value={contactSettings.registeredName} />
                  <small>Exactly as on the registration. Shown in the footer, on the About page and to Google.</small>
                </label>
                <label>
                  Registration number
                  <input maxLength={120} onChange={(event) => updateContactSetting("businessRegistration", event.target.value)} placeholder="SECP or NTN number" value={contactSettings.businessRegistration} />
                  <small>Optional. This is public, so never enter a CNIC number.</small>
                </label>
                <label className="wide-field">
                  Business address
                  <textarea maxLength={400} onChange={(event) => updateContactSetting("businessAddress", event.target.value)} value={contactSettings.businessAddress} />
                  <small>Empty fields are not shown on the website.</small>
                </label>
              </> : <p className="wide-field">To add the registered business name, number and address, first run supabase/migrations/business_identity_registrations_reviews.sql in Supabase.</p>}
              <button
                disabled={
                  saving ||
                  !contactSettings.whatsappNumber ||
                  !contactSettings.displayPhone ||
                  (!contactSettings.emailIsPlaceholder && !contactSettings.contactEmail)
                }
                type="submit"
              >
                {saving ? "Saving..." : "Publish contact settings"}
              </button>
            </form>
          </article>

          <article className="admin-panel wide" id="blog">
            <div className="admin-panel-head">
              <div>
                <span>Blog</span>
                <h2>{editingPostId ? "Edit post" : "Create and publish blog posts"}</h2>
              </div>
            </div>
            <form className="admin-form-grid" onSubmit={saveBlogPost}>
              <label>
                Title
                <input
                  value={blogForm.title}
                  onChange={(event) => updateBlogField("title", event.target.value)}
                  placeholder="How therapy matching works"
                />
              </label>
              <label>
                Slug
                <input
                  value={blogForm.slug}
                  onChange={(event) => updateBlogField("slug", event.target.value)}
                  placeholder="therapy-matching"
                />
              </label>
              <label>
                Featured image
                {blogForm.imageUrl ? <Image alt="Featured image preview" height={90} src={blogForm.imageUrl} style={{ borderRadius: 10, objectFit: "cover" }} unoptimized width={160} /> : null}
                <input
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    void uploadImage(file, "blog-image")
                      .then((url) => {
                        if (url) updateBlogField("imageUrl", url);
                      })
                      .catch((err) => setError(err instanceof Error ? err.message : "Upload failed."));
                  }}
                  type="file"
                />
                <small>{uploading ? "Uploading image…" : blogForm.imageUrl ? "Image ready. Choose another file to replace it." : "Choose a JPG, PNG, or WebP image."}</small>
              </label>
              <label>
                Status
                <select
                  value={blogForm.status}
                  onChange={(event) => updateBlogField("status", event.target.value)}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
              <label className="wide-field">
                Excerpt
                <textarea
                  value={blogForm.excerpt}
                  onChange={(event) => updateBlogField("excerpt", event.target.value)}
                  placeholder="Short summary shown on the landing page."
                />
              </label>
              <label className="wide-field">
                Body
                <textarea
                  value={blogForm.body}
                  onChange={(event) => updateBlogField("body", event.target.value)}
                  placeholder="Write the article here."
                />
                <small>To credit a clinician who wrote or reviewed this article, start with “Written by: [Name](/therapists/profile-slug)” or “Clinically reviewed by: [Name](/therapists/profile-slug)” on its own line. Use their actual profile link.</small>
              </label>
              <div className="share-row wide-field">
                <button disabled={saving || uploading || !blogForm.title.trim() || (blogForm.status === "published" && !blogForm.body.trim())} type="submit">
                  {saving ? "Saving..." : editingPostId ? "Save changes" : blogForm.status === "published" ? "Publish post" : "Save draft"}
                </button>
                {editingPostId ? <button className="secondary" disabled={saving} onClick={() => { setEditingPostId(""); setBlogForm(blankBlogForm); }} type="button">Cancel editing</button> : null}
              </div>
            </form>
            <div className="admin-list">
              {blogPosts.map((post) => (
                <div key={post.id}>
                  <strong>{post.title}</strong>
                  <p>{post.excerpt}</p>
                  <small>{post.slug}</small>
                  <em>{friendlyLabel(post.status)}</em>
                  {post.fromUx4u ? <small>Written in UX4U. Change it there: the next update from UX4U replaces changes made here.</small> : null}
                  <div className="admin-actions">
                    <button
                      disabled={saving}
                      onClick={() => {
                        if (blogForm.title.trim() && post.id !== editingPostId && !window.confirm("Replace the unsaved text in the form above?")) return;
                        setEditingPostId(post.id);
                        setBlogForm({ title: post.title, slug: post.slug, excerpt: post.excerpt, body: post.body ?? "", imageUrl: post.imageUrl, status: post.status === "published" ? "published" : "draft" });
                        document.getElementById("blog")?.scrollIntoView({ block: "start" });
                      }}
                      type="button"
                    >
                      Edit
                    </button>
                    {post.status === "published" ? null : <button
                      className="primary-action"
                      disabled={saving}
                      onClick={() => confirmAction(
                        `Publish “${post.title}” on the public website?`,
                        () => void updateBlogPost(post.id, "publish"),
                      )}
                      type="button"
                    >
                      Publish
                    </button>}
                    {post.status === "published" ? <button
                      disabled={saving}
                      onClick={() => confirmAction(
                        `Remove “${post.title}” from the public site and move it to drafts?`,
                        () => void updateBlogPost(post.id, "draft"),
                      )}
                      type="button"
                    >
                      Move to draft
                    </button> : null}
                  </div>
                </div>
              ))}
              {blogPosts.length === 0 ? (
                <div className="empty-state compact">
                  <strong>No blog posts yet.</strong>
                  <p>Create a draft or published wellbeing post with a relevant image.</p>
                </div>
              ) : null}
            </div>
          </article>

        </section>
      </section>
    </main>
  );
}
