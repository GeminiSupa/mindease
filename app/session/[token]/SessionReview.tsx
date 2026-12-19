"use client";

import { useState } from "react";

const RATINGS = [[5, "Excellent"], [4, "Good"], [3, "Okay"], [2, "Poor"], [1, "Very poor"]] as const;

/** Optional review after a completed session. An admin checks it before anything is published. */
export default function SessionReview({ token, therapist, sent }: { token: string; therapist: string; sent: boolean }) {
  const [done, setDone] = useState(sent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    const response = await fetch(`/api/sessions/${token}/review`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rating: Number(form.get("rating")), review: form.get("review"), displayName: form.get("displayName"), consent: form.get("consent") === "on" }),
    }).catch(() => null);
    const body = (await response?.json().catch(() => ({}))) as { error?: string } | undefined;
    setSaving(false);
    if (response?.ok) setDone(true);
    else setError(body?.error ?? "Your review could not be sent. Please try again.");
  }

  if (done) return <p className="session-review is-sent" role="status"><strong>Thank you for your review.</strong> MindEase checks each review before publishing it.</p>;

  return (
    <form className="session-review" onSubmit={submit}>
      <h2>How was your session with {therapist}?</h2>
      <p>This is optional and does not affect your care. Please do not include private or medical details, because reviews can appear on our website.</p>
      <label>Rating<select defaultValue="" name="rating" required><option disabled value="">Choose</option>{RATINGS.map(([number, label]) => <option key={number} value={number}>{number} out of 5, {label}</option>)}</select></label>
      <label>Your review<textarea maxLength={1000} minLength={10} name="review" required /></label>
      <label><span>Name to show <small>(optional, for example first name or initials)</small></span><input autoComplete="off" maxLength={40} name="displayName" /></label>
      <label className="session-review-consent"><input name="consent" required type="checkbox" /><span>MindEase may publish this review on its website. I can ask to have it removed at any time.</span></label>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      <button disabled={saving} type="submit">{saving ? "Sending…" : "Send review"}</button>
    </form>
  );
}
