import Link from "next/link";
import TherapistPhoto from "../components/TherapistPhoto";
import { feeWithLocal, type LocalPricing } from "../local-price";
import type { TherapistProfile } from "../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas } from "../therapist-format";
import type { Country } from "./types";

/**
 * Names, focus areas, languages and fees. Job titles are left out on purpose: several, such as
 * "clinical psychologist" or "psychotherapist", are limited in these countries to people registered there.
 */
export function AbroadTherapists({ heading, therapists, local, money }: { heading: string; therapists: TherapistProfile[]; local: LocalPricing | null; money: string }) {
  if (!therapists.length) return null;
  return (
    <section>
      <h2>{heading}</h2>
      <div className="topic-therapists">
        {therapists.map((item) => (
          <Link href={`/therapists/${item.slug}`} key={item.id}>
            <TherapistPhoto name={item.full_name} size={64} src={item.profile_image_url} />
            <div>
              <h3>{item.full_name}</h3>
              {item.qualifications && <p>{item.qualifications}</p>}
              <p>{focusAreas(item.specialization, 3).join(", ")}</p>
              <small>{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", "), Number(item.session_fee) > 0 ? feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local) : ""].filter(Boolean).join(" · ")}</small>
            </div>
          </Link>
        ))}
      </div>
      {local ? <p className="page-small">Amounts in {money} are approximate and change with the exchange rate.</p> : null}
    </section>
  );
}

export function GoodToKnow({ country }: { country: Country }) {
  return (
    <section className="is-text">
      <h2>Before you book from {country.name}</h2>
      <div className="topic-question"><h3>We are online only</h3><p>MindEase has no office in {country.name}. Every session with a client there is by video.</p></div>
      {country.goodToKnow.map((item) => <div className="topic-question" key={item.title}><h3>{item.title}</h3><p>{item.text}</p></div>)}
    </section>
  );
}

export function UrgentHelp({ country }: { country: Country }) {
  return <p className="page-alert"><strong>Need help now?</strong> MindEase is not an emergency service. {country.urgentHelp}</p>;
}
