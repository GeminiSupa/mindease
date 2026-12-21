import { getAllPublishedBlogPosts } from "../blog/posts";
import { SITE_NAME, SITE_URL } from "../seo";

/** Articles as an RSS feed, for readers, search engines and AI tools. */
export const dynamic = "force-dynamic";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const items = (await getAllPublishedBlogPosts()).map((post) => {
    const url = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`;
    return [
      "<item>",
      `<title>${escape(post.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      post.excerpt ? `<description>${escape(post.excerpt)}</description>` : "",
      post.published_at ? `<pubDate>${new Date(post.published_at).toUTCString()}</pubDate>` : "",
      "</item>",
    ].filter(Boolean).join("\n");
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escape(SITE_NAME)}</title>
<link>${SITE_URL}</link>
<description>Articles about mental health, relationships and family life from MindEase.</description>
<language>en</language>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items.join("\n")}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600" } });
}
