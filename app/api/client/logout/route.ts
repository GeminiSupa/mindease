import { cookies } from "next/headers";
import { CLIENT_ACCESS_COOKIE, CLIENT_REFRESH_COOKIE, json } from "../../_utils/mindease";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(CLIENT_ACCESS_COOKIE);
  cookieStore.delete(CLIENT_REFRESH_COOKIE);
  return json({ signedOut: true });
}
