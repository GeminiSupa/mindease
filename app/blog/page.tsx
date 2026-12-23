import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd, SiteFooter, SiteHeader } from "../components/SiteChrome";
import { SITE_URL } from "../seo";
import { getAllPublishedBlogPosts } from "./posts";

const title = "Mental Health Articles and Guides";
const description = "Plain-language guides on anxiety, depression, marriage, intimacy, porn addiction, therapy fees and finding an online psychologist in Pakistan.";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { title: `${title} | MindEase`, description, url: "/blog", images: [{ url: "/og.png", alt: "MindEase Online Clinic" }] },
};
export const dynamic = "force-dynamic";

export default async function BlogIndex() {
  const posts = await getAllPublishedBlogPosts();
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
          <p>Clear answers to common questions about mental health, relationships and therapy in Pakistan. General information, not medical advice.</p>
        </header>
        <div className="post-list">
          {posts.map((post) => (
            <Link href={`/blog/${post.slug}`} key={post.id}>
              {post.image_url ? <Image alt="" height={540} loading="lazy" src={post.image_url} unoptimized width={900} /> : null}
              <div><h2>{post.title}</h2>{post.excerpt ? <p>{post.excerpt}</p> : null}</div>
            </Link>
          ))}
        </div>
        <div className="page-band"><div><h2>Would you rather talk to someone?</h2><p>Compare therapists by focus, language and fee. You confirm everything before you pay.</p></div><Link className="page-btn" href="/therapists">See therapists</Link></div>
      </main>
      <SiteFooter />
    </div>
  );
}
