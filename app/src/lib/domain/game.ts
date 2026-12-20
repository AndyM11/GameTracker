export const PLATFORMS = ["PC"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PC_STORES = [
  "STEAM",
  "EPIC",
  "GOG",
  "GAME_PASS",
  "EA",
  "UBISOFT",
  "OTHER",
] as const;
export type PcStore = (typeof PC_STORES)[number];

export const GAME_STATUSES = [
  "PLAYING",
  "COMPLETED",
  "PERFECT",
  "PAUSED",
  "DROPPED",
  "BACKLOG",
] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export interface OfficialVideo {
  name: string;
  thumbnailUrl: string;
  videoUrl: string;
}

// Convert Steam playtime in minutes to hours rounded to one decimal place.
export function minutesToHours(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return 0;
  }
  return Math.round((minutes / 60) * 10) / 10;
}

// Format total played hours for display (e.g., 24.5 -> "24.5 h", 0 -> "0 h").
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) {
    return "0 h";
  }
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded} h`;
}

// Calculate integer completion percentage clamped to [0, 100].
export function calculateAchievementPercent(
  unlocked: number,
  total: number,
): number {
  if (!Number.isFinite(unlocked) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const clamped = Math.min(Math.max(unlocked, 0), total);
  return Math.round((clamped / total) * 100);
}

// Generate a URL-safe lowercase ASCII slug with an optional unique suffix.
export function createGameSlug(
  title: string,
  suffix?: string | number,
): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const normalizedBase = base || "game";
  if (suffix === undefined || suffix === "") {
    return normalizedBase;
  }
  return `${normalizedBase}-${String(suffix).toLowerCase()}`;
}

// Safely parse a JSON string expected to contain an array.
export function parseJsonArray<T>(raw: string | null | undefined): T[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}
