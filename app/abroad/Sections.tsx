import type { ReactNode } from "react";
import Link from "next/link";
import TherapistPhoto from "../components/TherapistPhoto";
import { feeWithLocal, type LocalPricing } from "../local-price";
import { zonedTimeToUtc } from "../session-utils";
import type { TherapistProfile } from "../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas } from "../therapist-format";
import type { Concern, Country, Guide, LanguageNote } from "./types";

/** "From PKR 2,500 (≈ GBP 7)": the lowest fee among these therapists, or "" when none is set. */
export function lowestFee(therapists: TherapistProfile[], local: LocalPricing | null) {
  const fees = therapists.filter((item) => (item.currency ?? "PKR") === "PKR").map((item) => Number(item.session_fee)).filter((fee) => fee > 0);
  return fees.length ? `From ${feeWithLocal(Math.min(...fees), "PKR", local)}` : "";
}

/** The top of a country, city or language page: what it is on the left, the key facts on the right. */
export function GuideHero({ kicker, heading, intro, facts, therapists }: { kicker: string; heading: string; intro: string; facts: Array<[string, string]>; therapists: TherapistProfile[] }) {
  const faces = therapists.filter((item) => item.profile_image_url).slice(0, 4);
  return (
    <header className="guide-hero">
      <div>
        <p className="page-kicker">{kicker}</p>
        <h1>{heading}</h1>
        <p className="guide-lead">{intro}</p>
        <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link className="page-btn is-quiet" href="/therapists">See all therapists</Link></div>
        <ul className="guide-ticks"><li>Private video sessions</li><li>You agree the fee before paying</li><li>Help choosing is free</li></ul>
      </div>
      <div className="guide-card">
        {faces.length > 1 ? <div className="guide-faces">{faces.map((item) => <TherapistPhoto key={item.id} name={item.full_name} size={56} src={item.profile_image_url} />)}</div> : null}
        <dl>{facts.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
    </header>
  );
}

export function Steps({ heading, money, times }: { heading: string; money?: string; times?: string }) {
  return (
    <section>
      <h2>{heading}</h2>
      <ol className="guide-steps">
        <li><h3>Choose a therapist</h3><p>Compare training, languages and focus areas, or tell our coordinator what you need and get a suggestion.</p></li>
        <li><h3>Agree the time and fee</h3><p>{times ? `The booking page shows your own local time. ${times}` : "Ask for a time that suits you. The coordinator confirms it with the therapist."} {money ? `Fees come with a rough amount in ${money}.` : "You know the fee before you pay."}</p></li>
        <li><h3>Meet by video</h3><p>You get a private link. Join from your phone or laptop, anywhere you can talk freely.</p></li>
      </ol>
    </section>
  );
}

/** What time it is in Pakistan at a few useful hours. Shows two columns where the clocks change. */
export function SessionTimes({ country }: { country: Pick<Country, "name" | "guide"> }) {
  const clock = (day: string, hour: string) => new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }).format(zonedTimeToUtc(`${day}T${hour}`, country.guide.timezone) ?? 0);
  const rows = [["Morning", "10:00", "10:00 am"], ["Early afternoon", "14:00", "2:00 pm"], ["After work", "19:00", "7:00 pm"], ["Late evening", "21:00", "9:00 pm"]].map(([label, hour, shown]) => ({ label, shown, winter: clock("2026-01-15", hour), summer: clock("2026-07-15", hour) }));
  const changes = rows.some((row) => row.winter !== row.summer);
  return (
    <section>
      <h2>Good times for a session</h2>
      <p>{country.guide.timesNote}</p>
      <table className="guide-times">
        <thead><tr><th scope="col">In {country.name}</th>{changes ? <><th scope="col">Pakistan, winter</th><th scope="col">Pakistan, summer</th></> : <th scope="col">In Pakistan</th>}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.label}><th scope="row">{row.shown} <small>{row.label}</small></th><td>{row.winter}</td>{changes ? <td>{row.summer}</td> : null}</tr>)}</tbody>
      </table>
    </section>
  );
}

export function LocalHelp({ heading, items }: { heading: string; items: Guide["help"] }) {
  return (
    <section>
      <h2>{heading}</h2>
      <p>These services are separate from MindEase. Numbers and hours can change, so check before you rely on them.</p>
      <div className="abroad-facts">{items.map((item) => <div key={item.name}><h3>{item.url ? <a href={item.url}>{item.name}</a> : item.name}</h3><p>{item.text}</p></div>)}</div>
    </section>
  );
}

export function Concerns({ heading, items }: { heading: string; items: Concern[] }) {
  return (
    <section>
      <h2>{heading}</h2>
      <div className="topic-grid">
        {items.map((item) => <Link href={item.href} key={item.title}><h3>{item.title}</h3><p>{item.text}</p><span>{item.link}</span></Link>)}
      </div>
    </section>
  );
}

/**
 * Names, focus areas, languages and fees. Job titles are left out on purpose: several, such as
 * "clinical psychologist" or "psychotherapist", are limited in these countries to people registered there.
 */
export function AbroadTherapists({ heading, therapists, local, money }: { heading: string; therapists: TherapistProfile[]; local: LocalPricing | null; money: string }) {
  if (!therapists.length) return null;
  return (
    <section>
      <div className="guide-head"><h2>{heading}</h2><Link href="/therapists">See all therapists</Link></div>
      <div className="guide-therapists">
        {therapists.map((item) => (
          <Link href={`/therapists/${item.slug}`} key={item.id}>
            <div className="guide-person">
              <TherapistPhoto name={item.full_name} size={64} src={item.profile_image_url} />
              <div><h3>{item.full_name}</h3>{item.qualifications && <p>{item.qualifications}</p>}</div>
            </div>
            {item.specialization ? <p className="guide-focus">{focusAreas(item.specialization, 3).join(", ")}</p> : null}
            <p className="guide-meta">{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", ")].filter(Boolean).join(" · ")}</p>
            <div className="guide-fee"><strong>{Number(item.session_fee) > 0 ? feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local) : "Ask for the fee"}</strong><span>View profile</span></div>
          </Link>
        ))}
      </div>
      {local && local.currency !== "PKR" ? <p className="page-small">Amounts in {money} are approximate and change with the exchange rate.</p> : null}
    </section>
  );
}

/** A short note in the languages people there read, for relatives and local services as well as clients. */
export function LanguageNotes({ notes }: { notes: LanguageNote[] }) {
  return (
    <section className="guide-notes">
      {notes.map((note) => <div dir={note.lang === "ur" ? "rtl" : undefined} key={note.lang} lang={note.lang}><h2>{note.heading}</h2><p>{note.text}</p></div>)}
    </section>
  );
}

export function GoodToKnow({ country }: { country: Country }) {
  return (
    <section>
      <h2>Before you book from {country.name}</h2>
      <div className="abroad-facts">
        <div><h3>We are online only</h3><p>MindEase has no office in {country.name}. Every session with a client there is by video.</p></div>
        {country.goodToKnow.map((item) => <div key={item.title}><h3>{item.title}</h3><p>{item.text}</p></div>)}
      </div>
    </section>
  );
}

export function Questions({ items }: { items: Array<[string, string]> }) {
  return (
    <section className="guide-questions">
      <h2>Common questions</h2>
      <div>{items.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>
  );
}

export function BookBand({ children }: { children?: ReactNode }) {
  return (
    <div className="guide-band">
      <div><h2>Not sure who to choose?</h2><p>{children ?? "Tell us what is going on in a sentence or two, with your language and budget. A coordinator will suggest a therapist for free."}</p></div>
      <Link className="page-btn" href="/book">Book a session</Link>
    </div>
  );
}

export function UrgentHelp({ country }: { country: Pick<Country, "urgentHelp"> }) {
  return <p className="page-alert"><strong>Need help now?</strong> MindEase is not an emergency service. {country.urgentHelp}</p>;
}
