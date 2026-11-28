const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "Edited just now", "Edited 5 minutes ago", "Edited yesterday", … */
export function formatEdited(updatedAt: number, now = Date.now()): string {
  const seconds = Math.round((updatedAt - now) / 1000);
  if (Math.abs(seconds) < 60) return "Edited just now";
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return `Edited ${formatter.format(Math.round(seconds / size), unit)}`;
    }
  }
  return "Edited just now";
}
