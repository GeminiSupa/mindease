"use client";

import { track } from "@vercel/analytics";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { HEARD_FROM } from "../heard-from";
import { feeWithLocal, type LocalPricing } from "../local-price";

type Therapist = { id: string; name: string; title: string; focus: string[]; fee: number; currency: string };
type Slot = { id: string; therapistId: string; startsAt: string; endsAt: string };
type Done = { reference: string; therapist: string; time: string };

const OTHER = "other";
const FIRST_TIMES = 8;

/**
 * Mobile numbers as people write them at home, by timezone. The same digits can mean something else
 * in Pakistan (07... is a landline code), so they are only read this way for visitors who are there.
 */
const UK_PHONE = { pattern: /^07\d{9}$/, code: "+44", example: "07700 900123" };
const GERMAN_PHONE = { pattern: /^01[567]\d{8,9}$/, code: "+49", example: "0171 3920012" };
const ITALIAN_PHONE = { pattern: /^3\d{8,9}$/, code: "+39", example: "312 345 6789" };
const PORTUGUESE_PHONE = { pattern: /^9\d{8}$/, code: "+351", example: "912 345 678" };
const PHONES: Record<string, typeof UK_PHONE> = {
  "Europe/London": UK_PHONE,
  "Europe/Berlin": GERMAN_PHONE, "Europe/Busingen": GERMAN_PHONE,
  "Europe/Rome": ITALIAN_PHONE,
  "Europe/Lisbon": PORTUGUESE_PHONE, "Atlantic/Madeira": PORTUGUESE_PHONE, "Atlantic/Azores": PORTUGUESE_PHONE,
};

export default function BookingForm({ therapists, slots, initialTherapistId, whatsapp, local }: { therapists: Therapist[]; slots: Slot[]; initialTherapistId: string; whatsapp: string; local: LocalPricing | null }) {
  const [therapistId, setTherapistId] = useState(initialTherapistId);
  const [slotId, setSlotId] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // Times are shown in the visitor's own timezone, which is only known in the browser.
  const [zone, setZone] = useState("Asia/Karachi");
  const doneRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi"); }, []);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);

  const therapist = therapists.find((item) => item.id === therapistId);
  const times = useMemo(() => slots.filter((slot) => slot.therapistId === therapistId), [slots, therapistId]);
  const askPreference = !times.length || slotId === OTHER;
  const localPhone = PHONES[zone];
  const fullNumber = (value: string) => {
    const digits = value.replace(/[\s().-]/g, "");
    return localPhone?.pattern.test(digits) ? `${localPhone.code}${digits.replace(/^0/, "")}` : value;
  };
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
  const clock = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (times.length && !slotId) return setError({ text: "Choose a time, or select Another time.", field: "time" });
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          therapistId, slotId: askPreference ? "" : slotId,
          day: form.get("day"), part: form.get("part"), name: form.get("name"), phone: fullNumber(String(form.get("phone") ?? "")), email: form.get("email"),
          language: form.get("language"), concern: form.get("concern"), heardFrom: form.get("heardFrom"), website: form.get("website"), consent: form.get("consent") === "on",
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) return setError({ text: body.error ?? "Your request could not be sent. Please try again.", field: body.field });
      track("Booking request");
      setDone(body);
    } catch {
      setError({ text: "Could not connect. Check your internet and try again." });
    } finally {
      setSending(false);
    }
  }

  if (done) {
    const message = `Hello MindEase, I sent booking request ${done.reference}${done.therapist ? ` for ${done.therapist}` : ""}.`;
    return (
      <div className="book-card book-done" ref={doneRef} role="status" tabIndex={-1}>
        <h2>Request sent</h2>
        <p>Your session is not booked yet. A coordinator will contact you to confirm the therapist, time and fee.</p>
        <dl>
          <div><dt>Reference</dt><dd>{done.reference}</dd></div>
          <div><dt>Therapist</dt><dd>{done.therapist || "We will suggest someone"}</dd></div>
          {done.time ? <div><dt>Time asked for</dt><dd>{done.time}</dd></div> : null}
        </dl>
        <div className="page-actions">
          {whatsapp ? <a className="page-btn" href={`${whatsapp}?text=${encodeURIComponent(message)}`}>Message us on WhatsApp</a> : null}
          <Link className="page-btn is-quiet" href="/therapists">Back to therapists</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="book-card" onSubmit={submit}>
      <fieldset>
        <legend>1. Therapist</legend>
        <label>Who would you like to see?
          <select onChange={(event) => { setTherapistId(event.target.value); setSlotId(""); setShowAll(false); }} value={therapistId}>
            <option value="">Help me choose</option>
            {therapists.map((item) => <option key={item.id} value={item.id}>{item.name}, {item.title}</option>)}
          </select>
        </label>
        {therapist ? (
          <p className="book-hint">{therapist.focus.length ? `${therapist.focus.join(", ")}. ` : ""}{therapist.fee ? `${feeWithLocal(therapist.fee, therapist.currency, local)} per session.` : "We will tell you the fee before you confirm."}</p>
        ) : <p className="book-hint">We will suggest a therapist who fits your concern, language and budget. This is free.</p>}
      </fieldset>

      <fieldset>
        <legend>2. Time</legend>
        {times.length ? (
          <>
            <div className="book-times" role="radiogroup" aria-label="Open times">
              {times.slice(0, showAll ? undefined : FIRST_TIMES).map((slot) => (
                <label key={slot.id}><input checked={slotId === slot.id} name="time" onChange={() => setSlotId(slot.id)} type="radio" /><span>{day(slot.startsAt)}<b>{clock(slot.startsAt)}</b></span></label>
              ))}
              <label><input checked={slotId === OTHER} name="time" onChange={() => setSlotId(OTHER)} type="radio" /><span>Another time</span></label>
            </div>
            {times.length > FIRST_TIMES && !showAll ? <button className="book-more" onClick={() => setShowAll(true)} type="button">Show all {times.length} times</button> : null}
            <p className="book-hint">Times are shown for {zone.replaceAll("_", " ")}.</p>
          </>
        ) : null}
        {askPreference ? (
          <div className="book-row">
            <label><span>Preferred day <small>(optional)</small></span><input min={today} name="day" type="date" /></label>
            <label>Time of day<select defaultValue="Any time" name="part"><option>Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label>
          </div>
        ) : null}
      </fieldset>

      <fieldset>
        <legend>3. Your details</legend>
        <div className="book-row">
          <label>Name<input aria-invalid={error?.field === "name"} autoComplete="name" maxLength={120} name="name" required /></label>
          <label>WhatsApp or phone<input aria-invalid={error?.field === "phone"} autoComplete="tel" inputMode="tel" maxLength={40} name="phone" placeholder={localPhone?.example ?? "0300 1234567"} required type="tel" /></label>
          <label><span>Email <small>(optional)</small></span><input aria-invalid={error?.field === "email"} autoComplete="email" maxLength={254} name="email" type="email" /></label>
          <label>Session language<select defaultValue="Urdu" name="language"><option>Urdu</option><option>English</option><option>Punjabi</option><option>Sindhi</option><option>Pashto</option><option>Other</option></select></label>
        </div>
        <label><span>What would you like help with? <small>(optional)</small></span><textarea maxLength={1500} name="concern" placeholder="A few words are enough. You can share more with your therapist." /></label>
        <label><span>How did you hear about us? <small>(optional)</small></span><select defaultValue="" name="heardFrom"><option value="">Choose one</option>{Object.entries(HEARD_FROM).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <div aria-hidden="true" className="book-trap"><label>Website<input autoComplete="off" name="website" tabIndex={-1} /></label></div>
        <label className="book-consent"><input name="consent" required type="checkbox" /><span>I agree that MindEase may store these details and contact me to arrange this session. I understand MindEase is not an emergency service. <Link href="/privacy" target="_blank">Read the privacy notice</Link>.</span></label>
      </fieldset>

      {error ? <p className="book-error" role="alert">{error.text}</p> : null}
      <button className="page-btn" disabled={sending} type="submit">{sending ? "Sending…" : "Send booking request"}</button>
    </form>
  );
}
