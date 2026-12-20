"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Gamepad2,
  RefreshCw,
  Trophy,
} from "lucide-react";
import {
  calculateAchievementPercent,
  formatHours,
  GAME_STATUSES,
} from "@/lib/domain/game";
import { getStatusMeta, getStoreMeta } from "@/lib/domain/store-meta";
import { cn } from "@/lib/cn";

export interface GameHeroData {
  id: string;
  title: string;
  platform: string;
  store: string;
  status: string;
  steamAppId: number | null;
  hoursPlayed: number;
  lastPlayedAt: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  achievementsUnlocked: number;
  achievementsTotal: number;
}

export interface GameHeroProps {
  game: GameHeroData;
  syncingDetails: boolean;
  savingMeta: boolean;
  feedbackMessage: string | null;
  onStatusChange: (status: string) => void;
  onHoursSave: (hours: number) => void;
  onSyncDetails: () => void;
}

function formatLastPlayed(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Pure presentational atmospheric hero header inspired by Steam / GOG Galaxy game pages.
export function GameHero({
  game,
  syncingDetails,
  savingMeta,
  feedbackMessage,
  onStatusChange,
  onHoursSave,
  onSyncDetails,
}: GameHeroProps) {
  const [hoursInput, setHoursInput] = useState(String(game.hoursPlayed));
  const [coverError, setCoverError] = useState(false);

  useEffect(() => {
    setHoursInput(String(game.hoursPlayed));
  }, [game.hoursPlayed]);

  useEffect(() => {
    setCoverError(false);
  }, [game.coverUrl]);

  const storeMeta = getStoreMeta(game.store);
  const lastPlayedLabel = formatLastPlayed(game.lastPlayedAt);
  const hasAchievements = game.achievementsTotal > 0;
  const percent = calculateAchievementPercent(
    game.achievementsUnlocked,
    game.achievementsTotal,
  );

  const handleHoursSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numeric = Number(hoursInput);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    onHoursSave(Math.round(numeric * 10) / 10);
  };

  return (
    <section className="relative overflow-hidden border-b border-white/[0.06]">
      {/* Atmospheric blurred banner background */}
      {game.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.bannerUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-sm"
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/80 to-[#0b0d12]/50"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0d12]/90 via-transparent to-[#0b0d12]/70"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-6 pb-10 pt-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#12161e]/70 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md transition hover:border-white/20 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a biblioteca
        </Link>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#10141c] shadow-2xl shadow-black/70 sm:w-48">
            {game.coverUrl && !coverError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.coverUrl}
                alt={game.title}
                onError={() => setCoverError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-zinc-500">
                <Gamepad2 className="h-10 w-10 opacity-50" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
                {game.platform}
              </span>
              <span
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium backdrop-blur-md",
                  storeMeta.badgeClass,
                )}
              >
                {storeMeta.label}
              </span>
              {lastPlayedLabel ? (
                <span className="flex items-center gap-1 rounded-md border border-white/10 bg-[#12161e]/60 px-2 py-0.5 text-[11px] text-zinc-400 backdrop-blur-md">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  Última vez: {lastPlayedLabel}
                </span>
              ) : null}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {game.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-t-white/10 border-white/[0.08] bg-[#12161e]/70 p-4 backdrop-blur-xl">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="game-status-select"
                  className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
                >
                  Estado
                </label>
                <select
                  id="game-status-select"
                  value={game.status}
                  disabled={savingMeta}
                  onChange={(event) => onStatusChange(event.target.value)}
                  className="rounded-lg border border-white/10 bg-[#181d28] px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-[#66C0F4]/50 disabled:opacity-60"
                >
                  {GAME_STATUSES.map((statusId) => (
                    <option key={statusId} value={statusId}>
                      {getStatusMeta(statusId).label}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleHoursSubmit} className="flex flex-col gap-1">
                <label
                  htmlFor="game-hours-input"
                  className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Horas totales ({formatHours(game.hoursPlayed)})
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="game-hours-input"
                    type="number"
                    min="0"
                    step="0.1"
                    value={hoursInput}
                    onChange={(event) => setHoursInput(event.target.value)}
                    className="w-24 rounded-lg border border-white/10 bg-[#181d28] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#66C0F4]/50"
                  />
                  <button
                    type="submit"
                    disabled={savingMeta}
                    aria-label="Guardar horas"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 transition hover:bg-white/[0.12] disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>

              {hasAchievements ? (
                <div className="flex flex-col gap-1 px-2">
                  <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    <Trophy
                      className={cn(
                        "h-3 w-3",
                        percent === 100 ? "text-amber-400" : "text-zinc-500",
                      )}
                      aria-hidden="true"
                    />
                    Logros
                  </span>
                  <span className="font-mono text-sm font-semibold text-white">
                    {game.achievementsUnlocked} / {game.achievementsTotal}
                    <span className="ml-2 text-xs text-zinc-400">
                      ({percent}%)
                    </span>
                  </span>
                </div>
              ) : null}

              {game.steamAppId ? (
                <div className="sm:ml-auto">
                  <button
                    type="button"
                    onClick={onSyncDetails}
                    disabled={syncingDetails}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#66C0F4]/35 bg-[#66C0F4]/15 px-3.5 py-2 text-xs font-medium text-[#b9e2fb] transition hover:bg-[#66C0F4]/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw
                      className={cn(
                        "h-3.5 w-3.5",
                        syncingDetails && "animate-spin",
                      )}
                      aria-hidden="true"
                    />
                    {syncingDetails
                      ? "Sincronizando..."
                      : "Sincronizar logros y media"}
                  </button>
                </div>
              ) : null}
            </div>

            {feedbackMessage ? (
              <p className="text-xs text-zinc-300">{feedbackMessage}</p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
