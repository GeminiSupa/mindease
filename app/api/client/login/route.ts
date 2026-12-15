import { isClientUser, json } from "../../_utils/mindease";
import { checkPassword, revokeToken, startSession } from "../../_utils/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const result = await checkPassword(request);
  if ("error" in result) return json({ error: result.error }, result.status);
  if (!isClientUser(result.user)) {
    await revokeToken(result.tokens.access_token);
    return json({ error: "This account does not have client portal access. Therapists sign in at /therapist/login." }, 403);
  }
  await startSession("client", result.tokens);
  return json({ signedIn: true });
}
