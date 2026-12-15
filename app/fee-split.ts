/** The therapist's share of every session fee, in percent. MindEase keeps the rest. */
export const THERAPIST_SHARE_PERCENT = 70;
export const CLINIC_SHARE_PERCENT = 100 - THERAPIST_SHARE_PERCENT;

/** Splits a fee to two decimals. The two parts always add up to the fee. */
export function splitFee(fee: number) {
  const cents = Math.round((Number.isFinite(fee) && fee > 0 ? fee : 0) * 100);
  const therapist = Math.round((cents * THERAPIST_SHARE_PERCENT) / 100);
  return { therapist: therapist / 100, clinic: (cents - therapist) / 100 };
}

export function feeLabel(amount: number, currency = "PKR") {
  return `${currency} ${amount.toLocaleString("en-GB", { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 })}`;
}

/** Adds up amounts, keeping each currency separate: "PKR 3,500 + USD 40". */
export function feeTotal(items: Array<{ amount: number; currency: string }>, currency = "PKR") {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(item.currency, (totals.get(item.currency) ?? 0) + Math.round(item.amount * 100));
  if (!totals.size) return feeLabel(0, currency);
  return [...totals].map(([code, cents]) => feeLabel(cents / 100, code)).join(" + ");
}
