import type { Metadata } from "next";
import Link from "next/link";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { pricingIn } from "../local-currency";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { countries } from "./countries";
import { AbroadTherapists, BookBand, Concerns, GoodToKnow, GuideHero, LanguageNotes, LocalHelp, lowestFee, Questions, SessionTimes, Steps, UrgentHelp } from "./Sections";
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
  const { guide } = country;
  const questions = [...country.questions, ...guide.questions];
  const therapists = all.filter((item) => acceptsClients(item) && cleanLanguages(item.languages).includes("Urdu"));
  return (
    <div className="site-page">
      <JsonLd data={{ "@context": "https://schema.org", ...faqData(questions) }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <GuideHero
          facts={[["Languages", "Urdu, English and others"], ["Fees", lowestFee(therapists, local)], ["Time difference", country.timeShort], ["Where", `Online, anywhere in ${country.name}`]]}
          heading={country.heading} intro={country.intro} kicker={`Living in ${country.name}`} therapists={therapists}
        />
        <Concerns heading="What you might want to talk about" items={country.concerns} />
        <AbroadTherapists heading="Therapists who speak Urdu" local={local} money={country.money} therapists={therapists.slice(0, 6)} />
        <section className="is-text"><h2>{guide.lifeHeading}</h2>{guide.life.map((text) => <p key={text}>{text}</p>)}</section>
        <section>
          <h2>Things people find hard to say out loud</h2>
          <ul className="guide-topics">{guide.topics.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
        <Steps heading={`How it works from ${country.name}`} money={country.money} times={country.times} />
        <SessionTimes country={country} />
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
        <LocalHelp heading={`Free and local help in ${country.name}`} items={guide.help} />
        <Questions items={questions} />
        <BookBand />
        <UrgentHelp country={country} />
        <section>
          <h2>Read next</h2>
          <div className="abroad-links">{guide.read.map(([href, label]) => <Link className="page-btn is-quiet" href={href} key={href}>{label}</Link>)}</div>
        </section>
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
