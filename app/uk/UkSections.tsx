import Link from "next/link";
import TherapistPhoto from "../components/TherapistPhoto";
import { feeWithLocal, type LocalPricing } from "../local-price";
import type { TherapistProfile } from "../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas } from "../therapist-format";

/**
 * Names, focus areas, languages and fees. Job titles are left out on purpose: several, such as
 * "clinical psychologist", may only be used in the UK by people registered with the HCPC.
 */
export function UkTherapists({ heading, therapists, local }: { heading: string; therapists: TherapistProfile[]; local: LocalPricing | null }) {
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
              <p>{focusAreas(item.specialization, 3).join(", ")}</p>
              <small>{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", "), Number(item.session_fee) > 0 ? feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local) : ""].filter(Boolean).join(" · ")}</small>
            </div>
          </Link>
        ))}
      </div>
      {local ? <p className="page-small">Amounts in pounds are approximate and change with the exchange rate.</p> : null}
    </section>
  );
}

/** What someone in the UK should know before they choose MindEase. */
export function UkGoodToKnow() {
  return (
    <section className="is-text">
      <h2>Before you book from the UK</h2>
      <div className="topic-question"><h3>We are online only</h3><p>MindEase has no office in the UK. Every session with a UK client is by video.</p></div>
      <div className="topic-question"><h3>Our therapists may not be registered in the UK</h3><p>Unless a profile names a UK register, assume the therapist is not registered there. You can search the <a href="https://www.hcpc-uk.org/check-the-register/">HCPC register</a> yourself, and you can ask us about a therapist&rsquo;s training before you book.</p></div>
      <div className="topic-question"><h3>Some things need a UK service</h3><p>For medicine, a sick note, or a report for a court, employer or visa, speak to your GP or a UK-registered professional.</p></div>
    </section>
  );
}

export function UkUrgentHelp() {
  return (
    <p className="page-alert">
      <strong>Need help now?</strong> MindEase is not an emergency service. If a life is at risk, call 999 or go to A&amp;E. For urgent mental health help, call NHS 111 and choose the mental health option. You can call Samaritans free on 116 123 at any time.
    </p>
  );
}
