"use client";

import { track } from "@vercel/analytics";
import { useCallback, useEffect, useRef, useState } from "react";

type HomeLeadPopupProps = {
  whatsappHref: string;
  hasWhatsApp: boolean;
};

const CONCERNS = [
  ["😟", "Anxiety or overthinking"],
  ["🌧️", "Low mood / depression"],
  ["💞", "Relationship or marriage"],
  ["🔥", "Stress or burnout"],
  ["👨‍👩‍👧", "Child, teen or family"],
  ["🤔", "Not sure yet"],
] as const;

const DISMISS_KEY = "mindease_lead_popup_dismissed_at";
const SESSION_KEY = "mindease_lead_popup_seen";
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
const TIMED_TRIGGER_MS = 25_000;
const SCROLL_TRIGGER = 0.55;

/** Pakistani local numbers (03XX…) are converted to +92 so the API accepts them. */
function normalisePakistaniNumber(value: string) {
  const digits = value.replace(/[\s().-]/g, "");
  if (/^03\d{9}$/.test(digits)) return `+92${digits.slice(1)}`;
  if (/^92\d{10}$/.test(digits)) return `+${digits}`;
  return digits;
}

function recentlyDismissed() {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY) ?? 0);
    return at > 0 && Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
}

function isTypingInPage() {
  const el = document.activeElement;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");
}

export default function HomeLeadPopup({ whatsappHref, hasWhatsApp }: HomeLeadPopupProps) {
  const [open, setOpen] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [showTab, setShowTab] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [concern, setConcern] = useState("");
  const [method, setMethod] = useState<"whatsapp" | "email">("whatsapp");
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggeredRef = useRef(false);

  const show = useCallback(() => {
    if (triggeredRef.current) return;
    if (isTypingInPage()) return; // never interrupt someone filling in the inquiry form
    triggeredRef.current = true;
    try { window.sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* storage blocked */ }
    setOpen(true);
  }, []);

  // Decide whether this visitor should see the popup at all.
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/leads", { cache: "no-store" })
      .then((response) => response.json())
      .catch(() => ({ captured: false }))
      .then((body: { captured?: boolean }) => {
        if (cancelled || body?.captured) return;
        let seenThisSession = false;
        try { seenThisSession = window.sessionStorage.getItem(SESSION_KEY) === "1"; } catch { /* ignore */ }
        if (recentlyDismissed() || seenThisSession) {
          setShowTab(true);
          return;
        }
        setEligible(true);
      });
    return () => { cancelled = true; };
  }, []);

  // At the top of the page the tab would cover the main booking buttons.
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Triggers: exit intent (desktop), scroll depth, or time on page — whichever comes first.
  useEffect(() => {
    if (!eligible) return;
    const timer = window.setTimeout(show, TIMED_TRIGGER_MS);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= SCROLL_TRIGGER) show();
    };
    const onLeave = (event: MouseEvent) => {
      if (event.clientY <= 0 && !event.relatedTarget) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onLeave);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
    };
  }, [eligible, show]);

  const close = useCallback(() => {
    setOpen(false);
    setEligible(false);
    if (step !== 3) {
      try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
      setShowTab(true);
    }
  }, [step]);

  // Lock background scroll while open and return focus to where it was afterwards.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  // Move focus to the first useful control on each step.
  useEffect(() => {
    if (!open) return;
    const focusFirst = window.setTimeout(() => {
      dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }, 30);
    return () => window.clearTimeout(focusFirst);
  }, [open, step, method]);

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const items = dialogRef.current.querySelectorAll<HTMLElement>("button, input, a[href]");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const reopen = () => {
    triggeredRef.current = true;
    setShowTab(false);
    setStep(concern ? 2 : 1);
    setOpen(true);
  };

  const pickConcern = (value: string) => {
    setConcern(value);
    setError("");
    setStep(2);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const value = method === "whatsapp" ? normalisePakistaniNumber(contact) : contact.trim();
    if (method === "whatsapp" && !/^\+?[1-9]\d{9,14}$/.test(value)) {
      setError("Enter your WhatsApp number, e.g. 0300 1234567 or +44 7700 900123.");
      return;
    }
    if (!consent) {
      setError("Please tick the box so our coordinator can contact you.");
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactMethod: method,
          contactValue: value,
          name,
          city,
          interest: concern,
          consentAccepted: consent,
          source: "home_popup",
          pageUrl: window.location.href,
          landingPage: `${window.location.pathname}${window.location.search}`,
          referrer: document.referrer,
          utmSource: params.get("utm_source") ?? "",
          utmMedium: params.get("utm_medium") ?? "",
          utmCampaign: params.get("utm_campaign") ?? "",
          utmContent: params.get("utm_content") ?? "",
          utmTerm: params.get("utm_term") ?? "",
          browserLanguage: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          deviceType: window.matchMedia("(max-width: 620px)").matches ? "mobile" : window.matchMedia("(max-width: 1024px)").matches ? "tablet" : "desktop",
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(body?.error ?? "We couldn't save your details. Please try again.");
        return;
      }
      track("Contact details left", { place: "homepage" });
      setStep(3);
      setShowTab(false);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const whatsappWithContext = hasWhatsApp
    ? `${whatsappHref.split("?")[0]}?text=${encodeURIComponent(
        `Hello MindEase, I just requested a therapist match${concern ? ` for: ${concern}` : ""}.`,
      )}`
    : whatsappHref;

  return (
    <>
      {showTab && pastHero && !open ? (
        <button className="lead-pop-tab" type="button" onClick={reopen}>
          <span aria-hidden="true">✨</span> Get matched free
        </button>
      ) : null}

      {open ? (
        <div
          className="lead-pop-backdrop"
          onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
        >
          <div
            ref={dialogRef}
            className="lead-pop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-pop-title"
          >
            <button className="lead-pop-close" type="button" aria-label="Close" onClick={close}>×</button>

            <aside className="lead-pop-aside">
              <span className="lead-pop-badge">Free &amp; private</span>
              <h2 id="lead-pop-title">
                Not sure who to talk to? <em>We&rsquo;ll match you.</em>
              </h2>
              <ul>
                <li>A care coordinator shortlists therapists for your concern, language and budget</li>
                <li>Compare fees and open slots before you commit to anything</li>
                <li>Sessions online from anywhere, in Urdu or English</li>
              </ul>
              <p className="lead-pop-note">
                No payment is needed to get matched. MindEase is not an emergency service.
              </p>
            </aside>

            <div className="lead-pop-main">
              {step !== 3 ? (
                <div className="lead-pop-steps" aria-label={`Step ${step} of 2`}>
                  <i className="is-on" />
                  <i className={step === 2 ? "is-on" : ""} />
                </div>
              ) : null}

              {step === 1 ? (
                <>
                  <h3>What would you like help with?</h3>
                  <p>Pick the closest one — you can explain more later.</p>
                  <div className="lead-pop-chips">
                    {CONCERNS.map(([icon, label], index) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={concern === label}
                        data-autofocus={index === 0 ? "" : undefined}
                        onClick={() => pickConcern(label)}
                      >
                        <b aria-hidden="true">{icon}</b>
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="lead-pop-actions">
                    <span />
                    <button className="lead-pop-skip" type="button" onClick={close}>Maybe later</button>
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <h3>Where should we send your matches?</h3>
                  <p>
                    {concern ? <>For <strong>{concern.toLowerCase()}</strong>. </> : null}
                    A coordinator will reach out personally — no spam, ever.
                  </p>
                  <div className="lead-pop-toggle" role="group" aria-label="Contact method">
                    <button type="button" aria-pressed={method === "whatsapp"} onClick={() => { setMethod("whatsapp"); setContact(""); }}>
                      WhatsApp
                    </button>
                    <button type="button" aria-pressed={method === "email"} onClick={() => { setMethod("email"); setContact(""); }}>
                      Email
                    </button>
                  </div>
                  <form className="lead-pop-form" onSubmit={submit} noValidate={method === "whatsapp"}>
                    <label>
                      {method === "whatsapp" ? "WhatsApp number" : "Email address"}
                      <input
                        data-autofocus=""
                        type={method === "whatsapp" ? "tel" : "email"}
                        inputMode={method === "whatsapp" ? "tel" : "email"}
                        autoComplete={method === "whatsapp" ? "tel" : "email"}
                        placeholder={method === "whatsapp" ? "0300 1234567" : "you@example.com"}
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        required
                      />
                    </label>
                    <div className="lead-pop-row">
                      <label>
                        <span>First name <small>(optional)</small></span>
                        <input type="text" autoComplete="given-name" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} />
                      </label>
                      <label>
                        <span>City <small>(optional)</small></span>
                        <input type="text" autoComplete="address-level2" placeholder="e.g. Lahore" value={city} onChange={(event) => setCity(event.target.value)} />
                      </label>
                    </div>
                    <label className="lead-pop-consent">
                      <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                      <span>
                        MindEase may store these details and contact me about therapist matching. See the{" "}
                        <a href="/privacy" target="_blank" rel="noopener">privacy notice</a>.
                      </span>
                    </label>
                    {error ? <p className="lead-pop-error" role="alert">{error}</p> : null}
                    <button className="lead-pop-submit" type="submit" disabled={loading}>
                      {loading ? "Sending…" : "Get my free match →"}
                    </button>
                    <div className="lead-pop-actions">
                      <button className="lead-pop-back" type="button" onClick={() => setStep(1)}>← Back</button>
                      <button className="lead-pop-skip" type="button" onClick={close}>Maybe later</button>
                    </div>
                  </form>
                </>
              ) : null}

              {step === 3 ? (
                <div className="lead-pop-success" role="status">
                  <span className="lead-pop-success-icon" aria-hidden="true">✓</span>
                  <h3>You&rsquo;re on the list{name ? `, ${name.trim().split(" ")[0]}` : ""}!</h3>
                  <p>
                    A MindEase coordinator will contact you on {method === "whatsapp" ? "WhatsApp" : "email"} with
                    therapist options. Want to start sooner?
                  </p>
                  {hasWhatsApp ? (
                    <a className="lead-pop-wa" data-autofocus="" href={whatsappWithContext} target="_blank" rel="noopener noreferrer">
                      Chat on WhatsApp now
                    </a>
                  ) : null}
                  <button className="lead-pop-skip" data-autofocus={hasWhatsApp ? undefined : ""} type="button" onClick={close}>Continue browsing</button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
