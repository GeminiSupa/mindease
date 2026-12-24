import {
  getRows,
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  slugify,
  SUPABASE_SERVICE_ROLE_KEY,
  writeAuditLog,
} from "../../_utils/mindease";

const IMAGE_PATH = "/storage/v1/object/public/mindease-media/";

function blogPayload(body: Record<string, unknown>) {
  const text = (key: string) => (typeof body[key] === "string" ? String(body[key]).trim() : "");
  const title = text("title").slice(0, 200);
  return {
    title,
    slug: slugify(text("slug")) || slugify(title) || crypto.randomUUID(),
    excerpt: text("excerpt"),
    body: text("body"),
    image_url: text("imageUrl").includes(IMAGE_PATH) ? text("imageUrl") : "",
    status: body.status === "published" ? "published" : "draft",
  };
}

/** Returns an error message, or "" when the post can be saved. */
function postProblem(post: { title?: unknown; body?: unknown; status?: unknown }) {
  if (!String(post.title ?? "").trim()) return "Post title is required.";
  if (post.status === "published" && !String(post.body ?? "").trim()) return "Write the article before publishing it. You can save it as a draft.";
  return "";
}

const saveError = (result: unknown, fallback: string) => {
  const error = result as { message?: string; code?: string } | null;
  return error?.code === "23505" ? "Another post already uses this web address. Change the slug." : error?.message ?? fallback;
};

export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to create blog posts." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = (await readBody(request)) as Record<string, unknown>;
  const draft = blogPayload(body);
  const problem = postProblem(draft);
  if (problem) return json({ error: problem }, 400);
  const payload = { ...draft, author_id: admin.id, published_at: draft.status === "published" ? new Date().toISOString() : null };

  const response = await serviceFetch("/rest/v1/blog_posts", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();

  if (!response.ok) {
    return json({ error: saveError(result, "Could not create blog post.") }, response.status);
  }

  const post = Array.isArray(result) ? result[0] : result;
  await writeAuditLog({
    actorId: admin.id,
    action: payload.status === "published" ? "blog_post_created_published" : "blog_post_created_draft",
    subjectTable: "blog_posts",
    subjectId: post?.id,
    details: { title: payload.title, slug: payload.slug, hasImage: Boolean(payload.image_url) },
  });

  return json({ post }, 201);
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update blog posts." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = (await readBody(request)) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  const action = typeof body.action === "string" ? body.action : "";

  if (!id) {
    return json({ error: "Post id is required." }, 400);
  }

  if (!["publish", "draft", "edit"].includes(action)) return json({ error: "Choose what to do with this post." }, 400);

  const [existing] = await getRows("blog_posts", `id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!existing) return json({ error: "Post not found." }, 404);
  const changes: Record<string, unknown> = action === "edit" ? blogPayload(body) : { status: action === "publish" ? "published" : "draft" };
  // An image added outside this page stays unless a new one is chosen or it is removed.
  if (action === "edit" && !changes.image_url && body.imageUrl && body.imageUrl === existing.image_url) delete changes.image_url;
  const problem = changes.status === "published" ? postProblem({ ...existing, ...changes, body: changes.body ?? (existing.body || existing.excerpt) }) : action === "edit" ? postProblem(changes) : "";
  if (problem) return json({ error: problem }, 400);
  // The first publication date stays, so correcting an old article does not move it to the top.
  const payload: Record<string, unknown> = { ...changes, ...(changes.status === "published" ? { published_at: existing.published_at ?? new Date().toISOString() } : {}) };

  const response = await serviceFetch(
    `/rest/v1/blog_posts?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify(payload),
    },
  );
  const result = await response.json();

  if (!response.ok) {
    return json({ error: saveError(result, "Could not update blog post.") }, response.status);
  }

  await writeAuditLog({
    actorId: admin.id,
    action: action === "publish" ? "blog_post_published" : action === "draft" ? "blog_post_unpublished" : "blog_post_updated",
    subjectTable: "blog_posts",
    subjectId: id,
    details: { title: payload.title ?? existing.title, status: payload.status },
  });

  return json({ post: Array.isArray(result) ? result[0] : result });
}
