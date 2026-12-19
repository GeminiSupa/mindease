import type { ClientReview } from "../therapist-data";

/** Reviews sent from a private session page after a completed session, then checked by an admin. */
export default function ClientReviews({ reviews, therapistNames }: { reviews: ClientReview[]; therapistNames?: Map<string, string> }) {
  return (
    <>
      <div className="review-grid">
        {reviews.map((review) => (
          <figure key={review.id}>
            <div aria-label={`${review.rating} out of 5`} className="review-stars" role="img">{"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span></div>
            <blockquote>{review.body}</blockquote>
            <figcaption>
              <strong>{review.client_name}</strong>
              <span>{therapistNames?.get(review.therapist_id) ? `Session with ${therapistNames.get(review.therapist_id)} · ` : ""}{new Date(review.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Karachi" })}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="review-note">Each review was sent from a private link after a completed MindEase session, with the client&rsquo;s permission to publish it. Clients choose the name shown.</p>
    </>
  );
}
