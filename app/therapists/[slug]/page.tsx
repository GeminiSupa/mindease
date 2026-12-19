import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import ClientReviews from "../../components/ClientReviews";
import { JsonLd, SiteFooter, SiteHeader } from "../../components/SiteChrome";
import TherapistPhoto from "../../components/TherapistPhoto";
import { countryName } from "../../countries";
import { getLocalPricing } from "../../local-currency";
import { feeWithLocal } from "../../local-price";
import { SITE_URL } from "../../seo";
import { acceptsClients, getApprovedReviews, getOpenSlots, getTherapistBySlug } from "../../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas, registrationLabel, slotLabel } from "../../therapist-format";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ country?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const therapist = await getTherapistBySlug((await params).slug);
  if (!therapist) return { title: "Therapist not found", robots: { index: false } };
  const focus = focusAreas(therapist.specialization, 3).join(", ");
  const languages = cleanLanguages(therapist.languages).join(" and ");
  const description = [
    `Book an online session with ${therapist.full_name}, ${therapist.title}.`,
    focus ? `Focus: ${focus}.` : "", languages ? `Sessions in ${languages}.` : "",
  ].filter(Boolean).join(" ").slice(0, 300);
  const url = `/therapists/${therapist.slug}`;
  return {
    title: `${therapist.full_name}, ${therapist.title}`.slice(0, 90),
    description,
    alternates: { canonical: url },
    openGraph: { title: `${therapist.full_name} | MindEase`, description, url, type: "profile", images: [{ url: therapist.profile_image_url || "/therapists-og.png", alt: therapist.full_name }] },
  };
}

export default async function TherapistPage({ params, searchParams }: Props) {
  const [{ slug }, { country }] = await Promise.all([params, searchParams]);
  const therapist = await getTherapistBySlug(slug);
  if (!therapist) notFound();

  const [allSlots, allReviews, local] = await Promise.all([getOpenSlots(), getApprovedReviews(), headers().then((list) => getLocalPricing(list, country))]);
  const open = acceptsClients(therapist);
  const slots = open ? allSlots.filter((slot) => slot.therapist_id === therapist.id).slice(0, 4) : [];
  const reviews = allReviews.filter((review) => review.therapist_id === therapist.id);
  const focus = focusAreas(therapist.specialization, 12);
  const languages = cleanLanguages(therapist.languages);
  const methods = (therapist.therapy_methods ?? []).filter(Boolean);
  const registration = registrationLabel(therapist);
  const experience = experienceLabel(therapist.years_experience);
  const fee = Number(therapist.session_fee) > 0 ? feeWithLocal(Number(therapist.session_fee), therapist.currency ?? "PKR", local) : "Ask us";
  const facts = [
    ["Qualifications", therapist.qualifications?.trim()],
    ["Professional registration", registration],
    ["Experience", experience],
    ["Languages", languages.join(", ")],
    ["Methods", methods.join(", ")],
    ["Country of origin", therapist.country_code ? countryName(therapist.country_code) : ""],
    ["Session fee", fee],
    ["Availability", therapist.availability_status?.trim()],
  ].filter(([, text]) => text) as Array<[string, string]>;
  const url = `${SITE_URL}/therapists/${therapist.slug}`;
  const hasText = Boolean(therapist.bio?.trim() || focus.length || slots.length);

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Person", "@id": `${url}#person`, name: therapist.full_name, jobTitle: therapist.title, url,
            ...(therapist.bio?.trim() ? { description: therapist.bio.trim() } : {}),
            ...(therapist.profile_image_url ? { image: new URL(therapist.profile_image_url, SITE_URL).toString() } : {}),
            ...(languages.length ? { knowsLanguage: languages } : {}),
            ...(focus.length ? { knowsAbout: focus } : {}),
            ...(therapist.qualifications?.trim() ? { hasCredential: { "@type": "EducationalOccupationalCredential", name: therapist.qualifications.trim() } } : {}),
            affiliation: { "@id": `${SITE_URL}/#organization` },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Therapists", item: `${SITE_URL}/therapists` },
              { "@type": "ListItem", position: 2, name: therapist.full_name, item: url },
            ],
          },
        ],
      }} />
      <SiteHeader />
      <main className="site-main" id="main-content">
        <nav aria-label="Breadcrumb" className="crumbs"><Link href="/therapists">Therapists</Link><span aria-hidden="true">/</span><span>{therapist.full_name}</span></nav>
        <header className="tp-head">
          <TherapistPhoto name={therapist.full_name} size={132} src={therapist.profile_image_url} />
          <div>
            <h1>{therapist.full_name}</h1>
            <p>{therapist.title}</p>
            {registration && therapist.registration_checked_at ? <span className="tp-checked">✓ Registration checked by MindEase</span> : null}
            <div className="page-actions">
              {open ? <Link className="page-btn" href={`/book?therapist=${encodeURIComponent(therapist.slug)}`}>Book a session</Link> : <><span className="tp-closed">Not taking new clients</span><Link className="page-btn is-quiet" href="/therapists">See other therapists</Link></>}
            </div>
          </div>
        </header>
        <div className={hasText ? "tp-layout" : "tp-layout is-single"}>
          {hasText ? <div>
            {therapist.bio?.trim() ? <section><h2>About</h2><p className="tp-bio">{therapist.bio.trim()}</p></section> : null}
            {focus.length ? <section><h2>Helps with</h2><ul className="tp-tags">{focus.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
            {slots.length ? <section><h2>Next open times <small>(Pakistan time)</small></h2><ul className="tp-slots">{slots.map((slot) => <li key={slot.id}>{slotLabel(slot.starts_at).replace(" (Pakistan time)", "")}</li>)}</ul></section> : null}
          </div> : null}
          <section className="tp-facts" aria-label="Credentials and session details">
            <h2>Credentials and details</h2>
            <dl>{facts.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
          </section>
        </div>
        {reviews.length ? <section><h2>Client reviews</h2><ClientReviews reviews={reviews} /></section> : null}
      </main>
      <SiteFooter />
    </div>
  );
}
