import type { GameStatus, PcStore } from "@/lib/domain/game";

export interface StoreMeta {
  id: PcStore;
  label: string;
  accentHex: string;
  badgeClass: string;
}

export const STORE_META_MAP: Record<PcStore, StoreMeta> = {
  STEAM: {
    id: "STEAM",
    label: "Steam",
    accentHex: "#66C0F4",
    badgeClass: "border-[#66C0F4]/30 bg-[#66C0F4]/12 text-[#8bd0f7]",
  },
  EPIC: {
    id: "EPIC",
    label: "Epic Games",
    accentHex: "#E5E7EB",
    badgeClass: "border-white/20 bg-white/10 text-zinc-200",
  },
  GOG: {
    id: "GOG",
    label: "GOG",
    accentHex: "#A855F7",
    badgeClass: "border-purple-400/30 bg-purple-500/15 text-purple-200",
  },
  GAME_PASS: {
    id: "GAME_PASS",
    label: "Game Pass",
    accentHex: "#22C55E",
    badgeClass: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
  },
  EA: {
    id: "EA",
    label: "EA",
    accentHex: "#F97316",
    badgeClass: "border-orange-400/30 bg-orange-500/15 text-orange-200",
  },
  UBISOFT: {
    id: "UBISOFT",
    label: "Ubisoft",
    accentHex: "#38BDF8",
    badgeClass: "border-sky-400/30 bg-sky-500/15 text-sky-200",
  },
  OTHER: {
    id: "OTHER",
    label: "Otra",
    accentHex: "#94A3B8",
    badgeClass: "border-slate-400/25 bg-slate-500/15 text-slate-200",
  },
};

export interface StatusMeta {
  id: GameStatus;
  label: string;
  pillClass: string;
}

export const LIBRARY_FILTER_STATUSES = [
  "PLAYING",
  "COMPLETED",
  "PAUSED",
  "DROPPED",
  "BACKLOG",
] as const;

export const STATUS_META_MAP: Record<GameStatus, StatusMeta> = {
  PLAYING: {
    id: "PLAYING",
    label: "Jugando",
    pillClass: "border-sky-400/30 bg-sky-500/15 text-sky-200",
  },
  COMPLETED: {
    id: "COMPLETED",
    label: "Completado",
    pillClass: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
  },
  PERFECT: {
    id: "PERFECT",
    label: "Completado",
    pillClass: "border-amber-400/40 bg-amber-500/20 text-amber-200",
  },
  PAUSED: {
    id: "PAUSED",
    label: "Pausado",
    pillClass: "border-orange-400/30 bg-orange-500/15 text-orange-200",
  },
  DROPPED: {
    id: "DROPPED",
    label: "Abandonado",
    pillClass: "border-rose-400/30 bg-rose-500/15 text-rose-200",
  },
  BACKLOG: {
    id: "BACKLOG",
    label: "Pendiente",
    pillClass: "border-white/15 bg-white/[0.06] text-zinc-300",
  },
};

export function getStoreMeta(store: string): StoreMeta {
  return STORE_META_MAP[store as PcStore] ?? STORE_META_MAP.OTHER;
}

export function getStatusMeta(status: string): StatusMeta {
  return STATUS_META_MAP[status as GameStatus] ?? STATUS_META_MAP.BACKLOG;
}

export interface LibraryGameSummary {
  id: string;
  title: string;
  platform: string;
  store: string;
  status: string;
  hoursPlayed: number;
  lastPlayedAt: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  achievementsUnlocked: number;
  achievementsTotal: number;
}
