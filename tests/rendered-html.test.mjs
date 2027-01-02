import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function render(path = "/", init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
      ...init,
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the MindEase clinic landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Online Therapy and Psychologists in Pakistan \| MindEase<\/title>/i);
  assert.match(html, /Find a therapist who fits your/i);
  assert.match(html, /href="\/book"/);
  assert.match(html, /Send a private inquiry/i);
  assert.match(html, /Send private inquiry/i);
  assert.match(html, /Direct contact details are being updated/i);
  assert.doesNotMatch(html, /\+92 300 1234567|923001234567/i);
  assert.match(html, /Informational self-checks/i);
  assert.match(html, /href="\/therapy\/anxiety"/);
  assert.match(html, /href="\/therapy\/relationships"/);
  assert.match(html, /Wellbeing journal/i);
  assert.match(html, /MindEase is not an emergency service/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|SkeletonPreview/i);
});

test("booking guides render a canonical page, booking link and fees for each audience", async () => {
  for (const path of ["/pakistan", "/therapy-in-urdu"]) {
    const response = await render(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    assert.ok(html.includes(`href="https://www.mindeasetherapy.online${path}"`));
    assert.match(html, /href="\/book"/);
    assert.match(html, /What does a session cost/);
  }
});

test("country pages say what MindEase is not, and give local emergency help", async () => {
  const emergency = { "/uae": "998", "/saudi-arabia": "911", "/qatar": "999", "/kuwait": "112", "/oman": "9999", "/bahrain": "999", "/spain": "024", "/uk": "999", "/germany": "112", "/italy": "112", "/portugal": "112", "/uae/dubai": "998", "/saudi-arabia/riyadh": "911", "/spain/barcelona": "024", "/usa": "911", "/usa/new-york": "911", "/usa/houston": "911", "/usa/chicago": "911", "/ireland": "999", "/france": "15", "/netherlands": "112", "/norway": "113", "/japan": "119", "/china": "120" };
  for (const [path, number] of Object.entries(emergency)) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, path);
    assert.ok(html.includes(`href="https://www.mindeasetherapy.online${path}"`), path);
    assert.match(html, /"@type":"FAQPage"/, path);
    assert.match(html, /MindEase has no office in/, path);
    assert.match(html, /MindEase is not an emergency service/, path);
    assert.match(html, new RegExp(`call ${number}|or ${number}`), path);
    assert.match(html, /Good times for a session/, path);
    if (path.split("/").length === 2) assert.match(html, /Free and local help in/, path);
  }
  assert.equal((await render("/uae/not-a-city")).status, 404);
});

test("renders blog links and FAQ structured data", async () => {
  for (const slug of ["online-psychologist-in-pakistan", "psychologist-fee-in-pakistan", "therapy-in-urdu-online", "anxiety-symptoms-and-how-therapy-helps", "depression-therapy-in-pakistan", "how-to-stop-porn-addiction", "porn-addiction-therapy", "performance-anxiety-and-intimacy-in-marriage"]) {
    const response = await render(`/blog/${slug}`);
    assert.equal(response.status, 200, slug);

    const html = await response.text();
    assert.match(html, /href="\/therapists"/, slug);
    assert.match(html, /href="\/book"/, slug);
    assert.match(html, /href="\/therapy\/(anxiety|depression)"/, slug);
    assert.match(html, /"@type":"FAQPage"/, slug);
    assert.match(html, /emergency/i, slug);
    assert.doesNotMatch(html, /\]\(\//, `${slug} shows raw link syntax`);
  }
});

test("a numbered list that continues under a new heading keeps counting", async () => {
  const html = await (await render("/blog/premarital-counselling-questions-before-marriage")).text();
  for (const start of [6, 11, 16, 21]) assert.match(html, new RegExp(`<ol start="${start}"`), `list from ${start}`);
});

test("articles in other languages say so, link to each other and offer a way to get in touch", async () => {
  const site = "https://www.mindeasetherapy.online";
  const articles = { "panic-attack-what-to-do": "en", "panic-attack-ghabrahat-ka-ilaj-urdu": "ur", "depression-ka-ilaj": "ur-Latn", "chinese-counselling-in-pakistan-zh": "zh-Hans", "international-marriage-pakistan-japan-ja": "ja" };
  for (const [slug, lang] of Object.entries(articles)) {
    const response = await render(`/blog/${slug}`);
    assert.equal(response.status, 200, slug);
    const html = await response.text();
    assert.match(html, new RegExp(`<main[^>]*lang="${lang}"`), slug);
    assert.match(html, /"@type":"FAQPage"/, slug);
    assert.match(html, /"@type":"BreadcrumbList"/, slug);
    assert.match(html, /class="blog-ask"/, slug);
    assert.doesNotMatch(html, /\]\((\/|https)/, `${slug} shows raw link syntax`);
  }
  for (const slug of ["panic-attack-what-to-do", "panic-attack-ghabrahat-ka-ilaj-urdu"]) {
    const html = await (await render(`/blog/${slug}`)).text();
    for (const [lang, target] of [["en", "panic-attack-what-to-do"], ["ur", "panic-attack-ghabrahat-ka-ilaj-urdu"]]) {
      assert.match(html, new RegExp(`hreflang="${lang}" href="${site}/blog/${target}"`, "i"), `${slug} -> ${lang}`);
    }
  }
});

test("Urdu, Chinese and Japanese landing pages render and say which languages sessions are in", async () => {
  const pages = { "/ur": ["ur", /اردو/], "/zh": ["zh-Hans", /以乌尔都语和英语为主/], "/ja": ["ja", /日本語での対応はありません/] };
  for (const [path, [lang, text]] of Object.entries(pages)) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, path);
    assert.match(html, new RegExp(`<main[^>]*lang="${lang}"`), path);
    assert.match(html, text, path);
    for (const code of ["en", "ur", "zh-Hans", "ja", "x-default"]) assert.match(html, new RegExp(`hreflang="${code}"`, "i"), `${path} ${code}`);
  }
});

test("Pakistan city pages have their own local help and never claim a clinic there", async () => {
  const help = { lahore: /Fountain House/, karachi: /Karwan-e-Hayat/, islamabad: /Benazir Bhutto Hospital/ };
  for (const [city, local] of Object.entries(help)) {
    const response = await render(`/pakistan/${city}`);
    assert.equal(response.status, 200, city);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, city);
    assert.ok(html.includes(`href="https://www.mindeasetherapy.online/pakistan/${city}"`), city);
    assert.match(html, /"@type":"FAQPage"/, city);
    assert.match(html, /We are online only/, city);
    assert.match(html, /call 1122/, city);
    assert.match(html, local, city);
  }
  assert.equal((await render("/pakistan/not-a-city")).status, 404);
  const guide = await (await render("/pakistan")).text();
  for (const city of Object.keys(help)) assert.ok(guide.includes(`href="/pakistan/${city}"`), city);
});

test("therapy pages link their articles in every language", async () => {
  const pages = {
    ocd: ["ocd-waswas-treatment", "waswasa-ocd-ka-ilaj-urdu", "ocd-ka-ilaj"],
    "anger-management": ["how-to-control-anger", "gussa-control-karne-ka-tarika"],
    "postnatal-depression": ["postnatal-depression-signs-and-help", "bachay-ke-baad-depression-urdu"],
    "child-and-family": ["when-to-take-child-to-psychologist"],
    "trauma-and-grief": ["how-to-cope-with-grief"],
    relationships: ["husband-or-wife-refuses-counselling", "premarital-counselling-questions-before-marriage"],
    "stress-and-burnout": ["burnout-symptoms-and-recovery"],
    anxiety: ["social-anxiety-symptoms-and-help"],
    "porn-addiction": ["how-to-stop-porn-addiction", "porn-addiction-therapy"],
  };
  for (const [topic, slugs] of Object.entries(pages)) {
    const response = await render(`/therapy/${topic}`);
    assert.equal(response.status, 200, topic);
    const html = await response.text();
    for (const slug of slugs) assert.equal(html.split(`href="/blog/${slug}"`).length, 2, `${topic} links ${slug} once`);
  }
});

test("every built-in article is complete, unique and links only to pages that exist", async () => {
  const sitemap = await (await render("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>https:\/\/www\.mindeasetherapy\.online([^<]*)<\/loc>/g)].map((match) => match[1] || "/");
  assert.equal(new Set(paths).size, paths.length, "sitemap lists an address twice");
  const articles = paths.filter((path) => path.startsWith("/blog/"));
  assert.ok(articles.length >= 55, `only ${articles.length} articles`);
  for (const path of articles) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const body = (await response.text()).split('class="blog-article-body"')[1]?.split("</article>")[0] ?? "";
    assert.ok(body, `${path} has no body`);
    assert.doesNotMatch(body.replace(/<[^>]*>/g, ""), /\*\*|\]\(/, `${path} shows raw markdown`);
    // Therapist profiles come from the live database, which the tests do not have.
    for (const [, href] of body.matchAll(/href="(\/[^"#?]*)/g)) if (!/^\/therapists\/[a-z0-9-]+$/.test(href) || href === "/therapists/join") assert.ok(paths.includes(href), `${path} links to ${href}`);
  }
});

test("keeps private addresses out of visitor analytics", async () => {
  const { analyticsUrl } = await import("../app/analytics-url.ts");
  const site = "https://example.test";
  for (const path of ["/session/token", "/assessment/token", "/referral/consent/token", "/appointments/confirm?token=x", "/admin", "/client/dashboard", "/therapist/login"]) {
    assert.equal(analyticsUrl(site + path), null, path);
  }
  assert.equal(analyticsUrl(`${site}/therapists/a-name`), `${site}/therapists/a-name`);
  assert.equal(analyticsUrl(`${site}/book?therapist=a&utm_source=x#y`), `${site}/book?utm_source=x`);
  assert.equal(analyticsUrl(`${site}/self-tests/pornography-control`, true), `${site}/self-tests`);
});

test("lists every article and serves the adult health topics", async () => {
  const blog = await render("/blog");
  assert.equal(blog.status, 200);
  const html = await blog.text();
  assert.match(html, /href="\/blog\/how-to-stop-porn-addiction"/);
  assert.match(html, /href="\/blog\/sleep-and-stress"/);
  for (const topic of ["sexual-health", "porn-addiction"]) {
    const page = await render(`/therapy/${topic}`);
    assert.equal(page.status, 200, topic);
    assert.match(await page.text(), /This page is for adults/, topic);
  }
});

test("gives each self-check its own page and says contact details are needed", async () => {
  for (const id of ["marriage-health", "in-laws-relatives", "islamic-wellbeing", "pornography-control"]) {
    const response = await render(`/self-tests/${id}`);
    assert.equal(response.status, 200, id);
    const html = await response.text();
    assert.match(html, new RegExp(`rel="canonical" href="[^"]*/self-tests/${id}"`), id);
    assert.match(html, /you leave an email or WhatsApp number/, id);
    assert.match(html, /href="\/book"/, id);
  }
  assert.equal((await render("/self-tests/not-a-check")).status, 404);
});

test("removes starter preview code and metadata", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /MindEase Online Clinic/);
  assert.match(layout, /default:\s*SITE_NAME/);
  // Sample people must never be shown as real therapists.
  assert.doesNotMatch(page, /sample-|fallbackTherapists/);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview|_sites-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview|_sites-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(access(new URL("app/_sites-preview", templateRoot)));
});

test("includes protected, immediately refreshed admin-managed public content", async () => {
  const [page, directory, layout, settings, admin, route, migration] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/therapists/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/site-settings.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/admin/AdminConsole.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/site-settings/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../supabase/mindease-site-settings.sql", import.meta.url), "utf8"),
  ]);

  assert.match(page, /getPublicContactSettings/);
  assert.match(page, /dynamic = "force-dynamic"/);
  assert.doesNotMatch(page, /next:\s*\{\s*revalidate/);
  assert.match(directory, /getPublicContactSettings/);
  assert.match(directory, /dynamic = "force-dynamic"/);
  assert.match(layout, /dynamic = "force-dynamic"/);
  assert.match(settings, /SUPABASE_SERVICE_ROLE_KEY \?\? SUPABASE_ANON_KEY/);
  assert.match(admin, /Publish contact settings/);
  assert.match(admin, /Published and verified/);
  assert.match(route, /requireAdmin/);
  assert.match(route, /readPersistedSettings/);
  assert.match(route, /site_contact_settings_updated/);
  assert.match(migration, /site_settings_public_read/);
  assert.match(migration, /grant select \(/);
});

test("a broken form request returns the visitor to the form instead of crashing", async () => {
  for (const [path, target] of [["/api/contact", /\?contact=error#contact$/], ["/api/therapist-applications", /\/therapists\/join\?application=error$/]]) {
    const response = await render(path, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
    assert.equal(response.status, 303, path);
    assert.match(response.headers.get("location") ?? "", target, path);
  }
});

test("rejects unauthenticated public contact setting updates", async () => {
  const response = await render("/api/admin/site-settings", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      whatsappNumber: "923001234567",
      displayPhone: "+92 300 1234567",
      contactEmail: "hello@mindease.example",
      emailIsPlaceholder: true,
    }),
  });

  assert.equal(response.status, 403);
  assert.match(await response.text(), /Admin access required/i);
});

test("surfaces therapist credentials, dashboard access, availability, and device uploads", async () => {
  const [admin, therapistDashboard, availability, therapistRoute, uploadRoute] = await Promise.all([
    readFile(new URL("../app/admin/AdminConsole.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/therapist/dashboard/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/therapist/dashboard/AvailabilityPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/therapists/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/uploads/route.ts", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(admin, /Sign in with the Supabase Auth admin account/);
  assert.match(admin, /Create therapist login/);
  assert.match(admin, /Therapist login email/);
  assert.match(admin, /Choose photo from device/);
  assert.match(admin, /Open therapist sign in/);
  assert.match(admin, /Edit profile/);
  assert.match(admin, /Save profile changes/);
  assert.match(availability, /Send slot for approval/);
  assert.match(therapistDashboard, /Profile photo from device/);
  assert.match(therapistRoute, /loginUrl:\s*"\/therapist\/login"/);
  assert.match(therapistRoute, /action === "edit"/);
  assert.match(uploadRoute, /Image storage is not configured/);
});

test("keeps therapist applications separate from client appointment inquiries", async () => {
  const [joinPage, applicationRoute, contactRoute] = await Promise.all([
    readFile(new URL("../app/therapists/join/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/therapist-applications/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/contact/route.ts", import.meta.url), "utf8"),
  ]);

  assert.match(joinPage, /action="\/api\/therapist-applications"/);
  assert.match(joinPage, /name="consent"/);
  assert.match(applicationRoute, /Therapist network application/);
  assert.doesNotMatch(applicationRoute, /appointments/);
  assert.match(contactRoute, /contact=\$\{status\}/);
});

test("does not persist privileged access tokens in browser storage", async () => {
  const [admin, therapistLogin, therapistDashboard, loginRoute, sessions] = await Promise.all([
    readFile(new URL("../app/admin/AdminConsole.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/therapist/login/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/therapist/dashboard/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/login/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/_utils/session.ts", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(admin, /localStorage|sessionStorage/);
  assert.doesNotMatch(therapistLogin, /localStorage|sessionStorage/);
  assert.doesNotMatch(therapistDashboard, /localStorage|sessionStorage/);
  assert.match(sessions, /httpOnly:\s*true/);
  // Only admins get an admin session, and no token is sent to the browser's code.
  assert.ok(loginRoute.indexOf("isAdminUser(") < loginRoute.indexOf('startSession("admin"'));
  assert.match(therapistLogin, /\/api\/therapist\/login/);
  assert.doesNotMatch(therapistLogin, /\/api\/admin\//);
});

test("only allows changes that make sense for a session's current state", async () => {
  const { appointmentProblem } = await import("../app/appointment-rules.ts");
  const now = Date.parse("2026-06-01T12:00:00Z");
  const problem = (action, state) => appointmentProblem(action, { status: "requested", scheduledAt: "", paid: false, ...state }, now);
  const future = "2026-06-02T12:00:00Z";
  const past = "2026-05-31T12:00:00Z";

  assert.match(problem("confirm_session"), /Set the session time first/);
  assert.equal(problem("confirm_session", { scheduledAt: future }), "");
  assert.notEqual(problem("complete", { status: "confirmed", scheduledAt: future }), "");
  assert.equal(problem("complete", { status: "confirmed", scheduledAt: past }), "");
  assert.equal(problem("complete", { status: "no_show", scheduledAt: past }), "");
  assert.notEqual(problem("mark_payment_pending", { paid: true }), "");
  for (const status of ["cancelled", "completed", "no_show"]) assert.notEqual(problem("cancel", { status, scheduledAt: past }), "");
  assert.match(problem("set_time", { fromReferral: true }), /Referrals/);
});

test("never shows one client's clinical record under another client", async () => {
  const workspace = await readFile(new URL("../app/therapist/dashboard/ClinicalWorkspace.tsx", import.meta.url), "utf8");
  const openCase = workspace.slice(workspace.indexOf("async function openCase"), workspace.indexOf("async function refreshCase"));
  assert.ok(openCase.indexOf("setDetail(null)") > -1 && openCase.indexOf("setDetail(null)") < openCase.indexOf("await fetchCase"));
  assert.match(openCase, /openCaseId\.current !== id\) return/);
});
