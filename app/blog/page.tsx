import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { SITE_URL } from "../seo";
import { blogLang, blogLanguages, type BlogLang } from "./languages";
import { getAllPublishedBlogPosts } from "./posts";

const title = "Mental Health Articles and Guides";
const description = "Guides on anxiety, panic attacks, depression, marriage, life abroad and finding a therapist, in English, Urdu, Roman Urdu, Chinese and Japanese.";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { title: `${title} | MindEase`, description, url: "/blog", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};
export const dynamic = "force-dynamic";

export default async function BlogIndex() {
  const posts = await getAllPublishedBlogPosts();
  const sections = (Object.keys(blogLanguages) as BlogLang[]).map((lang) => ({ lang, posts: posts.filter((post) => blogLang(post) === lang) })).filter((section) => section.posts.length);
  return (
    <div className="site-page">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "ItemList",
        itemListElement: posts.map((post, index) => ({ "@type": "ListItem", position: index + 1, name: post.title, url: `${SITE_URL}/blog/${post.slug}` })),
      }} />
      <SiteHeader />
      <main className="site-main" id="main-content">
        <header className="page-intro">
          <p className="page-kicker">Wellbeing journal</p>
          <h1>Mental health articles and guides</h1>
          <p>Clear answers to common questions about mental health, relationships, life abroad and therapy. General information, not medical advice.</p>
          <nav aria-label="Article languages" className="post-langs">{sections.map(({ lang }) => <a className="page-btn is-quiet" href={`#${lang}`} key={lang} lang={lang}>{blogLanguages[lang].name}</a>)}</nav>
        </header>
        {sections.map((section) => (
          <section className="post-section" dir={blogLanguages[section.lang].dir} id={section.lang} key={section.lang} lang={section.lang}>
            {section.lang === "en" ? null : <h2>{blogLanguages[section.lang].name}</h2>}
            <div className="post-list">
              {section.posts.map((post) => (
                <Link href={`/blog/${post.slug}`} key={post.id}>
                  {post.image_url ? <Image alt="" height={540} loading="lazy" src={post.image_url} unoptimized width={900} /> : null}
                  <div>{section.lang === "en" ? <h2>{post.title}</h2> : <h3>{post.title}</h3>}{post.excerpt ? <p>{post.excerpt}</p> : null}</div>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <div className="page-band"><div><h2>Would you rather talk to someone?</h2><p>Compare therapists by focus, language and fee. You confirm everything before you pay.</p></div><Link className="page-btn" href="/therapists">See therapists</Link></div>
      </main>
      <SiteFooter />
    </div>
  );
}
