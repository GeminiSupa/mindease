import { unstable_cache } from "next/cache";
import type { LocalPricing } from "./local-price";

/** Works out the visitor's currency and fetches exchange rates. Server only. */

const RATES_URL = "https://open.er-api.com/v6/latest/PKR";
const REFRESH_SECONDS = 2 * 60 * 60;
const RETRY_AFTER_FAILURE_MS = 10 * 60 * 1000;

/** Currencies therapists can charge in, so their fees can be converted too. */
const FEE_CURRENCIES = ["PKR", "USD", "GBP", "EUR", "AED", "SAR"];

const EURO = "AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK".split(" ");

const COUNTRY_CURRENCY: Record<string, string> = {
  ...Object.fromEntries(EURO.map((code) => [code, "EUR"])),
  PK: "PKR", US: "USD", PR: "USD", EC: "USD", SV: "USD", PA: "USD", GB: "GBP", IM: "GBP", JE: "GBP", GG: "GBP",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", JO: "JOD", IQ: "IQD", IR: "IRR", IL: "ILS", TR: "TRY", EG: "EGP",
  IN: "INR", BD: "BDT", LK: "LKR", NP: "NPR", AF: "AFN", MV: "MVR", BT: "BTN",
  CN: "CNY", HK: "HKD", MO: "MOP", TW: "TWD", JP: "JPY", KR: "KRW", SG: "SGD", MY: "MYR", TH: "THB", ID: "IDR", PH: "PHP", VN: "VND", BN: "BND",
  AU: "AUD", NZ: "NZD", CA: "CAD", MX: "MXN", BR: "BRL", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
  CH: "CHF", LI: "CHF", NO: "NOK", SE: "SEK", DK: "DKK", IS: "ISK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", RS: "RSD", UA: "UAH", RU: "RUB",
  KZ: "KZT", UZ: "UZS", AZ: "AZN", GE: "GEL", TM: "TMT", KG: "KGS", TJ: "TJS",
  ZA: "ZAR", NG: "NGN", KE: "KES", GH: "GHS", TZ: "TZS", UG: "UGX", ET: "ETB", MA: "MAD", TN: "TND", DZ: "DZD", MU: "MUR",
};

type Rates = Record<string, number>;

/** The rate service failed (as opposed to the platform's cache). */
class RatesError extends Error {}

/**
 * The visitor's two-letter country: Vercel's header, then Cloudflare's.
 * Outside production `?country=GB` can stand in for it, to try the page as a visitor from abroad.
 */
export function visitorCountry(headers: Headers, override?: string | string[] | null) {
  const asked = Array.isArray(override) ? override[0] : override;
  if (process.env.NODE_ENV !== "production" && asked && /^[a-z]{2}$/i.test(asked)) return asked.toUpperCase();
  for (const name of ["x-vercel-ip-country", "cf-ipcountry"]) {
    const code = headers.get(name)?.trim().toUpperCase();
    // Cloudflare sends XX when it does not know and T1 for Tor.
    if (code && /^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "T1") return code;
  }
  return "";
}

/** The currency people in that country use. MindEase's own rupee when we do not know. */
export function currencyForCountry(country: string) {
  return COUNTRY_CURRENCY[country] ?? "PKR";
}

async function downloadRates(): Promise<Rates> {
  const response = await fetch(RATES_URL, { signal: AbortSignal.timeout(4000) }).catch((error) => {
    throw new RatesError(`Exchange rates could not be reached: ${error instanceof Error ? error.message : error}`);
  });
  if (!response.ok) throw new RatesError(`Exchange rates answered ${response.status}`);
  const body = (await response.json()) as { result?: string; base_code?: string; rates?: Record<string, unknown> };
  if (body.result !== "success" || body.base_code !== "PKR" || !body.rates) throw new RatesError("Exchange rates were not usable");
  const rates: Rates = {};
  for (const [code, rate] of Object.entries(body.rates)) if (/^[A-Z]{3}$/.test(code) && typeof rate === "number" && rate > 0) rates[code] = rate;
  if (rates.PKR !== 1) throw new RatesError("Exchange rates were not based on PKR");
  return rates;
}

/** Shared by every server instance where the platform keeps a data cache (Vercel does). A failure throws and is not kept. */
const sharedRates = unstable_cache(downloadRates, ["open-er-api-pkr"], { revalidate: REFRESH_SECONDS });

let lastGood: { rates: Rates; at: number } | null = null;
let lastFailure = 0;
let pending: Promise<Rates | null> | null = null;

async function refreshRates() {
  try {
    let rates: Rates;
    try {
      rates = await sharedRates();
    } catch (error) {
      // Where there is no shared cache (or it failed), fetch directly; this copy still lasts two hours.
      if (error instanceof RatesError || (error instanceof Error && error.message.startsWith("Exchange rates"))) throw error;
      rates = await downloadRates();
    }
    lastGood = { rates, at: Date.now() };
    return rates;
  } catch (error) {
    lastFailure = Date.now();
    console.warn("Exchange rates unavailable; showing fees without local amounts.", error instanceof Error ? error.message : error);
    return lastGood?.rates ?? null;
  }
}

/**
 * How much of each currency one rupee buys, at most two hours old.
 * When the rate service is down this returns the last good rates, or null. It never throws.
 */
export async function getPkrRates(): Promise<Rates | null> {
  const now = Date.now();
  if (lastGood && now - lastGood.at < REFRESH_SECONDS * 1000) return lastGood.rates;
  if (now - lastFailure < RETRY_AFTER_FAILURE_MS) return lastGood?.rates ?? null;
  pending ??= refreshRates().finally(() => { pending = null; });
  return pending;
}

/** The visitor's currency with the few rates needed to convert fees, or null to show fees as they are. */
export async function getLocalPricing(headers: Headers, override?: string | string[] | null): Promise<LocalPricing | null> {
  try {
    return await pricingIn(currencyForCountry(visitorCountry(headers, override)));
  } catch {
    return null;
  }
}

/** Fees with a rough amount in one fixed currency, for pages written for a single country. */
export async function pricingIn(currency: string): Promise<LocalPricing | null> {
  try {
    const rates = await getPkrRates();
    if (!rates?.[currency]) return null;
    const picked: Rates = {};
    for (const code of new Set([...FEE_CURRENCIES, currency])) if (rates[code]) picked[code] = rates[code];
    return { currency, rates: picked };
  } catch {
    return null;
  }
}
