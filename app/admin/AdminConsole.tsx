"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AccountAccess, { temporaryPassword } from "./AccountAccess";
import ClientManager from "./ClientManager";
import ClinicEarnings from "./ClinicEarnings";
import AlertsBar from "./AlertsBar";
import AppointmentsPanel, { needsAction, type AdminAppointment, type AppointmentUpdate } from "./AppointmentsPanel";
import ReviewsPanel from "./ReviewsPanel";
import ReferralConsole from "./ReferralConsole";
import TreatmentPlans from "./TreatmentPlans";
import { THERAPIST_COUNTRIES, countryFlag } from "../countries";
import { DashboardShell, type DashboardNavItem } from "../components/DashboardShell";
import { Avatar, DateTile, Empty, FoldRow, PopMenu, Row, Segmented, StatStrip, Status, TaskRow, type Tone } from "../components/DashboardUI";
import { PasswordInput } from "../components/PasswordInput";
import { useKeepSignedIn } from "../components/useKeepSignedIn";
import { whenLabel } from "../dashboard-format";
import { heardFromLabel, isBooking } from "../heard-from";
import { formatInZone } from "../session-utils";
import { slotLabel } from "../therapist-format";
import { useNow } from "../use-now";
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

const SECTIONS = ["overview", "messages", "appointments", "referrals", "clients", "leads", "treatment-plans", "therapists", "approvals", "profile-changes", "create-therapist", "availability", "reviews", "earnings", "blog", "site-settings"] as const;
type AdminSection = (typeof SECTIONS)[number];
const isAdminSection = (value: string): value is AdminSection => (SECTIONS as readonly string[]).includes(value);

function confirmAction(message: string, action: () => void) {
  if (window.confirm(message)) action();
}

const INQUIRY_TONES: Record<string, Tone> = { open: "warn", in_progress: "info" };
const LEAD_STAGES = [["new", "New"], ["contacted", "Contacted"], ["qualified", "Qualified"], ["booked", "Booked"], ["not_interested", "Not interested"]] as const;
const LEAD_TONES: Record<string, Tone> = { new: "warn", contacted: "info", qualified: "info", booked: "ok" };
const REVIEW_TONES: Record<string, Tone> = { pending: "warn", approved: "ok", declined: "danger", rejected: "danger" };
const shortDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Date unavailable");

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
  const [openInquiryId, setOpenInquiryId] = useState("");
  const [openLeadId, setOpenLeadId] = useState("");
  const [referralsWaiting, setReferralsWaiting] = useState(0);
  const [postFormOpen, setPostFormOpen] = useState(false);
  const now = useNow();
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

  const therapists = overview.therapists ?? [];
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

  /** Opens Inquiries with one of them unfolded and in view. */
  function openInquiry(message?: { id: string; status: string }) {
    if (message) {
      setMessageFilter(["closed", "spam"].includes(message.status.toLowerCase()) ? "done" : "active");
      setOpenInquiryId(message.id);
    }
    openSection("messages");
    if (message) window.setTimeout(() => document.querySelector("#messages .dash-fold.open")?.scrollIntoView({ block: "center" }), 60);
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
        className="admin-form-grid record-payment"
        onSubmit={(event) => {
          event.preventDefault();
          void saveTherapistProfile(therapist.id);
        }}
      >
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
        <div className="share-row wide-field">
          <button disabled={saving || uploading || !therapistEditForm.fullName.trim() || !therapistEditForm.title.trim()} type="submit">
            {saving ? "Saving changes..." : "Save profile changes"}
          </button>
          <button className="secondary" disabled={saving} onClick={cancelTherapistEdit} type="button">
            Cancel
          </button>
        </div>
      </form>
      <div className="record-payment"><AccountAccess id={therapist.id} kind="therapist" name={therapist.name} token={session?.access_token} /></div>
      </>
    );
  }

  function renderTherapist(therapist: AdminTherapist) {
    const live = therapists.includes(therapist);
    const waiting = !live && therapist.approvalStatus === "pending";
    const hidden = !live && therapist.approvalStatus === "approved";
    const edit = () => (editingTherapistId === therapist.id ? cancelTherapistEdit() : startTherapistEdit(therapist));
    const publish = () => confirmAction(`${hidden ? "Show" : "Approve and publish"} ${therapist.name} on the public site?`, () => void updateTherapist(therapist.id, "approve"));
    return (
      <Row
        actions={<>
          {live ? <button className="secondary" disabled={saving} onClick={edit} type="button">Edit profile</button> : <button className={waiting ? undefined : "secondary"} disabled={saving} onClick={publish} type="button">{hidden ? "Show on site" : "Approve"}</button>}
          <PopMenu disabled={saving} label={`More for ${therapist.name}`}>
            {live ? <button onClick={() => confirmAction(`Hide ${therapist.name} from the public directory?`, () => void updateTherapist(therapist.id, "hide"))} type="button">Hide from site</button> : <button onClick={edit} type="button">Edit profile and sign-in</button>}
            {waiting ? <button onClick={() => confirmAction(`Reject ${therapist.name}? This keeps the profile off the public site.`, () => void updateTherapist(therapist.id, "reject"))} type="button">Reject</button> : null}
            <button className="danger" onClick={() => confirmAction(deleteWarning(therapist.name), () => void deleteTherapist(therapist.id))} type="button">Delete</button>
          </PopMenu>
        </>}
        below={renderTherapistEditor(therapist)}
        key={therapist.id}
        lead={<Avatar name={therapist.name} photo={therapist.photo} />}
        status={live ? <Status tone={/^available/i.test(therapist.status) ? "ok" : "neutral"}>{therapist.status}</Status> : <Status tone={waiting ? "warn" : "neutral"}>{waiting ? "Waiting for approval" : hidden ? "Hidden" : friendlyLabel(therapist.approvalStatus)}</Status>}
        title={therapist.name}
      >
        <small>{therapist.role}</small>
        <small className="clip">{therapist.focus}</small>
      </Row>
    );
  }

  function renderInquiry(message: NonNullable<Overview["messages"]>[number]) {
    const draft = messageDraft(message.id);
    const slots = (overview.availabilitySlots ?? []).filter((slot) => slot.approvalStatus === "approved" && slot.slotType === "available" && (!slot.isBooked || slot.id === draft.slotId) && (!draft.therapistId || slot.therapistId === draft.therapistId)).slice(0, 60);
    const done = ["closed", "spam"].includes(message.status.toLowerCase());
    const heard = heardFromLabel(message.source);
    return (
      <>
        <p className="dash-meta">
          {message.phone ? <a href={`tel:${message.phone.replace(/\s/g, "")}`}>{message.phone}</a> : null}
          {message.email ? <a href={`mailto:${message.email}`}>{message.email}</a> : null}
          {!message.phone && !message.email ? <span>No contact details given</span> : null}
          {message.preferredLanguage ? <span>Language: {message.preferredLanguage}</span> : null}
          {heard ? <span>Heard about us: {heard}</span> : null}
        </p>
        {message.message && message.message !== message.topic ? <p className="inquiry-message">{message.message}</p> : null}
        <form className="admin-form-grid" onSubmit={(event) => { event.preventDefault(); void updateInquiry(message.id); }}>
          <label>
            Therapist
            <select value={draft.therapistId} onChange={(event) => updateMessageDraft(message.id, "therapistId", event.target.value)}>
              <option value="">Not assigned</option>
              {therapists.map((therapist) => <option key={therapist.id} value={therapist.id}>{therapist.name} — {therapist.status}</option>)}
              {(overview.pendingTherapists ?? []).filter((therapist) => therapist.id === draft.therapistId).map((therapist) => <option key={therapist.id} value={therapist.id}>{therapist.name} — not on the website</option>)}
            </select>
          </label>
          <label>
            Available slot
            <select value={draft.slotId} onChange={(event) => updateMessageDraft(message.id, "slotId", event.target.value)}>
              <option value="">Not selected</option>
              {slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.therapistName} — {slotTimes(slot.startsAt, slot.endsAt)}{slot.isBooked ? " (held for this client)" : ""}</option>)}
            </select>
          </label>
          <label>
            Status
            <select value={draft.status} onChange={(event) => updateMessageDraft(message.id, "status", event.target.value)}>
              <option value="open">Open</option><option value="in_progress">In progress</option><option value="closed">Closed</option><option value="spam">Spam</option>
            </select>
          </label>
          <div className="admin-form-grid two wide-field">
            <label>Coordinator note<textarea value={draft.note} onChange={(event) => updateMessageDraft(message.id, "note", event.target.value)} placeholder="Only admins see this" /></label>
            <label>Extra payment note<textarea value={draft.paymentInstructions} onChange={(event) => updateMessageDraft(message.id, "paymentInstructions", event.target.value)} placeholder="Optional. Clients already see the JazzCash steps." /></label>
          </div>
          <div className="dash-actions wide-field">
            <button disabled={saving} type="submit">{saving ? "Saving…" : "Save changes"}</button>
            <button className="secondary" disabled={saving} onClick={() => void updateInquiry(message.id, done ? "open" : "closed")} type="button">{done ? "Reopen" : "Close inquiry"}</button>
            <PopMenu disabled={saving} label={`More for the inquiry from ${message.name}`}>
              {message.status.toLowerCase() === "spam" ? null : <button onClick={() => confirmAction(`Mark the inquiry from ${message.name} as spam? A session request that is not booked yet is cancelled too.`, () => void updateInquiry(message.id, "spam"))} type="button">Mark as spam</button>}
              <button className="danger" onClick={() => confirmAction(`Permanently delete the inquiry from ${message.name}? Linked appointments will be retained. This cannot be undone.`, () => void deleteInquiry(message.id))} type="button">Delete</button>
            </PopMenu>
            <small className="field-meta">No message is sent to the client.</small>
          </div>
        </form>
      </>
    );
  }

  function renderLead(lead: NonNullable<Overview["leads"]>[number]) {
    const draft = leadDrafts[lead.id] ?? { leadStatus: lead.leadStatus, notes: lead.notes };
    const edit = (change: Partial<typeof draft>) => setLeadDrafts((current) => ({ ...current, [lead.id]: { ...draft, ...change } }));
    return (
      <>
        <form className="admin-form-grid single" onSubmit={(event) => { event.preventDefault(); void updateLead(lead.id, lead.leadStatus, lead.notes); }}>
          <label className="dash-inline-field">Stage<select onChange={(event) => edit({ leadStatus: event.target.value })} value={draft.leadStatus}>{LEAD_STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Follow-up notes<textarea onChange={(event) => edit({ notes: event.target.value })} placeholder="What was agreed, and when to follow up" value={draft.notes} /></label>
          <div className="dash-actions">
            <button disabled={saving || !leadDrafts[lead.id]} type="submit">{saving ? "Saving…" : "Save"}</button>
            <button className="secondary" onClick={() => { setSelectedClientId(lead.id); openSection("clients"); }} type="button">Open client record</button>
          </div>
        </form>
        <details className="dash-help">
          <summary>Where this lead came from</summary>
          <dl className="account-facts">
            <div><dt>Contact by</dt><dd>{lead.contactMethod === "email" ? "Email" : "WhatsApp"}, {lead.consentAccepted ? "consent recorded" : "legacy lead"}</dd></div>
            <div><dt>Location</dt><dd>{[lead.city, lead.region, lead.countryCode].filter(Boolean).join(", ") || "Unknown"}{lead.inferredCity && lead.inferredCity !== lead.city ? `. Network suggests ${lead.inferredCity}` : ""}</dd></div>
            <div><dt>Timezone and device</dt><dd>{lead.timezone || "Timezone unknown"} · {lead.deviceType || "Device unknown"}</dd></div>
            <div><dt>Network</dt><dd title={lead.ipHash}>{lead.ipPrefix || "Unavailable"}</dd></div>
            <div><dt>Source</dt><dd>{friendlyLabel(lead.source)} · {lead.utmCampaign ? `Campaign: ${lead.utmCampaign}` : lead.utmSource ? `Source: ${lead.utmSource}` : "Direct / untagged"}</dd></div>
            <div><dt>Landing page</dt><dd>{lead.landingPage || "None"}</dd></div>
            <div><dt>Referrer</dt><dd>{lead.referrer || "None"}</dd></div>
          </dl>
        </details>
      </>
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

      closePostForm(true);
      setNotice(blogForm.status === "published" ? "Blog post published." : "Blog post saved as draft.");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save blog post.");
    } finally {
      setSaving(false);
    }
  }

  /** Closing a new post keeps its text for later. Closing an edit drops it. */
  function closePostForm(clear: boolean) {
    setPostFormOpen(false);
    if (clear) { setEditingPostId(""); setBlogForm(blankBlogForm); }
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
  const visibleSlots = showAllSlots ? sortedSlots : sortedSlots.slice(0, Math.max(FIRST_ROWS, pendingSlots.length));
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
  const appointmentsToDo = appointments.filter((item) => needsAction(item, now)).length;
  const nextSessions = appointments.filter((item) => ["requested", "payment_pending", "confirmed", "reschedule_requested"].includes(item.status) && new Date(item.time).getTime() > now).sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()).slice(0, 4);
  const convertedLeads = leads.filter((lead) => lead.converted || lead.leadStatus === "booked").length;
  const newLeads = leads.filter((lead) => lead.leadStatus === "new").length;
  const pendingEdits = pendingProfileChanges.filter((change) => change.status === "pending");
  const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

  const navItems: Array<DashboardNavItem<AdminSection>> = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "messages", label: "Inquiries", icon: "chat", count: openMessageCount, group: "Clients" },
    { id: "appointments", label: "Appointments", tabLabel: "Bookings", icon: "calendar", count: paymentsToCheck, group: "Clients" },
    { id: "referrals", label: "Referrals", icon: "arrows", count: referralsWaiting, group: "Clients" },
    { id: "clients", label: "Clients", icon: "person", group: "Clients", tabs: [{ id: "clients", label: "Records" }, { id: "leads", label: "Leads" }, { id: "treatment-plans", label: "Treatment plans" }] },
    { id: "therapists", label: "Therapists", icon: "people", count: waitingTherapists.length + pendingEditCount, group: "Therapists", tabs: [{ id: "therapists", label: "Live" }, { id: "approvals", label: "Approvals", count: waitingTherapists.length }, { id: "profile-changes", label: "Profile edits", count: pendingEditCount }, { id: "create-therapist", label: "Add therapist" }] },
    { id: "availability", label: "Availability", icon: "clock", count: pendingSlots.length, group: "Therapists" },
    { id: "reviews", label: "Reviews", icon: "star", group: "Therapists" },
    { id: "earnings", label: "Earnings", icon: "chart", group: "Business" },
    { id: "blog", label: "Journal", icon: "document", group: "Business" },
    { id: "site-settings", label: "Site details", icon: "globe", group: "Business" },
  ];
  const tasks = [
    { count: openMessageCount, icon: "chat" as const, title: "New inquiries to answer", detail: "Choose a therapist and time, or reply", go: () => openSection("messages") },
    { count: appointmentsToDo, icon: "calendar" as const, title: "Appointments to update", detail: paymentsToCheck ? `${plural(paymentsToCheck, "payment")} to check in JazzCash` : "Times, outcomes or payments to record", go: () => openSection("appointments") },
    { count: referralsWaiting, icon: "arrows" as const, title: "Referrals ready for you", detail: "Send consent links, book sessions or reassign", go: () => openSection("referrals") },
    { count: waitingTherapists.length, icon: "personAdd" as const, title: "Therapists to approve", detail: "New profiles are hidden until you approve them", go: () => openSection("approvals") },
    { count: pendingEditCount, icon: "pencil" as const, title: "Profile edits to review", detail: "Changes therapists want to publish", go: () => openSection("profile-changes") },
    { count: pendingSlots.length, icon: "clock" as const, title: "Time slots to approve", detail: "Clients can book them once approved", go: () => openSection("availability") },
  ].filter((task) => task.count);

  return (
    <DashboardShell
      account={{ name: firstName, detail: "Administrator" }}
      active={activeSection}
      busy={saving}
      items={navItems}
      label="Admin sections"
      onSelect={openSection}
      onSignOut={signOut}
      phoneTabs={["overview", "messages", "appointments", "clients"]}
    >
      {error ? <p className="admin-warning" role="alert">{error}</p> : null}
      {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
      {loadProblem ? (
        <section className="admin-warning" role="alert">
          <strong>{loadProblem}</strong>
          <div className="share-row dash-foot"><button className="secondary" onClick={() => void loadOverview()} type="button">Try again</button></div>
        </section>
      ) : null}
      {!loaded && !loadProblem ? <p className="account-muted" role="status">Loading the clinic dashboard…</p> : null}
      {activeSection === "overview" || activeSection === "messages" ? <AlertsBar quietWhenOn={activeSection === "overview"} /> : null}

      <section className="admin-grid" hidden={!loaded}>
        <article className="admin-panel dash-stack" id="overview">
          <StatStrip items={[
            { label: "Sessions today", value: stats?.appointmentsToday ?? 0, onClick: () => openSection("appointments") },
            { label: "Open inquiries", value: stats?.openMessages ?? 0, onClick: () => openSection("messages") },
            { label: "Leads", value: stats?.totalLeads ?? 0, onClick: () => openSection("leads") },
            { label: "Live therapists", value: stats?.activeTherapists ?? 0, onClick: () => openSection("therapists") },
          ]} label="Clinic numbers" />
          <div className="dash-split even">
            <section className="dash-card">
              <div className="dash-head"><h2>Needs your attention</h2></div>
              {tasks.length ? <ul className="dash-tasks">{tasks.map((task) => <TaskRow count={task.count} detail={task.detail} icon={task.icon} key={task.title} onClick={task.go} title={task.title} />)}</ul>
                : <Empty title="All caught up">New inquiries, payments and approvals appear here.</Empty>}
            </section>
            <div className="dash-side">
              <section className="dash-card">
                <div className="dash-head"><h2>Next sessions</h2><button className="dash-link" onClick={() => openSection("appointments")} type="button">All appointments</button></div>
                {nextSessions.length ? <ul className="dash-rows">{nextSessions.map((item) => (
                  <Row key={item.id} lead={<DateTile iso={item.time} />} status={<Status tone={item.status === "confirmed" ? "ok" : "warn"}>{friendlyLabel(item.status)}</Status>} title={item.client}>
                    <small>{whenLabel(item.time)}</small><small>{item.therapistId ? `With ${item.therapist}` : "No therapist yet"}</small>
                  </Row>
                ))}</ul> : <Empty title="No sessions booked">Upcoming sessions appear here.</Empty>}
              </section>
              {activeMessages.length ? (
                <section className="dash-card">
                  <div className="dash-head"><h2>Newest inquiries</h2><button className="dash-link" onClick={() => openSection("messages")} type="button">All inquiries</button></div>
                  <ul className="dash-tasks">{activeMessages.slice(0, 3).map((message) => <TaskRow detail={message.topic || "General website inquiry"} icon="chat" key={message.id} onClick={() => openInquiry(message)} title={message.name} />)}</ul>
                </section>
              ) : null}
            </div>
          </div>
        </article>

        <article className="admin-panel" id="messages">
          <div className="dash-head">
            <Segmented label="Inquiries shown" onChange={setMessageFilter} options={[{ value: "active", label: `Active ${activeMessages.length}` }, { value: "done", label: "Closed or spam" }]} value={messageFilter} />
          </div>
          {shownMessages.length ? <ul className="dash-rows">{shownMessages.map((message) => {
            const open = openInquiryId === message.id;
            return (
              <FoldRow
                below={open ? renderInquiry(message) : null}
                cols={[message.preferredTime ? <><small>Asked for</small>{message.preferredTime}</> : null, message.suggestedTherapistName ? <><small>Therapist</small>{message.suggestedTherapistName}</> : null]}
                key={message.id}
                lead={<Avatar name={message.name} />}
                onToggle={() => setOpenInquiryId(open ? "" : message.id)}
                open={open}
                status={<><Status tone={INQUIRY_TONES[message.status.toLowerCase()]}>{friendlyLabel(message.status)}</Status><small>{shortDate(message.createdAt)}</small></>}
                title={message.name}
              >
                <small className="clip">{message.topic || "General website inquiry"}</small>
              </FoldRow>
            );
          })}</ul> : (
            <Empty title={messages.length === 0 ? "No contact messages yet" : messageFilter === "active" ? "No inquiries waiting" : "No closed inquiries"}>
              {messages.length > 0 && messageFilter === "active" ? "Everything is answered. Older inquiries are under Closed or spam." : "Booking requests and contact form messages appear here."}
            </Empty>
          )}
          {overview.heardFrom?.length ? <div className="dash-list-foot"><p className="inquiry-heard"><strong>How bookings heard about us (last 90 days):</strong> {overview.heardFrom.map((item) => `${item.label} ${item.count}`).join(" · ")}</p></div> : null}
        </article>

        <AppointmentsPanel
          appointments={appointments}
          onOpenClients={() => openSection("clients")}
          onOpenInquiry={(appointmentId) => openInquiry(messages.find((message) => message.appointmentId === appointmentId))}
          onPaymentSaved={async (message, warning) => { await loadOverview(); setNotice(message); setError(warning); }}
          onUpdate={updateAppointment}
          saving={saving}
          token={session?.access_token}
        />
        <ReferralConsole onCount={setReferralsWaiting} token={session?.access_token} />
        <ClientManager leads={leads} onSaved={() => loadOverview()} onSelect={setSelectedClientId} selectedId={selectedClientId} token={session?.access_token} />
        <TreatmentPlans active={activeSection === "treatment-plans"} />

        <article className="admin-panel" id="leads">
          <div className="dash-head">
            <div><h2>People who left their contact</h2><p>{leads.length ? `${convertedLeads} of ${leads.length} became bookings (${Math.round((convertedLeads / leads.length) * 100)}%)` : "From the therapist directory page"}</p></div>
            <div className="dash-tools">
              <label className="dash-search"><span className="dash-sr">Search leads</span><input onChange={(event) => setLeadSearch(event.target.value)} placeholder="Name, contact, city or campaign" type="search" value={leadSearch} /></label>
              <label><span className="dash-sr">Contact method</span><select onChange={(event) => setLeadsFilter(event.target.value as typeof leadsFilter)} value={leadsFilter}><option value="all">Any contact</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select></label>
            </div>
          </div>
          {leads.length ? <div className="dash-filter-row"><Segmented label="Stage" onChange={setLeadStatusFilter} options={[{ value: "all", label: "All" }, ...LEAD_STAGES.map(([value, label]) => ({ value: value as string, label: value === "new" && newLeads ? `${label} ${newLeads}` : label }))]} value={leadStatusFilter} /></div> : null}
          {visibleLeads.length ? <ul className="dash-rows">{visibleLeads.map((lead, index) => {
            const open = openLeadId === lead.id;
            return (
              <FoldRow
                below={open ? renderLead(lead) : null}
                cols={[<>{[lead.city, lead.countryCode].filter(Boolean).join(", ") || "Location unknown"}</>, <>{lead.utmCampaign || friendlyLabel(lead.source)}</>]}
                key={lead.id}
                lead={<Avatar name={lead.name || lead.contactValue} />}
                onToggle={() => setOpenLeadId(open ? "" : lead.id)}
                open={open}
                status={<><Status tone={LEAD_TONES[lead.leadStatus]}>{friendlyLabel(lead.leadStatus)}</Status><small>{lead.leadScore >= 70 ? "High intent" : lead.leadScore >= 50 ? "Warm" : "Early stage"} · {lead.leadScore}</small></>}
                title={lead.name || `Lead ${filteredLeads.length - index}`}
              >
                <small>{lead.contactValue}</small>
                <small>{shortDate(lead.createdAt)}</small>
              </FoldRow>
            );
          })}</ul> : <Empty title={leads.length ? "No leads match" : "No leads yet"}>{leads.length ? "Clear the search, or choose All." : "Leads appear here when visitors submit their contact on the therapist directory page."}</Empty>}
          {filteredLeads.length > visibleLeads.length ? <div className="dash-list-foot"><button className="secondary" onClick={() => setShowAllLeads(true)} type="button">Show all {filteredLeads.length} leads</button></div> : null}
        </article>

        <article className="admin-panel" id="therapists">
          {therapists.length ? <ul className="dash-rows">{therapists.map(renderTherapist)}</ul> : <Empty title="No therapists are live">Approve a therapist profile to publish it on the website.</Empty>}
        </article>

        <article className="admin-panel dash-stack" id="approvals">
          <section className="dash-card">
            <div className="dash-head"><div><h2>Waiting for approval</h2><p>These profiles are not on the website yet.</p></div></div>
            {waitingTherapists.length ? <ul className="dash-rows">{waitingTherapists.map(renderTherapist)}</ul> : <Empty title="No approvals waiting">New therapist profiles appear here before they go live.</Empty>}
          </section>
          {offlineTherapists.length ? <section className="dash-card"><div className="dash-head"><h2>Hidden and rejected</h2></div><ul className="dash-rows">{offlineTherapists.map(renderTherapist)}</ul></section> : null}
        </article>

        <article className="admin-panel dash-stack" id="profile-changes">
          {pendingEdits.map((change) => (
            <section className="dash-card" key={change.id}>
              <div className="dash-head"><div><h2>{change.therapistName}</h2><p>{plural(Object.keys(change.changes).length, "field")} changed · {change.createdAt ? whenLabel(change.createdAt) : "Submitted"}</p></div></div>
              <dl className="profile-diff">
                {Object.entries(change.changes).map(([field, next]) => <ProfileDiffRow before={change.current?.[field]} field={field} key={field} name={change.therapistName} next={next} />)}
              </dl>
              <div className="dash-actions dash-foot">
                <button disabled={saving} onClick={() => confirmAction(`Approve and publish ${change.therapistName}'s pending profile edits?`, () => void reviewProfileChange(change.id, "approve"))} type="button">Approve and publish</button>
                <button className="danger-text" disabled={saving} onClick={() => confirmAction(`Decline the pending profile edits from ${change.therapistName}?`, () => void reviewProfileChange(change.id, "decline"))} type="button">Decline</button>
              </div>
            </section>
          ))}
          {pendingEdits.length ? null : <section className="dash-card"><Empty title="No profile edits waiting">When a therapist changes their public profile, you review it here first.</Empty></section>}
        </article>

        <article className="admin-panel" id="create-therapist">
          <div className="dash-head"><div><h2>Create therapist login</h2><p>Set their email and a temporary password, then share the sign-in page with them.</p></div></div>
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
                <button className="secondary" onClick={() => updateTherapistField("password", temporaryPassword())} type="button">Suggest a password</button>
              </label>
              <div className="wide-field client-form-head"><h3>Public profile</h3><p className="account-muted">The therapist can complete this later. Nothing is public until you approve it.</p></div>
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

        <article className="admin-panel" id="availability">
          <div className="dash-head">
            <div><h2>Therapist time slots</h2><p>All times are Pakistan time.</p></div>
            {pendingSlots.length > 1 ? <button disabled={saving} onClick={() => confirmAction(`Approve all ${pendingSlots.length} waiting slots?`, () => void approveAllSlots(pendingSlots.map((slot) => slot.id)))} type="button">Approve all {pendingSlots.length}</button> : null}
          </div>
          {overview.availabilityError ? <p className="admin-error">{overview.availabilityError}</p> : null}
          {visibleSlots.length ? <ul className="dash-rows">{visibleSlots.map((slot) => (
            <Row
              actions={slot.isBooked ? null : <>
                {slot.approvalStatus === "pending" ? <button disabled={saving} onClick={() => void reviewAvailability(slot.id, "approve")} type="button">Approve</button> : null}
                <PopMenu disabled={saving} label={`More for ${slot.therapistName}, ${slotTimes(slot.startsAt, slot.endsAt)}`}>
                  {slot.approvalStatus === "declined" ? <button onClick={() => void reviewAvailability(slot.id, "approve")} type="button">Approve</button> : null}
                  {slot.approvalStatus === "approved" ? null : <button onClick={() => confirmAction(`Override conflict checks and approve this slot for ${slot.therapistName}?`, () => void reviewAvailability(slot.id, "approve", true))} type="button">Approve even if it overlaps</button>}
                  {slot.approvalStatus === "declined" ? null : <button className="danger" onClick={() => confirmAction(
                    slot.approvalStatus === "approved" ? `Close this approved time of ${slot.therapistName}? Clients can no longer book it.` : `Decline this availability submission from ${slot.therapistName}?`,
                    () => void reviewAvailability(slot.id, "decline"),
                  )} type="button">{slot.approvalStatus === "approved" ? "Close this time" : "Decline"}</button>}
                </PopMenu>
              </>}
              key={slot.id}
              lead={<DateTile iso={slot.startsAt} zone="Asia/Karachi" />}
              status={<Status tone={slot.isBooked ? "info" : REVIEW_TONES[slot.approvalStatus]}>{slot.isBooked ? "Booked" : slot.approvalStatus === "pending" ? "Waiting for you" : friendlyLabel(slot.approvalStatus)}</Status>}
              title={slot.therapistName}
            >
              <small>{slotTimes(slot.startsAt, slot.endsAt)}</small>
              {slot.slotType === "blocked" ? <small>Blocked time</small> : null}
            </Row>
          ))}</ul> : overview.availabilityError ? null : <Empty title="No availability submitted">Times that therapists send for approval appear here.</Empty>}
          {sortedSlots.length > visibleSlots.length ? <div className="dash-list-foot"><button className="secondary" onClick={() => setShowAllSlots(true)} type="button">Show all {sortedSlots.length} slots</button></div> : null}
        </article>

        <ReviewsPanel active={activeSection === "reviews"} />
        <ClinicEarnings active={activeSection === "earnings"} />

        <article className="admin-panel dash-stack" id="blog">
          {/* The form stays in place while hidden, so typed text is kept. */}
          <section className="dash-card" hidden={!postFormOpen}>
            <div className="dash-head"><h2>{editingPostId ? "Edit post" : "New post"}</h2></div>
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
                <button className="secondary" disabled={saving} onClick={() => closePostForm(Boolean(editingPostId))} type="button">{editingPostId ? "Cancel editing" : "Close"}</button>
              </div>
            </form>
          </section>
          <section className="dash-card">
            <div className="dash-head"><div><h2>Journal posts</h2></div>{postFormOpen ? null : <button onClick={() => setPostFormOpen(true)} type="button">New post</button>}</div>
            {blogPosts.length ? <ul className="dash-rows">{blogPosts.map((post) => (
              <Row
                actions={<>
                  <button
                    className="secondary"
                    disabled={saving}
                    onClick={() => {
                      if (blogForm.title.trim() && post.id !== editingPostId && !window.confirm("Replace the unsaved text in the form above?")) return;
                      setEditingPostId(post.id);
                      setBlogForm({ title: post.title, slug: post.slug, excerpt: post.excerpt, body: post.body ?? "", imageUrl: post.imageUrl, status: post.status === "published" ? "published" : "draft" });
                      setPostFormOpen(true);
                      window.scrollTo({ top: 0 });
                    }}
                    type="button"
                  >Edit</button>
                  <PopMenu disabled={saving} label={`More for ${post.title}`}>
                    {post.status === "published"
                      ? <button onClick={() => confirmAction(`Remove “${post.title}” from the public site and move it to drafts?`, () => void updateBlogPost(post.id, "draft"))} type="button">Move to draft</button>
                      : <button onClick={() => confirmAction(`Publish “${post.title}” on the public website?`, () => void updateBlogPost(post.id, "publish"))} type="button">Publish</button>}
                  </PopMenu>
                </>}
                key={post.id}
                status={<Status tone={post.status === "published" ? "ok" : "neutral"}>{friendlyLabel(post.status)}</Status>}
                title={post.title}
              >
                <small className="clip">{post.excerpt}</small>
                {post.fromUx4u ? <small>Written in UX4U. Change it there: the next update from UX4U replaces changes made here.</small> : null}
              </Row>
            ))}</ul> : <Empty title="No journal posts yet">Write a draft or publish a wellbeing post.</Empty>}
          </section>
        </article>

        <article className="admin-panel" id="site-settings">
          <div className="dash-head"><div><h2>Contact and business details</h2><p>Shown to visitors on the public website.</p></div></div>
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
      </section>
    </DashboardShell>
  );
}
