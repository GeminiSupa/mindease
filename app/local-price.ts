import { feeLabel } from "./fee-split";

/**
 * The visitor's own currency and today's rates, so a fee can be shown with a rough local amount.
 * `rates` says how much of each currency one Pakistani rupee buys (PKR is 1).
 */
export type LocalPricing = { currency: string; rates: Record<string, number> };

export const RATES_SOURCE = { name: "ExchangeRate-API", url: "https://www.exchangerate-api.com" };

/** The fee in the visitor's currency, or null when it is already in that currency or a rate is missing. */
export function toLocal(amount: number, currency: string, local?: LocalPricing | null) {
  if (!local || !(amount > 0) || currency === local.currency) return null;
  const from = local.rates[currency];
  const to = local.rates[local.currency];
  if (!(from > 0) || !(to > 0)) return null;
  const value = (amount / from) * to;
  return Number.isFinite(value) ? value : null;
}

/** "≈ GBP 7", or "" when there is nothing to add. */
export function approxLabel(amount: number, currency: string, local?: LocalPricing | null) {
  const value = toLocal(amount, currency, local);
  if (value === null || !local) return "";
  const digits = value < 10 ? 1 : 0;
  return `≈ ${local.currency} ${value.toLocaleString("en-GB", { maximumFractionDigits: digits })}`;
}

/** "PKR 2,500 (≈ GBP 7)", or just "PKR 2,500" for a visitor who uses that currency. */
export function feeWithLocal(amount: number, currency = "PKR", local?: LocalPricing | null) {
  const approx = approxLabel(amount, currency, local);
  return approx ? `${feeLabel(amount, currency)} (${approx})` : feeLabel(amount, currency);
}
