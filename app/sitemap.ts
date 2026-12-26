import type { MetadataRoute } from "next";
import { countries } from "./abroad/countries";
import { getAllPublishedBlogPosts, translationsOf } from "./blog/posts";
import { assessments } from "./self-tests/assessments";
import { pakistanCities } from "./pakistan/cities";
import { homeLanguages, languagePages } from "./language-pages";
import { SITE_URL } from "./seo";
import { getApprovedTherapists } from "./therapist-data";
import { topics } from "./therapy/topics";

/** hreflang links with full addresses, or nothing when a page has only one language. */
const alternates = (languages: Record<string, string>) => Object.keys(languages).length
  ? { alternates: { languages: Object.fromEntries(Object.entries(languages).map(([lang, path]) => [lang, `${SITE_URL}${path === "/" ? "" : path}`])) } }
  : {};

// Read on each request, so new therapists and articles appear without a new deployment.
// Only articles carry a date: search engines stop trusting a sitemap that says every page changed today.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, therapists] = await Promise.all([getAllPublishedBlogPosts(), getApprovedTherapists()]);

  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1, ...alternates(homeLanguages) },
    ...Object.values(languagePages).map((page) => ({ url: `${SITE_URL}${page.path}`, changeFrequency: "weekly" as const, priority: 0.9, ...alternates(homeLanguages) })),
    { url: `${SITE_URL}/pakistan` },
    ...pakistanCities.map((city) => ({ url: `${SITE_URL}/pakistan/${city.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/therapy-in-urdu` },
    { url: `${SITE_URL}/therapists`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/book`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/therapy`, changeFrequency: "monthly", priority: 0.8 },
    ...topics.map((topic) => ({ url: `${SITE_URL}/therapy/${topic.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...countries.flatMap((country) => [
      { url: `${SITE_URL}/${country.slug}`, changeFrequency: "monthly" as const, priority: 0.8 },
      ...country.cities.map((city) => ({ url: `${SITE_URL}/${country.slug}/${city.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ]),
    ...therapists.map((therapist) => ({ url: `${SITE_URL}/therapists/${therapist.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/self-tests`, changeFrequency: "monthly", priority: 0.8 },
    ...assessments.map((check) => ({ url: `${SITE_URL}/self-tests/${check.id}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/self-tests/listing`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/therapists/join`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.published_at ? new Date(post.published_at) : undefined,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      ...alternates(translationsOf(post, posts)),
    })),
  ];
}

