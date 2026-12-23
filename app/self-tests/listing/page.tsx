import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { BrandMark, BrandName } from "../../components/Brand";
import { assessments } from '../assessments';

export const metadata: Metadata = {
  title: 'Mental Health Self-Check Directory',
  description: 'Browse private self-checks for anxiety, low mood, stress, marriage, in-laws, anger, faith, sleep, and more.',
  alternates: { canonical: '/self-tests/listing' },
};

export default function SelfTestsListingPage() {
  return (
    <main className="directory-page" id="main-content">
      <section className="test-hero">
        <nav className="site-nav" aria-label="Self-check navigation">
          <Link className="brand" href="/">
            <BrandMark />
            <span>
              <strong><BrandName /></strong>
              <small>Self-checks</small>
            </span>
          </Link>
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/therapists">Therapists</Link>
            <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/#contact">Contact</Link>
          </div>
        </nav>

        <div className="test-hero-layout">
          <div className="directory-copy">
            <span className="eyebrow">Private, informational self-checks</span>
            <h1>Pause, notice a pattern, and find a useful next step.</h1>
            <p>Choose a quick check, and answer five plain-language questions. To see your result, you leave an email or WhatsApp number. Your answers are never sent to MindEase.</p>
            <div className="test-trust-row" aria-label="Self-check details">
              <span>About 2 minutes</span>
              <span>Answers stay on this device</span>
              <span>Not a diagnosis</span>
            </div>
          </div>
          <div className="test-hero-media">
            <Image
              src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=85&w=900&h=700"
              alt="A person in a calm reflective moment"
              width={900}
              height={700}
              priority
              unoptimized
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }}
            />
            <div>
              <strong>{assessments.length} guided checks</strong>
              <span>Choose the one that fits today.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ position: 'relative' }}>
        <div className="section-heading">
          <span>Mental health self-checks</span>
          <h2>Choose a focus area</h2>
          <p>All checks are private and informational. Use them as a conversation starter with a therapist, not as a diagnosis.</p>
        </div>

        <div
          className="therapist-grid"
          style={{ marginTop: '28px' }}
        >
          {assessments.map((test) => (
            <article className="therapist-card" key={test.id}>
              <div>
                <span className="eyebrow" style={{ marginBottom: '6px', display: 'block' }}>{test.category}</span>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', lineHeight: 1.3 }}>{test.title}</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.55, margin: 0 }}>{test.description}</p>
              </div>
              <div className="card-footer" style={{ marginTop: 'auto' }}>
                <span style={{ color: 'var(--muted)', fontSize: '0.82rem', fontWeight: 850 }}>~2 minutes</span>
                <Link className="primary-btn" href={`/self-tests/${test.id}`} style={{ minWidth: '100px' }}>Start check</Link>
              </div>
            </article>
          ))}
        </div>

      </section>

      <footer className="simple-footer" aria-label="MindEase links">
        <strong>MindEase Online Clinic</strong>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/therapists">Therapists</Link>
          <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/#contact">Contact</Link>
          <Link href="/therapist/login">Therapist portal</Link>
        </nav>
      </footer>
    </main>
  );
}
