// Claude via kie.ai's Anthropic-compatible Messages endpoint.
// kie.ai answers with a body the SDK does not parse (it returns the JSON as a string),
// and requests that include `output_config` are re-routed through a different, far
// costlier path, so this uses a plain fetch and asks for JSON in the prompt instead.
import type Anthropic from "@anthropic-ai/sdk";

const KIE_MESSAGES_URL = "https://api.kie.ai/anthropic/v1/messages";
export const AI_MODEL = "claude-opus-5-5";
const MAX_INPUT_CHARS = 6000;

export function aiConfigured() {
  return Boolean(process.env.KIE_API_KEY);
}

/** Removes emails and phone numbers so contact details never leave MindEase. */
export function redactContactDetails(text: string) {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email removed]")
    // Phone-like runs with 10+ digits; shorter runs such as dates and scores stay.
    .replace(/\+?\d[\d\s().-]{7,}\d/g, (match) => (match.replace(/\D/g, "").length >= 10 ? "[number removed]" : match));
}

export function clip(value: unknown, max = MAX_INPUT_CHARS) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

type AskResult = { text: string } | { error: string; status: number };

export async function askClaude(input: { system: string; user: string; maxTokens?: number }): Promise<AskResult> {
  const key = process.env.KIE_API_KEY;
  if (!key) return { error: "AI is not set up yet. Ask the MindEase admin to add the AI key.", status: 503 };

  let response: Response;
  try {
    response = await fetch(KIE_MESSAGES_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: input.maxTokens ?? 4000,
        system: input.system,
        messages: [{ role: "user", content: input.user }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    return { error: "The AI service did not respond. Please try again.", status: 504 };
  }

  const raw = await response.text();
  let message: Anthropic.Message | null = null;
  try {
    message = JSON.parse(raw) as Anthropic.Message;
  } catch {
    message = null;
  }
  if (!response.ok || !message || !Array.isArray(message.content)) {
    return { error: "The AI service could not complete this request. Please try again.", status: 502 };
  }
  if (message.stop_reason === "refusal") {
    return { error: "The AI declined this request. Please write this one yourself.", status: 422 };
  }
  const text = message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
  if (!text) return { error: "The AI returned an empty answer. Please try again.", status: 502 };
  if (message.stop_reason === "max_tokens") {
    return { error: "The AI answer was cut short. Try with shorter notes.", status: 502 };
  }
  return { text };
}

/** Pulls the first JSON object out of a model reply (it may wrap it in a code fence). */
export function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(text.slice(start, end + 1));
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
