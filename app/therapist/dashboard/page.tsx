"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { THERAPIST_COUNTRIES, countryFlag } from "../../countries";
import AvailabilityPanel, { type SaveFn, type Slot } from "./AvailabilityPanel";
import ClinicalWorkspace from "./ClinicalWorkspace";
import EarningsPanel, { shareThisMonth, type Earnings } from "./EarningsPanel";
import ReferralInbox from "./ReferralInbox";
import SessionsPanel, { needsNote, needsOutcome, SessionStatus, splitSessions, type Appointment } from "./SessionsPanel";
import TherapistGuide, { type GuideStatus } from "./TherapistGuide";
import { DashboardShell, type DashboardNavItem } from "../../components/DashboardShell";
import { DateTile, Empty, Row, StatStrip, TaskRow } from "../../components/DashboardUI";
import { PasswordInput } from "../../components/PasswordInput";
import { useKeepSignedIn } from "../../components/useKeepSignedIn";
import { whenLabel } from "../../dashboard-format";
import { formatInZone } from "../../session-utils";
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

const navigation: Array<DashboardNavItem<TherapistSection>> = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "appointments", label: "Sessions", icon: "calendar" },
  { id: "referrals", label: "Referrals", icon: "inbox" },
  { id: "clinical-records", label: "Client records", tabLabel: "Records", icon: "clipboard" },
  { id: "availability", label: "Availability", icon: "clock" },
  { id: "earnings", label: "Earnings", icon: "card", group: "Your practice" },
  { id: "profile", label: "Public profile", icon: "person", group: "Your practice", tabs: [{ id: "profile", label: "Edit profile" }, { id: "reviews", label: "Submitted changes" }] },
  { id: "guide", label: "Guide", icon: "document", group: "Your practice" },
  { id: "security", label: "Sign-in and security", icon: "lock", inAccountMenu: true },
];

function isTherapistSection(value: string): value is TherapistSection {
  return navigation.some((item) => item.id === value || item.tabs?.some((tab) => tab.id === value));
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
  const [referralsToReview, setReferralsToReview] = useState(0);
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
    window.scrollTo({ top: 0 });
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
  const pendingReviewCount = changeRequests.filter((request) => request.status === "pending").length;
  const openSlotCount = slots.filter((slot) => !slot.isBooked && slot.slotType !== "blocked" && slot.approvalStatus === "approved").length;
  const { upcoming, past } = splitSessions(appointments, now);
  const next = upcoming[0];
  const toRecord = past.filter(needsOutcome);
  const toWrite = past.filter(needsNote);
  const currency = therapist?.currency || "PKR";
  const guideStatus: GuideStatus = {
    hasPhoto: Boolean(therapist?.profile_image_url),
    hasBio: Boolean(therapist?.bio?.trim()),
    hasFee: Number(therapist?.session_fee) > 0,
    profileLive: Boolean(therapist?.is_active),
    pendingEdits: pendingReviewCount,
    openSlots: openSlotCount,
    upcoming: upcoming.length,
    notesToWrite: appointments.filter(needsNote).length,
  };

  const profileComplete = guideStatus.hasPhoto && guideStatus.hasBio && guideStatus.hasFee;
  const waitingFor: Partial<Record<TherapistSection, number>> = { appointments: toRecord.length + toWrite.length, referrals: referralsToReview };
  const nothingToDo = !toRecord.length && !toWrite.length && !referralsToReview && openSlotCount > 0 && profileComplete && guideStatus.profileLive;
  const accountName = therapist?.full_name ?? session?.user?.email ?? "Therapist";

  return (
    <DashboardShell
      account={{ name: accountName, detail: therapist?.is_active ? `Profile live · ${therapist.availability_status ?? "Available"}` : `Profile hidden · ${friendlyLabel(therapist?.approval_status ?? "pending")}` }}
      active={activeSection}
      busy={saving}
      className="therapist-shell"
      items={navigation.map((item) => ({ ...item, count: waitingFor[item.id] }))}
      label="Therapist dashboard"
      onSelect={showSection}
      onSignOut={signOut}
      phoneTabs={["overview", "appointments", "referrals", "clinical-records"]}
    >
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}

        <section className="admin-grid">
          <article className="admin-panel dash-stack" id="overview">
            <StatStrip items={[
              { label: "Upcoming sessions", value: upcoming.length, onClick: () => showSection("appointments") },
              { label: "Open slots", value: openSlotCount, onClick: () => showSection("availability") },
              { label: "Your share this month", value: shareThisMonth(dashboard.earnings, currency, new Date(now)), onClick: () => showSection("earnings") },
              { label: "Public profile", value: therapist?.is_active ? "Live" : "Hidden", onClick: () => showSection("profile") },
            ]} label="At a glance" />

            {next ? (
              <section className="dash-next">
                <DateTile iso={next.time} />
                <div className="dash-next-main">
                  <div className="dash-next-top"><small>Next session</small><SessionStatus status={next.status} /></div>
                  <h2>{next.client}</h2>
                  <p>{formatInZone(next.time)} · {next.durationMinutes} minutes</p>
                  {next.clientTimezone ? <small>Client&apos;s time: {formatInZone(next.time, next.clientTimezone)}</small> : null}
                </div>
                <div className="dash-actions">
                  {next.meetingUrl && next.status === "confirmed" ? <a href={next.meetingUrl} rel="noopener noreferrer" target="_blank">Start video session</a> : null}
                  <button className="secondary" onClick={() => writeNote(next.id)} type="button">Open client record</button>
                </div>
              </section>
            ) : null}

            <div className="dash-split even">
              <section className="dash-card">
                <div className="dash-head"><h2>To do</h2></div>
                {nothingToDo ? <p className="account-muted">You are all caught up.</p> : (
                  <ul className="dash-tasks">
                    {referralsToReview ? <TaskRow count={referralsToReview} detail="Accept the fit, or decline so the client can be rematched" icon="inbox" onClick={() => showSection("referrals")} title="Answer new referrals" /> : null}
                    {toRecord.length ? <TaskRow count={toRecord.length} detail="Say whether each client attended" icon="check" onClick={() => showSection("appointments")} title="Record past sessions" /> : null}
                    {toWrite.length === 1
                      ? <TaskRow detail={`${toWrite[0].client}, ${whenLabel(toWrite[0].time)}`} icon="pencil" onClick={() => writeNote(toWrite[0].id)} title="Write your session note" />
                      : toWrite.length ? <TaskRow count={toWrite.length} detail="Best done while the session is fresh" icon="pencil" onClick={() => showSection("appointments")} title="Write session notes" /> : null}
                    {profileComplete ? null : <TaskRow detail="Add a photo, a short bio and your session fee" icon="person" onClick={() => showSection("profile")} title="Complete your public profile" />}
                    {guideStatus.profileLive ? null : <TaskRow detail="MindEase reviews your profile before it goes live" icon="shield" onClick={() => showSection("reviews")} title="Get your profile approved" />}
                    {openSlotCount ? null : <TaskRow detail="MindEase books clients into your open times" icon="clock" onClick={() => showSection("availability")} title="Add times clients can book" />}
                  </ul>
                )}
              </section>
              <section className="dash-card">
                <div className="dash-head"><h2>Coming up</h2>{upcoming.length > 1 ? <button className="dash-link" onClick={() => showSection("appointments")} type="button">See all</button> : null}</div>
                {upcoming.length > 1
                  ? <ul className="dash-rows">{upcoming.slice(1, 5).map((item) => <Row key={item.id} lead={<DateTile iso={item.time} />} status={<SessionStatus status={item.status} />} title={item.client}><small>{formatInZone(item.time)}</small></Row>)}</ul>
                  : <Empty title={next ? "Nothing after your next session" : "No upcoming sessions"}>Sessions MindEase books with you appear here.</Empty>}
              </section>
            </div>
          </article>

          <ReferralInbox onCount={setReferralsToReview} onOpenSessions={() => showSection("appointments")} onWriteNote={writeNote} token={session?.access_token} />
          <ClinicalWorkspace appointments={appointments} onNoteSigned={() => void loadDashboard(session?.access_token).catch(() => undefined)} target={noteTarget} />
          <EarningsPanel currency={currency} earnings={dashboard.earnings} sessionFee={Number(therapist?.session_fee) || 0} />
          <article className="admin-panel" id="profile">
            {waitingRequest && waitingLabels.length > 0 ? (
              <p className="profile-waiting" role="status">
                <strong>Waiting for approval:</strong> {waitingLabels.join(", ")}. Sent {whenLabel(waitingRequest.createdAt)}. Your public profile shows the old details until then.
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
                  profileEdited.current = true;
                  setForm((current) => ({ ...current, countryCode: code, countryOfOrigin: name }));
                }}>{THERAPIST_COUNTRIES.map(([code, name]) => <option key={code} value={code}>{countryFlag(code)} {name}</option>)}</select>
              </label>
              <label>
                Session fee
                <input inputMode="numeric" value={form.sessionFee} onChange={(event) => updateField("sessionFee", event.target.value)} />
                {Number(form.sessionFee) > 0 ? <small>You receive {THERAPIST_SHARE_PERCENT}%: {feeLabel(splitFee(Number(form.sessionFee)).therapist, currency)} per session.</small> : null}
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

          <article className="admin-panel" id="reviews">
            {changeRequests.length ? (
              <ul className="dash-rows">{changeRequests.map((request) => (
                <Row
                  key={request.id}
                  status={<><span className={`change-status ${request.status}`}>{request.status === "pending" ? "Waiting" : friendlyLabel(request.status)}</span><small>{request.createdAt ? whenLabel(request.createdAt) : ""}</small></>}
                  title={Object.keys(request.requestedChanges ?? {}).map((field) => profileFieldNames[field] ?? friendlyLabel(field)).join(", ") || "No changes listed"}
                >
                  {request.adminNote ? <small>Note from MindEase: {request.adminNote}</small> : null}
                </Row>
              ))}</ul>
            ) : <Empty title="No submitted changes">Profile edits you send wait here until MindEase approves or declines them.</Empty>}
          </article>

          <TherapistGuide onGo={showSection} status={guideStatus} />

          <article className="admin-panel dash-stack" id="security">
            <div className="dash-split even">
            <section className="dash-card">
            <div className="dash-head"><div><h2>Sign-in email</h2><p>{account?.email ?? session?.user?.email ?? "—"}{account?.pendingEmail ? ` · waiting for confirmation: ${account.pendingEmail}` : ""}</p></div></div>
            <form className="admin-form-grid single" noValidate onSubmit={changeEmail}>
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
            </section>
            <section className="dash-card">
            <div className="dash-head"><div><h2>Password</h2><p>Last sign-in: {account?.lastSignInAt ? whenLabel(account.lastSignInAt) : "—"}</p></div></div>
            <form className="admin-form-grid single" noValidate onSubmit={changePassword}>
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
              <p className="account-muted">Your other devices are signed out after a password change; sign in there with the new password. Forgot your current one? Sign out and use “Forgot password?”.</p>
            </form>
            </section>
            </div>
          </article>
        </section>
    </DashboardShell>
  );
}
