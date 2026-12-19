import type { Metadata } from "next";
import Link from "next/link";
import { RegisteredDetails, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { contactRoutes, getPublicContactSettings, phoneHref } from "../site-settings";

export const metadata: Metadata = {
  title: "About and Contact",
  description: "What MindEase Online Clinic does, how therapist profiles are approved, how sessions work, and how to contact us.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About MindEase Online Clinic", description: "What we do, how sessions work, and how to contact us.", url: "/about", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};

export default async function AboutPage() {
  const settings = await getPublicContactSettings();
  const { whatsapp, phone, email } = contactRoutes(settings);
  const hasIdentity = Boolean(settings.registeredName || settings.businessRegistration || settings.businessAddress);
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main is-narrow" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">About</p>
          <h1>About MindEase</h1>
          <p>MindEase is an online clinic. We help people in Pakistan, and Pakistanis abroad, find a psychologist or therapist and meet them by video.</p>
        </header>
        <section><h2>What we do</h2><p>You can browse therapists yourself, or tell us what you need and a coordinator will suggest someone. The coordinator arranges the time and fee. Your therapist provides the care.</p></section>
        <section><h2>Who the therapists are</h2><p>A profile appears on this site only after the MindEase team approves it. Each profile shows the qualifications, experience, languages and fee the therapist has given us. Where a professional registration is listed, you can check it with the body that issued it. You are always welcome to ask a therapist about their training before you decide.</p><p><Link href="/therapists">See all therapists</Link></p></section>
        <section><h2>How a session works</h2><p>After you confirm a time, you get a private link for the session. The video room opens 15 minutes before the start. Payment is requested only after the therapist and time are confirmed.</p><p><Link href="/book">Book a session</Link></p></section>
        <section><h2>Your privacy</h2><p>Session notes stay with your therapist. Our <Link href="/privacy">privacy notice</Link> explains what is stored, where, and who can see it.</p></section>
        <section id="contact">
          <h2>Contact</h2>
          <dl className="contact-list">
            {whatsapp ? <div><dt>WhatsApp</dt><dd><a href={whatsapp}>{settings.displayPhone || `+${settings.whatsappNumber}`}</a></dd></div> : null}
            {phone ? <div><dt>Phone</dt><dd><a href={phoneHref(phone)}>{phone}</a></dd></div> : null}
            {email ? <div><dt>Email</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div> : null}
            <div><dt>Message</dt><dd><Link href="/#contact">Send a private message</Link></dd></div>
          </dl>
        </section>
        {hasIdentity ? <section><h2>Registered business</h2><RegisteredDetails settings={settings} /></section> : null}
        <p className="policy-callout">MindEase is not an emergency service. If someone is in immediate danger, contact local emergency services or go to the nearest hospital emergency department.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
