"use client";

import { useCallback, useEffect, useState } from "react";
import { whenLabel } from "../dashboard-format";

type Review = { id: string; therapist: string; client: string; rating: number; text: string; status: string; createdAt: string };

const STATUS: Record<string, string> = { pending: "Waiting for you", approved: "Published", declined: "Not published" };

/** Reviews clients sent after a completed session. Nothing is public until it is published here. */
export default function ReviewsPanel({ active }: { active: boolean }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [ready, setReady] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/reviews", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setReady(body.ready);
      setReviews(body.reviews);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "Reviews could not be loaded.");
    }
  }, []);

  useEffect(() => { if (active) queueMicrotask(() => void load()); }, [active, load]);

  async function change(method: "PATCH" | "DELETE", payload: Record<string, unknown>) {
    setBusy(true);
    const response = await fetch("/api/admin/reviews", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }).catch(() => null);
    const body = (await response?.json().catch(() => ({}))) as { error?: string } | undefined;
    if (response?.ok) await load();
    else setError(body?.error ?? "The review could not be updated.");
    setBusy(false);
  }

  return (
    <article className="admin-panel wide" id="reviews">
      <div className="admin-panel-head"><div><span>After completed sessions</span><h2>Client reviews</h2></div></div>
      <p className="therapist-panel-intro">After you mark an online session as Complete, the client can leave a review on their private session page. Publish genuine reviews, good or bad. Choose not to publish only spam, abuse, or text that could identify someone.</p>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {!ready ? <div className="empty-state compact"><strong>Reviews are not switched on yet.</strong><p>Run supabase/migrations/business_identity_registrations_reviews.sql in Supabase first.</p></div> : null}
      <div className="admin-list">
        {(reviews ?? []).map((review) => (
          <div key={review.id}>
            <strong>{review.client} · {review.rating} out of 5</strong>
            <p>{review.text}</p>
            <small>{review.therapist} · {whenLabel(review.createdAt)}</small>
            <em>{STATUS[review.status] ?? review.status}</em>
            <div className="admin-actions">
              {review.status === "approved" ? null : <button className="primary-action" disabled={busy} onClick={() => void change("PATCH", { id: review.id, action: "approve" })} type="button">Publish</button>}
              {review.status === "declined" ? null : <button disabled={busy} onClick={() => void change("PATCH", { id: review.id, action: "decline" })} type="button">{review.status === "approved" ? "Remove from site" : "Do not publish"}</button>}
              <button className="danger-link" disabled={busy} onClick={() => { if (window.confirm("Permanently delete this review? This cannot be undone.")) void change("DELETE", { id: review.id, confirm: true }); }} type="button">Delete</button>
            </div>
          </div>
        ))}
        {ready && reviews?.length === 0 ? <div className="empty-state compact"><strong>No reviews yet.</strong><p>They appear here when clients send them.</p></div> : null}
      </div>
    </article>
  );
}
