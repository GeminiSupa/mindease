import Image from "next/image";
import ScrollRailControls from "./components/ScrollRailControls";
import HomeLeadPopup from "./components/HomeLeadPopup";
import { getPublishedBlogPosts } from "./blog/posts";
import { getPublicContactSettings, phoneHref } from "./site-settings";
import { headers } from "next/headers";
import { countryFlag, countryName } from "./countries";
import { getLocalPricing } from "./local-currency";
import { feeWithLocal, RATES_SOURCE } from "./local-price";

const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://lhcjubkyyikirliafwfd.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PUBLIC_READ_KEY = SUPABASE_SERVICE_ROLE_KEY ?? SUPABASE_ANON_KEY;

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

type LiveTherapist = {
  id: string;
  full_name: string;
  title: string;
  qualifications?: string;
  years_experience?: number;
  bio?: string;
  specialization?: string;
  languages?: string[];
  session_fee?: number;
  currency?: string;
  availability_status?: string;
  profile_image_url?: string;
  country_of_origin?: string;
  country_code?: string;
};

const supportFormats = [
  ["Online Psychiatrist", "PMDC-licensed psychiatrists for assessment and medication guidance when clinically appropriate.", "/therapists", "Find a psychiatrist"],
  ["Online Psychologist", "Verified, qualified clinical psychologists for evidence-based talk therapy and counselling.", "/therapists", "Meet psychologists"],
  ["Therapy & Counselling", "Structured video or audio sessions for low mood, worry, and everyday life challenges.", "/therapists", "Find a counsellor"],
  ["Child & Teen Specialists", "Specialists for behaviour, school, family, and emotional concerns affecting young people.", "/therapists", "Explore specialists"],
  ["Relationship & Marriage", "Counselling for couples and families working through conflict, trust, and communication.", "/therapists", "Find relationship support"],
  ["Text Chat Counselling", "Prefer to write? Ask the coordinator which clinicians currently offer text-based support.", "#contact", "Check availability"],
  ["International Panel", "Consult experienced clinicians from abroad, designed for Pakistanis at home and overseas.", "/therapists", "View international panel"],
  ["Corporate Wellness", "Employee wellbeing programmes, webinars, and workplace emotional wellbeing assessments.", "#contact", "Discuss a programme"],
];

const services = [
  {
    title: "Anxiety & panic",
    description: "Structured therapy for worry, panic attacks, fears, and overthinking.",
    assessment: "anxiety-patterns",
    check: "Check anxiety patterns",
    image: "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&q=85&w=900&h=620",
  },
  {
    title: "Depression",
    description: "Support for low mood, motivation, sleep, energy, and daily functioning.",
    assessment: "low-mood-functioning",
    check: "Check mood and functioning",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=85&w=900&h=620",
  },
  {
    title: "Relationship issues",
    description: "Individual, couple, and family counselling for conflict and trust.",
    assessment: "relationship-adjustment",
    check: "Check relationship adjustment",
    image: "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?auto=format&fit=crop&q=85&w=900&h=620",
  },
  {
    title: "Stress & burnout",
    description: "Practical support for professionals, students, caregivers, and parents.",
    assessment: "stress-load",
    check: "Check current stress load",
    image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=85&w=900&h=620",
  },
  {
    title: "Trauma & grief",
    description: "Confidential care for loss, adjustment, traumatic stress, and transitions.",
    assessment: "grounding-recovery",
    check: "Check grounding and recovery",
    image: "https://images.unsplash.com/photo-1474418397713-7ede21d49118?auto=format&fit=crop&q=85&w=900&h=620",
  },
  {
    title: "Child & family",
    description: "Parent guidance, child concerns, academic stress, and family therapy.",
    assessment: "family-support",
    check: "Check family support patterns",
    image: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?auto=format&fit=crop&q=85&w=900&h=620",
  },
];

const journey = [
  ["Tell us what you need", "Share your concern, preferred language, and timing privately."],
  ["Meet your matches", "Compare suitable therapists, their approach, fee, and availability."],
  ["Choose a session", "Pick the person and time that feel right. We will confirm the details."],
  ["Continue with support", "Keep follow-ups and schedule changes simple through one care contact."],
];

const fallbackTherapists: LiveTherapist[] = [
  {
    id: "sample-ishrat",
    full_name: "Ishrat Noureen",
    title: "Clinical Psychologist",
    qualifications: "MS Clinical Psychology",
    years_experience: 6,
    specialization: "Anxiety, depression, relationship stress",
    languages: ["Urdu", "English"],
    session_fee: 4500,
    currency: "PKR",
    availability_status: "Evening slots by request",
    profile_image_url: "/team/ishrat-noureen.jpeg",
    bio: "A calm, structured therapy style for clients who want practical tools and reflective support.",
    country_of_origin: "Pakistan", country_code: "PK",
  },
  {
    id: "sample-aisha",
    full_name: "Aisha Rahman",
    title: "Counselling Psychologist",
    qualifications: "MPhil Psychology",
    years_experience: 5,
    specialization: "Stress, self-esteem, family transitions",
    languages: ["Urdu", "English", "Punjabi"],
    session_fee: 4000,
    currency: "PKR",
    availability_status: "Weekend intake available",
    profile_image_url:
      "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=500&h=620",
    bio: "Focused on helping clients build steadier routines, boundaries, and emotional regulation.",
    country_of_origin: "Pakistan", country_code: "PK",
  },
  {
    id: "sample-hamza",
    full_name: "Hamza Ali",
    title: "Psychotherapist",
    qualifications: "Advanced Diploma in Counselling",
    years_experience: 7,
    specialization: "Burnout, sleep, life transitions",
    languages: ["Urdu", "English"],
    session_fee: 5000,
    currency: "PKR",
    availability_status: "Limited weekday mornings",
    profile_image_url:
      "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=500&h=620",
    bio: "A collaborative approach for professionals and students managing overload and uncertainty.",
    country_of_origin: "Pakistan", country_code: "PK",
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

function splitFocus(value?: string) {
  return (value ?? "")
    .split(/[,;/|]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

async function getApprovedTherapists() {
  if (!PUBLIC_READ_KEY) return DEMO_MODE ? fallbackTherapists : [];

  try {
    const fields = "id,full_name,title,qualifications,years_experience,bio,specialization,languages,session_fee,currency,availability_status,profile_image_url";
    const load = (select: string) => {
      const query = new URLSearchParams({ select, is_active: "eq.true", approval_status: "eq.approved", order: "is_featured.desc,created_at.desc", limit: "12" });
      return fetch(`${SUPABASE_URL}/rest/v1/therapists?${query}`, { headers: { apikey: PUBLIC_READ_KEY, authorization: `Bearer ${PUBLIC_READ_KEY}` }, cache: "no-store" });
    };
    let response = await load(`${fields},country_of_origin,country_code`);
    if (!response.ok) response = await load(fields);

    if (!response.ok) return DEMO_MODE ? fallbackTherapists : [];
    const therapists = (await response.json()) as LiveTherapist[];
    return therapists.length ? therapists : DEMO_MODE ? fallbackTherapists : [];
  } catch {
    return DEMO_MODE ? fallbackTherapists : [];
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string; country?: string | string[] }>;
}) {
  const params = await searchParams;
  const [therapists, posts, contactSettings, local] = await Promise.all([
    getApprovedTherapists(),
    getPublishedBlogPosts(),
    getPublicContactSettings(),
    headers().then((list) => getLocalPricing(list, params.country)),
  ]);
  const featuredTherapists = therapists.slice(0, 3);
  // Lowest PKR fee among listed therapists, for a truthful "sessions from" price anchor.
  const pkrFees = therapists
    .filter((t) => (t.currency ?? "PKR") === "PKR" && (t.session_fee ?? 0) > 0)
    .map((t) => t.session_fee as number);
  const lowestFee = pkrFees.length ? Math.min(...pkrFees) : null;
  const hasWhatsApp = /^\d{8,15}$/.test(contactSettings.whatsappNumber);
  const hasPhone = /\d{8,15}/.test(contactSettings.displayPhone.replace(/\D/g, ""));
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactSettings.contactEmail);
  const whatsappHref = hasWhatsApp
    ? `https://wa.me/${contactSettings.whatsappNumber}?text=${encodeURIComponent(
        "Hello MindEase, I would like help finding a therapist.",
      )}`
    : "#contact";
  const callHref = hasPhone ? phoneHref(contactSettings.displayPhone) : "";
  const contactStatus = params.contact === "sent" || params.contact === "error" ? params.contact : null;

  return (
    <main className="landing-page" id="main-content">
      <section className="hero-shell therapy-hero" id="top">
        <nav className="site-nav" aria-label="Primary navigation">
          <a className="brand" href="#top" aria-label="MindEase Online Clinic home">
            <Image
              src="/brand/mindease-app-icon.svg"
              alt=""
              width={42}
              height={42}
              className="brand-icon"
              priority
            />
            <span>
              <strong>MindEase</strong>
              <small>Online Clinic</small>
            </span>
          </a>

          <div className="nav-links">
            <a href="/therapists">Therapists</a>
            <a href="/self-tests">Self-checks</a>
            <a href="#services">How we help</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="nav-actions">
            <a className="nav-cta" href="#booking">Get matched</a>
          </div>
        </nav>

        <div className="hero-layout">
          <div className="hero-copy" data-animate="fade-up">
            <p className="eyebrow">Online therapy, made more human</p>
            <h1>Find a therapist who fits your <span className="text-gradient">concern, language, and schedule.</span></h1>
            <p className="hero-lede">
              Share what you need once. We will help you compare qualified therapists in Pakistan and choose
              a comfortable next step.
            </p>
            <div className="hero-actions">
              <a className="primary-btn" href={whatsappHref}>
                {hasWhatsApp ? "Get matched" : "Contact MindEase"}
              </a>
              {featuredTherapists.length ? (
                <a className="ghost-btn" href="/therapists">View therapist directory</a>
              ) : (
                <a className="ghost-btn" href={whatsappHref}>
                  {hasWhatsApp ? "Get help choosing" : "Send a private inquiry"}
                </a>
              )}
            </div>
            <div className="trust-row" aria-label="MindEase trust highlights">
              {lowestFee ? (
                <span className="trust-highlight">Sessions from {feeWithLocal(lowestFee, "PKR", local)}</span>
              ) : null}
              <span>Reviewed profiles</span>
              <span>Free private matching</span>
              <span>Urdu &amp; English</span>
            </div>
          </div>

          <aside className="booking-widget" id="booking" aria-label="Find a therapist" data-animate="fade-up">
            <div className="widget-head">
              <div>
                <span>Start privately</span>
                <strong>Request your therapist match</strong>
              </div>
              <p>{hasWhatsApp ? "Usually easiest on WhatsApp" : "Private inquiry available"}</p>
            </div>

            <form className="search-form" aria-label="Quick booking form" action="/api/contact" method="post">
              <label>
                Full name
                <input name="name" placeholder="Your name" required />
              </label>
              <label>
                WhatsApp or phone
                <input name="contact" inputMode="tel" autoComplete="tel" placeholder="+92 3XX XXXXXXX" required />
              </label>
              <label>
                Preferred language
                <select name="preferredLanguage" defaultValue="Urdu">
                  <option>Urdu</option>
                  <option>English</option>
                  <option>Punjabi</option>
                  <option>Sindhi</option>
                  <option>Pashto</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="wide-field">
                How can we help?
                <textarea
                  name="message"
                  placeholder="A few words about your concern and preferred timing"
                  required
                />
              </label>
              <label className="wide-field consent-check">
                <input name="consent" type="checkbox" required />
                <span>
                  I agree to be contacted about this inquiry. MindEase is not an emergency service.
                </span>
              </label>
              <button type="submit">Send private inquiry</button>
            </form>

            <div className="quick-slots" aria-label="Contact options">
              {hasWhatsApp ? <a href={whatsappHref}>WhatsApp {contactSettings.displayPhone || "MindEase"}</a> : null}
              {hasPhone ? <a href={callHref}>Call {contactSettings.displayPhone}</a> : null}
              {contactSettings.emailIsPlaceholder || !hasEmail ? (
                <span>{hasWhatsApp || hasPhone ? "Email contact coming soon" : "Contact details are being updated"}</span>
              ) : (
                <a href={`mailto:${contactSettings.contactEmail}`}>Email {contactSettings.contactEmail}</a>
              )}
            </div>
          </aside>

          <aside className="hero-media" aria-label="Calm therapy consultation setting" data-animate="slide-right" data-tilt>
            <Image
              src="https://images.unsplash.com/photo-1573497491208-6b1acb260507?auto=format&fit=crop&q=80&w=900&h=1100"
              alt="Therapist consultation in a calm office setting"
              width={900}
              height={1100}
              priority
              unoptimized
            />
            <div className="clinician-badge">
              <span>Thoughtful matching</span>
              <strong>One message. Clear options.</strong>
              <p>We compare focus, language, fee, and open slots for you.</p>
            </div>
          </aside>
        </div>
      </section>

      <section className="metrics-band" aria-label="Clinic workflow highlights">
        <div data-animate="fade-up">
          <strong>{therapists.length >= 3 ? `${therapists.length}${therapists.length >= 12 ? "+" : ""}` : "100%"}</strong>
          <span>{therapists.length >= 3 ? "verified therapists" : "online sessions"}</span>
        </div>
        <div data-animate="fade-up" data-delay="100">
          <strong>Free</strong>
          <span>personal matching</span>
        </div>
        <div data-animate="fade-up" data-delay="200">
          <strong>{lowestFee ? `PKR ${lowestFee.toLocaleString("en-PK")}` : "Urdu + English"}</strong>
          <span>{lowestFee ? "sessions starting from" : "and regional languages"}</span>
        </div>
        <div data-animate="fade-up" data-delay="300">
          <strong>Human</strong>
          <span>care coordination</span>
        </div>
      </section>

      <section className="section care-tech-section" aria-labelledby="care-tech-title">
        <div className="care-tech-copy" data-animate="slide-left">
          <span className="eyebrow">A calmer matching experience</span>
          <h2 id="care-tech-title">Useful signals up front. A human handoff when it matters.</h2>
          <p>
            MindEase brings the details people usually hunt for into one guided flow, then keeps a care
            coordinator available for the final fit and timing check.
          </p>
          <div className="care-tech-points">
            <article data-animate="fade-up" data-delay="100">
              <strong>01</strong>
              <div><h3>Compare what matters</h3><p>Focus area, language, fee, and availability stay easy to scan.</p></div>
            </article>
            <article data-animate="fade-up" data-delay="200">
              <strong>02</strong>
              <div><h3>Reflect privately</h3><p>Self-check results stay on your device and are never a diagnosis.</p></div>
            </article>
            <article data-animate="fade-up" data-delay="300">
              <strong>03</strong>
              <div><h3>Confirm with a person</h3><p>A coordinator helps verify the fit before a session is arranged.</p></div>
            </article>
          </div>
        </div>
        <div className="care-tech-visual" data-animate="slide-right" data-tilt aria-label="Illustration of the MindEase matching flow">
          <div className="tech-orbit orbit-one" aria-hidden="true" />
          <div className="tech-orbit orbit-two" aria-hidden="true" />
          <div className="tech-console">
            <div className="tech-console-head"><span>MindEase match</span><i>Private</i></div>
            <div className="tech-profile-row">
              <span className="tech-avatar" aria-hidden="true">ME</span>
              <div><strong>Finding a suitable fit</strong><small>Comparing verified profile details</small></div>
              <b>72%</b>
            </div>
            <div className="tech-progress"><span /></div>
            <div className="tech-signal-grid">
              <span><small>Language</small><strong>Urdu + English</strong></span>
              <span><small>Format</small><strong>Online</strong></span>
              <span><small>Priority</small><strong>Good fit</strong></span>
              <span><small>Next step</small><strong>Human review</strong></span>
            </div>
          </div>
          <div className="tech-float-card tech-float-top"><span>✓</span> Reviewed profile</div>
          <div className="tech-float-card tech-float-bottom"><span>●</span> Coordinator ready</div>
        </div>
      </section>

      <section className="section intro-section">
        <div className="section-heading" data-animate="fade-up">
          <span>Your Journey</span>
          <h2>From first message to first session.</h2>
          <p>
            A simple, supported process—especially if you are unsure where to begin.
          </p>
        </div>
        <div className="journey-grid">
          {journey.map(([title, description], index) => (
            <article key={title} data-animate="fade-up" data-tilt data-delay={`${index * 100}` as "100" | "200" | "300" | "400"}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{title}</strong>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="therapists">
        <div className="section-heading inline-heading" data-animate="fade-up">
          <div>
            <span>Therapist Directory</span>
            <h2>Find someone you can talk to.</h2>
          </div>
          <a className="text-link" href={featuredTherapists.length ? "/therapists" : whatsappHref}>
            {featuredTherapists.length ? "Meet our therapists →" : hasWhatsApp ? "Ask for a personal match" : "Contact the clinic"}
          </a>
        </div>

        <div className="therapist-grid">
          {featuredTherapists.map((therapist, idx) => {
            const focus = splitFocus(therapist.specialization).slice(0, 3);
            const delays = ["100", "200", "300"] as const;
            const langs = therapist.languages?.join(", ") || "Urdu, English";
            const exp = therapist.years_experience ? `${therapist.years_experience}+ yrs` : null;
            return (
              <article className="therapist-card" key={therapist.id} data-animate="fade-up" data-tilt data-delay={delays[idx % 3]}>
                <div className="therapist-top">
                  {therapist.profile_image_url ? (
                    <Image
                      className="therapist-photo"
                      src={therapist.profile_image_url}
                      alt={therapist.full_name}
                      width={88}
                      height={88}
                      unoptimized
                    />
                  ) : (
                    <div className="avatar" aria-hidden="true">{initials(therapist.full_name)}</div>
                  )}
                  <div>
                    <h3>{therapist.full_name}</h3>
                    <p>{therapist.title}</p>
                    {/* Compact stat chips: exp · languages */}
                    <div className="therapist-stats">
                      <span role="img" aria-label={countryName(therapist.country_code)} title={countryName(therapist.country_code)}>{countryFlag(therapist.country_code)}</span>
                      {exp && <span>{exp}</span>}
                      <span>{langs}</span>
                    </div>
                  </div>
                </div>

                {therapist.bio && <p>{therapist.bio}</p>}

                {focus.length > 0 && (
                  <div className="pill-row">
                    {focus.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                )}

                <div className="card-footer">
                  <div>
                    <span>Session fee</span>
                    <strong>
                      {therapist.session_fee
                        ? feeWithLocal(therapist.session_fee, therapist.currency ?? "PKR", local)
                        : "Ask admin"}
                    </strong>
                  </div>
                  <a href={whatsappHref}>Ask availability</a>
                </div>
              </article>
            );
          })}
        </div>
        {featuredTherapists.length === 0 ? (
          <div className="empty-state">
            <strong>No therapist profiles are available right now.</strong>
            <p>Message the care coordinator and we will help you find a suitable option.</p>
          </div>
        ) : null}
        {local && featuredTherapists.some((t) => t.session_fee && (t.currency ?? "PKR") !== local.currency) ? (
          <p className="fee-local-note">
            Amounts marked ≈ are a guide in {local.currency} at today&rsquo;s rate. You pay the fee shown by JazzCash; your bank sets the final rate. Rates by{" "}
            <a href={RATES_SOURCE.url} rel="noopener noreferrer" target="_blank">{RATES_SOURCE.name}</a>.
          </p>
        ) : null}
      </section>

      <section className="section support-formats" aria-labelledby="support-formats-title">
        <div className="section-heading" data-animate="fade-up">
          <span>Care, your way</span><h2 id="support-formats-title">Specialist support for Pakistan and beyond.</h2>
          <p>Choose the kind of support you need. A MindEase coordinator can help confirm credentials, fit, language, fee, and availability.</p>
        </div>
        <div className="support-format-grid">
          {supportFormats.map(([title, description, href, label], index) => (
            <article key={title} data-animate="fade-up" data-tilt data-delay={`${(index % 4 + 1) * 100}` as "100" | "200" | "300" | "400"}>
              <span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{description}</p><a href={href}>{label} →</a>
            </article>
          ))}
        </div>
      </section>

      <section className="section payment-options" aria-labelledby="payment-options-title" data-animate="fade-up">
        <div className="payment-options-copy"><span className="eyebrow">Payment options</span><h2 id="payment-options-title">Pay your way.</h2><p>After your therapist and time are confirmed, your coordinator will share the approved payment details.</p><small>For your safety, never send payment before confirmation.</small></div>
        <div className="payment-methods" aria-label="Supported payment methods">
          <span><Image src="https://images.seeklogo.com/logo-png/61/1/jazz-cash-new-logo-png_seeklogo-613046.png" alt="JazzCash" width={82} height={54} unoptimized /></span>
          <span><Image src="https://images.seeklogo.com/logo-png/51/1/easypaisa-logo-png_seeklogo-512220.png" alt="Easypaisa" width={82} height={54} unoptimized /></span>
          <span className="payment-card-networks"><Image src="https://cdn.simpleicons.org/visa/1434CB" alt="Visa" width={54} height={28} unoptimized /><Image src="https://cdn.simpleicons.org/mastercard/EB001B" alt="Mastercard" width={42} height={28} unoptimized /></span>
        </div>
      </section>

      <section className="section soft-section" id="services">
        <div className="rail-heading">
          <div className="section-heading" data-animate="fade-up">
            <span>Care areas</span>
            <h2>Start with what feels hardest today.</h2>
            <p>
              Choose a starting point. Your therapist can help make sense of the rest.
            </p>
          </div>
          <ScrollRailControls targetId="care-area-rail" label="care areas" />
        </div>
        <div className="service-grid horizontal-rail" id="care-area-rail">
          {services.map((service, index) => (
            <a
              className="service-card"
              href={`/self-tests#${service.assessment}`}
              key={service.title}
              aria-label={`${service.title}: ${service.check}`}
              data-animate="scale-in"
              data-tilt
              data-delay={(["100","200","300","400","500"][index % 5]) as "100"|"200"|"300"|"400"|"500"}
            >
              <Image src={service.image} alt="" width={900} height={620} loading="lazy" unoptimized />
              <span className="service-number">0{index + 1}</span>
              <div className="service-card-copy">
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <strong>{service.check}<span aria-hidden="true">&#8594;</span></strong>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="section self-check-band" data-animate="fade-up">
        <div className="section-heading">
          <span>Informational self-checks</span>
          <h2>Not ready to talk yet?</h2>
          <p>
            Use a quick, private self-check to understand your patterns. Results are immediate, non-diagnostic,
            and not saved.
          </p>
        </div>
        <a className="primary-btn" href="/self-tests">Open self-checks</a>
      </section>

      <section className="section" id="blog">
        <div className="section-heading inline-heading" data-animate="fade-up">
          <div>
            <span>Wellbeing journal</span>
            <h2>Latest wellbeing reads.</h2>
          </div>
        </div>
        <div className="blog-grid">
          {posts.map((post, pIdx) => (
            <a
              className="blog-card blog-card-link"
              href={`/blog/${post.slug}`}
              key={post.id}
              aria-label={`Read article: ${post.title}`}
              data-animate="fade-up"
              data-tilt
              data-delay={(["100","200","300"][pIdx % 3]) as "100"|"200"|"300"}
            >
              <Image
                src={post.image_url || "https://images.unsplash.com/photo-1493836512294-502baa1986e2?auto=format&fit=crop&q=80&w=900&h=540"}
                alt=""
                width={900}
                height={540}
                unoptimized
              />
              <div>
                <span>{post.published_at ? new Date(post.published_at).toLocaleDateString("en-GB") : "Sample"}</span>
                <h3>{post.title}</h3>
                <p>{post.excerpt}</p>
              </div>
            </a>
          ))}
        </div>
        {posts.length === 0 ? (
          <div className="empty-state">
            <strong>New articles are coming soon.</strong>
            <p>Explore a self-check or contact the care coordinator in the meantime.</p>
          </div>
        ) : null}
      </section>

      <section className="contact-section" id="contact">
        <div className="contact-copy" data-animate="slide-left">
          <span>Contact Us</span>
          <h2>Your next step can be small.</h2>
          <p>
            Send a short message. A care coordinator will help with matching, fees, and available times.
            {contactSettings.emailIsPlaceholder || !hasEmail
              ? hasWhatsApp
                ? " WhatsApp is currently the best way to reach us."
                : " Use the private inquiry form while direct contact details are being updated."
              : " You can also reach us by email."}
          </p>
          <div className="contact-cta-stack">
            {hasWhatsApp ? (
              <a className="primary-btn" href={whatsappHref}>WhatsApp {contactSettings.displayPhone || "MindEase"}</a>
            ) : null}
            {hasPhone ? <a className="ghost-btn" href={callHref}>Call {contactSettings.displayPhone}</a> : null}
            {contactSettings.emailIsPlaceholder || !hasEmail ? (
              <span>{hasWhatsApp || hasPhone ? "Email contact coming soon" : "Direct contact details are being updated"}</span>
            ) : (
              <a className="ghost-btn" href={`mailto:${contactSettings.contactEmail}`}>
                Email {contactSettings.contactEmail}
              </a>
            )}
          </div>
          <div className="policy-note">
            <strong>Need urgent help?</strong> MindEase is not an emergency service. If someone is in immediate
            danger, contact local emergency services or go to the nearest hospital emergency department.
          </div>
        </div>
        <form className="contact-form" aria-label="Contact MindEase" action="/api/contact" method="post" data-animate="slide-right">
          {contactStatus === "sent" ? (
            <p className="form-status is-success" role="status" tabIndex={-1}>
              Your inquiry was sent. A coordinator will respond using the contact details you provided.
            </p>
          ) : null}
          {contactStatus === "error" ? (
            <p className="form-status is-error" role="alert" tabIndex={-1}>
              Your inquiry could not be sent. Check the required fields and try again.
            </p>
          ) : null}
          <label>
            Full name
            <input name="name" placeholder="Your name" required />
          </label>
          <label>
            WhatsApp, phone, or email
            <input name="contact" autoComplete="email" placeholder="Email or +92 3XX XXXXXXX" required />
          </label>
          <label>
            Preferred language
            <select name="preferredLanguage" defaultValue="Urdu">
              <option>Urdu</option>
              <option>English</option>
              <option>Punjabi</option>
              <option>Sindhi</option>
              <option>Pashto</option>
              <option>Other</option>
            </select>
          </label>
          <label>
            Preferred time
            <input name="preferredTime" placeholder="Evening, weekend, or flexible" />
          </label>
          <label>
            Message
            <textarea name="message" placeholder="How can our coordinator help?" required />
          </label>
          <label className="consent-check">
            <input name="consent" type="checkbox" required />
            <span>
              I understand this is not emergency support and consent to MindEase using my submitted contact
              details to respond to this inquiry.
            </span>
          </label>
          <button type="submit">Send inquiry</button>
        </form>
      </section>

      <HomeLeadPopup whatsappHref={whatsappHref} hasWhatsApp={hasWhatsApp} />

      <footer className="compliance-footer">
        <div className="footer-identity">
          <a className="footer-brand" href="#top"><Image src="/brand/mindease-app-icon.svg" alt="" width={36} height={36} /><span><strong>MindEase Online Clinic</strong><small>Confidential online therapy coordination.</small></span></a>
          <p>Privacy-conscious care coordination designed around informed consent, limited data collection, controlled access, and secure clinical records.</p>
        </div>
        <nav className="footer-link-group" aria-label="Clinic links"><strong>Clinic</strong><a href={whatsappHref}>{hasWhatsApp ? "WhatsApp" : "Contact"}</a><a href="/therapists">Therapists</a><a href="/self-tests">Self-checks</a><a href="/therapist/login">Therapist portal</a></nav>
        <nav className="footer-link-group" aria-label="Privacy and standards links"><strong>Privacy & standards</strong><a href="/privacy">Privacy notice</a><a href="/terms">Terms & clinical safety</a><a href="https://www.moitt.gov.pk/Legislations" target="_blank" rel="noreferrer">Pakistan MoITT legislation ↗</a><a href="https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/hipaa-online-tracking/index.html" target="_blank" rel="noreferrer">HHS health-data guidance ↗</a><a href="https://www.apa.org/practice/guidelines/record-keeping.html" target="_blank" rel="noreferrer">APA record-keeping guidance ↗</a><a href="https://www.who.int/publications/i/item/9789240025707" target="_blank" rel="noreferrer">WHO rights-based care ↗</a></nav>
        <div className="footer-legal"><span>© {new Date().getFullYear()} MindEase Online Clinic</span><span>External guidance informs our privacy and care design; links do not imply certification, endorsement, or that every referenced law applies in every jurisdiction.</span><a href="/admin">Admin login</a></div>
      </footer>
    </main>
  );
}
