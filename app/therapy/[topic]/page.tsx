import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogLang, blogLanguages } from "../../blog/languages";
import { getAllPublishedBlogPosts } from "../../blog/posts";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "../../components/SiteChrome";
import TherapistPhoto from "../../components/TherapistPhoto";
import { getLocalPricing } from "../../local-currency";
import { feeWithLocal } from "../../local-price";
import { SITE_URL } from "../../seo";
import { acceptsClients, getApprovedTherapists, matchesFirst } from "../../therapist-data";
import { cleanLanguages, experienceLabel } from "../../therapist-format";
import { topics } from "../topics";

type Props = { params: Promise<{ topic: string }>; searchParams: Promise<{ country?: string | string[] }> };

const find = (slug: string) => topics.find((item) => item.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = find((await params).topic);
  if (!topic) return { title: "Page not found", robots: { index: false } };
  const url = `/therapy/${topic.slug}`;
  return {
    title: topic.title, description: topic.description, alternates: { canonical: url },
    openGraph: { title: `${topic.title} | MindEase`, description: topic.description, url, images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
  };
}

export default async function TopicPage({ params, searchParams }: Props) {
  const [{ topic: slug }, { country }] = await Promise.all([params, searchParams]);
  const topic = find(slug);
  if (!topic) notFound();
  const [all, local, posts] = await Promise.all([getApprovedTherapists(), headers().then((list) => getLocalPricing(list, country)), getAllPublishedBlogPosts()]);
  const matched = matchesFirst(all.filter((item) => acceptsClients(item) && topic.match.test(item.specialization ?? "")), topic.first).slice(0, 6);
  // The main guide first, then every other article on this concern, in any language.
  const articles = posts.filter((post) => post.topic === topic.slug && `/blog/${post.slug}` !== topic.guide?.[0]);

  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "What we help with", item: `${SITE_URL}/therapy` },
              { "@type": "ListItem", position: 2, name: topic.name, item: `${SITE_URL}/therapy/${topic.slug}` },
            ],
          },
          faqData(topic.questions),
        ],
      }} />
      <SiteHeader />
      <main className="site-main" id="main-content">
        <nav aria-label="Breadcrumb" className="crumbs"><Link href="/therapy">What we help with</Link><span aria-hidden="true">/</span><span>{topic.name}</span></nav>
        <header className="page-intro">
          <h1>{topic.heading}</h1>
          <p>{topic.intro}</p>
          <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link className="page-btn is-quiet" href="/therapists">See all therapists</Link></div>
        </header>
        {topic.note ? <p className="page-alert">{topic.note}</p> : null}
        <div className="topic-columns">
          <section><h2>Signs it may help to talk</h2><ul>{topic.signs.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h2>What therapy can work on</h2><ul>{topic.help.map((item) => <li key={item}>{item}</li>)}</ul></section>
        </div>
        {matched.length ? (
          <section>
            <h2>{topic.listHeading ?? "Therapists who list this as a focus"}</h2>
            <div className="topic-therapists">
              {matched.map((item) => (
                <Link href={`/therapists/${item.slug}`} key={item.id}>
                  <TherapistPhoto name={item.full_name} size={64} src={item.profile_image_url} />
                  <div><h3>{item.full_name}</h3><p>{item.title}</p>{item.qualifications && <p>{item.qualifications}</p>}<small>{[experienceLabel(item.years_experience), cleanLanguages(item.languages).slice(0, 3).join(", "), Number(item.session_fee) > 0 ? feeWithLocal(Number(item.session_fee), item.currency ?? "PKR", local) : ""].filter(Boolean).join(" · ")}</small></div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        <section className="is-text"><h2>Your first session</h2><p>{topic.firstSession}</p></section>
        <p>Compare training, languages and session fees on each <Link href="/therapists">therapist profile</Link>. You can also <Link href="/therapy-in-urdu">choose an Urdu-speaking therapist</Link>. A coordinator confirms your fee and appointment before you pay, then you receive a private video link.</p>
        <section className="is-text"><h2>Common questions</h2>{topic.questions.map(([question, answer]) => <div className="topic-question" key={question}><h3>{question}</h3><p>{answer}</p></div>)}</section>
        {topic.guide || articles.length ? (
          <section className="is-text">
            <h2>Read more first</h2>
            <ul>
              {topic.guide ? <li><Link href={topic.guide[0]}>{topic.guide[1]}</Link></li> : null}
              {articles.map((post) => { const lang = blogLang(post); return <li key={post.slug}><Link dir="auto" href={`/blog/${post.slug}`} hrefLang={lang} lang={lang}>{post.title}</Link>{lang === "en" ? null : <> ({blogLanguages[lang].name})</>}</li>; })}
            </ul>
          </section>
        ) : null}
        {topic.selfCheck ? <div className="page-band"><div><h2>Not ready to talk yet?</h2><p>A short self-check can help you put it into words. It is not a diagnosis.</p></div><Link className="page-btn is-quiet" href={`/self-tests/${topic.selfCheck[0]}`}>{topic.selfCheck[1]}</Link></div> : null}
        <p className="page-small">This page is general information, not medical advice. MindEase is not an emergency service.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
