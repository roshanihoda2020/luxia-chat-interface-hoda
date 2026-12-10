const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/**
 * Parse prototype relative timestamps ("2h ago", "1d ago", "Just now") or ISO strings
 * into a numeric recency value for stable preview ordering.
 */
export function parseLuxiaRelativeTimestamp(label: string, now = Date.now()): number | undefined {
  const trimmed = label.trim();
  if (!trimmed) return undefined;

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) return parsed;
  }

  const lower = trimmed.toLowerCase();
  if (lower === "just now" || lower === "today") return now;
  if (lower === "yesterday") return now - DAY_MS;

  const hoursMatch = /^(\d+)\s*h(?:ours?)?\s*ago$/i.exec(trimmed);
  if (hoursMatch) return now - Number(hoursMatch[1]) * HOUR_MS;

  const daysMatch = /^(\d+)\s*d(?:ays?)?\s*ago$/i.exec(trimmed);
  if (daysMatch) return now - Number(daysMatch[1]) * DAY_MS;

  return undefined;
}
