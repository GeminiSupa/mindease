import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { pricingIn } from "../local-currency";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { countries } from "./countries";
import { AbroadTherapists, GoodToKnow, UrgentHelp } from "./Sections";
import type { Country } from "./types";

export function countryMetadata(country: Country): Metadata {
  const title = `Online Counselling for Pakistanis in ${country.name}`;
  const { description, keywords } = country;
  const url = `/${country.slug}`;
  return {
    title, description, keywords, alternates: { canonical: url },
    openGraph: { title: `${title} | MindEase`, description, url, locale: "en_GB", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export async function CountryPage({ country }: { country: Country }) {
  const [all, local] = await Promise.all([getApprovedTherapists(), pricingIn(country.currency)]);
  const therapists = all.filter((item) => acceptsClients(item) && cleanLanguages(item.languages).includes("Urdu")).slice(0, 6);
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">Living in {country.name}</p>
          <h1>Online counselling for Pakistanis in {country.name}</h1>
          <p>{country.intro}</p>
          <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link className="page-btn is-quiet" href="/therapists">See all therapists</Link></div>
        </header>
        <section>
          <h2>How it works from {country.name}</h2>
          <dl className="abroad-facts">
            <div><dt>Language</dt><dd>Choose Urdu, English or another language when you book. Each profile shows what the therapist speaks.</dd></div>
            <div><dt>Session times</dt><dd>The booking page shows your own local time. {country.times}</dd></div>
            <div><dt>Fees</dt><dd>Fees are set in the currency on each profile, with a rough amount in {country.money}. Agree the fee and how to pay with our coordinator before you send any money.</dd></div>
            <div><dt>Joining</dt><dd>You get a private link and meet by video. No travel and no waiting room.</dd></div>
          </dl>
        </section>
        <section>
          <h2>Find your city</h2>
          <div className="topic-grid">
            {country.cities.map((city) => <Link href={`/${country.slug}/${city.slug}`} key={city.slug}><h3>{city.name}</h3><p>{city.themeHeading}</p><span>Read more</span></Link>)}
          </div>
        </section>
        <AbroadTherapists heading="Therapists who speak Urdu" local={local} money={country.money} therapists={therapists} />
        <GoodToKnow country={country} />
        <section><h2>Common questions</h2><h3>How can I check a therapist’s training?</h3><p>Open their profile for qualifications and any professional registration. Ask the coordinator about suitability for clients in {country.name} before booking.</p><h3>Can I choose someone by language or concern?</h3><p>Browse <Link href="/therapy-in-urdu">Urdu-speaking therapists</Link> or <Link href="/therapy">find support by concern</Link>. The coordinator confirms availability, fee and time with you.</p></section>
        <UrgentHelp country={country} />
        <p className="page-small">{country.publicHelp}</p>
        <section>
          <h2>Living somewhere else?</h2>
          <div className="abroad-links">
            {countries.filter((item) => item.slug !== country.slug).map((item) => <Link className="page-btn is-quiet" href={`/${item.slug}`} key={item.slug}>Living in {item.name}</Link>)}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
