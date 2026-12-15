import { getLocalPricing } from "../../local-currency";

/** The visitor's currency and the rates needed to show fees in it, for pages that load in the browser. */
export async function GET(request: Request) {
  const pricing = await getLocalPricing(request.headers, new URL(request.url).searchParams.get("country"));
  return Response.json({ pricing }, { headers: { "cache-control": "private, max-age=900" } });
}
