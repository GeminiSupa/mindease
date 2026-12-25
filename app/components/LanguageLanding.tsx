import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { countries } from "../abroad/countries";
import { blogLang, blogLanguages } from "../blog/languages";
import { getAllPublishedBlogPosts } from "../blog/posts";
import { homeLanguages, languagePages, type LanguagePage } from "../language-pages";
import { getLocalPricing } from "../local-currency";
import { feeWithLocal } from "../local-price";
import { SITE_URL } from "../seo";
import { contactRoutes, getPublicContactSettings } from "../site-settings";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "./SiteChrome";
import TherapistPhoto from "./TherapistPhoto";

export function languageMetadata(lang: LanguagePage["lang"]): Metadata {
  const { title, description, keywords, path } = languagePages[lang];
  return {
    title, description, keywords, alternates: { canonical: path, languages: homeLanguages },
    openGraph: { title: `${title} | MindEase`, description, url: path, locale: blogLanguages[lang].locale.replace("-", "_"), images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

/** A landing page in Urdu, Chinese or Japanese. The header and footer stay in English. */
export default async function LanguageLanding({ lang }: { lang: LanguagePage["lang"] }) {
  const page = languagePages[lang];
  const words = blogLanguages[lang];
  const [all, local, posts, settings] = await Promise.all([
    getApprovedTherapists(), headers().then((list) => getLocalPricing(list)), getAllPublishedBlogPosts(), getPublicContactSettings(),
  ]);
  const { whatsapp, email } = contactRoutes(settings);
  const askHref = whatsapp ? `${whatsapp}?text=${encodeURIComponent(words.message(page.title))}` : "";
  const therapists = all.filter((item) => acceptsClients(item) && cleanLanguages(item.languages).some((language) => words.mustSpeak?.test(language)));
  const articles = posts.filter((post) => page.articleLangs.includes(blogLang(post)));
  const fees = therapists.filter((item) => (item.currency ?? "PKR") === "PKR").map((item) => Number(item.session_fee)).filter((fee) => fee > 0);
  const facts = fees.length ? [...page.facts, [page.feeLabel, feeWithLocal(Math.min(...fees), "PKR", local)]] : page.facts;
  const actions = (
    <div className="page-actions">
      {askHref ? <a className="page-btn" href={askHref}>{words.whatsapp}</a> : null}
      <Link className={askHref ? "page-btn is-quiet" : "page-btn"} href="/book">{words.book}</Link>
      {email ? <a className="page-btn is-quiet" href={`mailto:${email}`}>{words.email}</a> : null}
    </div>
  );

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebPage", "@id": `${SITE_URL}${page.path}`, url: `${SITE_URL}${page.path}`, name: page.title, description: page.description, inLanguage: lang, isPartOf: { "@id": `${SITE_URL}/#website` } },
          { ...faqData(page.questions), inLanguage: lang },
        ],
      }} />
      <SiteHeader />
      <main className="site-main guide-page" dir={words.dir} id="main-content" lang={lang}>
        <header className="guide-hero">
          <div>
            <h1>{page.heading}</h1>
            <p className="guide-lead">{page.intro}</p>
            {actions}
            <ul className="guide-ticks">{page.ticks.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div className="guide-card"><dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
        </header>
        <section>
          <h2>{page.concernsHeading}</h2>
          <div className="abroad-facts">{page.concerns.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </section>
        <section>
          <h2>{page.therapistsHeading}</h2>
          {therapists.length ? (
            <div className="guide-therapists">
              {therapists.slice(0, 6).map((item) => (
                <Link href={`/therapists/${item.slug}`} key={item.id}>
                  <div className="guide-person" dir="ltr" lang="en">
                    <TherapistPhoto name={item.full_name} size={64} src={item.profile_image_url} />
                    <div><h3>{item.full_name}</h3><p>{cleanLanguages(item.languages).join(", ")}</p></div>
                  </div>
                  <div className="guide-fee"><strong dir="ltr">{Number(item.session_fee) > 0 ? feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local) : ""}</strong><span>{words.perSession}</span></div>
                </Link>
              ))}
            </div>
          ) : <p>{page.noTherapists}</p>}
        </section>
        <section>
          <h2>{page.stepsHeading}</h2>
          <ol className="guide-steps">{page.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </section>
        <section>
          <h2>{page.limitsHeading}</h2>
          <div className="abroad-facts">{page.limits.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </section>
        {articles.length ? (
          <section>
            <h2>{page.articlesHeading}</h2>
            <div className="topic-grid">
              {articles.map((post) => <Link dir={blogLanguages[blogLang(post)].dir ?? "ltr"} href={`/blog/${post.slug}`} key={post.slug} lang={blogLang(post)}><h3>{post.title}</h3><p>{post.excerpt}</p></Link>)}
            </div>
          </section>
        ) : null}
        <section className="guide-questions">
          <h2>{page.questionsHeading}</h2>
          <div>{page.questions.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </section>
        <section className="blog-ask"><h2>{words.askTitle}</h2><p>{words.askText}</p>{actions}</section>
        <p className="page-alert">{page.urgent}</p>
        {lang === "ur" ? (
          <nav aria-label="Countries" className="abroad-links" dir="ltr" lang="en">
            <Link className="page-btn is-quiet" href="/pakistan">Pakistan</Link>
            {countries.map((country) => <Link className="page-btn is-quiet" href={`/${country.slug}`} key={country.slug}>{country.areaName}</Link>)}
          </nav>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
