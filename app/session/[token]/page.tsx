"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import PayWithJazzCash from "../../components/PayWithJazzCash";
import type { PaymentStatus } from "../../payment-details";
import { formatInZone } from "../../session-utils";
import { BrandMark, BrandName } from "../../components/Brand";
import SessionReview from "./SessionReview";

type SessionData = {
  session: { scheduledAt: string; durationMinutes: number; endsAt: string; opensAt: string; phase: "upcoming" | "open" | "ended" | "cancelled"; clientTimezone: string | null; provider: string };
  review: "open" | "sent" | null;
  payment: { amount: number; currency: string; status: PaymentStatus; reference: string };
  therapist: { name: string; title?: string; qualifications?: string; photo?: string; languages?: string[] } | null;
};

function countdown(ms: number) {
  if (ms <= 0) return "now";
  const minutes = Math.ceil(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  return [days ? `${days}d` : "", hours ? `${hours}h` : "", `${mins}m`].filter(Boolean).join(" ");
}

function icsFile(data: SessionData, pageUrl: string) {
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MindEase//Session//EN", "BEGIN:VEVENT",
    `UID:${stamp(data.session.scheduledAt)}-${Math.random().toString(36).slice(2)}@mindease`,
    `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(data.session.scheduledAt)}`, `DTEND:${stamp(data.session.endsAt)}`,
    "SUMMARY:MindEase online session",
    `DESCRIPTION:Join from your private link: ${pageUrl}`, `URL:${pageUrl}`,
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:MindEase session in 30 minutes", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

export default function SessionJoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<SessionData | null>(null);
  const [error, setError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    void fetch(`/api/sessions/${token}`, { cache: "no-store" })
      .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); setData(body); })
      .catch((reason) => setError(reason.message));
    // Window location is only available after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPageUrl(window.location.href);
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [token]);

  const opensAt = data ? new Date(data.session.opensAt).getTime() : 0;
  const startsAt = data ? new Date(data.session.scheduledAt).getTime() : 0;
  const phase = data ? (data.session.phase === "upcoming" && now >= opensAt ? "open" : data.session.phase) : "upcoming";

  async function join() {
    setJoining(true); setJoinError("");
    const response = await fetch(`/api/sessions/${token}`, { method: "POST" });
    const body = await response.json(); setJoining(false);
    if (!response.ok) return setJoinError(body.error ?? "The room could not be opened.");
    window.location.assign(body.meetingUrl);
  }

  async function reportPayment(transactionId: string) {
    const response = await fetch(`/api/sessions/${token}/payment`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transactionId }) });
    const body = (await response.json().catch(() => ({}))) as { error?: string; reference?: string };
    if (!response.ok) return body.error ?? "Could not send your transaction ID. Please try again.";
    setData((current) => current && { ...current, payment: { ...current.payment, status: "checking", reference: body.reference ?? transactionId } });
    return "";
  }

  return <main className="consent-page session-page" id="main-content">
    <header><Link href="/" aria-label="MindEase home"><BrandMark /><strong><BrandName /></strong></Link><span>🔒 Private session</span></header>
    <section className="consent-card">
      {error ? <div className="consent-state"><span>Link unavailable</span><h1>We could not open this session.</h1><p>{error}</p><Link href="/#contact">Contact the coordinator</Link></div>
        : !data ? <div className="consent-state"><span>Secure check</span><h1>Loading your session…</h1></div>
        : <>
          <div className="consent-copy"><span>{phase === "open" ? "Your room is open" : phase === "cancelled" ? "Session cancelled" : phase === "ended" ? "Session ended" : "Upcoming online session"}</span>
            <h1>{phase === "open" ? "Your therapist is ready when you are." : phase === "cancelled" ? "This session has been cancelled." : phase === "ended" ? "Thank you for attending." : "Your session is confirmed."}</h1>
            <p>{phase === "cancelled" ? "The coordinator will contact you to arrange a new time." : phase === "ended" ? "Please contact the coordinator to book your next session." : "Keep this link private. It is only for you and opens your secure video room at session time."}</p>
          </div>

          <article className="consent-therapist">
            {data.therapist?.photo ? <Image src={data.therapist.photo} alt="" width={76} height={76} unoptimized /> : <div className="consent-avatar">{data.therapist?.name?.slice(0, 1) ?? "M"}</div>}
            <div><span>Your therapist</span><h2>{data.therapist?.name ?? "MindEase therapist"}</h2><p>{data.therapist?.title}</p><small>{data.therapist?.qualifications}</small></div>
          </article>

          <dl className="consent-details">
            <div><dt>Your local time</dt><dd>{formatInZone(data.session.scheduledAt)}</dd></div>
            <div><dt>Duration</dt><dd>{data.session.durationMinutes} minutes</dd></div>
            <div><dt>Format</dt><dd>{data.session.provider}</dd></div>
          </dl>
          {data.session.clientTimezone && Intl.DateTimeFormat().resolvedOptions().timeZone !== data.session.clientTimezone
            ? <p className="session-zone-note">Booked for {formatInZone(data.session.scheduledAt, data.session.clientTimezone)}.</p> : null}

          {/* Once the room is open, joining comes first. */}
          {phase !== "open" ? <PayWithJazzCash {...data.payment} onReport={reportPayment} /> : null}
          {phase === "upcoming" || phase === "open" ? <>
            <div className={`session-join ${phase}`}>
              <div><strong>{phase === "open" ? "Room open" : `Starts in ${countdown(startsAt - now)}`}</strong><small>{phase === "open" ? "Join now. Your therapist will let you in." : `The join button activates 15 minutes before the start (${formatInZone(data.session.opensAt, undefined, false)}).`}</small></div>
              <button disabled={phase !== "open" || joining} onClick={() => void join()} type="button">{joining ? "Opening secure room…" : "Join secure session"}</button>
            </div>
            {joinError ? <p className="admin-error" role="alert">{joinError}</p> : null}
            <a className="session-calendar" download="mindease-session.ics" href={icsFile(data, pageUrl)}>📅 Add to my calendar</a>
            <div className="consent-share"><strong>Before your session</strong><ul>
              <li>Find a private, quiet space where you will not be overheard.</li>
              <li>Use headphones and a stable internet connection. Charge your device.</li>
              <li>Allow camera and microphone access when your browser asks.</li>
              <li>On a phone, the video app may ask you to install it or continue in the browser. Either works.</li>
              <li>Do not record the session or share this link with anyone.</li>
            </ul></div>
          </> : null}
          {data.review ? <SessionReview sent={data.review === "sent"} therapist={data.therapist?.name ?? "your therapist"} token={token} /> : null}
          {phase === "open" ? <PayWithJazzCash {...data.payment} onReport={reportPayment} /> : null}
          <p className="consent-footnote">MindEase is not an emergency service. If you or someone else is in immediate danger, contact local emergency services now.</p>
        </>}
    </section>
  </main>;
}
