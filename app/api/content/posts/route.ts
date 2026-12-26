import { blocksToBody } from "../../../blog/content-blocks";
import { blogLanguages, type BlogLang } from "../../../blog/languages";
import { fallbackPosts } from "../../../blog/posts";
import { SITE_URL } from "../../../seo";
import { topics } from "../../../therapy/topics";
import { getRowsResult, json, readBody, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, writeAuditLog } from "../../_utils/mindease";

/**
 * Articles sent from the UX4U dashboard. The key opens this route only: it can add, change and remove
 * articles that came from UX4U, and nothing else. It never reaches clients, sessions or other posts.
 */
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SOURCE = "ux4u";
const SETUP = "Run supabase/migrations/content_from_ux4u.sql in the MindEase Supabase project first.";

async function digest(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/** A response when the caller may not go on, or null. */
async function refusal(request: Request) {
  const key = process.env.CONTENT_API_KEY ?? "";
  if (key.length < 32) return json({ error: "CONTENT_API_KEY is not set on MindEase, or is shorter than 32 characters." }, 503);
  const sent = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1]?.trim() ?? "";
  const [a, b] = await Promise.all([digest(sent), digest(key)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  if (difference !== 0) return json({ error: "The content key does not match the one on MindEase." }, 401);
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "MindEase has no database key." }, 503);
  return null;
}

const missingColumn = (message = "") => /column|schema cache/i.test(message);

async function findPost(id: string) {
  const { rows, error } = await getRowsResult("blog_posts", `id=eq.${id}&select=id,slug,status,published_at,source&limit=1`);
  if (error) return { problem: json({ error: missingColumn(error) ? SETUP : "MindEase could not read its articles." }, 503) };
  if (rows[0] && rows[0].source !== SOURCE) return { problem: json({ error: "This article belongs to the MindEase admin." }, 409) };
  return { post: rows[0] };
}

/** Lets UX4U check the connection. */
export async function GET(request: Request) {
  const refused = await refusal(request);
  if (refused) return refused;
  const { error } = await getRowsResult("blog_posts", "select=id,source,seo_title,lang,topic&limit=1");
  return error ? json({ error: missingColumn(error) ? SETUP : "MindEase could not read its articles." }, 503) : json({ ok: true });
}

/** Adds the article, or updates it when this id was sent before. */
export async function POST(request: Request) {
  const refused = await refusal(request);
  if (refused) return refused;

  const input = (await readBody(request)) as Record<string, unknown>;
  const text = (key: string, max: number) => (typeof input[key] === "string" ? String(input[key]).trim().slice(0, max) : "");
  const id = text("id", 36);
  const title = text("title", 200);
  const slug = text("slug", 90);
  const lang = (text("lang", 10) || "en") as BlogLang;
  const topic = text("topic", 60);
  const image = text("coverUrl", 2000);
  const publishAt = text("publishAt", 40);
  const isPublished = input.status === "published";

  if (!UUID.test(id)) return json({ error: "The article id is not valid." }, 400);
  if (!title) return json({ error: "The article needs a title." }, 400);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return json({ error: "The web address may use only small letters, numbers and hyphens." }, 400);
  if (!Object.hasOwn(blogLanguages, lang)) return json({ error: "MindEase does not publish in that language." }, 400);
  if (topic && !topics.some((item) => item.slug === topic)) return json({ error: "MindEase has no such topic." }, 400);
  if (image && !/^https:\/\/\S+$/.test(image)) return json({ error: "The cover image needs an https address." }, 400);
  if (publishAt && !Number.isFinite(Date.parse(publishAt))) return json({ error: "The publishing time is not valid." }, 400);
  const body = blocksToBody(input.blocks, lang);
  if (isPublished && !body) return json({ error: "Write the article before publishing it." }, 400);
  // Articles kept in the code would be hidden behind this one, and come back when it is unpublished.
  if (fallbackPosts.some((post) => post.slug === slug)) return json({ error: "MindEase already has an article at this web address. Choose another one." }, 409);

  const { post: existing, problem } = await findPost(id);
  if (problem) return problem;

  // The first publication date stays, so correcting an old article does not move it to the top.
  const now = new Date().toISOString();
  const before = typeof existing?.published_at === "string" ? existing.published_at : null;
  const publishedAt = !isPublished ? before : publishAt ? new Date(publishAt).toISOString() : before && Date.parse(before) <= Date.now() ? before : now;

  const row = {
    title, slug, body,
    excerpt: text("excerpt", 600),
    seo_title: text("seoTitle", 120),
    seo_description: text("seoDescription", 320),
    image_url: image,
    lang, topic,
    status: isPublished ? "published" : "draft",
    published_at: publishedAt,
  };
  const response = await serviceFetch(existing ? `/rest/v1/blog_posts?id=eq.${id}&source=eq.${SOURCE}` : "/rest/v1/blog_posts", {
    method: existing ? "PATCH" : "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify(existing ? row : { ...row, id, source: SOURCE }),
  }).catch(() => null);
  const result = (await response?.json().catch(() => null)) as { code?: string; message?: string } | unknown[] | null | undefined;

  if (!response?.ok || !Array.isArray(result) || !result.length) {
    const failure = Array.isArray(result) ? null : result;
    if (failure?.code === "23505") return json({ error: "MindEase already has an article at this web address. Choose another one." }, 409);
    return json({ error: missingColumn(failure?.message) ? SETUP : "MindEase could not save the article." }, 502);
  }

  await writeAuditLog({
    action: existing ? "blog_post_updated_from_ux4u" : "blog_post_created_from_ux4u",
    subjectTable: "blog_posts",
    subjectId: id,
    details: { title, slug, status: row.status, publishedAt },
  });
  return json({ ok: true, url: `${SITE_URL}/blog/${slug}` });
}

export async function DELETE(request: Request) {
  const refused = await refusal(request);
  if (refused) return refused;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return json({ error: "The article id is not valid." }, 400);
  const { post, problem } = await findPost(id);
  if (problem) return problem;
  // Already gone is what the caller wanted.
  if (!post) return json({ ok: true });

  const response = await serviceFetch(`/rest/v1/blog_posts?id=eq.${id}&source=eq.${SOURCE}`, { method: "DELETE" }).catch(() => null);
  if (!response?.ok) return json({ error: "MindEase could not delete the article." }, 502);
  await writeAuditLog({ action: "blog_post_deleted_from_ux4u", subjectTable: "blog_posts", subjectId: id, details: { slug: post.slug } });
  return json({ ok: true });
}
