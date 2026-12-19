import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { pricingIn } from "../local-currency";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { cities } from "./cities";
import { UkGoodToKnow, UkTherapists, UkUrgentHelp } from "./UkSections";

const title = "Online Counselling for Pakistanis in the UK";
const description = "Culturally familiar online counselling in Urdu or English for Pakistanis living in the UK. Compare therapists, see fees in pounds and book by video.";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title, description, keywords: ["online counselling UK", "Urdu counselling", "Pakistani therapist UK"], alternates: { canonical: "/uk" },
  openGraph: { title: `${title} | MindEase`, description, url: "/uk", locale: "en_GB", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};

export default async function UkPage() {
  const [all, local] = await Promise.all([getApprovedTherapists(), pricingIn("GBP")]);
  const therapists = all.filter((item) => acceptsClients(item) && cleanLanguages(item.languages).includes("Urdu")).slice(0, 6);
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">Living in the UK</p>
          <h1>Online counselling for Pakistanis in the UK</h1>
          <p>Talk to a therapist who speaks your language and knows where your family is coming from. Meet by video from anywhere in the UK.</p>
          <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link className="page-btn is-quiet" href="/therapists">See all therapists</Link></div>
        </header>
        <section>
          <h2>How it works from the UK</h2>
          <dl className="uk-facts">
            <div><dt>Language</dt><dd>Choose Urdu, English or another language when you book. Each profile shows what the therapist speaks.</dd></div>
            <div><dt>Session times</dt><dd>The booking page shows your own local time. Pakistan is five hours ahead in winter and four in summer, so mornings and afternoons are easiest.</dd></div>
            <div><dt>Fees</dt><dd>Fees are set in the currency on each profile, with a rough amount in pounds. Agree the fee and how to pay with our coordinator before you send any money.</dd></div>
            <div><dt>Joining</dt><dd>You get a private link and meet by video. No travel and no waiting room.</dd></div>
          </dl>
        </section>
        <section>
          <h2>Find your city</h2>
          <div className="topic-grid">
            {cities.map((city) => <Link href={`/uk/${city.slug}`} key={city.slug}><h3>{city.name}</h3><p>{city.themeHeading}</p><span>Read more</span></Link>)}
          </div>
        </section>
        <UkTherapists heading="Therapists who speak Urdu" local={local} therapists={therapists} />
        <UkGoodToKnow />
        <UkUrgentHelp />
        <p className="page-small">If you live in England, you can also refer yourself to <a href="https://www.nhs.uk/nhs-services/mental-health-services/find-nhs-talking-therapies-for-anxiety-and-depression/">NHS Talking Therapies</a> for anxiety or depression.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
