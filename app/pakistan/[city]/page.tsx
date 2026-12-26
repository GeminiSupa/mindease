import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AbroadTherapists, BookBand, GuideHero, LocalHelp, lowestFee, Questions, Steps, UrgentHelp } from "../../abroad/Sections";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { SITE_URL } from "../../seo";
import { acceptsClients, getApprovedTherapists, matchesFirst } from "../../therapist-data";
import { pakistanCities } from "../cities";

type Props = { params: Promise<{ city: string }> };

export const dynamic = "force-dynamic";

const find = (slug: string) => pakistanCities.find((item) => item.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = find((await params).city);
  if (!city) return { title: "Page not found", robots: { index: false } };
  const url = `/pakistan/${city.slug}`;
  return {
    title: city.title, description: city.description, alternates: { canonical: url },
    openGraph: { title: `${city.title} | MindEase`, description: city.description, url, images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export default async function PakistanCityPage({ params }: Props) {
  const city = find((await params).city);
  if (!city) notFound();
  const therapists = matchesFirst((await getApprovedTherapists()).filter(acceptsClients), city.first);

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Pakistan", item: `${SITE_URL}/pakistan` },
              { "@type": "ListItem", position: 2, name: city.name, item: `${SITE_URL}/pakistan/${city.slug}` },
            ],
          },
          faqData(city.questions),
        ],
      }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <nav aria-label="Breadcrumb" className="crumbs"><Link href="/pakistan">Pakistan</Link><span aria-hidden="true">/</span><span>{city.name}</span></nav>
        <GuideHero
          facts={[["Fees per session", lowestFee(therapists, null)], ["Languages", "Urdu, English and others"], ["Where", "Online only, by video"], ["Joining", "A private video link"]]}
          heading={city.heading} intro={city.intro} kicker={`For people in ${city.name}`} therapists={therapists}
        />
        <AbroadTherapists heading="Therapists you can meet online" local={null} money="rupees" therapists={therapists.slice(0, 6)} />
        <section className="is-text"><h2>{city.themeHeading}</h2>{city.theme.map((text) => <p key={text}>{text}</p>)}</section>
        <section className="is-text"><h2>{city.topicsHeading}</h2><ul>{city.topics.map((item) => <li key={item}>{item}</li>)}</ul></section>
        <LocalHelp heading={city.helpHeading} items={city.help} />
        <Steps heading="How it works" />
        <Questions items={city.questions} />
        <BookBand />
        <UrgentHelp country={{ urgentHelp: <>If a life is at risk, call 1122 or go to the nearest hospital emergency department. See more <Link href="/blog/mental-health-helplines-in-pakistan">mental health helplines in Pakistan</Link>.</> }} />
        <section>
          <h2>Read next</h2>
          <div className="abroad-links">
            {city.related.map(([href, label]) => <Link className="page-btn is-quiet" href={href} key={href}>{label}</Link>)}
            {pakistanCities.filter((item) => item.slug !== city.slug).map((item) => <Link className="page-btn is-quiet" href={`/pakistan/${item.slug}`} key={item.slug}>{item.name}</Link>)}
          </div>
        </section>
        <p className="page-small">This page is general information, not medical advice.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
