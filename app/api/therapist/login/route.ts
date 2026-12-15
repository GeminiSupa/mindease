import { getTherapistForUser, json } from "../../_utils/mindease";
import { checkPassword, revokeToken, startSession } from "../../_utils/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const result = await checkPassword(request);
  if ("error" in result) return json({ error: result.error }, result.status);
  if (!(await getTherapistForUser(result.user))) {
    await revokeToken(result.tokens.access_token);
    return json({ error: "No therapist profile is linked to this account. Please contact MindEase." }, 403);
  }
  await startSession("therapist", result.tokens);
  return json({ signedIn: true });
}
