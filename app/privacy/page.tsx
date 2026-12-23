import type { Metadata } from "next";
import Link from "next/link";
import { RegisteredDetails, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { contactRoutes, getPublicContactSettings, phoneHref } from "../site-settings";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "What MindEase collects, where mental health records are stored, who can see them, and how to ask for a copy, a correction or deletion.",
  alternates: { canonical: "/privacy" },
};

// Every statement here describes what the website and database do today. Change it when they change.
export default async function PrivacyPage() {
  const settings = await getPublicContactSettings();
  const { whatsapp, phone, email } = contactRoutes(settings);
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main is-narrow policy-text" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">Effective 19 December 2026</p>
          <h1>Privacy notice</h1>
          <p>Mental health information is personal. This page explains what we collect, where it is stored, who can see it, and what you can ask us to do.</p>
        </header>

        <section>
          <h2>In short</h2>
          <ul>
            <li>Your therapist&rsquo;s session notes are for your therapist. The MindEase staff dashboard does not show them.</li>
            <li>Records are stored in a protected database. Clinical files are never public.</li>
            <li>We do not sell your information.</li>
            <li>Your self-check answers stay on your own device.</li>
          </ul>
        </section>

        <section>
          <h2>What we collect</h2>
          <ul>
            <li><strong>When you book or write to us:</strong> your name, phone or WhatsApp number, email if you give it, language, preferred time, the therapist you chose, what you tell us about your concern, and how you heard about us if you answer that question.</li>
            <li><strong>When you leave contact details in a pop-up or to see a self-check result:</strong> your contact details, and your name, city and the kind of help you want if you give them. We do not record your self-check answers, your result, or which self-check you took. We also keep the page you came from, campaign links, device type, browser language, timezone, an approximate location, and a shortened network address with a coded version of it. We do not keep your full IP address in that record.</li>
            <li><strong>When you have sessions:</strong> appointment times, your session link, and payment details.</li>
            <li><strong>When your therapist keeps a clinical record:</strong> intake information, goals and treatment plans, session notes, assessment results, risk records, documents, and your consents.</li>
            <li><strong>When you leave a review:</strong> your rating, your words, and the name you choose to show. We publish a review only with your permission, and you can ask us to remove it.</li>
          </ul>
        </section>

        <section>
          <h2>Where mental health information is stored</h2>
          <p>Accounts, bookings, clinical records and files are kept in a database and file store run for us by Supabase. Supabase states that it encrypts customer data when stored (AES-256) and while it travels over the internet (TLS). The website itself runs on Vercel.</p>
          <p>The website has no public access to clinical records. Every request goes through our server, which first checks who is signed in and what they are allowed to see. Clinical documents are in a private store. They open through temporary links that stop working after a few minutes.</p>
        </section>

        <section>
          <h2>Who can see it</h2>
          <ul>
            <li><strong>Your therapist</strong> sees the records of their own clients only. Psychotherapy notes can be opened only by the therapist who wrote them.</li>
            <li><strong>The MindEase care team</strong> sees your contact details, booking messages, appointments, payments, goals and treatment plan, and the dates of signed notes. They use this to arrange your care. The staff dashboard does not show session notes, clinical formulation or risk records.</li>
            <li><strong>You</strong> can sign in to a client portal, if one is set up for you, to see your appointments and the items your therapist shares.</li>
            <li><strong>Technical administration:</strong> whoever manages the database for MindEase has technical access to what is stored in it. This is needed to run and repair the service.</li>
          </ul>
          <p>We keep a log of important actions, such as opening a treatment plan. The log records who did what and when. It does not copy clinical text.</p>
          <p>Information may have to be shared without your permission if someone&rsquo;s safety is at serious risk or the law requires it.</p>
        </section>

        <section>
          <h2>Video sessions</h2>
          <p>Sessions take place on Google Meet, Jitsi Meet, or another link your therapist provides. The video goes through that service, under its own privacy terms. Our website has no feature to record sessions, and we ask clients not to record them.</p>
          <p>If Google Calendar is used, the event is called &ldquo;MindEase session&rdquo;. It does not mention your concern. Your email may be added so you receive the invitation.</p>
        </section>

        <section>
          <h2>AI writing help for therapists</h2>
          <p>A therapist may choose to use an AI tool to turn their own short notes into a draft. When they do, the text they typed is sent to an outside AI service. Email addresses and long phone numbers are removed first, but other details in the text are not removed automatically. The therapist reads and corrects the draft before it is saved. You can ask your therapist not to use this tool for you.</p>
          <p>AI is not used to diagnose you or to decide about your care.</p>
        </section>

        <section>
          <h2>Other services</h2>
          <ul>
            <li><strong>WhatsApp:</strong> if you message us there, WhatsApp&rsquo;s own terms apply to the chat. Please do not send detailed medical history by WhatsApp.</li>
            <li><strong>Payments:</strong> we keep the transaction ID, amount and date so we can confirm your fee. We never ask for your JazzCash PIN or one-time codes.</li>
            <li><strong>Images and fonts:</strong> some pictures, and the text font, load from other websites. Those websites can see your IP address, as with any web page.</li>
          </ul>
        </section>

        <section>
          <h2>Cookies and your device</h2>
          <p>We use cookies to keep you signed in to the client, therapist or admin area, and one cookie to remember that you already left your contact details. Your browser may also remember that you closed a pop-up. We guess your country from your connection to show an approximate fee in your currency.</p>
          <p>We use Vercel Web Analytics to count visits to our public pages, including self-check pages, and how many people book or leave their details. It does not use cookies, and we do not link these counts to your name or contact details. It sees the page address, the site you came from, your approximate location, and your device and browser type. Dashboards, session links and other private pages are not counted.</p>
        </section>

        <section>
          <h2>How long we keep information</h2>
          <p>We do not delete records automatically. Clinical records are kept because you or your therapist may need them later, and professional or legal duties may apply. You can ask us to delete booking messages, contact details and reviews. If we must keep something, we will tell you why.</p>
        </section>

        <section>
          <h2>What you can ask for</h2>
          <ul>
            <li>A copy of the information we hold about you</li>
            <li>A correction if something is wrong</li>
            <li>Deletion, or to stop being contacted</li>
            <li>To change or withdraw a consent you gave</li>
          </ul>
          <p>You can do this from the client portal, or contact us. We may need to check who you are first.</p>
          <p>
            {email ? <>Email <a href={`mailto:${email}`}>{email}</a>. </> : null}
            {phone ? <>Call <a href={phoneHref(phone)}>{phone}</a>. </> : null}
            {whatsapp ? <><a href={whatsapp}>Message us on WhatsApp</a>. </> : null}
            <Link href="/#contact">Send a message through the website</Link>.
          </p>
        </section>

        {settings.registeredName || settings.businessAddress ? <section><h2>Who is responsible</h2><RegisteredDetails settings={settings} /></section> : null}

        <p className="policy-callout">No online service can promise perfect security. MindEase does not claim HIPAA certification. Which privacy laws apply depends on where you, your therapist and our service providers are.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
