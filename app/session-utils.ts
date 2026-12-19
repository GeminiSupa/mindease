// Shared helpers for referral clients and online sessions.
// Safe to import from both server routes and client components.

export const SESSION_TIMEZONES = [
  { value: "Asia/Karachi", label: "Pakistan (PKT)" },
  { value: "Asia/Tokyo", label: "Japan (JST)" },
  { value: "Asia/Dubai", label: "UAE (GST)" },
  { value: "Asia/Riyadh", label: "Saudi Arabia (AST)" },
  { value: "Asia/Qatar", label: "Qatar (AST)" },
  { value: "Asia/Kuwait", label: "Kuwait (AST)" },
  { value: "Asia/Muscat", label: "Oman (GST)" },
  { value: "Asia/Bahrain", label: "Bahrain (AST)" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Asia/Kuala_Lumpur", label: "Malaysia (MYT)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
  { value: "Asia/Shanghai", label: "China (CST)" },
  { value: "Asia/Seoul", label: "South Korea (KST)" },
  { value: "Europe/Istanbul", label: "Türkiye (TRT)" },
  { value: "Europe/London", label: "United Kingdom" },
  { value: "Europe/Berlin", label: "Central Europe" },
  { value: "Europe/Rome", label: "Italy" },
  { value: "Europe/Lisbon", label: "Portugal" },
  { value: "America/New_York", label: "US / Canada Eastern" },
  { value: "America/Chicago", label: "US / Canada Central" },
  { value: "America/Los_Angeles", label: "US / Canada Pacific" },
  { value: "Australia/Sydney", label: "Australia (Sydney)" },
] as const;

const DIAL_CODE_TIMEZONES: Array<[string, string, string]> = [
  ["971", "Asia/Dubai", "AE"], ["966", "Asia/Riyadh", "SA"], ["974", "Asia/Qatar", "QA"], ["965", "Asia/Kuwait", "KW"],
  ["968", "Asia/Muscat", "OM"], ["973", "Asia/Bahrain", "BH"], ["92", "Asia/Karachi", "PK"], ["81", "Asia/Tokyo", "JP"],
  ["91", "Asia/Kolkata", "IN"], ["60", "Asia/Kuala_Lumpur", "MY"], ["65", "Asia/Singapore", "SG"], ["86", "Asia/Shanghai", "CN"],
  ["82", "Asia/Seoul", "KR"], ["90", "Europe/Istanbul", "TR"], ["44", "Europe/London", "GB"], ["49", "Europe/Berlin", "DE"], ["39", "Europe/Rome", "IT"], ["351", "Europe/Lisbon", "PT"],
  ["61", "Australia/Sydney", "AU"], ["1", "America/New_York", "US"],
];

/** Normalises a phone number to +<digits>. Returns "" when it is not a plausible international number. */
export function normalizePhone(input: string) {
  const trimmed = input.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);
  if (!trimmed.startsWith("+") && !trimmed.startsWith("00")) return "";
  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : "";
}

/** Best guess of timezone and country from an international number. */
export function guessFromPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const match = DIAL_CODE_TIMEZONES.find(([code]) => digits.startsWith(code));
  return match ? { timezone: match[1], countryCode: match[2] } : null;
}

export function timezoneForCountry(countryCode: unknown, fallback = "Asia/Karachi") {
  const code = String(countryCode ?? "").toUpperCase();
  return DIAL_CODE_TIMEZONES.find(([, , country]) => country === code)?.[1] ?? fallback;
}

export function isValidTimezone(timezone: string) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: timezone });
    return Boolean(timezone);
  } catch {
    return false;
  }
}

function timezoneOffsetMs(timezone: string, at: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(at));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - at;
}

/** Converts a wall-clock time ("2026-12-16T19:00") in a timezone to a UTC Date. */
export function zonedTimeToUtc(local: string, timezone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!match || !isValidTimezone(timezone)) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let utc = guess - timezoneOffsetMs(timezone, guess);
  utc = guess - timezoneOffsetMs(timezone, utc);
  return new Date(utc);
}

/** Converts a UTC instant to a datetime-local value in the given timezone. */
export function utcToZonedInput(iso: string, timezone: string) {
  const at = new Date(iso).getTime();
  if (Number.isNaN(at) || !isValidTimezone(timezone)) return "";
  return new Date(at + timezoneOffsetMs(timezone, at)).toISOString().slice(0, 16);
}

export function formatInZone(iso: string, timezone?: string, withZone = true) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not scheduled";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone && isValidTimezone(timezone) ? timezone : undefined,
    weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
    ...(withZone ? { timeZoneName: "short" } : {}),
  }).format(date);
}

export function whatsappLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** The join page opens the video room from 15 minutes before the start until 60 minutes after the end. */
export const JOIN_OPENS_MINUTES_BEFORE = 15;
export const JOIN_CLOSES_MINUTES_AFTER = 60;
