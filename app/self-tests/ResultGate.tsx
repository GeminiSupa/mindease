"use client";

import { track } from "@vercel/analytics";
import Link from "next/link";
import { useState } from "react";

/** Asks for one way to reach the person before their result shows. Answers and the check's name are not sent. */
export default function ResultGate({ onUnlock }: { onUnlock: () => void }) {
  const [method, setMethod] = useState<"whatsapp" | "email">("whatsapp");
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isEmail = method === "email";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contactMethod: method, contactValue: contact, name, consentAccepted: consent, source: "self_test_result",
          // Not the check's own address: that would show which concern the person looked at.
          pageUrl: `${window.location.origin}/self-tests`, landingPage: "/self-tests", referrer: document.referrer,
          utmSource: params.get("utm_source") ?? "", utmMedium: params.get("utm_medium") ?? "", utmCampaign: params.get("utm_campaign") ?? "",
          utmContent: params.get("utm_content") ?? "", utmTerm: params.get("utm_term") ?? "",
          browserLanguage: navigator.language, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          deviceType: window.matchMedia("(max-width: 620px)").matches ? "mobile" : window.matchMedia("(max-width: 1024px)").matches ? "tablet" : "desktop",
        }),
      });
      if (response.status === 400) {
        const body = await response.json().catch(() => ({}));
        setError(body?.error ?? "Please check your details and try again.");
        return;
      }
      if (response.ok) track("Contact details left", { place: "self-check" });
      // If saving failed on our side, the person still gets the result they were promised.
      onUnlock();
    } catch {
      onUnlock();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="result-gate" onSubmit={submit}>
      <strong>Your result is ready</strong>
      <p>Where can we reach you? A MindEase coordinator may contact you about finding a therapist.</p>
      <div className="result-gate-methods" role="group" aria-label="Contact method">
        <button aria-pressed={!isEmail} onClick={() => { setMethod("whatsapp"); setContact(""); setError(""); }} type="button">WhatsApp</button>
        <button aria-pressed={isEmail} onClick={() => { setMethod("email"); setContact(""); setError(""); }} type="button">Email</button>
      </div>
      <label>
        {isEmail ? "Email address" : "WhatsApp number"}
        <input
          autoComplete={isEmail ? "email" : "tel"} inputMode={isEmail ? "email" : "tel"} key={method} maxLength={254}
          onChange={(event) => setContact(event.target.value)} placeholder={isEmail ? "you@example.com" : "0300 1234567"}
          required type={isEmail ? "email" : "tel"} value={contact}
        />
      </label>
      <label>
        Name (optional)
        <input autoComplete="name" maxLength={120} onChange={(event) => setName(event.target.value)} value={name} />
      </label>
      <label className="result-gate-consent">
        <input checked={consent} onChange={(event) => setConsent(event.target.checked)} required type="checkbox" />
        <span>MindEase may store these details, my approximate location and how I found the site, and contact me about therapy. My answers and result are not sent, and my choice of self-check is not saved with my details. <Link href="/privacy" target="_blank">Privacy</Link></span>
      </label>
      {error ? <p className="result-gate-error" role="alert">{error}</p> : null}
      <button className="primary-btn" disabled={saving} type="submit">{saving ? "Saving..." : "Show my result"}</button>
    </form>
  );
}
