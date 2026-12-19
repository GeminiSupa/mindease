import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { pricingIn } from "../../local-currency";
import { SITE_URL } from "../../seo";
import { acceptsClients, getApprovedTherapists } from "../../therapist-data";
import { cities } from "../cities";
import { UkGoodToKnow, UkTherapists, UkUrgentHelp } from "../UkSections";

type Props = { params: Promise<{ city: string }> };

export const dynamic = "force-dynamic";

const find = (slug: string) => cities.find((item) => item.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = find((await params).city);
  if (!city) return { title: "Page not found", robots: { index: false } };
  const title = `Online Counselling for Pakistanis in ${city.name}`;
  const url = `/uk/${city.slug}`;
  return {
    title, description: city.description, keywords: [`online counselling ${city.name}`, `Urdu counselling ${city.name}`], alternates: { canonical: url },
    openGraph: { title: `${title} | MindEase`, description: city.description, url, locale: "en_GB", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export default async function CityPage({ params }: Props) {
  const city = find((await params).city);
  if (!city) notFound();
  const [all, local] = await Promise.all([getApprovedTherapists(), pricingIn("GBP")]);
  const therapists = all.filter((item) => acceptsClients(item) && city.match.test(item.specialization ?? "")).slice(0, 4);

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Living in the UK", item: `${SITE_URL}/uk` },
          { "@type": "ListItem", position: 2, name: city.name, item: `${SITE_URL}/uk/${city.slug}` },
        ],
      }} />
      <SiteHeader />
      <main className="site-main" id="main-content">
        <nav aria-label="Breadcrumb" className="crumbs"><Link href="/uk">Living in the UK</Link><span aria-hidden="true">/</span><span>{city.name}</span></nav>
        <header className="page-intro">
          <h1>Online counselling for Pakistanis in {city.name}</h1>
          <p>{city.intro}</p>
          <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link className="page-btn is-quiet" href="/therapists">See all therapists</Link></div>
        </header>
        <section className="is-text"><h2>{city.themeHeading}</h2>{city.theme.map((text) => <p key={text}>{text}</p>)}</section>
        <div className="topic-columns">
          <section><h2>{city.topicsHeading}</h2><ul>{city.topics.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section>
            <h2>Local support in {city.name}</h2>
            <p>{city.population}</p>
            <p><a href={city.local.url}><strong>{city.local.name}</strong></a>: {city.local.text}</p>
            <p>This service is separate from MindEase.</p>
          </section>
        </div>
        <UkTherapists heading="Therapists you can meet online" local={local} therapists={therapists} />
        <section className="is-text"><h2>Common questions</h2>{city.questions.map(([question, answer]) => <div className="topic-question" key={question}><h3>{question}</h3><p>{answer}</p></div>)}</section>
        <UkGoodToKnow />
        <UkUrgentHelp />
        <section>
          <h2>Read next</h2>
          <div className="uk-links">
            {city.related.map(([href, label]) => <Link className="page-btn is-quiet" href={href} key={href}>{label}</Link>)}
            {cities.filter((item) => item.slug !== city.slug).map((item) => <Link className="page-btn is-quiet" href={`/uk/${item.slug}`} key={item.slug}>{item.name}</Link>)}
          </div>
        </section>
        <p className="page-small">Population figures: Office for National Statistics, Census 2021. This page is general information, not medical advice.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
