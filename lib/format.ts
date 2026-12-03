import type { Release } from "./schema";

/** "2019-04-04" parses as UTC midnight; show it as the calendar date the studio typed. */
function parseDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
}

export function releaseTime(release: Pick<Release, "releaseDate">): number {
  return parseDate(release.releaseDate).getTime();
}

export function formatDate(value: string, style: "long" | "short" = "long"): string {
  return parseDate(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: style === "long" ? "long" : "short",
    day: "numeric",
  });
}

export function year(value: string): string {
  return String(parseDate(value).getFullYear());
}

export function durationToSeconds(duration?: string): number | undefined {
  if (!duration) return undefined;
  return duration
    .split(":")
    .map(Number)
    .reduce((acc, part) => acc * 60 + part, 0);
}

/** 245.3 -> "4:05" */
export function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

/** "7:44" -> "7 min", "1:42:10" -> "1 h 42 min" */
export function runtimeLabel(duration?: string): string | undefined {
  const total = durationToSeconds(duration);
  if (total === undefined) return undefined;
  const h = Math.floor(total / 3600);
  const m = Math.round((total % 3600) / 60);
  return h ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}

/** ISO 8601 duration for JSON-LD. */
export function isoDuration(duration?: string): string | undefined {
  const total = durationToSeconds(duration);
  if (total === undefined) return undefined;
  return `PT${Math.floor(total / 60)}M${total % 60}S`;
}

export const typeLabel = (type: Release["type"]) => (type === "film" ? "Short film" : "Single");
