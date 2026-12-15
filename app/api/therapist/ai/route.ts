import { aiConfigured, askClaude, clip, parseJsonObject, redactContactDetails } from "../../_utils/ai";
import { json, requireTherapist, writeAuditLog } from "../../_utils/mindease";

export const runtime = "nodejs";
export const maxDuration = 60;

const BIO_SYSTEM = `You help therapists on MindEase, an online therapy clinic for people in Pakistan and overseas, write the public bio shown on their directory profile.

Write in the first person, warm and professional, 70-120 words, plain text with no headings, lists, emojis or quotation marks. Use only facts the therapist gave: never invent qualifications, years of experience, methods, awards, outcomes or promises such as "cure" or "guarantee". Make clear who they help and how a first session feels. Write in English unless the draft is clearly in another language.

Reply with JSON only, in this exact shape: {"bio": "..."}`;

const NOTE_FIELDS = ["subjective", "objective", "assessment", "plan", "interventions", "clientResponse"] as const;

const NOTE_SYSTEM = `You help a licensed therapist turn their own rough session jottings into a draft clinical note. The therapist reviews and edits every field before signing it.

Rules:
- Use only information in the jottings. Never add symptoms, diagnoses, scores, risk findings or plans that are not there.
- If the jottings say nothing for a field, return an empty string for it.
- Write concise, neutral, professional clinical language in the third person ("the client").
- Do not include names, phone numbers, emails or other identifying details; refer to people by role.
- Every risk or safety statement in the jottings must appear in the assessment field, including negative findings such as "No SI" (write it out, e.g. "The client denied suicidal ideation."). Never drop or soften one.

Field meanings for the chosen format:
- subjective: what the client reported (DAP: Data; BIRP: Behaviour)
- objective: what the therapist observed, including measures
- assessment: the therapist's clinical impression and progress
- plan: next steps, homework, next session focus
- interventions: techniques used in the session
- clientResponse: how the client responded to the interventions

Reply with JSON only, with exactly these string keys: {"subjective": "", "objective": "", "assessment": "", "plan": "", "interventions": "", "clientResponse": ""}`;

export async function POST(request: Request) {
  const session = await requireTherapist(request);
  if (!session) return json({ error: "Therapist access required." }, 403);
  if (!aiConfigured()) return json({ error: "AI is not set up yet. Ask the MindEase admin to add the AI key." }, 503);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = body.action;

  if (action === "polish_bio") {
    const draft = clip(body.bio, 2000);
    const facts = [
      ["Professional title", clip(body.title, 200)],
      ["Qualifications", clip(body.qualifications, 300)],
      ["Focus areas", clip(body.specialization, 300)],
      ["Languages", clip(body.languages, 200)],
    ].filter(([, value]) => value);
    if (!draft && facts.length === 0) return json({ error: "Write a few words about yourself first, or fill in your title and focus areas." }, 400);

    const user = `${facts.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\nCurrent bio draft:\n${draft || "(none yet)"}`;
    const result = await askClaude({ system: BIO_SYSTEM, user: redactContactDetails(user), maxTokens: 3000 });
    if ("error" in result) return json({ error: result.error }, result.status);
    const bio = parseJsonObject(result.text)?.bio;
    if (typeof bio !== "string" || !bio.trim()) return json({ error: "The AI answer could not be read. Please try again." }, 502);

    await writeAuditLog({ actorId: session.user.id, action: "therapist_ai_polish_bio", subjectTable: "therapists", subjectId: String(session.therapist.id) });
    return json({ bio: bio.trim() });
  }

  if (action === "draft_note") {
    const jottings = clip(body.jottings, 6000);
    if (jottings.length < 15) return json({ error: "Write a few lines about the session first." }, 400);
    const format = ["DAP", "SOAP", "BIRP"].includes(String(body.format)) ? String(body.format) : "free form";
    const noteType = clip(body.noteType, 40) || "progress";

    const user = `Note format: ${format}\nRecord type: ${noteType}\n\nTherapist's jottings:\n${redactContactDetails(jottings)}`;
    const result = await askClaude({ system: NOTE_SYSTEM, user, maxTokens: 6000 });
    if ("error" in result) return json({ error: result.error }, result.status);
    const parsed = parseJsonObject(result.text);
    if (!parsed) return json({ error: "The AI answer could not be read. Please try again." }, 502);

    const fields = Object.fromEntries(NOTE_FIELDS.map((key) => [key, typeof parsed[key] === "string" ? String(parsed[key]).trim() : ""]));
    // Only the fact that a draft was made is logged, never the clinical text.
    await writeAuditLog({ actorId: session.user.id, action: "therapist_ai_draft_note", subjectTable: "therapists", subjectId: String(session.therapist.id) });
    return json({ fields });
  }

  return json({ error: "Choose a valid AI action." }, 400);
}
