"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { countryFlag, countryName } from "../countries";
import { feeWithLocal, RATES_SOURCE, type LocalPricing } from "../local-price";
import type { TherapistProfile } from "../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas, initials, registrationLabel } from "../therapist-format";

function feeLabel(t: TherapistProfile, local?: LocalPricing | null) {
  return Number(t.session_fee) > 0 ? feeWithLocal(Number(t.session_fee), t.currency ?? "PKR", local) : "Fee on request";
}

function StarRating({ rating, count }: { rating?: number | null; count?: number | null }) {
  // A rating is only shown when approved client reviews stand behind it.
  if (!rating || !count) return null;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <div className="dir-stars" aria-label={`Rating: ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= full ? "star-full" : half && i === full + 1 ? "star-half" : "star-empty"}>
          ★
        </span>
      ))}
      <span className="dir-star-count">({count})</span>
    </div>
  );
}

function ProfileImage({ therapist }: { therapist: TherapistProfile }) {
  const size = 100;
  return therapist.profile_image_url ? (
    <Image
      className="dir-photo"
      src={therapist.profile_image_url}
      alt={`Portrait of ${therapist.full_name}`}
      width={size}
      height={size}
      unoptimized
    />
  ) : (
    <div className="dir-avatar" aria-hidden="true">
      {initials(therapist.full_name)}
    </div>
  );
}

export default function TherapistDirectory({
  therapists,
  whatsappNumber,
  local = null,
}: {
  therapists: TherapistProfile[];
  whatsappNumber: string;
  /** The visitor's currency and rates, to show a rough local amount next to each fee. */
  local?: LocalPricing | null;
}) {
  const [query, setQuery]       = useState("");
  const [language, setLanguage] = useState("all");
  const [focus, setFocus]       = useState("all");

  const languageOptions = useMemo(
    () => Array.from(new Set(therapists.flatMap((t) => cleanLanguages(t.languages)))).sort(),
    [therapists],
  );
  const focusOptions = useMemo(
    () => Array.from(new Set(therapists.flatMap((t) => focusAreas(t.specialization)))).sort(),
    [therapists],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return therapists.filter((t) => {
      const langs = cleanLanguages(t.languages);
      const specs = focusAreas(t.specialization);
      const blob = [t.full_name, t.title, t.qualifications, t.bio, t.specialization, ...langs]
        .filter(Boolean).join(" ").toLowerCase();
      return (
        (!q || blob.includes(q)) &&
        (language === "all" || langs.includes(language)) &&
        (focus === "all" || specs.includes(focus))
      );
    });
  }, [focus, language, query, therapists]);

  const number = whatsappNumber.replace(/\D/g, "");
  const helpHref = /^\d{8,15}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent("Hello MindEase, I need help choosing a therapist.")}`
    : "/book";

  const hasFilters = query || language !== "all" || focus !== "all";

  return (
    <section className="dir-workspace" id="browse" aria-labelledby="dir-title">

      {/* ── Filter bar ─────────────────────────────────────────── */}
      <div className="dir-filter-bar">
        <div className="dir-filter-inner">
          <div className="dir-filter-search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, concern…"
              aria-label="Search therapists"
            />
          </div>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Filter by language">
            <option value="all">All Languages</option>
            {languageOptions.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={focus} onChange={(e) => setFocus(e.target.value)} aria-label="Filter by specialization">
            <option value="all">All Specializations</option>
            {focusOptions.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          {hasFilters && (
            <button className="dir-clear-btn" type="button" onClick={() => { setQuery(""); setLanguage("all"); setFocus("all"); }}>
              Clear
            </button>
          )}
        </div>
        <p className="dir-result-count" aria-live="polite">
          Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? "therapist" : "therapists"}
        </p>
        {local && therapists.some((t) => t.session_fee && (t.currency ?? "PKR") !== local.currency) ? (
          <p className="fee-local-note">
            Amounts marked ≈ are a guide in {local.currency} at today&rsquo;s rate. You pay the fee shown by JazzCash; your bank sets the final rate. Rates by{" "}
            <a href={RATES_SOURCE.url} rel="noopener noreferrer" target="_blank">{RATES_SOURCE.name}</a>.
          </p>
        ) : null}
      </div>

      {/* ── Cards grid ─────────────────────────────────────────── */}
      {filtered.length ? (
        <div className="dir-grid">
          {filtered.map((t) => {
            const specs = focusAreas(t.specialization);
            const langs = cleanLanguages(t.languages);
            const isUnavailable = t.availability_status?.toLowerCase() === "unavailable";
            return (
              <article
                className="dir-card"
                key={t.id}
                data-animate="fade-up"
                data-tilt
              >
                {/* Photo */}
                <div className="dir-card-photo-wrap">
                  <ProfileImage therapist={t} />
                  <span className="dir-availability">
                    <i aria-hidden="true" />
                    {t.availability_status || "Ask availability"}
                  </span>
                </div>

                {/* Name + title */}
                <div className="dir-card-info">
                  <h2 className="dir-card-name"><Link href={`/therapists/${t.slug}`}>{t.full_name}</Link></h2>
                  <p className="dir-card-title">{t.title}</p>
                  {t.qualifications && <p className="dir-card-quals">{t.qualifications}</p>}
                  {registrationLabel(t) && <p className="dir-card-registration">{t.registration_checked_at ? "✓ " : ""}{registrationLabel(t)}</p>}
                  <StarRating rating={t.rating} count={t.review_count} />
                </div>

                {/* Spec tags */}
                {specs.length > 0 && (
                  <div className="dir-card-tags" aria-label="Specializations">
                    {specs.slice(0, 3).map((s) => <span key={s}>{s}</span>)}
                  </div>
                )}

                {/* Meta row */}
                <div className="dir-card-meta">
                  {t.country_code ? <span className="dir-country" role="img" aria-label={countryName(t.country_code)} title={countryName(t.country_code)}>{countryFlag(t.country_code)}</span> : null}
                  {experienceLabel(t.years_experience) && (
                    <span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      {experienceLabel(t.years_experience)}
                    </span>
                  )}
                  {langs.length > 0 && (
                    <span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 8l6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
                      {langs.slice(0, 2).join(", ")}
                    </span>
                  )}
                  {Number(t.session_fee) > 0 && (
                    <span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                      {feeLabel(t, local)}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="dir-card-actions">
                  <Link className="dir-profile-btn" href={`/therapists/${t.slug}`}>View profile</Link>
                  {isUnavailable ? (
                    <span className="dir-book-btn unavailable" aria-label={`${t.full_name} is not accepting new appointments`}>Currently unavailable</span>
                  ) : (
                    <Link className="dir-book-btn" href={`/book?therapist=${encodeURIComponent(t.slug)}`}>Book</Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dir-empty">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <strong>No therapists found</strong>
          <p>Try adjusting your filters or ask our coordinator for help.</p>
          <a href={helpHref} className="dir-book-btn">Get help choosing</a>
        </div>
      )}

    </section>
  );
}
