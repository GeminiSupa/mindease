"use client";

import { DashboardIcon, type DashboardIconName } from "../../components/DashboardIcon";
import { THERAPIST_SHARE_PERCENT } from "../../fee-split";

type Section =
  | "profile"
  | "availability"
  | "appointments"
  | "earnings"
  | "referrals"
  | "reviews"
  | "clinical-records"
  | "security"
  | "guide";

export type GuideStatus = {
  hasPhoto: boolean;
  hasBio: boolean;
  hasFee: boolean;
  profileLive: boolean;
  pendingEdits: number;
  openSlots: number;
  upcoming: number;
  notesToWrite: number;
};

type Props = { status: GuideStatus; onGo: (section: Section) => void };

/** Where each thing a therapist may want to change lives in the dashboard. */
const WHERE: Array<{ what: string; section: Section; label: string; icon: DashboardIconName; how: string }> = [
  { what: "Photo, bio, title, qualifications, focus areas, languages, country, session fee", section: "profile", label: "Profile", icon: "person", how: "Edit, then press “Submit edits for approval”. Changes go live on your public profile after an admin approves them." },
  { what: "Check whether your profile edits were approved", section: "reviews", label: "Review queue", icon: "check", how: "Each submission shows Pending, Approved or Declined, with any note from the admin." },
  { what: "Available / away status", section: "availability", label: "Availability", icon: "clock", how: "Changes immediately. It does not hide your approved profile." },
  { what: "Times clients can book", section: "availability", label: "Availability", icon: "clock", how: "Add a time slot. New slots are sent to MindEase for approval before they can be booked." },
  { what: "Upcoming sessions, video link, attended / not attended", section: "appointments", label: "Sessions", icon: "calendar", how: "Join from here. After a session, mark whether the client attended." },
  { what: "Session notes and treatment plans", section: "clinical-records", label: "Clinical records", icon: "clipboard", how: "Write and sign the note for each completed session, then update the treatment plan." },
  { what: "New client referrals", section: "referrals", label: "Referral inbox", icon: "inbox", how: "Accept fit, or Decline / rematch with a short reason. Contact details appear only after the client consents." },
  { what: "What you have earned", section: "earnings", label: "Earnings", icon: "card", how: `You receive ${THERAPIST_SHARE_PERCENT}% of each session fee.` },
  { what: "Sign-in email and password", section: "security", label: "Account & security", icon: "lock", how: "Needs your current password. The new email works straight away." },
];

const AFTER_SESSION = [
  ["Mark the session", "In Sessions, choose “Yes, completed” or “Client did not attend”."],
  ["Write the session note", "Press “Write session note” and sign it while the session is fresh."],
  ["Update the treatment plan", "In Clinical records, adjust goals and next steps if anything changed."],
];

const GROUND_RULES = [
  "Keep client communication, notes and documents inside MindEase. Client contact details are shared only after the client consents.",
  "Payments are arranged by the MindEase coordinator after a session is confirmed. Do not ask clients to pay you directly.",
  "Keep your availability and status up to date so clients are not booked into times you cannot do.",
  "If a referral is not a good fit, decline it with a brief reason so the coordinator can rematch the client safely.",
  "MindEase is not an emergency service. If a client is at immediate risk, direct them to local emergency services and tell the MindEase coordinator.",
  "Use your own professional and ethical standards for consent and confidentiality; these rules add to them, they do not replace them.",
];

function checklist(status: GuideStatus) {
  return [
    { done: status.hasPhoto && status.hasBio && status.hasFee, title: "Complete your public profile", detail: "Add a photo, a short bio and your session fee.", section: "profile" as Section, action: "Open profile" },
    { done: status.profileLive && status.pendingEdits === 0, title: "Get your profile approved", detail: status.pendingEdits ? `${status.pendingEdits} edit${status.pendingEdits > 1 ? "s" : ""} waiting for admin review.` : status.profileLive ? "Your profile is live in the directory." : "An admin reviews your profile before it goes live.", section: "reviews" as Section, action: "See review queue" },
    { done: status.openSlots > 0, title: "Add times clients can book", detail: status.openSlots ? `${status.openSlots} approved open slot${status.openSlots > 1 ? "s" : ""}.` : "No open slots yet. Add some so MindEase can book you.", section: "availability" as Section, action: "Add availability" },
    { done: status.notesToWrite === 0, title: "Write notes after sessions", detail: status.notesToWrite ? `${status.notesToWrite} completed session${status.notesToWrite > 1 ? "s" : ""} still need${status.notesToWrite > 1 ? "" : "s"} a note.` : "All completed sessions have a signed note.", section: "appointments" as Section, action: "Open sessions" },
  ];
}

/** Short live checklist for the Overview. */
export function TherapistChecklist({ status, onGo }: Props) {
  const items = checklist(status);
  const doneCount = items.filter((item) => item.done).length;
  return (
    <div className="therapist-checklist">
      <div className="therapist-checklist-head">
        <div>
          <span>Getting started</span>
          <h3>{doneCount === items.length ? "You’re all set" : `${doneCount} of ${items.length} done`}</h3>
        </div>
        <button className="secondary" onClick={() => onGo("guide")} type="button">Read the full guide</button>
      </div>
      <div className="therapist-checklist-bar" aria-hidden="true"><i style={{ width: `${(doneCount / items.length) * 100}%` }} /></div>
      <ol>
        {items.map((item) => (
          <li className={item.done ? "is-done" : ""} key={item.title}>
            <span className="therapist-checklist-mark" aria-label={item.done ? "Done" : "To do"}>{item.done ? "✓" : ""}</span>
            <div>
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
            </div>
            {!item.done ? <button onClick={() => onGo(item.section)} type="button">{item.action}</button> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Full guide page: where to update things, after-session steps and ground rules. */
export default function TherapistGuide({ status, onGo }: Props) {
  return (
    <article className="admin-panel wide therapist-guide" id="guide">
      <div className="admin-panel-head">
        <div>
          <span>Help</span>
          <h2>How to use your dashboard</h2>
        </div>
      </div>

      <TherapistChecklist onGo={onGo} status={status} />

      <h3 className="therapist-guide-title">Where to update what</h3>
      <div className="therapist-guide-where">
        {WHERE.map((row) => (
          <button key={row.what} onClick={() => onGo(row.section)} type="button">
            <DashboardIcon name={row.icon} />
            <div>
              <strong>{row.what}</strong>
              <small>{row.how}</small>
            </div>
            <em>{row.label} →</em>
          </button>
        ))}
      </div>

      <h3 className="therapist-guide-title">After every session</h3>
      <ol className="therapist-guide-steps">
        {AFTER_SESSION.map(([title, detail], index) => (
          <li key={title}>
            <span>{index + 1}</span>
            <div><strong>{title}</strong><small>{detail}</small></div>
          </li>
        ))}
      </ol>

      <h3 className="therapist-guide-title">Ground rules</h3>
      <ul className="therapist-guide-rules">
        {GROUND_RULES.map((rule) => <li key={rule}>{rule}</li>)}
      </ul>
      <p className="therapist-guide-help">Something missing or unclear? Message the MindEase coordinator.</p>
    </article>
  );
}
