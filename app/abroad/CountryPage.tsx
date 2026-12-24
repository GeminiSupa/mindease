import type { Metadata } from "next";
import Link from "next/link";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { pricingIn } from "../local-currency";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { countries } from "./countries";
import { AbroadTherapists, BookBand, Concerns, GoodToKnow, GuideHero, LanguageNotes, lowestFee, Questions, Steps, UrgentHelp } from "./Sections";
import type { Country } from "./types";

export function countryMetadata(country: Country): Metadata {
  const { title, description, keywords } = country;
  const url = `/${country.slug}`;
  return {
    title, description, keywords, alternates: { canonical: url },
    openGraph: { title: `${title} | MindEase`, description, url, locale: "en_GB", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export async function CountryPage({ country }: { country: Country }) {
  const [all, local] = await Promise.all([getApprovedTherapists(), pricingIn(country.currency)]);
  const therapists = all.filter((item) => acceptsClients(item) && cleanLanguages(item.languages).includes("Urdu"));
  return (
    <div className="site-page">
      <JsonLd data={{ "@context": "https://schema.org", ...faqData(country.questions) }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <GuideHero
          facts={[["Languages", "Urdu, English and others"], ["Fees", lowestFee(therapists, local)], ["Time difference", country.timeShort], ["Where", `Online, anywhere in ${country.name}`]]}
          heading={country.heading} intro={country.intro} kicker={`Living in ${country.name}`} therapists={therapists}
        />
        <Concerns heading="What you might want to talk about" items={country.concerns} />
        <AbroadTherapists heading="Therapists who speak Urdu" local={local} money={country.money} therapists={therapists.slice(0, 6)} />
        <Steps heading={`How it works from ${country.name}`} money={country.money} times={country.times} />
        {country.cities.length ? (
          <section>
            <h2>Find your city</h2>
            <div className="topic-grid">
              {country.cities.map((city) => <Link href={`/${country.slug}/${city.slug}`} key={city.slug}><h3>{city.name}</h3><p>{city.themeHeading}</p><span>Counselling in {city.name}</span></Link>)}
            </div>
          </section>
        ) : null}
        <LanguageNotes notes={country.notes} />
        <GoodToKnow country={country} />
        <Questions items={country.questions} />
        <BookBand />
        <UrgentHelp country={country} />
        <p className="page-small">{country.publicHelp}</p>
        <section>
          <h2>Living somewhere else?</h2>
          <div className="abroad-links">
            <Link className="page-btn is-quiet" href="/pakistan">Pakistan</Link>
            {countries.filter((item) => item.slug !== country.slug).map((item) => <Link className="page-btn is-quiet" href={`/${item.slug}`} key={item.slug}>{item.areaName}</Link>)}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
