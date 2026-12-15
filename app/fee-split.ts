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
