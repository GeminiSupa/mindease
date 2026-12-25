import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { countries } from "./abroad/countries";
import { homeLanguages } from "./language-pages";
import { AbroadTherapists, LanguageNotes, lowestFee, Questions, Steps } from "./abroad/Sections";
import HomeLeadPopup from "./components/HomeLeadPopup";
import { getPublishedBlogPosts } from "./blog/posts";
import { getPublicContactSettings, phoneHref } from "./site-settings";
import { headers } from "next/headers";
import { getLocalPricing } from "./local-currency";
import { RATES_SOURCE } from "./local-price";
import ClientReviews from "./components/ClientReviews";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "./components/SiteChrome";
import { acceptsClients, getApprovedReviews, getApprovedTherapists } from "./therapist-data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const HOME_TITLE = "Online Therapy and Psychologists in Pakistan | MindEase";
const HOME_DESCRIPTION = "Talk to a psychologist or therapist online from Pakistan or abroad. Compare qualifications, languages and fees, then book a private video session with MindEase.";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/", languages: homeLanguages },
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, url: "/", images: [{ url: "/og.png", width: 1200, height: 630, alt: "MindEase Online Clinic" }] },
};

const services = [
  {
    title: "Anxiety & panic",
    description: "Structured therapy for worry, panic attacks, fears, and overthinking.",
    topic: "anxiety",
    image: "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&q=85&w=640&h=400",
  },
  {
    title: "Depression",
    description: "Support for low mood, motivation, sleep, energy, and daily functioning.",
    topic: "depression",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=85&w=640&h=400",
  },
  {
    title: "Relationship issues",
    description: "Individual, couple, and family counselling for conflict and trust.",
    topic: "relationships",
    image: "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?auto=format&fit=crop&q=85&w=640&h=400",
  },
  {
    title: "Stress & burnout",
    description: "Practical support for professionals, students, caregivers, and parents.",
    topic: "stress-and-burnout",
    image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=85&w=640&h=400",
  },
  {
    title: "Trauma & grief",
    description: "Confidential care for loss, adjustment, traumatic stress, and transitions.",
    topic: "trauma-and-grief",
    image: "https://images.unsplash.com/photo-1474418397713-7ede21d49118?auto=format&fit=crop&q=85&w=640&h=400",
  },
  {
    title: "Child & family",
    description: "Parent guidance, child concerns, academic stress, and family therapy.",
    topic: "child-and-family",
    image: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?auto=format&fit=crop&q=85&w=640&h=400",
  },
];

const questions: Array<[string, string]> = [
  ["How much does an online session cost?", "Each therapist sets their own fee, and it is shown on their profile. If you have a budget, tell the coordinator and they will suggest someone within it. You confirm the fee before you pay."],
  ["Can I book from Lahore, Karachi, Islamabad or a smaller city?", "Yes. Sessions are by video, so you see the same therapists at the same fees wherever you live in Pakistan."],
  ["Can I speak Urdu in my session?", "Yes. Most of our therapists list Urdu and English, and some list Punjabi, Pashto or other languages. Tell us which you prefer when you book."],
  ["Is it private?", "Sessions use a private video link, and we contact you only on the number or email you give us. Confidentiality has limits when someone is at serious risk, and your therapist will explain them."],
  ["Can I book from outside Pakistan?", "Yes. The booking page shows your local time. Our therapists are usually not licensed in other countries, so read the page for your country before you book."],
  ["Do I need a psychologist or a psychiatrist?", "A psychologist works with you through conversation and practical exercises. A psychiatrist is a medical doctor who can prescribe medicine. If you may need medicine, or your symptoms are severe, see a doctor."],
];

const extras: Array<[string, string]> = [
  ["Couples and families", "Some therapists see couples or parents and children together. You can also start on your own."],
  ["Prefer to write?", "Ask the coordinator which therapists currently offer support by text chat."],
  ["For workplaces", "Ask about webinars and wellbeing programmes for your team."],
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string; country?: string | string[] }>;
}) {
  const params = await searchParams;
  const [all, reviews, posts, contactSettings, local] = await Promise.all([
    getApprovedTherapists(),
    getApprovedReviews(),
    getPublishedBlogPosts(),
    getPublicContactSettings(),
    headers().then((list) => getLocalPricing(list, params.country)),
  ]);
  const therapists = all.filter(acceptsClients);
  // Profiles with a photo come first here. The directory keeps its own order.
  const featured = [...therapists].sort((a, b) => Number(Boolean(b.profile_image_url)) - Number(Boolean(a.profile_image_url))).slice(0, 6);
  const fee = lowestFee(therapists, local);
  const hasWhatsApp = /^\d{8,15}$/.test(contactSettings.whatsappNumber);
  const hasPhone = /\d{8,15}/.test(contactSettings.displayPhone.replace(/\D/g, ""));
  const hasEmail = !contactSettings.emailIsPlaceholder && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactSettings.contactEmail);
  const whatsappHref = hasWhatsApp
    ? `https://wa.me/${contactSettings.whatsappNumber}?text=${encodeURIComponent("Hello MindEase, I would like help finding a therapist.")}`
    : "#contact";
  const contactStatus = params.contact === "sent" || params.contact === "error" ? params.contact : null;

  return (
    <div className="site-page home-page" id="top">
      <JsonLd data={{ "@context": "https://schema.org", ...faqData(questions) }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <header className="guide-hero home-hero">
          <div>
            <h1>Online therapy with psychologists in Pakistan</h1>
            <p className="guide-lead">Find a therapist who fits your language, budget and schedule. Meet by private video, from home or from abroad.</p>
            <div className="page-actions">
              <Link className="page-btn" href="/book">Book a session</Link>
              {therapists.length
                ? <Link className="page-btn is-quiet" href="/therapists">See our therapists</Link>
                : <a className="page-btn is-quiet" href={whatsappHref}>{hasWhatsApp ? "Get help choosing" : "Send a private inquiry"}</a>}
            </div>
            <ul className="guide-ticks"><li>You agree the fee before paying</li><li>Help choosing is free</li><li><Link href="/about">How we approve therapists</Link></li></ul>
          </div>
          <div className="home-photo">
            <Image alt="Two people talking across a table by a bright window" height={1100} priority src="https://images.unsplash.com/photo-1573497491208-6b1acb260507?auto=format&fit=crop&q=80&w=900&h=1100" unoptimized width={900} />
            <dl>
              {fee ? <div><dt>Fees per session</dt><dd>{fee}</dd></div> : null}
              <div><dt>Languages</dt><dd>Urdu, English and others</dd></div>
              {therapists.length >= 3 ? <div><dt>Taking clients now</dt><dd>{therapists.length} therapists</dd></div> : null}
            </dl>
          </div>
        </header>

        <section id="services">
          <h2>What feels hardest right now?</h2>
          <div className="home-topics">
            {services.map((service) => (
              <Link href={`/therapy/${service.topic}`} key={service.topic}>
                <Image alt="" height={400} loading="lazy" src={service.image} unoptimized width={640} />
                <div><h3>{service.title}</h3><p>{service.description}</p></div>
              </Link>
            ))}
          </div>
          <p className="home-more"><Link href="/therapy">See everything we help with</Link></p>
        </section>

        <div id="therapists">
          <AbroadTherapists heading="Find someone you can talk to" local={local} money={local?.currency ?? "rupees"} therapists={featured} />
          {featured.length === 0 ? <section><h2>Find someone you can talk to</h2><p>No therapist profiles are available right now. Message the care coordinator and we will help you find a suitable option.</p></section> : null}
          {featured.length && local && local.currency !== "PKR" ? <p className="page-small home-rates">You pay the fee shown on the profile, and your bank sets the final rate. Rates by <a href={RATES_SOURCE.url} rel="noopener noreferrer" target="_blank">{RATES_SOURCE.name}</a>.</p> : null}
        </div>

        <Steps heading="From first message to first session" />

        {reviews.length ? <section id="reviews"><h2>What clients have told us</h2><ClientReviews reviews={reviews.slice(0, 6)} therapistNames={new Map(all.map((item) => [item.id, item.full_name]))} /></section> : null}

        <div className="page-band">
          <div><p className="page-kicker">Informational self-checks</p><h2>Not ready to talk yet?</h2><p>A short self-check can help you put it into words. Your answers stay on your device. You leave an email or WhatsApp number to see the result, and it is not a diagnosis.</p></div>
          <Link className="page-btn is-quiet" href="/self-tests">Open self-checks</Link>
        </div>

        <section>
          <h2>Where do you live?</h2>
          <p>See session times, fees in your currency and local support for your country.</p>
          <div className="abroad-links">
            <Link className="page-btn is-quiet" href="/pakistan">Pakistan</Link>
            {countries.map((country) => <Link className="page-btn is-quiet" href={`/${country.slug}`} key={country.slug}>{country.areaName}</Link>)}
          </div>
        </section>

        <LanguageNotes notes={[{ lang: "ur", heading: "ماہرِ نفسیات سے اردو میں بات کریں", text: "گھر بیٹھے ویڈیو پر ماہرِ نفسیات سے اپنی زبان میں بات کریں۔ پروفائل پر تعلیم، تجربہ اور فیس دیکھیں۔ فیس پہلے طے ہوتی ہے، ادائیگی بعد میں۔" }]} />

        <section>
          <h2>More ways we can help</h2>
          <div className="abroad-facts">{extras.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </section>

        <section className="home-pay" aria-labelledby="payment-title">
          <div><h2 id="payment-title">Pay after your booking is confirmed</h2><p>Your coordinator sends the payment details once your therapist and time are agreed. Never send money before that.</p></div>
          <div className="home-pay-logos">
            <span><Image src="https://images.seeklogo.com/logo-png/61/1/jazz-cash-new-logo-png_seeklogo-613046.png" alt="JazzCash" width={82} height={54} unoptimized /></span>
            <span><Image src="https://images.seeklogo.com/logo-png/51/1/easypaisa-logo-png_seeklogo-512220.png" alt="Easypaisa" width={82} height={54} unoptimized /></span>
            <span><Image src="https://cdn.simpleicons.org/visa/1434CB" alt="Visa" width={54} height={28} unoptimized /><Image src="https://cdn.simpleicons.org/mastercard/EB001B" alt="Mastercard" width={42} height={28} unoptimized /></span>
          </div>
        </section>

        {posts.length ? (
          <section id="blog">
            <div className="guide-head"><h2>Wellbeing journal</h2><Link href="/blog">See all articles</Link></div>
            <div className="home-topics">
              {posts.slice(0, 3).map((post) => (
                <Link href={`/blog/${post.slug}`} key={post.id}>
                  <Image alt="" height={400} loading="lazy" src={post.image_url || "https://images.unsplash.com/photo-1493836512294-502baa1986e2?auto=format&fit=crop&q=80&w=640&h=400"} unoptimized width={640} />
                  <div><h3>{post.title}</h3><p>{post.excerpt}</p></div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <Questions items={questions} />

        <section className="home-contact" id="contact">
          <div>
            <h2>Your next step can be small</h2>
            <p>Send a short message. A care coordinator will help with choosing a therapist, fees and times.</p>
            <div className="home-contact-links">
              {hasWhatsApp ? <a className="page-btn" href={whatsappHref}>WhatsApp {contactSettings.displayPhone || "MindEase"}</a> : null}
              {hasPhone ? <a className="page-btn is-quiet" href={phoneHref(contactSettings.displayPhone)}>Call {contactSettings.displayPhone}</a> : null}
              {hasEmail ? <a className="page-btn is-quiet" href={`mailto:${contactSettings.contactEmail}`}>Email us</a> : null}
              {!hasWhatsApp && !hasPhone && !hasEmail ? <span>Direct contact details are being updated</span> : null}
            </div>
            <p className="page-alert"><strong>Need urgent help?</strong> MindEase is not an emergency service. If someone is in immediate danger, contact local emergency services or go to the nearest hospital emergency department.</p>
          </div>
          <form action="/api/contact" aria-label="Contact MindEase" className="book-card" method="post">
            <fieldset>
              <legend>Send a private message</legend>
              {contactStatus === "sent" ? <p className="home-sent" role="status">Your inquiry was sent. A coordinator will respond using the contact details you provided.</p> : null}
              {contactStatus === "error" ? <p className="book-error" role="alert">Your inquiry could not be sent. Check the required fields and try again.</p> : null}
              <div className="book-row">
                <label>Full name<input autoComplete="name" name="name" required /></label>
                <label>WhatsApp, phone or email<input name="contact" placeholder="0300 1234567" required /></label>
              </div>
              <div className="book-row">
                <label>Preferred language<select defaultValue="Urdu" name="preferredLanguage"><option>Urdu</option><option>English</option><option>Punjabi</option><option>Sindhi</option><option>Pashto</option><option>Other</option></select></label>
                <label>Preferred time<input name="preferredTime" placeholder="Evenings, weekends" /></label>
              </div>
              <label>How can we help?<textarea name="message" placeholder="A few words are enough" required /></label>
              <label className="book-consent"><input name="consent" required type="checkbox" /><span>I understand this is not emergency support, and I agree that MindEase may use my contact details to reply. See the <Link href="/privacy">privacy notice</Link>.</span></label>
            </fieldset>
            <button className="page-btn" type="submit">Send private inquiry</button>
          </form>
        </section>
      </main>
      <HomeLeadPopup hasWhatsApp={hasWhatsApp} whatsappHref={whatsappHref} />
      <SiteFooter adminLink />
    </div>
  );
}
