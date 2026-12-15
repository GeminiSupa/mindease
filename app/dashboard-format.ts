/** "Wed, 16 Dec 2026, 19:00" in the viewer's own timezone. Text that is not a date is returned as it is. */
export function whenLabel(value: string | null | undefined, fallback = "Not scheduled") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
