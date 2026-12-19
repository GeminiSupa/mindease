// Small text helpers shared by the directory, profile and booking pages.

export function initials(name: string) {
  return name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, "").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export function focusAreas(value?: string | null, limit = 5) {
  return (value ?? "").split(/[,;/|]+/).map((item) => item.trim()).filter((item) => item.length > 1).slice(0, limit);
}

export function cleanLanguages(languages?: string[] | null) {
  return (languages ?? [])
    .flatMap((language) => language.split(","))
    .map((language) => language.replace(/\s+proficiency:.*$/i, "").trim())
    .filter((language) => language.length > 1);
}

/** "8+ years", or "" when the therapist has not given a number. */
export function experienceLabel(years?: number | null) {
  return years && years > 0 ? `${years}+ ${years === 1 ? "year" : "years"}` : "";
}

/** "Pakistan Psychological Association, no. 123", or "" when nothing has been entered. */
export function registrationLabel(therapist: { registration_body?: string | null; registration_number?: string | null }) {
  const body = therapist.registration_body?.trim() ?? "";
  const number = therapist.registration_number?.trim() ?? "";
  if (body && number) return `${body}, no. ${number}`;
  return body || (number ? `Registration no. ${number}` : "");
}

const CLINIC_ZONE = "Asia/Karachi";

/** How a slot is written on a booking request. The admin page uses it to find the same slot again. */
export function slotLabel(startsAt: string) {
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return "";
  const text = new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_ZONE, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(date);
  return `${text} (Pakistan time)`;
}
