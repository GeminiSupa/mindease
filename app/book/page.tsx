import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { getLocalPricing } from "../local-currency";
import { contactRoutes, getPublicContactSettings } from "../site-settings";
import { acceptsClients, getApprovedTherapists, getOpenSlots } from "../therapist-data";
import { focusAreas } from "../therapist-format";
import BookingForm from "./BookingForm";

export const metadata: Metadata = {
  title: "Book an Online Therapy Session",
  description: "Request an online session with a psychologist or therapist. Choose a therapist and time, send your details privately, and a MindEase coordinator confirms before you pay.",
  alternates: { canonical: "/book" },
  openGraph: { title: "Book an Online Therapy Session | MindEase", description: "Choose a therapist and time. We confirm before you pay.", url: "/book", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};

export default async function BookPage({ searchParams }: { searchParams: Promise<{ therapist?: string | string[]; country?: string | string[] }> }) {
  const params = await searchParams;
  const [therapists, slots, settings, local] = await Promise.all([
    getApprovedTherapists(), getOpenSlots(), getPublicContactSettings(), headers().then((list) => getLocalPricing(list, params.country)),
  ]);
  const open = therapists.filter(acceptsClients);
  const chosen = open.find((item) => item.slug === params.therapist);
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">Booking</p>
          <h1>Book an online session</h1>
          <p>Tell us who you would like to see and when. A coordinator confirms the therapist and time with you before any payment.</p>
        </header>
        <div className="book-layout">
          <BookingForm
            initialTherapistId={chosen?.id ?? ""}
            local={local}
            slots={slots.filter((slot) => open.some((item) => item.id === slot.therapist_id)).map((slot) => ({ id: slot.id, therapistId: slot.therapist_id, startsAt: slot.starts_at, endsAt: slot.ends_at }))}
            therapists={open.map((item) => ({
              id: item.id, name: item.full_name, title: item.title, focus: focusAreas(item.specialization, 3),
              fee: Number(item.session_fee) || 0, currency: item.currency || "PKR",
            }))}
            whatsapp={contactRoutes(settings).whatsapp}
          />
          <aside className="book-steps" aria-label="What happens next">
            <h2>What happens next</h2>
            <ol>
              <li><strong>We check your request</strong><span>A coordinator contacts you on the number you give.</span></li>
              <li><strong>You confirm</strong><span>You agree the therapist, time and fee together.</span></li>
              <li><strong>You pay</strong><span>Only after the session is confirmed. Never share a PIN or one-time code.</span></li>
              <li><strong>You join online</strong><span>You get a private link. The video room opens 15 minutes before the start.</span></li>
            </ol>
            <h2>Before you choose</h2>
            <ul>
              <li><Link href="/blog/psychologist-fee-in-pakistan">How much does online therapy cost in Pakistan?</Link></li>
              <li><Link href="/blog/therapy-in-urdu-online">What to expect from therapy in Urdu</Link></li>
              <li><Link href="/blog/online-psychologist-in-pakistan">How to choose an online psychologist</Link></li>
            </ul>
            <p>MindEase is not an emergency service. If someone is in immediate danger, contact local emergency services or go to the nearest hospital.</p>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
