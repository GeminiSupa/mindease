import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      // Everyone gets the same rules. Crawlers that publish their own name are listed as well,
      // because OpenAI asks sites to allow OAI-SearchBot by name to appear in ChatGPT search.
      userAgent: ["*", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "Google-Extended", "PerplexityBot", "Claude-SearchBot", "ClaudeBot"],
      allow: "/",
      disallow: ["/admin/", "/api/", "/appointments/", "/referral/", "/session/","/therapist/dashboard", "/therapist/login", "/client/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

