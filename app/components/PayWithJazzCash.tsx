"use client";

import { useState } from "react";
import { feeLabel } from "../fee-split";
import { approxLabel, RATES_SOURCE } from "../local-price";
import { JAZZCASH, type PaymentStatus } from "../payment-details";
import { useLocalPricing } from "../use-local-pricing";

type Props = {
  amount: number;
  currency: string;
  status: PaymentStatus;
  reference: string;
  /** Sends the transaction ID. Resolves to an error message, or "" when it was saved. */
  onReport: (reference: string) => Promise<string>;
};

/** How to pay one session fee, and where the client tells MindEase that they paid. */
export default function PayWithJazzCash({ amount, currency, status, reference, onReport }: Props) {
  const [transactionId, setTransactionId] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const approx = approxLabel(amount, currency, useLocalPricing());

  if (status === "paid") return <section className="pay-card paid"><h3>Payment received</h3><p>Thank you. Your fee of {feeLabel(amount, currency)} is paid.</p></section>;
  if (status !== "due" && status !== "checking") return null;

  if (status === "checking" && !editing) {
    return (
      <section className="pay-card">
        <h3>We are checking your payment</h3>
        <p>You sent transaction ID <strong>{reference}</strong> for {feeLabel(amount, currency)}. This page shows &ldquo;Payment received&rdquo; once MindEase confirms it.</p>
        <button className="pay-secondary" onClick={() => { setTransactionId(reference); setEditing(true); }} type="button">Correct the transaction ID</button>
      </section>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const problem = await onReport(transactionId);
    setBusy(false);
    if (problem) return setError(problem);
    setEditing(false);
  }

  return (
    <section className="pay-card" aria-label="Pay with JazzCash">
      <h3>Pay {feeLabel(amount, currency)}{approx ? ` (${approx})` : ""} with JazzCash</h3>
      {approx ? (
        <p className="pay-local">
          {approx} is a guide at today&rsquo;s rate. {currency === "PKR" ? <>You pay {feeLabel(amount, currency)} by JazzCash. </> : null}Your bank or transfer service sets the final rate.{" "}
          <small>Rates by <a href={RATES_SOURCE.url} rel="noopener noreferrer" target="_blank">{RATES_SOURCE.name}</a>.</small>
        </p>
      ) : null}
      <dl>
        <div><dt>JazzCash number</dt><dd>{JAZZCASH.number}</dd></div>
        <div><dt>Account name</dt><dd>{JAZZCASH.accountName}</dd></div>
      </dl>
      <button className="pay-secondary" onClick={() => void navigator.clipboard.writeText(JAZZCASH.number.replace(/\s/g, "")).then(() => setCopied("Number copied"), () => setCopied("Could not copy"))} type="button">{copied || "Copy number"}</button>
      <ol>
        <li>Open the JazzCash app and send {currency === "PKR" ? feeLabel(amount, currency) : "the amount in rupees"} to this number.</li>
        <li>Check that the name shown is {JAZZCASH.accountName} before you confirm.</li>
        <li>Copy the transaction ID (TID) from the JazzCash message and enter it here.</li>
      </ol>
      {currency === "PKR" ? null : <p>JazzCash accepts Pakistani rupees only. Ask the MindEase coordinator for the rupee amount first.</p>}
      <form onSubmit={submit}>
        <label>Transaction ID (TID)<input autoComplete="off" maxLength={40} onChange={(event) => setTransactionId(event.target.value)} required value={transactionId} /></label>
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        <button disabled={busy || !transactionId.trim()} type="submit">{busy ? "Sending…" : "I have paid"}</button>
      </form>
      <small>Paying from outside Pakistan? Use a money transfer service that sends to JazzCash, or ask the coordinator. MindEase never asks for your JazzCash PIN (MPIN) or a one-time code.</small>
    </section>
  );
}
