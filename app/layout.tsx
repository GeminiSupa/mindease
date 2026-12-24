import type { Metadata } from "next";
import { Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import "./dashboard.css";
import "./brand-refresh.css";
import "./trust-pages.css";
import "./guide-pages.css";
import { countries } from "./abroad/countries";
import HelpChat from "./components/HelpChat";
import ScrollAnimations from "./components/ScrollAnimations";
import SiteAnalytics from "./components/SiteAnalytics";
import { contactRoutes, getPublicContactSettings } from "./site-settings";
import { SITE_NAME, SITE_URL } from "./seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Served from our own domain. Browsers fetch it only on pages that contain Urdu text.
const urduFont = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  variable: "--font-urdu",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["Jameel Noori Nastaleeq", "Urdu Typesetting", "Tahoma", "sans-serif"],
});

const metadataBase = new URL(SITE_URL);

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: SITE_NAME,
    template: "%s | MindEase",
  },
  description:
    "Private online therapy sessions with psychologists and therapists in Pakistan and abroad.",
  applicationName: SITE_NAME,
  category: "health",
  keywords: [
    "online therapy Pakistan",
    "online psychologist Pakistan",
    "mental health therapist",
    "Urdu therapy online",
    "clinical psychologist online",
  ],
  verification: {
    google: "bKFKY0iWJq1rU7Yf6BRQ4_2WIh9L62O6fLYZtE5pXkg",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon.png", type: "image/png", sizes: "96x96" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  openGraph: {
    title: SITE_NAME,
    description:
      "Book confidential online therapy with qualified psychologists and therapists.",
    url: "/",
    siteName: SITE_NAME,
    locale: "en_PK",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "MindEase Online Clinic" }],
  },
  twitter: {
    card: "summary_large_image",
    // Title, text and image come from each page's own Open Graph details.
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const contactSettings = await getPublicContactSettings();
  const { phone, email } = contactRoutes(contactSettings);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/brand/mindease-app-icon.png`,
        description: "Online therapy with psychologists and therapists in Pakistan and abroad.",
        areaServed: ["Pakistan", ...countries.map((country) => country.areaName)].map((name) => ({ "@type": "Country", name })),
        // Only what an admin has filled in is published here.
        ...(contactSettings.registeredName ? { legalName: contactSettings.registeredName } : {}),
        ...(contactSettings.businessAddress ? { address: contactSettings.businessAddress } : {}),
        ...(phone ? { telephone: phone } : {}),
        ...(email ? { email } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en",
      },
    ],
  };

  return (
    <html className={urduFont.variable} lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c") }} />
        <a className="skip-link" href="#main-content">Skip to main content</a>
        {children}
        <HelpChat whatsappNumber={contactSettings.whatsappNumber} />
        <ScrollAnimations />
        <SiteAnalytics />
      </body>
    </html>
  );
}
