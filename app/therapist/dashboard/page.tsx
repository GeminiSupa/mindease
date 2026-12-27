"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { THERAPIST_COUNTRIES, countryFlag } from "../../countries";
import AvailabilityPanel, { type SaveFn, type Slot } from "./AvailabilityPanel";
import ClinicalWorkspace from "./ClinicalWorkspace";
import EarningsPanel, { type Earnings } from "./EarningsPanel";
import ReferralInbox from "./ReferralInbox";
import SessionsPanel, { splitSessions, type Appointment } from "./SessionsPanel";
import TherapistGuide, { TherapistChecklist, type GuideStatus } from "./TherapistGuide";
import { DashboardIcon, type DashboardIconName } from "../../components/DashboardIcon";
import { DashboardNav } from "../../components/DashboardNav";
import { PasswordInput } from "../../components/PasswordInput";
import { useKeepSignedIn } from "../../components/useKeepSignedIn";
import { whenLabel } from "../../dashboard-format";
import { feeLabel, splitFee, THERAPIST_SHARE_PERCENT } from "../../fee-split";
import { useNow, useOnReturn } from "../../use-now";

type TherapistSession = {
  access_token?: string;
  user?: {
    email?: string;
  };
};

type TherapistProfile = {
  id: string;
  full_name: string;
  title?: string;
  qualifications?: string;
  bio?: string;
  specialization?: string;
  languages?: string[];
  profile_image_url?: string;
  session_fee?: number;
  currency?: string;
  availability_status?: string;
  approval_status?: string;
  is_active?: boolean;
  country_of_origin?: string;
  country_code?: string;
};

type DashboardData = {
  user?: {
    email?: string;
  };
  therapist?: TherapistProfile;
  /** null until the migration that adds the registration columns has been run. */
  registration?: { body: string; number: string; checked: boolean } | null;
  earnings?: Earnings;
  calendarPath?: string;
  appointments?: Appointment[];
  slots?: Slot[];
  changeRequests?: Array<{
    id: string;
    status: string;
    createdAt: string;
    adminNote?: string;
    requestedChanges?: Record<string, unknown>;
  }>;
};

type ProfileForm = {
  title: string;
  qualifications: string;
  bio: string;
  specialization: string;
  languages: string;
  profileImageUrl: string;
  sessionFee: string;
  countryOfOrigin: string;
  countryCode: string;
  registrationBody: string;
  registrationNumber: string;
};

type TherapistSection =
  | "overview"
  | "profile"
  | "availability"
  | "appointments"
  | "earnings"
  | "referrals"
  | "reviews"
  | "clinical-records"
  | "security"
  | "guide";

const therapistSections: Array<{ id: TherapistSection; label: string; tabLabel?: string; icon: DashboardIconName }> = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "profile", label: "Profile", icon: "person" },
  { id: "availability", label: "Availability", icon: "clock" },
  { id: "appointments", label: "Appointments", tabLabel: "Sessions", icon: "calendar" },
  { id: "earnings", label: "Earnings", icon: "card" },
  { id: "referrals", label: "Referral inbox", tabLabel: "Referrals", icon: "inbox" },
  { id: "reviews", label: "Review queue", icon: "check" },
  { id: "clinical-records", label: "Clinical records", tabLabel: "Records", icon: "clipboard" },
  { id: "security", label: "Account & security", icon: "lock" },
  { id: "guide", label: "Guide & ground rules", tabLabel: "Guide", icon: "document" },
];

function isTherapistSection(value: string): value is TherapistSection {
  return therapistSections.some((section) => section.id === value);
}

const blankForm: ProfileForm = {
  title: "",
  qualifications: "",
  bio: "",
  specialization: "",
  languages: "Urdu, English",
  profileImageUrl: "",
  sessionFee: "",
  countryOfOrigin: "Pakistan",
  countryCode: "PK",
  registrationBody: "",
  registrationNumber: "",
};

const profileFieldNames: Record<string, string> = {
  title: "Professional title",
  qualifications: "Qualifications",
  bio: "Professional bio",
  specialization: "Focus areas",
  languages: "Languages",
  profile_image_url: "Profile photo",
  session_fee: "Session fee",
  country_of_origin: "Country of origin",
  country_code: "Country code",
  registration_body: "Registered with",
  registration_number: "Registration number",
};

/** Which form field holds each profile column. */
const formFieldFor: Record<string, keyof ProfileForm> = {
  title: "title",
  qualifications: "qualifications",
  bio: "bio",
  specialization: "specialization",
  languages: "languages",
  profile_image_url: "profileImageUrl",
  session_fee: "sessionFee",
  country_of_origin: "countryOfOrigin",
  country_code: "countryCode",
  registration_body: "registrationBody",
  registration_number: "registrationNumber",
};

const NOT_REFRESHED = "Saved, but the page could not refresh. Reload it to see the latest details.";

function formValue(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  return value === null || value === undefined ? "" : String(value);
}

function profileToForm(therapist: TherapistProfile, registration: DashboardData["registration"]): ProfileForm {
  return {
    title: therapist.title ?? "",
    qualifications: therapist.qualifications ?? "",
    bio: therapist.bio ?? "",
    specialization: therapist.specialization ?? "",
    languages: therapist.languages?.join(", ") ?? "Urdu, English",
    profileImageUrl: therapist.profile_image_url ?? "",
    sessionFee: therapist.session_fee ? String(therapist.session_fee) : "",
    countryOfOrigin: therapist.country_of_origin ?? "Pakistan",
    countryCode: therapist.country_code ?? "PK",
    registrationBody: registration?.body ?? "",
    registrationNumber: registration?.number ?? "",
  };
}

/** Labels of the form fields that differ from another copy of the form. */
function changedFields(form: ProfileForm, base: ProfileForm) {
  return Object.entries(formFieldFor)
    .filter(([, key]) => form[key].trim().replace(/\s*,\s*/g, ",") !== base[key].trim().replace(/\s*,\s*/g, ","))
    .map(([field]) => profileFieldNames[field]);
}

function friendlyLabel(value: string) {
  const spaced = value.replace(/_/g, " ").trim();
  return spaced ? `${spaced.charAt(0).toUpperCase()}${spaced.slice(1)}` : "Not set";
}

type InlineMessage = { ok: boolean; text: string };

const AI_TIMEOUT_MS = 75000;

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function apiHeaders(accessToken?: string, json = false) {
  return {
    ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    ...(json ? { "content-type": "application/json" } : {}),
  };
}

export default function TherapistDashboard() {
  const [session, setSession] = useState<TherapistSession | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData>({});
  const [form, setForm] = useState<ProfileForm>(blankForm);
  const [noteTarget, setNoteTarget] = useState<{ appointmentId: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [account, setAccount] = useState<{ email: string; pendingEmail: string; lastSignInAt: string } | null>(null);
  const now = useNow();
  // Refreshing the dashboard must not replace profile text that has not been sent yet.
  const profileEdited = useRef(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bioAiBusy, setBioAiBusy] = useState(false);
  const [bioBeforeAi, setBioBeforeAi] = useState<string | null>(null);
  const [bioAiMessage, setBioAiMessage] = useState<InlineMessage | null>(null);
  const [accountMessage, setAccountMessage] = useState<(InlineMessage & { form: "email" | "password" }) | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profileMessage, setProfileMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeSection, setActiveSection] = useState<TherapistSection>("overview");

  const loadDashboard = useCallback(async (accessToken?: string) => {
    const response = await fetch("/api/therapist/me", {
      headers: apiHeaders(accessToken),
      cache: "no-store",
    });
    const body = (await response.json()) as DashboardData & { error?: string; status?: number };

    if (!response.ok) {
      const err = new Error(body.error ?? "Could not load therapist dashboard.") as Error & { status: number };
      err.status = response.status;
      throw err;
    }

    const therapist = body.therapist;
    setDashboard(body);
    if (therapist && !profileEdited.current) {
      // Show the edits still waiting for approval, so the form matches what was sent.
      const next = profileToForm(therapist, body.registration);
      const waiting = body.changeRequests?.find((request) => request.status === "pending");
      for (const [field, change] of Object.entries(waiting?.requestedChanges ?? {})) {
        const key = formFieldFor[field];
        if (key) next[key] = formValue(change);
      }
      setForm(next);
    }
    return body;
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void fetch("/api/therapist/session", { cache: "no-store" })
        .then(async (sessionResponse) => {
          if (sessionResponse.status === 401) {
            window.location.href = "/therapist/login";
            return null;
          }
          if (!sessionResponse.ok) {
            const sessionBody = (await sessionResponse.json().catch(() => ({}))) as { error?: string };
            throw new Error(sessionBody.error ?? "Session check failed.");
          }
          return loadDashboard();
        })
        .then((body) => {
          if (body) setSession({ user: body.user });
        })
        .catch((err: unknown) => {
          const status = (err as { status?: number }).status;
          if (status === 401) {
            window.location.href = "/therapist/login";
          } else {
            setError(
              err instanceof Error
                ? err.message
                : "Could not load dashboard. Please try again."
            );
          }
        })
        .finally(() => setLoading(false));
    });
  }, [loadDashboard]);

  useEffect(() => {
    const selectHashSection = () => {
      const nextSection = window.location.hash.slice(1);
      setActiveSection(isTherapistSection(nextSection) ? nextSection : "overview");
    };
    selectHashSection();
    window.addEventListener("hashchange", selectHashSection);
    return () => window.removeEventListener("hashchange", selectHashSection);
  }, []);

  function showSection(section: TherapistSection) {
    setActiveSection(section);
    setError("");
    setNotice("");
    window.history.pushState(null, "", `#${section}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function polishBio() {
    if (!form.bio.trim() && !form.title.trim() && !form.specialization.trim()) {
      setBioAiMessage({ ok: false, text: "Write a few words about yourself in the box above, or fill in your title and focus areas, then try again." });
      return;
    }
    setBioAiBusy(true);
    setBioAiMessage({ ok: true, text: "Writing your bio… this can take up to 30 seconds. Please keep this page open." });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
    try {
      const response = await fetch("/api/therapist/ai", {
        method: "POST",
        headers: apiHeaders(session?.access_token, true),
        body: JSON.stringify({ action: "polish_bio", bio: form.bio, title: form.title, qualifications: form.qualifications, specialization: form.specialization, languages: form.languages }),
        signal: controller.signal,
      });
      const body = (await response.json().catch(() => ({}))) as { bio?: string; error?: string };
      if (response.status === 403) throw new Error("You were signed out. Copy your text somewhere safe, refresh the page and sign in again.");
      if (!response.ok || !body.bio) throw new Error(body.error ?? "The AI could not write your bio. Please try again.");
      setBioBeforeAi(form.bio);
      profileEdited.current = true;
      setForm((current) => ({ ...current, bio: body.bio as string }));
      setBioAiMessage({ ok: true, text: "Done. Your bio now shows the AI suggestion. Check every detail is true, edit anything, then tap the Send button at the end of this page." });
      document.getElementById("therapist-bio")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (reason) {
      const aborted = reason instanceof DOMException && reason.name === "AbortError";
      const offline = reason instanceof TypeError;
      setBioAiMessage({
        ok: false,
        text: aborted
          ? "The AI took too long. Your text was not changed. Please try again."
          : offline
            ? "Could not reach MindEase. Check your internet connection; your text was not changed."
            : reason instanceof Error ? reason.message : "The AI could not write your bio.",
      });
    } finally {
      window.clearTimeout(timer);
      setBioAiBusy(false);
    }
  }

  function updateField(field: keyof ProfileForm, value: string) {
    profileEdited.current = true;
    setForm((current) => ({ ...current, [field]: value }));
    setProfileMessage(null);
  }

  async function submitChanges(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");
    setProfileMessage(null);

    try {
      const response = await fetch("/api/therapist/me", {
        method: "PATCH",
        headers: apiHeaders(session.access_token, true),
        body: JSON.stringify({ ...form, profileSubmit: true }),
      });
      const body = (await response.json()) as { error?: string; withdrawn?: boolean };

      if (!response.ok) {
        throw new Error(body.error ?? "Could not submit profile changes.");
      }

      profileEdited.current = false;
      await loadDashboard(session.access_token).catch(() => setError(NOT_REFRESHED));
      setProfileMessage({ ok: true, text: body.withdrawn ? "Your waiting edits were withdrawn." : "Sent. MindEase will review it soon." });
    } catch (err) {
      setProfileMessage({ ok: false, text: err instanceof Error ? err.message : "Could not submit changes." });
    } finally {
      setSaving(false);
    }
  }

  const save: SaveFn = async (url, method, payload, success) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, { method, headers: apiHeaders(session?.access_token, true), body: JSON.stringify(payload) });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not save your change.");
      setNotice(success);
      await loadDashboard(session?.access_token).catch(() => setError(NOT_REFRESHED));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your change.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  function writeNote(appointmentId: string) {
    showSection("clinical-records");
    setNoteTarget({ appointmentId });
  }

  const loadAccount = useCallback(async () => {
    const response = await fetch("/api/therapist/account", { cache: "no-store" });
    if (response.ok) setAccount(await response.json());
  }, []);

  useEffect(() => {
    if (activeSection === "security" && session) queueMicrotask(() => void loadAccount());
  }, [activeSection, loadAccount, session]);

  async function changeAccount(formName: "email" | "password", payload: Record<string, unknown>, reset: () => void) {
    setSaving(true);
    setError("");
    setNotice("");
    setAccountMessage(null);
    try {
      const response = await fetch("/api/therapist/account", {
        method: "PATCH",
        headers: apiHeaders(session?.access_token, true),
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string; message?: string; email?: string };
      if (response.status === 403) throw new Error("You were signed out. Refresh the page and sign in again, then make the change.");
      if (!response.ok) throw new Error(body.error ?? "Could not update your account.");
      reset();
      if (body.email) setSession((current) => ({ ...current, user: { ...current?.user, email: body.email } }));
      const tip = formName === "password"
        ? " If your phone or browser offers to update the saved password, tap Update or Save, so it fills in the new one next time."
        : " If your phone has your old email saved for MindEase, edit it there or type the new email when you sign in.";
      setAccountMessage({ form: formName, ok: true, text: `${body.message ?? "Account updated."}${tip}` });
      await loadAccount();
    } catch (err) {
      setAccountMessage({ form: formName, ok: false, text: err instanceof TypeError ? "Could not reach MindEase. Check your internet connection and try again." : err instanceof Error ? err.message : "Could not update your account." });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    const problem = newPassword.length < 8
      ? "Your new password must be at least 8 characters."
      : !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)
        ? "Your new password needs at least one letter and one number."
        : newPassword !== confirmPassword
          ? "The two new passwords do not match. Tap “Show” to check them."
          : newPassword === currentPassword
            ? "Your new password must be different from your current one."
            : "";
    if (problem) return setAccountMessage({ form: "password", ok: false, text: problem });
    await changeAccount("password", { action: "change_password", currentPassword, newPassword }, () => {
      setNewPassword("");
      setConfirmPassword("");
      setCurrentPassword("");
    });
  }

  async function changeEmail(event: React.FormEvent) {
    event.preventDefault();
    await changeAccount("email", { action: "change_email", currentPassword: emailPassword, newEmail: newEmail.trim() }, () => {
      setNewEmail("");
      setEmailPassword("");
    });
  }

  useKeepSignedIn("/api/therapist/session", Boolean(session));
  useOnReturn(useCallback(() => { if (session) void loadDashboard(session.access_token).catch(() => undefined); }, [loadDashboard, session]));

  function signOut() {
    void fetch("/api/therapist/logout", { method: "POST" }).finally(() => {
      window.location.href = "/therapist/login";
    });
  }

  async function uploadProfilePhoto(file: File) {
    if (!session) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("purpose", "therapist-photo");
      const response = await fetch("/api/uploads", {
        method: "POST",
        headers: apiHeaders(session.access_token),
        body: formData,
      });
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(body?.error ?? (response.status === 413 ? "This image is too large. Choose a smaller one." : "Upload failed."));
      }

      updateField("profileImageUrl", String(body?.url ?? ""));
      setProfileMessage({ ok: true, text: "Photo uploaded. Press Send below to send it for approval." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="admin-page dash" id="main-content">
        <section className="admin-login">
          <p className="admin-kicker">Loading therapist dashboard</p>
        </section>
      </main>
    );
  }

  const therapist = dashboard.therapist;
  const appointments = dashboard.appointments ?? [];
  const slots = dashboard.slots ?? [];
  const changeRequests = dashboard.changeRequests ?? [];
  const waitingRequest = changeRequests.find((request) => request.status === "pending");
  const liveForm = therapist ? profileToForm(therapist, dashboard.registration) : blankForm;
  const waitingForm = { ...liveForm };
  for (const [field, change] of Object.entries(waitingRequest?.requestedChanges ?? {})) {
    const key = formFieldFor[field];
    if (key) waitingForm[key] = formValue(change);
  }
  const waitingLabels = changedFields(waitingForm, liveForm);
  const editedLabels = changedFields(form, waitingForm);
  const pendingLabels = changedFields(form, liveForm);
  const activeSectionLabel =
    therapistSections.find((section) => section.id === activeSection)?.label ?? "Overview";
  const pendingReviewCount = changeRequests.filter((request) => request.status === "pending").length;
  const openSlotCount = slots.filter((slot) => !slot.isBooked && slot.slotType !== "blocked" && slot.approvalStatus === "approved").length;
  const upcomingCount = splitSessions(appointments, now).upcoming.length;
  const guideStatus: GuideStatus = {
    hasPhoto: Boolean(therapist?.profile_image_url),
    hasBio: Boolean(therapist?.bio?.trim()),
    hasFee: Number(therapist?.session_fee) > 0,
    profileLive: Boolean(therapist?.is_active),
    pendingEdits: pendingReviewCount,
    openSlots: openSlotCount,
    upcoming: upcomingCount,
    notesToWrite: appointments.filter((item) => item.status === "completed" && !item.noteSigned).length,
  };

  return (
    <main className="admin-shell therapist-shell dash" id="main-content" aria-busy={saving} data-active-section={activeSection}>
      <DashboardNav
        active={activeSection}
        items={therapistSections.map((section) => ({
          ...section,
          count: section.id === "reviews" ? pendingReviewCount : section.id === "appointments" ? upcomingCount : 0,
        }))}
        label="Therapist dashboard sections"
        onSelect={showSection}
        onSignOut={signOut}
        tabs={["overview", "appointments", "referrals", "clinical-records"]}
      />

      <section className="admin-content">
        <header className="admin-topbar">
          <div>
            <span>Therapist dashboard</span>
            <h1>{activeSection === "overview" ? therapist?.full_name ?? session?.user?.email ?? "Therapist" : activeSectionLabel}</h1>
          </div>
          <div className="admin-user-chip therapist-status-chip">
            <span>{therapist?.is_active ? "●" : "○"}</span>
            <div>
              <strong>{therapist?.availability_status ?? (therapist?.is_active ? "Available" : "Profile hidden")}</strong>
              <small>{therapist?.is_active ? "Public profile live" : friendlyLabel(therapist?.approval_status ?? "pending")}</small>
            </div>
          </div>
        </header>

        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

        {activeSection === "overview" ? <section className="admin-kpis therapist-kpis" aria-label="Therapist metrics">
          <article>
            <span>Upcoming</span>
            <strong>{upcomingCount}</strong>
            <p>scheduled sessions</p>
          </article>
          <article>
            <span>Open slots</span>
            <strong>{openSlotCount}</strong>
            <p>approved and not booked</p>
          </article>
          <article>
            <span>Pending edits</span>
            <strong>{pendingReviewCount}</strong>
            <p>waiting for review</p>
          </article>
          <article>
            <span>Profile</span>
            <strong>{therapist?.is_active ? "Live" : "Hidden"}</strong>
            <p>directory status</p>
          </article>
        </section> : null}

        <section className="admin-grid">
          <ReferralInbox onOpenSessions={() => showSection("appointments")} onWriteNote={writeNote} token={session?.access_token} />
          <article className="admin-panel wide therapist-overview-panel" id="overview">
            <div className="admin-panel-head">
              <div>
                <span>Workspace</span>
                <h2>What would you like to do?</h2>
              </div>
            </div>
            <div className="therapist-quick-actions">
              <button onClick={() => showSection("availability")} type="button"><DashboardIcon name="clock" /><strong>Add availability</strong><small>Set the times MindEase can book</small></button>
              <button onClick={() => showSection("appointments")} type="button"><DashboardIcon name="calendar" /><strong>View sessions</strong><small>{upcomingCount} upcoming, plus after-session steps</small></button>
              <button onClick={() => showSection("earnings")} type="button"><DashboardIcon name="card" /><strong>See your earnings</strong><small>Your {THERAPIST_SHARE_PERCENT}% share of session fees</small></button>
              <button onClick={() => showSection("profile")} type="button"><DashboardIcon name="person" /><strong>Update profile</strong><small>Submit public details for review</small></button>
              <button onClick={() => showSection("clinical-records")} type="button"><DashboardIcon name="clipboard" /><strong>Open clinical records</strong><small>Write notes and treatment plans</small></button>
              <button onClick={() => showSection("guide")} type="button"><DashboardIcon name="document" /><strong>Guide &amp; ground rules</strong><small>Where to update things and how MindEase works</small></button>
            </div>
            <TherapistChecklist onGo={showSection} status={guideStatus} />
          </article>

          <ClinicalWorkspace appointments={appointments} onNoteSigned={() => void loadDashboard(session?.access_token).catch(() => undefined)} target={noteTarget} />
          <EarningsPanel currency={therapist?.currency || "PKR"} earnings={dashboard.earnings} sessionFee={Number(therapist?.session_fee) || 0} />
          <article className="admin-panel wide" id="profile">
            <div className="admin-panel-head">
              <div>
                <span>Public profile</span>
                <h2>Update your public profile</h2>
              </div>
            </div>
            {waitingRequest && waitingLabels.length > 0 ? (
              <p className="profile-waiting" role="status">
                <span aria-hidden="true">⏳</span>
                <span><strong>Waiting for approval:</strong> {waitingLabels.join(", ")} · sent {whenLabel(waitingRequest.createdAt)}. Your public profile shows the old details until then.</span>
              </p>
            ) : null}
            <form className="admin-form-grid" onSubmit={submitChanges}>
              <label>
                Professional title
                <input value={form.title} onChange={(event) => updateField("title", event.target.value)} />
              </label>
              <label>
                Qualifications
                <input value={form.qualifications} onChange={(event) => updateField("qualifications", event.target.value)} />
              </label>
              {dashboard.registration ? <>
                <label>
                  Registered with
                  <input maxLength={160} onChange={(event) => updateField("registrationBody", event.target.value)} placeholder="Council or association" value={form.registrationBody} />
                </label>
                <label>
                  Registration number
                  <input maxLength={80} onChange={(event) => updateField("registrationNumber", event.target.value)} value={form.registrationNumber} />
                  <small>{dashboard.registration.checked ? "Checked by MindEase. " : ""}Shown on your public profile. Leave empty if you are not registered.</small>
                </label>
              </> : null}
              <label>
                Focus areas
                <input value={form.specialization} onChange={(event) => updateField("specialization", event.target.value)} />
              </label>
              <label>
                Languages
                <input value={form.languages} onChange={(event) => updateField("languages", event.target.value)} />
              </label>
              <label>
                Country of origin
                <select value={form.countryCode} onChange={(event) => {
                  const code = event.target.value;
                  const name = THERAPIST_COUNTRIES.find(([itemCode]) => itemCode === code)?.[1] ?? "International";
                  setForm((current) => ({ ...current, countryCode: code, countryOfOrigin: name }));
                }}>{THERAPIST_COUNTRIES.map(([code, name]) => <option key={code} value={code}>{countryFlag(code)} {name}</option>)}</select>
              </label>
              <label>
                Session fee
                <input inputMode="numeric" value={form.sessionFee} onChange={(event) => updateField("sessionFee", event.target.value)} />
                {Number(form.sessionFee) > 0 ? <small>You receive {THERAPIST_SHARE_PERCENT}%: {feeLabel(splitFee(Number(form.sessionFee)).therapist, therapist?.currency || "PKR")} per session.</small> : null}
              </label>
              <label className="wide-field image-upload-field">
                <span>Profile photo from device</span>
                {form.profileImageUrl ? (
                  <Image
                    src={form.profileImageUrl}
                    alt={`${therapist?.full_name ?? "Therapist"} profile preview`}
                    width={124}
                    height={124}
                    unoptimized
                  />
                ) : (
                  <span className="upload-placeholder">JPG, PNG or WebP / maximum 5 MB</span>
                )}
                <input
                  accept="image/jpeg,image/png,image/webp"
                  disabled={saving}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void uploadProfilePhoto(file);
                  }}
                  type="file"
                />
                <strong>{saving ? "Uploading or saving..." : form.profileImageUrl ? "Choose a new photo to replace this one" : "Choose photo from device"}</strong>
                <small>Goes live after MindEase approves it. Your old photo is then deleted.</small>
              </label>
              {form.profileImageUrl ? (
                <p className="wide-field photo-remove-row">
                  <button
                    className="secondary"
                    disabled={saving}
                    onClick={() => {
                      updateField("profileImageUrl", "");
                    }}
                    type="button"
                  >
                    Remove photo
                  </button>
                </p>
              ) : therapist?.profile_image_url ? (
                <p className="wide-field photo-remove-row">
                  <small>Your photo will be removed once you send this and MindEase approves.</small>{" "}
                  <button className="secondary" disabled={saving} onClick={() => { updateField("profileImageUrl", therapist.profile_image_url ?? ""); }} type="button">
                    Keep my photo
                  </button>
                </p>
              ) : null}
              <label className="wide-field">
                Bio
                <textarea
                  aria-busy={bioAiBusy}
                  className="bio-field"
                  id="therapist-bio"
                  onChange={(event) => { updateField("bio", event.target.value); setBioAiMessage(null); }}
                  placeholder="A few rough lines are enough, e.g. who you help, how you work, and what a first session is like. The AI can tidy it up."
                  readOnly={bioAiBusy}
                  value={form.bio}
                />
                <span className="field-meta">{wordCount(form.bio)} words · 70–120 words reads best</span>
                <span className="ai-assist-row">
                  <button className="ai-assist-button" disabled={bioAiBusy || saving} onClick={() => void polishBio()} type="button">
                    {bioAiBusy ? "Writing… please wait" : form.bio.trim() ? "✨ Polish with AI" : "✨ Write with AI"}
                  </button>
                  {bioBeforeAi !== null && !bioAiBusy ? (
                    <button className="secondary" onClick={() => { setForm((current) => ({ ...current, bio: bioBeforeAi })); setBioBeforeAi(null); setBioAiMessage({ ok: true, text: "Your previous bio is back." }); }} type="button">Undo AI change</button>
                  ) : null}
                  {bioAiMessage ? <span aria-live="polite" className={`inline-message ${bioAiMessage.ok ? "ok" : "bad"}`} role={bioAiMessage.ok ? "status" : "alert"}>{bioAiMessage.text}</span> : null}
                  <small>Uses your title, qualifications, focus areas and languages. It won&apos;t add facts you didn&apos;t give. Nothing goes public until you submit and MindEase approves it.</small>
                </span>
              </label>
              <div className="profile-submit-bar wide-field">
                <span aria-live="polite" className={profileMessage ? `inline-message ${profileMessage.ok ? "ok" : "bad"}` : "profile-submit-summary"} role={profileMessage && !profileMessage.ok ? "alert" : undefined}>
                  {profileMessage
                    ? profileMessage.text
                    : editedLabels.length > 0
                      ? `Changed: ${editedLabels.join(", ")}`
                      : waitingRequest
                        ? "No new edits since you last sent."
                        : "No changes yet."}
                </span>
                <button disabled={saving || editedLabels.length === 0} type="submit">
                  {saving
                    ? "Sending..."
                    : waitingRequest && pendingLabels.length === 0
                      ? "Withdraw waiting edits"
                      : waitingRequest
                        ? "Update waiting edits"
                        : `Send ${editedLabels.length || ""} ${editedLabels.length === 1 ? "change" : "changes"} for approval`.replace("  ", " ")}
                </button>
              </div>
            </form>
          </article>

          <AvailabilityPanel save={save} saving={saving} slots={slots} status={therapist?.availability_status ?? "Available"} />
          <SessionsPanel appointments={appointments} calendarPath={dashboard.calendarPath ?? ""} onWriteNote={writeNote} save={save} saving={saving} />

          <article className="admin-panel wide" id="reviews">
            <div className="admin-panel-head">
              <div>
                <span>Admin review</span>
                <h2>Submitted profile changes</h2>
              </div>
            </div>
            <ul className="change-history">
              {changeRequests.map((request) => (
                <li key={request.id}>
                  <span className={`change-status ${request.status}`}>{request.status === "pending" ? "Waiting" : friendlyLabel(request.status)}</span>
                  <span className="change-fields">
                    {Object.keys(request.requestedChanges ?? {})
                      .map((field) => profileFieldNames[field] ?? friendlyLabel(field))
                      .join(", ") || "No changes listed"}
                    {request.adminNote ? <small>Note from MindEase: {request.adminNote}</small> : null}
                  </span>
                  <time>{request.createdAt ? whenLabel(request.createdAt) : ""}</time>
                </li>
              ))}
            </ul>
            <div className="admin-list">
              {changeRequests.length === 0 ? (
                <div className="empty-state compact">
                  <strong>No submitted changes.</strong>
                  <p>Profile edits you submit will wait here until admin approves or declines them.</p>
                </div>
              ) : null}
            </div>
          </article>

          <TherapistGuide onGo={showSection} status={guideStatus} />

          <article className="admin-panel wide" id="security">
            <div className="admin-panel-head">
              <div>
                <span>Account security</span>
                <h2>Sign-in email and password</h2>
              </div>
            </div>
            <dl className="account-facts">
              <div><dt>Sign-in email</dt><dd>{account?.email ?? session?.user?.email ?? "—"}{account?.pendingEmail ? <small>Waiting for confirmation: {account.pendingEmail}</small> : null}</dd></div>
              <div><dt>Last sign-in</dt><dd>{account?.lastSignInAt ? whenLabel(account.lastSignInAt) : "—"}</dd></div>
            </dl>
            <div className="account-security-grid">
            <form className="admin-form-grid single" noValidate onSubmit={changeEmail}>
              <h3>Change sign-in email</h3>
              <label>
                New email
                <input autoCapitalize="none" autoComplete="email" autoCorrect="off" inputMode="email" onChange={(event) => { setNewEmail(event.target.value); setAccountMessage(null); }} required spellCheck={false} type="email" value={newEmail} />
              </label>
              <label>
                Current password
                <PasswordInput autoComplete="current-password" onChange={(event) => { setEmailPassword(event.target.value); setAccountMessage(null); }} required value={emailPassword} />
                <small>Your sign-in email changes straight away. Use the new address next time you sign in.</small>
              </label>
              {accountMessage?.form === "email" ? <p aria-live="polite" className={`inline-message ${accountMessage.ok ? "ok" : "bad"}`} role={accountMessage.ok ? "status" : "alert"}>{accountMessage.text}</p> : null}
              <button disabled={saving || !newEmail.trim() || !emailPassword} type="submit">{saving ? "Saving..." : "Change email"}</button>
            </form>
            <form className="admin-form-grid single" noValidate onSubmit={changePassword}>
              <h3>Change password</h3>
              {/* Lets the phone's password manager save the new password against the right email. */}
              <input autoComplete="username" hidden name="username" readOnly type="email" value={account?.email ?? session?.user?.email ?? ""} />
              <label>
                Current password
                <PasswordInput autoComplete="current-password" name="current-password" onChange={(event) => { setCurrentPassword(event.target.value); setAccountMessage(null); }} required value={currentPassword} />
              </label>
              <label>
                New password
                <PasswordInput autoComplete="new-password" minLength={8} name="new-password" onChange={(event) => { setNewPassword(event.target.value); setAccountMessage(null); }} required value={newPassword} />
                <small>At least 8 characters, with a letter and a number.</small>
              </label>
              <label>
                Confirm new password
                <PasswordInput autoComplete="new-password" minLength={8} name="confirm-password" onChange={(event) => { setConfirmPassword(event.target.value); setAccountMessage(null); }} required value={confirmPassword} />
              </label>
              {accountMessage?.form === "password" ? <p aria-live="polite" className={`inline-message ${accountMessage.ok ? "ok" : "bad"}`} role={accountMessage.ok ? "status" : "alert"}>{accountMessage.text}</p> : null}
              <button disabled={saving || !currentPassword || !newPassword || !confirmPassword} type="submit">{saving ? "Saving..." : "Change password"}</button>
              <p className="account-form-hint">Your other devices are signed out after a password change; sign in there with the new password. Forgot your current one? Sign out and use “Forgot password?”.</p>
            </form>
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}
