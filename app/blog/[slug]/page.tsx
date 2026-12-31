import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { blogLang, blogLanguages, type BlogLang } from "../languages";
import { getAllPublishedBlogPosts, getBlogPostBySlug, lastChanged, relatedPosts, translationsOf } from "../posts";
import { getLocalPricing } from "../../local-currency";
import { feeWithLocal } from "../../local-price";
import { SITE_NAME, SITE_URL } from "../../seo";
import { contactRoutes, getPublicContactSettings } from "../../site-settings";
import { BrandMark, BrandName } from "../../components/Brand";
import { JsonLd, SiteFooter } from "../../components/SiteChrome";
import TherapistPhoto from "../../components/TherapistPhoto";
import { acceptsClients, getApprovedTherapists, matchesFirst } from "../../therapist-data";
import { cleanLanguages, experienceLabel } from "../../therapist-format";
import { inSentence, topics } from "../../therapy/topics";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Turns [text](/path) and [text](https://...) into links, **text** into bold and *text* into italics. Any other address stays plain text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\((?:\/|https:\/\/)[^)\s]*\)|\*\*[^*\n]+\*\*|\*[^*\s](?:[^*\n]*[^*\s])?\*)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 && part.startsWith("**")) return <strong key={index}><Inline text={part.slice(2, -2)} /></strong>;
        if (index % 2 && part.startsWith("*")) return <em key={index}><Inline text={part.slice(1, -1)} /></em>;
        const match = part.match(/^\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)$/);
        if (!match) return part;
        return match[2].startsWith("/")
          ? <Link key={index} href={match[2]}>{match[1]}</Link>
          : <a href={match[2]} key={index} rel="noreferrer" target="_blank">{match[1]}</a>;
      })}
    </>
  );
}

const plainText = (text: string) => text.replace(/\[([^\]]+)\]\((?:\/|https:\/\/)[^)\s]*\)/g, "$1").replace(/(\*{1,2})(\S(?:[^*]*\S)?)\1/g, "$2");

/** Splits an article into blocks. A heading may sit directly above its list, without an empty line. */
const blocksOf = (body: string) => body.trim().replace(/\r\n/g, "\n").replace(/^(\*\*[^*\n]+\*\*)\n(?!\n)/gm, "$1\n\n").split(/\n\n+/).map((block) => block.trim());

/** Questions under the language's "Frequently asked questions" heading, written as "Question? Answer." paragraphs. */
function faqEntries(body: string, lang: BlogLang) {
  const blocks = blocksOf(body);
  const heading = `**${blogLanguages[lang].faq}**`.toLowerCase();
  const start = blocks.findIndex((block) => block.toLowerCase() === heading);
  if (start === -1) return [];

  const entries: Array<{ question: string; answer: string }> = [];
  for (const block of blocks.slice(start + 1)) {
    if (/^\*\*[^*]+\*\*$|^###\s/.test(block)) break;
    // Latin and Urdu question marks are followed by a space; the Chinese and Japanese one is not.
    const match = /^(.+?(?:[?؟](?=\s)|？))\s*([\s\S]+)$/.exec(block);
    if (match) entries.push({ question: plainText(match[1]), answer: plainText(match[2]) });
  }
  return entries;
}

function BlogBody({ body }: { body: string }) {
  const blocks = blocksOf(body);

  return (
    <div className="blog-article-body">
      {blocks.map((block, index) => {
        const trimmed = block.trim();

        if (/^\*\*[^*]+\*\*$/.test(trimmed)) {
          return <h2 key={index}>{trimmed.slice(2, -2)}</h2>;
        }

        if (/^### [^\n]+$/.test(trimmed)) return <h3 key={index}>{trimmed.slice(4)}</h3>;
        if (trimmed === "---") return <hr key={index} />;

        const picture = /^!\[([^\]]*)\]\(((?:\/(?!\/)|https:\/\/)[^)\s]+)\)(?:\n([^\n]+))?$/.exec(trimmed);
        if (picture) {
          return (
            <figure key={index}>
              <Image alt={picture[1]} height={720} loading="lazy" src={picture[2]} unoptimized width={1200} />
              {picture[3] ? <figcaption>{picture[3]}</figcaption> : null}
            </figure>
          );
        }

        const lines = trimmed.split("\n");

        if (lines.every((line) => line.startsWith("> "))) {
          return <blockquote key={index}>{lines.map((line, lineIndex) => <p key={lineIndex}><Inline text={line.slice(2)} /></p>)}</blockquote>;
        }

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
            <ol key={index} start={parseInt(lines[0], 10)}>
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

  const languages = translationsOf(post, await getAllPublishedBlogPosts());

  const title = post.seo_title ?? post.title;
  const description = post.seo_description ?? post.excerpt;

  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}`, ...(Object.keys(languages).length ? { languages: { ...languages, ...(languages.en ? { "x-default": languages.en } : {}) } } : {}), types: { "application/rss+xml": "/feed.xml" } },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/blog/${post.slug}`,
      publishedTime: post.published_at,
      locale: blogLanguages[blogLang(post)].locale.replace("-", "_"),
      images: post.image_url ? [{ url: post.image_url }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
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

  const lang = blogLang(post);
  const words = blogLanguages[lang];
  const isEnglish = lang === "en";
  const topic = topics.find((item) => item.slug === post.topic);
  const [approved, local, posts, settings] = await Promise.all([
    getApprovedTherapists(), headers().then((list) => getLocalPricing(list)), getAllPublishedBlogPosts(), getPublicContactSettings(),
  ]);
  const therapists = matchesFirst(approved.filter((item) => acceptsClients(item) && (!topic || topic.match.test(item.specialization ?? "")) && (!words.mustSpeak || cleanLanguages(item.languages).some((language) => words.mustSpeak!.test(language)))), topic?.first)
    .slice(0, 4);
  const related = relatedPosts(post, posts);
  const translations = Object.entries(translationsOf(post, posts)).filter(([code]) => code !== lang) as Array<[BlogLang, string]>;
  const { whatsapp, email } = contactRoutes(settings);
  const askHref = whatsapp ? `${whatsapp}?text=${encodeURIComponent(words.message(post.title))}` : "";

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
    dateModified: lastChanged(post)?.toISOString(),
    mainEntityOfPage: articleUrl,
    inLanguage: lang,
    author: credit?.[1] === "Written by" ? clinician : { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/mindease-app-icon.png` },
    },
  };

  const faq = faqEntries(post.body ?? "", lang);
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

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: words.homeLabel, item: `${SITE_URL}${words.home}` },
      { "@type": "ListItem", position: 2, name: words.allArticles, item: `${SITE_URL}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: articleUrl },
    ],
  };

  return (
    <>
    <main className="blog-page" dir={words.dir} id="main-content" lang={lang}>
      <JsonLd data={breadcrumbs} />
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
              <small>{words.kicker}</small>
            </span>
          </Link>
          <div className="nav-links">
            <Link href={words.home || "/"}>{words.homeLabel}</Link>
            <Link href="/therapists">{words.therapists}</Link>
            {isEnglish ? <Link href="/self-tests">Self-checks</Link> : null}
            <Link href="/#contact">{words.contact}</Link>
          </div>
        </nav>

        <div className="blog-article-shell">
          <Link className="blog-back-link" href="/blog">
            {words.allArticles}
          </Link>
          <span className="blog-article-date">
            {post.published_at
              ? new Date(post.published_at).toLocaleDateString(words.locale, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : words.kicker}
          </span>
          <h1>{post.title}</h1>
          <p>{credit ? <>{credit[1]} <Link href={credit[3]}>{credit[2]}</Link></> : <>{words.publishedBy} <Link href="/about">{SITE_NAME}</Link></>}</p>
          {post.excerpt ? <p className="blog-article-excerpt">{post.excerpt}</p> : null}
          <div className="blog-hero-actions">
            <Link className="primary-btn" href="/book">{words.book}</Link>
            {askHref ? <a className="ghost-btn" href={askHref}>{words.whatsapp}</a> : null}
            <Link className="ghost-btn" href={topic && isEnglish ? `/therapy/${topic.slug}` : "/therapists"}>{words.seeTherapists}</Link>
          </div>
          <p className="blog-hero-note">{words.heroNote}</p>
          {translations.length ? <p className="blog-hero-note">{words.alsoIn} {translations.map(([code, href]) => <Link href={href} hrefLang={code} key={code} lang={code}>{blogLanguages[code].name}</Link>)}</p> : null}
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
              <h2 id="blog-therapists-title">{topic && isEnglish ? "Therapists who can help" : words.therapistsTitle}</h2>
              {!isEnglish ? <p>{words.therapistsText}</p> : topic ? <p>They list {inSentence(topic)} or a related area as a focus. <Link href={`/therapy/${topic.slug}`}>See how therapy works for {inSentence(topic)}</Link>.</p> : <p>{words.therapistsText} <Link href="/therapists">Compare all therapists in Pakistan and abroad</Link>.</p>}
              <div>
                {therapists.map((item) => (
                  <Link href={`/therapists/${item.slug}`} key={item.id}>
                    <TherapistPhoto name={item.full_name} size={56} src={item.profile_image_url} />
                    <span>
                      <strong>{item.full_name}</strong>
                      {isEnglish ? <small>{item.title}</small> : null}
                      {Number(item.session_fee) > 0 ? <small>{feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local)} {words.perSession}</small> : null}
                      <small>{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", ")].filter(Boolean).join(" · ")}</small>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section className="blog-ask" aria-labelledby="blog-ask-title">
            <h2 id="blog-ask-title">{words.askTitle}</h2>
            <p>{words.askText}</p>
            <div className="blog-article-actions">
              {askHref ? <a className="primary-btn" href={askHref}>{words.whatsapp}</a> : null}
              <Link className={askHref ? "ghost-btn" : "primary-btn"} href="/book">{words.book}</Link>
              {email ? <a className="ghost-btn" href={`mailto:${email}`}>{words.email}</a> : null}
              {isEnglish ? <Link className="ghost-btn" href={topic?.selfCheck ? `/self-tests/${topic.selfCheck[0]}` : "/self-tests"}>Try a self-check</Link> : null}
            </div>
          </section>
          {related.length ? (
            <nav className="blog-related" aria-labelledby="blog-related-title">
              <h2 id="blog-related-title">{words.related}</h2>
              <ul>{related.map((item) => <li key={item.slug}><Link href={`/blog/${item.slug}`}>{item.title}</Link></li>)}</ul>
            </nav>
          ) : null}
          <p className="blog-article-notice">{words.notice}</p>
        </article>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
