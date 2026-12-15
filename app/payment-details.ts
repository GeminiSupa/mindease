/** Where clients send session fees. Shown only on private client pages, never on the public site. */
export const JAZZCASH = {
  number: "0303 9910844",
  internationalNumber: "+92 303 9910844",
  accountName: "Ayesha Siddiqua",
} as const;

/** "checking": the client has sent a transaction ID that MindEase has not confirmed yet. */
export type PaymentStatus = "paid" | "checking" | "due" | "pending" | "not_due" | "no_charge";

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  paid: "Paid",
  checking: "Being checked",
  due: "Payment due",
  pending: "Not yet requested",
  not_due: "Not due",
  no_charge: "No charge",
};

/** A JazzCash transaction ID (TID) as the client typed it, or "" when it cannot be one. */
export function cleanTransactionId(input: unknown) {
  const id = typeof input === "string" ? input.replace(/\s+/g, "").toUpperCase() : "";
  return /^[A-Z0-9-]{6,40}$/.test(id) ? id : "";
}
