import { createHmac, timingSafeEqual } from "node:crypto";
import { SUPABASE_SERVICE_ROLE_KEY, value, type RecordLike } from "./mindease";

/** A private address for one therapist's calendar feed. It cannot be guessed from the therapist id. */
export function calendarPath(therapist: RecordLike) {
  return `/api/calendar/${value(therapist, ["id"])}.${signature(therapist)}.ics`;
}

function signature(therapist: RecordLike) {
  return createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY ?? "")
    .update(`mindease-calendar:${value(therapist, ["id"])}:${value(therapist, ["user_id"])}`)
    .digest("base64url");
}

export function isCalendarSignature(therapist: RecordLike, given: string) {
  const expected = Buffer.from(signature(therapist));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Client names and video links are left out, because calendar services store a copy. */
export function sessionCalendar(sessions: RecordLike[], now = new Date()) {
  const events = sessions.flatMap((row) => {
    const starts = new Date(value(row, ["scheduled_at"]));
    if (Number.isNaN(starts.getTime())) return [];
    const ends = new Date(starts.getTime() + (Number(row.duration_minutes) || 50) * 60000);
    return [
      "BEGIN:VEVENT",
      `UID:${value(row, ["id"])}@mindease`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(starts)}`,
      `DTEND:${stamp(ends)}`,
      "SUMMARY:MindEase session",
      "DESCRIPTION:Open your MindEase dashboard for the client and video room.",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:MindEase session",
      "TRIGGER:-PT30M",
      "END:VALARM",
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MindEase//Sessions//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:MindEase sessions", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H", ...events, "END:VCALENDAR", ""].join("\r\n");
}
