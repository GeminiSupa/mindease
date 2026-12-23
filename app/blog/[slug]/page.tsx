import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "../posts";
import { getLocalPricing } from "../../local-currency";
import { feeWithLocal } from "../../local-price";
import { SITE_NAME, SITE_URL } from "../../seo";
import { BrandMark, BrandName } from "../../components/Brand";
import { SiteFooter } from "../../components/SiteChrome";
import TherapistPhoto from "../../components/TherapistPhoto";
import { acceptsClients, getApprovedTherapists } from "../../therapist-data";
import { cleanLanguages, experienceLabel } from "../../therapist-format";
import { topics } from "../../therapy/topics";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Turns [text](/path) into a link. Only site paths are linked; anything else stays plain text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/[^)\s]*\))/g);

  return (
    <>
      {parts.map((part, index) => {
        const match = part.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/);
        return match ? (
          <Link key={index} href={match[2]}>
            {match[1]}
          </Link>
        ) : (
          part
        );
      })}
    </>
  );
}

const plainText = (text: string) => text.replace(/\[([^\]]+)\]\(\/[^)\s]*\)/g, "$1");

/** Questions under a "Frequently asked questions" heading, written as "Question? Answer." paragraphs. */
function faqEntries(body: string) {
  const blocks = body.trim().split(/\n\n+/).map((block) => block.trim());
  const start = blocks.findIndex((block) => /^\*\*Frequently asked questions\*\*$/i.test(block));
  if (start === -1) return [];

  const entries: Array<{ question: string; answer: string }> = [];
  for (const block of blocks.slice(start + 1)) {
    if (block.startsWith("**")) break;
    const split = block.indexOf("? ");
    if (split === -1) continue;
    entries.push({ question: plainText(block.slice(0, split + 1)), answer: plainText(block.slice(split + 2)) });
  }
  return entries;
}

function BlogBody({ body }: { body: string }) {
  const blocks = body.trim().split(/\n\n+/);

  return (
    <div className="blog-article-body">
      {blocks.map((block, index) => {
        const trimmed = block.trim();

        if (trimmed.startsWith("**") && trimmed.endsWith("**")) {
          return <h2 key={index}>{trimmed.slice(2, -2)}</h2>;
        }

        const lines = trimmed.split("\n");

        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index}>
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}><Inline text={line.slice(2)} /></li>
              ))}
            </ul>
          );
        }

        if (lines.every((line) => /^\d+\.\s/.test(line))) {
          return (
            <ol key={index}>
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}><Inline text={line.replace(/^\d+\.\s/, "")} /></li>
              ))}
            </ol>
          );
        }

        return <p key={index}><Inline text={trimmed} /></p>;
      })}
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    return { title: "Article not found", robots: { index: false } };
  }

  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}`, types: { "application/rss+xml": "/feed.xml" } },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      url: `/blog/${post.slug}`,
      publishedTime: post.published_at,
      images: post.image_url ? [{ url: post.image_url }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: post.image_url ? [post.image_url] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const topic = topics.find((item) => item.slug === post.topic);
  const [approved, local] = await Promise.all([getApprovedTherapists(), headers().then((list) => getLocalPricing(list))]);
  const therapists = approved
    .filter((item) => acceptsClients(item) && (!topic || topic.match.test(item.specialization ?? "")))
    .slice(0, 4);

  const articleUrl = `${SITE_URL}/blog/${post.slug}`;
  // Editors may credit a participating clinician using a first-line profile link.
  const body = post.body ?? "";
  const credit = /^(Written by|Clinically reviewed by): \[([^\]\r\n]+)\]\((\/therapists\/[a-z0-9-]+)\)\s*(?:\r?\n|$)/.exec(body);
  const articleBody = credit ? body.slice(credit[0].length) : body;
  const clinician = credit && { "@type": "Person", name: credit[2], url: SITE_URL + credit[3] };
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: post.image_url ? new URL(post.image_url, SITE_URL).toString() : undefined,
    datePublished: post.published_at,
    dateModified: post.published_at,
    mainEntityOfPage: articleUrl,
    author: credit?.[1] === "Written by" ? clinician : { "@type": "Organization", name: SITE_NAME },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/mindease-app-icon.png` },
    },
  };

  const faq = faqEntries(post.body ?? "");
  const faqSchema = faq.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }
    : null;

  return (
    <>
    <main className="blog-page" id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replaceAll("<", "\\u003c") }}
      />
      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replaceAll("<", "\\u003c") }}
        />
      ) : null}
      <section className="blog-hero">
        <nav className="site-nav" aria-label="Blog navigation">
          <Link className="brand" href="/">
            <BrandMark />
            <span>
              <strong><BrandName /></strong>
              <small>Wellbeing journal</small>
            </span>
          </Link>
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/therapists">Therapists</Link>
            <Link href="/self-tests">Self-checks</Link>
            <Link href="/#contact">Contact</Link>
          </div>
        </nav>

        <div className="blog-article-shell">
          <Link className="blog-back-link" href="/#blog">
            Back to latest reads
          </Link>
          <span className="blog-article-date">
            {post.published_at
              ? new Date(post.published_at).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "Wellbeing journal"}
          </span>
          <h1>{post.title}</h1>
          <p>{credit ? <>{credit[1]} <Link href={credit[3]}>{credit[2]}</Link></> : <>Published by <Link href="/about">{SITE_NAME}</Link></>}</p>
          {post.excerpt ? <p className="blog-article-excerpt">{post.excerpt}</p> : null}
          <div className="blog-hero-actions">
            <Link className="primary-btn" href="/book">Book a session</Link>
            <Link className="ghost-btn" href={topic ? `/therapy/${topic.slug}` : "/therapists"}>See therapists and fees</Link>
          </div>
          <p className="blog-hero-note">Private video sessions. You confirm the therapist, time and fee before you pay.</p>
        </div>
      </section>

      <section className="section blog-article-section">
        <article className="blog-article">
          <Image
            src={
              post.image_url ||
              "https://images.unsplash.com/photo-1493836512294-502baa1986e2?auto=format&fit=crop&q=80&w=1200&h=720"
            }
            alt=""
            width={1200}
            height={720}
            className="blog-article-image"
            priority
            unoptimized
          />
          <BlogBody body={articleBody} />
          {post.slug === "family-counselling-divorce-rate-pakistan" ? (
            <aside className="blog-source-note" aria-label="Article source">
              <strong>Source</strong>
              <p>
                Pakistan Bureau of Statistics, 2023 Population and Housing Census, Table 6.
                Figures were calculated from the national marital-status totals for people aged 15 and above.
              </p>
              <a
                href="https://www.pbs.gov.pk/sites/default/files/population/2023/tables/table_6_national.pdf"
                target="_blank"
                rel="noreferrer"
              >
                View the official census table
              </a>
            </aside>
          ) : null}
          {therapists.length ? (
            <section className="blog-therapists" aria-labelledby="blog-therapists-title">
              <h2 id="blog-therapists-title">{topic ? "Therapists who can help" : "Talk to a therapist online"}</h2>
              {topic ? <p>They list {topic.name.toLowerCase()} or a related approach as a focus. <Link href={`/therapy/${topic.slug}`}>See how therapy works for {topic.name.toLowerCase()}</Link>.</p> : <p>These therapists are taking online requests. <Link href="/therapists">Compare all therapists in Pakistan and abroad</Link>.</p>}
              <div>
                {therapists.map((item) => (
                  <Link href={`/therapists/${item.slug}`} key={item.id}>
                    <TherapistPhoto name={item.full_name} size={56} src={item.profile_image_url} />
                    <span>
                      <strong>{item.full_name}</strong>
                      <small>{item.title}</small>
                      {Number(item.session_fee) > 0 ? <small>{feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local)} per session</small> : null}
                      <small>{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", ")].filter(Boolean).join(" · ")}</small>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <div className="blog-article-actions">
            <Link className="ghost-btn" href="/therapists">Compare therapists and fees</Link>
            <Link className="ghost-btn" href="/therapy">Explore therapy by concern</Link>
            <Link className="primary-btn" href="/book">
              Book a session
            </Link>
            <Link className="ghost-btn" href="/self-tests">
              Try a self-check
            </Link>
          </div>
        </article>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
