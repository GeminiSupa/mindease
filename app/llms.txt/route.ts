import { countries } from "../abroad/countries";
import { getAllPublishedBlogPosts } from "../blog/posts";
import { blogLang, blogLanguages } from "../blog/languages";
import { languagePages } from "../language-pages";
import { pakistanCities } from "../pakistan/cities";
import { SITE_NAME, SITE_URL } from "../seo";
import { contactRoutes, getPublicContactSettings } from "../site-settings";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages, experienceLabel, focusAreas } from "../therapist-format";
import { topics } from "../therapy/topics";

/**
 * A plain-text guide to the site for AI assistants (https://llmstxt.org). It may only say what the
 * public pages say: no outcome claims, and no licence or registration a profile does not show.
 */
export const dynamic = "force-dynamic";

// Profile and article text is typed by people, so keep each entry on one line and out of the link syntax.
const line = (text: string) => text.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
const link = (name: string, path: string, note = "") => `- [${line(name)}](${SITE_URL}${path})${note ? `: ${line(note)}` : ""}`;

export async function GET() {
  const [therapists, posts, settings] = await Promise.all([getApprovedTherapists(), getAllPublishedBlogPosts(), getPublicContactSettings()]);
  const { whatsapp, phone, email } = contactRoutes(settings);

  const people = therapists.filter(acceptsClients).map((item) => {
    const fee = Number(item.session_fee) > 0 ? `${item.currency ?? "PKR"} ${Number(item.session_fee).toLocaleString("en-US")} per session` : "";
    return link(item.full_name, `/therapists/${item.slug}`, [
      focusAreas(item.specialization, 4).join(", "), cleanLanguages(item.languages).join(", "), experienceLabel(item.years_experience), fee,
    ].filter(Boolean).join("; "));
  });

  const sections: Array<[string, string[]]> = [
    ["How it works", [
      "- Sessions are online, by video. Times are shown in the visitor's own timezone.",
      "- People choose a therapist, or ask a coordinator to suggest one. Sending a booking request is not a confirmed booking: the coordinator confirms the therapist, time and fee first.",
      "- Payment is requested only after the therapist and time are confirmed.",
      "- Each profile shows the languages, experience, qualifications and fee the therapist has given.",
    ]],
    ["Important limits", [
      "- MindEase is not an emergency service. In immediate danger, people should contact local emergency services.",
      `- MindEase has no office in ${countries.map((country) => country.name).join(", ")}. Unless a profile says otherwise, assume a therapist is not registered or licensed there.`,
      "- Self-checks are for reflection. They do not give a diagnosis.",
    ]],
    ["Main pages", [
      link("Find a therapist", "/therapists", "All approved therapists, with languages, focus areas and fees"),
      link("Book a session", "/book", "Choose a therapist and a time, or ask for a suggestion"),
      link("Self-checks", "/self-tests", "Short questionnaires for reflection"),
      link("Articles", "/blog", "Guides on mental health, relationships and therapy"),
      link("About MindEase", "/about"),
      link("Terms and clinical safety", "/terms"),
      link("Privacy notice", "/privacy"),
    ]],
    ["In other languages", Object.values(languagePages).map((page) => link(`${blogLanguages[page.lang].name}: ${page.title}`, page.path, page.description))],
    ["What people get help with", topics.map((topic) => link(topic.name, `/therapy/${topic.slug}`, topic.description))],
    ["Cities in Pakistan (online sessions, plus local in-person help)", pakistanCities.map((city) => link(city.name, `/pakistan/${city.slug}`, city.description))],
    ["Pakistanis living abroad", countries.flatMap((country) => [
      link(`Pakistanis in ${country.name}`, `/${country.slug}`, country.description),
      ...country.cities.map((city) => link(city.name, `/${country.slug}/${city.slug}`, city.description)),
    ])],
    ["Therapists taking clients", people],
    ["Articles", posts.map((post) => link(blogLang(post) === "en" ? post.title : `${post.title} (${blogLanguages[blogLang(post)].name})`, `/blog/${post.slug}`, post.excerpt ?? ""))],
    ["Contact", [
      whatsapp ? `- WhatsApp: ${whatsapp}` : "", phone ? `- Phone: ${phone}` : "", email ? `- Email: ${email}` : "",
    ].filter(Boolean)],
  ];

  const text = [
    `# ${SITE_NAME}`,
    "> Online therapy and counselling by video with therapists in Pakistan and abroad, in Urdu, English and other languages listed on each profile. For people in Pakistan and Pakistanis living in other countries.",
    ...sections.filter(([, lines]) => lines.length).map(([heading, lines]) => `## ${heading}\n\n${lines.join("\n")}`),
  ].join("\n\n");
  return new Response(`${text}\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600" } });
}
