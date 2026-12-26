"use client";

import { useCallback, useEffect, useState } from "react";
import { Empty, PopMenu, Row, Status, type Tone } from "../components/DashboardUI";
import { whenLabel } from "../dashboard-format";

type Review = { id: string; therapist: string; client: string; rating: number; text: string; status: string; createdAt: string };

const STATUS: Record<string, { label: string; tone: Tone }> = { pending: { label: "Waiting for you", tone: "warn" }, approved: { label: "Published", tone: "ok" }, declined: { label: "Not published", tone: "neutral" } };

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

  const setStatus = (review: Review, action: "approve" | "decline") => void change("PATCH", { id: review.id, action });

  return (
    <article className="admin-panel" id="reviews">
      <div className="dash-head"><div><h2>Client reviews</h2><p>Publish genuine reviews, good or bad. Leave out only spam, abuse, or text that could identify someone.</p></div></div>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {!ready ? <Empty title="Reviews are not switched on yet">Run supabase/migrations/business_identity_registrations_reviews.sql in Supabase first.</Empty> : null}
      {!reviews && !error ? <p className="account-muted">Loading reviews…</p> : null}
      {reviews?.length ? <ul className="dash-rows">{reviews.map((review) => (
        <Row
          actions={<>
            {review.status === "pending" ? <button disabled={busy} onClick={() => setStatus(review, "approve")} type="button">Publish</button> : null}
            <PopMenu disabled={busy} label={`More for the review by ${review.client}`}>
              {review.status === "declined" ? <button onClick={() => setStatus(review, "approve")} type="button">Publish</button> : null}
              {review.status === "declined" ? null : <button onClick={() => setStatus(review, "decline")} type="button">{review.status === "approved" ? "Remove from site" : "Do not publish"}</button>}
              <button className="danger" onClick={() => { if (window.confirm("Permanently delete this review? This cannot be undone.")) void change("DELETE", { id: review.id, confirm: true }); }} type="button">Delete</button>
            </PopMenu>
          </>}
          key={review.id}
          status={<Status tone={STATUS[review.status]?.tone}>{STATUS[review.status]?.label ?? review.status}</Status>}
          title={<>{review.client} <span className="dash-stars" role="img" aria-label={`${review.rating} out of 5`}>{"★".repeat(review.rating)}<i>{"★".repeat(Math.max(0, 5 - review.rating))}</i></span></>}
        >
          <p className="dash-quote">{review.text}</p>
          <small>{review.therapist} · {whenLabel(review.createdAt)}</small>
        </Row>
      ))}</ul> : null}
      {ready && reviews?.length === 0 ? <Empty title="No reviews yet">When you mark an online session as complete, the client can leave a review on their private session page.</Empty> : null}
    </article>
  );
}
