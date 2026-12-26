import { blogLanguages, type BlogLang } from "./languages";

/** Turns the blocks written in the UX4U editor into the text format of MindEase articles, so both editors can open them. */

const MAX_BLOCKS = 300;

const text = (value: unknown, max = 8000) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim().slice(0, max) : "");
const oneLine = (value: unknown, max?: number) => text(value, max).replace(/\s*\n\s*/g, " ");
/** Headings and picture descriptions are shown as they are, so links and emphasis become plain words. */
const plain = (value: string) => value.replace(/\[([^\]]+)\]\([^)\s]*\)/g, "$1").replace(/[*[\]]/g, "").trim();
const address = (value: unknown) => {
  const url = text(value, 2000);
  return /^(\/(?!\/)|https:\/\/)[^\s()]+$/.test(url) ? url : "";
};
/** The UX4U editor links bare addresses by itself. */
const linkAddresses = (value: string) =>
  value.replace(/(^|\s)(https?:\/\/[^\s<>()[\]]*[^\s<>()[\].,!?;:])/g, (_, before: string, url: string) => `${before}[${new URL(url).hostname.replace(/^www\./, "")}](${url})`);
const isFaqTitle = (part: string, title: string) => part === title || /^\*\*(faqs?|frequently asked questions|common questions)\*\*$/i.test(part);

export function blocksToBody(raw: unknown, lang: BlogLang) {
  if (!Array.isArray(raw)) return "";
  const parts: string[] = [];
  const faqTitle = `**${blogLanguages[lang].faq}**`;
  /** Where the next question goes. All questions share one section, which is the only one published as FAQ data. */
  let faqEnd = -1;

  for (const item of raw.slice(0, MAX_BLOCKS)) {
    if (!item || typeof item !== "object") continue;
    const block = item as Record<string, unknown>;

    switch (block.type) {
      case "heading": {
        const words = plain(oneLine(block.text, 300));
        if (words) parts.push(block.level === 3 ? `### ${words}` : `**${words}**`);
        break;
      }
      case "paragraph": {
        // A paragraph that is bold from start to end would be read as a heading.
        const words = linkAddresses(text(block.text)).replace(/^\*\*([^*]+)\*\*$/, "$1");
        if (words) parts.push(words);
        break;
      }
      case "list": {
        const items = (Array.isArray(block.items) ? block.items : []).map((entry) => linkAddresses(oneLine(entry, 1000))).filter(Boolean);
        if (items.length) parts.push(items.map((entry, index) => (block.style === "number" ? `${index + 1}. ${entry}` : `- ${entry}`)).join("\n"));
        break;
      }
      case "quote":
      case "callout": {
        const words = linkAddresses(oneLine(block.text, 2000));
        const cite = oneLine(block.cite, 200);
        if (words) parts.push(`> ${words}${cite ? `\n> — ${cite}` : ""}`);
        break;
      }
      case "image": {
        const url = address(block.url);
        const caption = oneLine(block.caption, 500);
        if (url) parts.push(`![${plain(oneLine(block.alt, 300))}](${url})${caption ? `\n${caption}` : ""}`);
        break;
      }
      case "faq": {
        const question = plain(oneLine(block.question, 300));
        const answer = linkAddresses(oneLine(block.answer, 3000));
        if (!question || !answer) break;
        if (faqEnd < 0) {
          if (parts.length && isFaqTitle(parts[parts.length - 1], faqTitle)) parts.pop();
          faqEnd = parts.push(faqTitle);
        }
        parts.splice(faqEnd, 0, `${/[?؟？]$/.test(question) ? question : `${question}?`} ${answer}`);
        faqEnd += 1;
        break;
      }
      case "button": {
        const url = address(block.url);
        const label = plain(oneLine(block.label, 80));
        if (url && label) parts.push(`[${label}](${url})`);
        break;
      }
      case "video": {
        const url = address(block.url);
        if (url) parts.push(`[▶ ${new URL(url, "https://www.youtube.com").hostname.replace(/^www\./, "")}](${url})`);
        break;
      }
      case "divider":
        parts.push("---");
        break;
    }
  }
  return parts.join("\n\n");
}
