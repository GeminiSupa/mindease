import type { Metadata } from "next";
import TherapistDirectory from "./TherapistDirectory";
import { headers } from "next/headers";
import { getPublicContactSettings } from "../site-settings";
import { getLocalPricing } from "../local-currency";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { getApprovedTherapists } from "../therapist-data";

export const metadata: Metadata = {
  title: "Online Psychologists and Therapists in Pakistan",
  description: "Compare online psychologists and therapists in Pakistan by qualifications, focus, language and fee. View each profile and book a private session.",
  alternates: { canonical: "/therapists" },
  openGraph: {
    title: "Online Psychologists and Therapists in Pakistan | MindEase",
    description: "Compare online therapists by qualifications, focus, language and fee.",
    url: "/therapists",
    images: [{ url: "/therapists-og.png", alt: "Find a therapist with MindEase" }],
  },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TherapistsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string | string[] }>;
}) {
  const { country } = await searchParams;
  const [therapists, contactSettings, local] = await Promise.all([
    getApprovedTherapists(),
    getPublicContactSettings(),
    headers().then((list) => getLocalPricing(list, country)),
  ]);

  const whatsappNumber = contactSettings.whatsappNumber ?? "";

  return (
    <div className="dir-page">
      <SiteHeader tagline="Online Therapy" />
      <main id="main-content">
      <div className="dir-hero">
        <div className="dir-hero-inner" data-animate="fade-up">
          <h1>Online psychologists and therapists in Pakistan</h1>
          <p>
            Compare qualifications, focus, language and fee. Open a profile to read more, or book a session
            and we will confirm the time with you.
          </p>
          <div className="dir-hero-pills">
            <span>✓ Profiles approved by MindEase</span>
            <span>✓ Online sessions</span>
            <span>✓ Fees shown first</span>
          </div>
        </div>
      </div>

      {/* ── Directory ───────────────────────────────────────────── */}
      <div className="dir-body">
        <TherapistDirectory local={local} therapists={therapists} whatsappNumber={whatsappNumber} />
      </div>

      </main>
      <SiteFooter />
    </div>
  );
}
