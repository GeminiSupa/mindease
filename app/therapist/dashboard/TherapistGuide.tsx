"use client";

import type { DashboardIconName } from "../../components/DashboardIcon";
import { Row, TaskRow } from "../../components/DashboardUI";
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
  { what: "Photo, bio, title, qualifications, focus areas, languages, country, session fee", section: "profile", label: "Public profile", icon: "person", how: "Edit, then press the Send button. Changes go live on your public profile after an admin approves them." },
  { what: "Check whether your profile edits were approved", section: "reviews", label: "Submitted changes", icon: "check", how: "Each submission shows Waiting, Approved or Declined, with any note from the admin." },
  { what: "Available / away status", section: "availability", label: "Availability", icon: "clock", how: "Changes immediately. It does not hide your approved profile." },
  { what: "Times clients can book", section: "availability", label: "Availability", icon: "clock", how: "Add a time slot. New slots are sent to MindEase for approval before they can be booked." },
  { what: "Upcoming sessions, video link, attended / not attended", section: "appointments", label: "Sessions", icon: "calendar", how: "Join from here. After a session, mark whether the client attended." },
  { what: "Session notes and treatment plans", section: "clinical-records", label: "Client records", icon: "clipboard", how: "Write and sign the note for each completed session, then update the treatment plan." },
  { what: "New client referrals", section: "referrals", label: "Referrals", icon: "inbox", how: "Accept fit, or Decline / rematch with a short reason. Contact details appear only after the client consents." },
  { what: "What you have earned", section: "earnings", label: "Earnings", icon: "card", how: `You receive ${THERAPIST_SHARE_PERCENT}% of each session fee.` },
  { what: "Sign-in email and password", section: "security", label: "Sign-in and security", icon: "lock", how: "Needs your current password. The new email works straight away." },
];

const AFTER_SESSION = [
  ["Mark the session", "In Sessions, choose “Yes, completed” or “Did not attend”."],
  ["Write the session note", "Press “Write session note” and sign it while the session is fresh."],
  ["Update the treatment plan", "In Client records, adjust goals and next steps if anything changed."],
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
    { done: status.profileLive && status.pendingEdits === 0, title: "Get your profile approved", detail: status.pendingEdits ? `${status.pendingEdits} edit${status.pendingEdits > 1 ? "s" : ""} waiting for admin review.` : status.profileLive ? "Your profile is live in the directory." : "An admin reviews your profile before it goes live.", section: "reviews" as Section, action: "See submitted changes" },
    { done: status.openSlots > 0, title: "Add times clients can book", detail: status.openSlots ? `${status.openSlots} approved open slot${status.openSlots > 1 ? "s" : ""}.` : "No open slots yet. Add some so MindEase can book you.", section: "availability" as Section, action: "Add availability" },
    { done: status.notesToWrite === 0, title: "Write notes after sessions", detail: status.notesToWrite ? `${status.notesToWrite} completed session${status.notesToWrite > 1 ? "s" : ""} still need${status.notesToWrite > 1 ? "" : "s"} a note.` : "All completed sessions have a signed note.", section: "appointments" as Section, action: "Open sessions" },
  ];
}

/** Full guide page: setup checklist, where to update things, after-session steps and ground rules. */
export default function TherapistGuide({ status, onGo }: Props) {
  const items = checklist(status);
  const doneCount = items.filter((item) => item.done).length;
  return (
    <article className="admin-panel dash-stack" id="guide">
      <section className="dash-card">
        <div className="dash-head"><div><h2>Getting started</h2><p>{doneCount === items.length ? "You’re all set." : `${doneCount} of ${items.length} done`}</p></div></div>
        <div aria-hidden="true" className="therapist-checklist-bar"><i style={{ width: `${(doneCount / items.length) * 100}%` }} /></div>
        <ul className="dash-rows">
          {items.map((item) => (
            <Row
              actions={item.done ? null : <button className="secondary" onClick={() => onGo(item.section)} type="button">{item.action}</button>}
              key={item.title}
              lead={<span aria-label={item.done ? "Done" : "To do"} className={`dash-check ${item.done ? "done" : ""}`} role="img">{item.done ? "✓" : ""}</span>}
              title={item.title}
            >
              <small>{item.detail}</small>
            </Row>
          ))}
        </ul>
      </section>

      <section className="dash-card">
        <div className="dash-head"><h2>Where to update what</h2></div>
        <ul className="dash-tasks">{WHERE.map((row) => <TaskRow detail={`${row.label}: ${row.how}`} icon={row.icon} key={row.what} onClick={() => onGo(row.section)} title={row.what} />)}</ul>
      </section>

      <div className="dash-split even">
        <section className="dash-card">
          <div className="dash-head"><h2>After every session</h2></div>
          <ol className="dash-rows">{AFTER_SESSION.map(([title, detail], index) => <Row key={title} lead={<span aria-hidden="true" className="dash-avatar">{index + 1}</span>} title={title}><small>{detail}</small></Row>)}</ol>
        </section>
        <section className="dash-card">
          <div className="dash-head"><h2>Ground rules</h2></div>
          <ul className="therapist-guide-rules">{GROUND_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ul>
        </section>
      </div>
      <p className="account-muted">Something missing or unclear? Message the MindEase coordinator.</p>
    </article>
  );
}
