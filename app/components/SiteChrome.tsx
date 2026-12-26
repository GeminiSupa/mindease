import Link from "next/link";
import { countries } from "../abroad/countries";
import { contactRoutes, getPublicContactSettings, phoneHref, type PublicContactSettings } from "../site-settings";
import { pakistanCities } from "../pakistan/cities";
import { blogLanguages } from "../blog/languages";
import { languagePages } from "../language-pages";
import { BrandMark, BrandName } from "./Brand";

const LINKS = [
  ["/therapists", "Therapists"],
  ["/therapy", "What we help with"],
  ["/self-tests", "Self-checks"],
  ["/blog", "Articles"],
  ["/about", "About"],
  ["/about#contact", "Contact"],
] as const;

/** The same header on every public page except the homepage. */
export function SiteHeader({ tagline = "Online Clinic" }: { tagline?: string }) {
  return (
    <header className="site-head">
      <Link className="brand" href="/" aria-label="MindEase home">
        <BrandMark />
        <span><strong><BrandName /></strong><small>{tagline}</small></span>
      </Link>
      <nav aria-label="Main">
        {LINKS.map(([href, label]) => <Link href={href} key={href}>{label}</Link>)}
      </nav>
      <Link className="site-head-cta" href="/book">Book a session</Link>
    </header>
  );
}

/** Registered name, number and address. Shows nothing until an admin has filled them in. */
export function RegisteredDetails({ settings }: { settings: PublicContactSettings }) {
  const { registeredName, businessRegistration, businessAddress } = settings;
  if (!registeredName && !businessRegistration && !businessAddress) return null;
  return (
    <address className="registered-details">
      {registeredName ? <strong>{registeredName}</strong> : null}
      {businessRegistration ? <span>Registration: {businessRegistration}</span> : null}
      {businessAddress ? <span>{businessAddress}</span> : null}
    </address>
  );
}

export async function SiteFooter({ adminLink = false }: { adminLink?: boolean }) {
  const settings = await getPublicContactSettings();
  const { whatsapp, phone, email } = contactRoutes(settings);
  return (
    <footer className="site-foot">
      <div className="site-foot-grid">
        <div>
          <strong className="site-foot-brand">MindEase Online Clinic</strong>
          <p>Online therapy with psychologists and therapists in Pakistan and abroad.</p>
          <RegisteredDetails settings={settings} />
        </div>
        <nav aria-label="Clinic">
          <strong>Clinic</strong>
          <Link href="/pakistan">Online therapy in Pakistan</Link>
          {pakistanCities.map((city) => <Link href={`/pakistan/${city.slug}`} key={city.slug}>{city.name}</Link>)}
          <Link href="/therapy-in-urdu">Urdu-speaking therapists</Link>
          <Link href="/therapists">Therapists</Link>
          <Link href="/therapy">What we help with</Link>
          <Link href="/book">Book a session</Link>
          <Link href="/self-tests">Self-checks</Link>
          <Link href="/blog">Articles</Link>
          {Object.values(languagePages).map((page) => <Link href={page.path} hrefLang={page.lang} key={page.lang} lang={page.lang}>{blogLanguages[page.lang].name}</Link>)}
        </nav>
        <nav aria-label="Information">
          <strong>Information</strong>
          <Link href="/about">About MindEase</Link>
          <Link href="/privacy">Privacy notice</Link>
          <Link href="/terms">Terms &amp; clinical safety</Link>
          <Link href="/therapists/join">Join as a therapist</Link>
          <Link href="/therapist/login">Therapist portal</Link>
          {adminLink ? <Link href="/admin">Admin login</Link> : null}
        </nav>
        <nav aria-label="Living abroad">
          <strong>Living abroad</strong>
          {countries.map((country) => <Link href={`/${country.slug}`} key={country.slug}>Pakistanis in {country.name}</Link>)}
        </nav>
        <div>
          <strong>Contact</strong>
          {whatsapp ? <a href={whatsapp}>WhatsApp</a> : null}
          {phone ? <a href={phoneHref(phone)}>{phone}</a> : null}
          {email ? <a href={`mailto:${email}`}>{email}</a> : null}
          <Link href="/#contact">Send a message</Link>
        </div>
      </div>
      <p className="site-foot-legal">© {new Date().getFullYear()} {settings.registeredName || "MindEase Online Clinic"}. MindEase is not an emergency service. If someone is in immediate danger, contact local emergency services.</p>
    </footer>
  );
}

/** The questions and answers shown on a page, in the form search engines and AI tools read. */
export function faqData(questions: Array<[string, string]>) {
  return {
    "@type": "FAQPage",
    mainEntity: questions.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
  };
}

/** Structured data, with "<" escaped so a profile text can never close the script tag. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />;
}
