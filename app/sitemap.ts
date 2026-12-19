import type { MetadataRoute } from "next";
import { countries } from "./abroad/countries";
import { getPublishedBlogPosts } from "./blog/posts";
import { SITE_URL } from "./seo";
import { getApprovedTherapists } from "./therapist-data";
import { topics } from "./therapy/topics";

// Read on each request, so new therapists and articles appear without a new deployment.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, therapists] = await Promise.all([getPublishedBlogPosts(), getApprovedTherapists()]);
  const now = new Date();

  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/therapists`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/book`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/therapy`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...topics.map((topic) => ({ url: `${SITE_URL}/therapy/${topic.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...countries.flatMap((country) => [
      { url: `${SITE_URL}/${country.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
      ...country.cities.map((city) => ({ url: `${SITE_URL}/${country.slug}/${city.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    ]),
    ...therapists.map((therapist) => ({ url: `${SITE_URL}/therapists/${therapist.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/self-tests`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/self-tests/listing`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/therapists/join`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.published_at ? new Date(post.published_at) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

