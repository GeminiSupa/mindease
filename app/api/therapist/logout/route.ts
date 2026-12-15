import { json } from "../../_utils/mindease";
import { endSession } from "../../_utils/session";

export const runtime = "nodejs";

export async function POST() {
  await endSession("therapist");
  return json({ signedOut: true });
}
