import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { pricingIn } from "../local-currency";
import { SITE_URL } from "../seo";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { AbroadTherapists, BookBand, GoodToKnow, GuideHero, lowestFee, Questions, SessionTimes, UrgentHelp } from "./Sections";
import type { Country } from "./types";

export type CityProps = { params: Promise<{ city: string }> };

const find = (country: Country, slug: string) => country.cities.find((item) => item.slug === slug);

export async function cityMetadata(country: Country, { params }: CityProps): Promise<Metadata> {
  const city = find(country, (await params).city);
  if (!city) return { title: "Page not found", robots: { index: false } };
  const title = city.title ?? `Online Urdu Counselling for Pakistanis in ${city.name}`;
  const url = `/${country.slug}/${city.slug}`;
  return {
    title, description: city.description, keywords: [`online counselling ${city.name}`, `Urdu-speaking therapist ${city.name}`, `Pakistani therapist ${city.name}`], alternates: { canonical: url },
    openGraph: { title: `${title} | MindEase`, description: city.description, url, locale: "en_GB", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export async function CityPage({ country, params }: CityProps & { country: Country }) {
  const city = find(country, (await params).city);
  if (!city) notFound();
  const [all, local] = await Promise.all([getApprovedTherapists(), pricingIn(country.currency)]);
  const therapists = all.filter((item) => acceptsClients(item) && city.match.test(item.specialization ?? "")).slice(0, 6);
  const home = `/${country.slug}`;

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: `Living in ${country.name}`, item: `${SITE_URL}${home}` },
              { "@type": "ListItem", position: 2, name: city.name, item: `${SITE_URL}${home}/${city.slug}` },
            ],
          },
          faqData(city.questions),
        ],
      }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <nav aria-label="Breadcrumb" className="crumbs"><Link href={home}>Living in {country.name}</Link><span aria-hidden="true">/</span><span>{city.name}</span></nav>
        <GuideHero
          facts={[["Languages", "Urdu, English and others"], ["Fees", lowestFee(all.filter(acceptsClients), local)], ["Time difference", country.timeShort], ["Where", `Online, from anywhere in ${city.name}`]]}
          heading={`Online counselling for Pakistanis in ${city.name}`} intro={city.intro} kicker="In Urdu or English" therapists={therapists}
        />
        <section className="is-text"><h2>{city.themeHeading}</h2>{city.theme.map((text) => <p key={text}>{text}</p>)}</section>
        <div className="topic-columns">
          <section><h2>{city.topicsHeading}</h2><ul>{city.topics.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section>
            <h2>Local support in {city.name}</h2>
            {city.population ? <p>{city.population}</p> : null}
            <p><a href={city.local.url}><strong>{city.local.name}</strong></a>: {city.local.text}</p>
            <p>This service is separate from MindEase.</p>
          </section>
        </div>
        <AbroadTherapists heading="Therapists you can meet online" local={local} money={country.money} therapists={therapists} />
        <SessionTimes country={country} />
        <Questions items={city.questions} />
        <GoodToKnow country={country} />
        <BookBand />
        <UrgentHelp country={country} />
        <section>
          <h2>Read next</h2>
          <div className="abroad-links">
            {city.related.map(([href, label]) => <Link className="page-btn is-quiet" href={href} key={href}>{label}</Link>)}
            {country.cities.filter((item) => item.slug !== city.slug).map((item) => <Link className="page-btn is-quiet" href={`${home}/${item.slug}`} key={item.slug}>{item.name}</Link>)}
          </div>
        </section>
        <p className="page-small">{city.population && country.sources ? <>{country.sources} </> : null}This page is general information, not medical advice.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
