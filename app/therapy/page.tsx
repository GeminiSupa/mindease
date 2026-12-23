import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { topics } from "./topics";

export const metadata: Metadata = {
  title: "What Online Therapy Can Help With",
  description: "Online therapy for anxiety, depression, marriage and relationships, children and families, stress, trauma, grief and intimacy problems, with therapists in Pakistan and abroad.",
  alternates: { canonical: "/therapy" },
  openGraph: { title: "What Online Therapy Can Help With | MindEase", description: "Find the concern closest to yours and the therapists who work with it.", url: "/therapy", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};

export default function TherapyIndex() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">What we help with</p>
          <h1>What online therapy can help with</h1>
          <p>Choose what is closest to your situation. You do not need a diagnosis, and you can change direction later.</p>
        </header>
        <div className="topic-grid">
          {topics.map((topic) => <Link href={`/therapy/${topic.slug}`} key={topic.slug}><h2>{topic.name}</h2><p>{topic.description.split(". ")[0].replace(/\.$/, "")}.</p><span>Read more</span></Link>)}
        </div>
        <div className="page-band"><div><h2>Not sure where you fit?</h2><p>Tell us in a sentence or two. A coordinator will suggest a therapist for free.</p></div><Link className="page-btn" href="/book">Book a session</Link></div>
      </main>
      <SiteFooter />
    </div>
  );
}
