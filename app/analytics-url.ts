/** Dashboards, and pages whose address holds a private token. These are never counted. */
const PRIVATE = /^\/(admin|client|therapist|session|assessment|referral|appointments)(\/|$)/;

/** The address analytics may see, or null when the visit must not be counted. */
export function analyticsUrl(address: string, isEvent = false) {
  const url = new URL(address);
  if (PRIVATE.test(url.pathname)) return null;
  // Someone leaving their details on a self-check must not be tied to that check by its time.
  if (isEvent) url.pathname = url.pathname.replace(/^\/self-tests\/.*/, "/self-tests");
  for (const name of [...url.searchParams.keys()]) if (!name.startsWith("utm_")) url.searchParams.delete(name);
  url.hash = "";
  return url.toString();
}
