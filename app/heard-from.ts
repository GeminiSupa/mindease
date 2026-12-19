/**
 * "How did you hear about us?" on the booking page. The answer is optional and is kept in the
 * request's own source, for example "booking_page:search", so it needs no extra database column.
 */
const BOOKING = "booking_page";

export const HEARD_FROM: Record<string, string> = {
  search: "Google or another search",
  ai: "ChatGPT or another AI tool",
  facebook_instagram: "Facebook or Instagram",
  tiktok_youtube: "TikTok or YouTube",
  whatsapp: "WhatsApp message or group",
  friend_family: "Friend or family",
  community: "Community group, mosque or university",
  directory: "Doctor or therapist directory",
  other: "Somewhere else",
};

export function bookingSource(heardFrom: unknown) {
  const key = String(heardFrom ?? "");
  return Object.hasOwn(HEARD_FROM, key) ? `${BOOKING}:${key}` : BOOKING;
}

export function isBooking(source?: string) {
  return source === BOOKING || Boolean(source?.startsWith(`${BOOKING}:`));
}

/** The answer in words, or "" when the client skipped the question. */
export function heardFromLabel(source?: string) {
  const key = isBooking(source) ? (source ?? "").slice(BOOKING.length + 1) : "";
  return Object.hasOwn(HEARD_FROM, key) ? HEARD_FROM[key] : "";
}
