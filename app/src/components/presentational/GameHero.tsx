"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Gamepad2,
  RefreshCw,
  Trophy,
} from "lucide-react";
import {
  calculateAchievementPercent,
  formatHours,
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
  feedbackMessage: string | null;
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

// Pure presentational atmospheric hero header with read-only status, hours, and achievements.
export function GameHero({
  game,
  syncingDetails,
  feedbackMessage,
}: GameHeroProps) {
  const [coverError, setCoverError] = useState(false);

  useEffect(() => {
    setCoverError(false);
  }, [game.coverUrl]);

  const storeMeta = getStoreMeta(game.store);
  const statusMeta = getStatusMeta(game.status);
  const lastPlayedLabel = formatLastPlayed(game.lastPlayedAt);
  const hasAchievements = game.achievementsTotal > 0;
  const percent = calculateAchievementPercent(
    game.achievementsUnlocked,
    game.achievementsTotal,
  );

  return (
    <section className="relative flex min-h-[340px] flex-col justify-between overflow-hidden sm:min-h-[400px]">
      {/* Crisp Steam / GOG Galaxy hero banner seamlessly fading into the page background */}
      {game.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.bannerUrl}
          alt=""
          data-hero-banner="true"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, var(--game-bg, #0b0d12) 0%, color-mix(in srgb, var(--game-bg, #0b0d12) 86%, transparent) 22%, color-mix(in srgb, var(--game-bg, #0b0d12) 32%, transparent) 58%, color-mix(in srgb, var(--game-bg, #0b0d12) 48%, transparent) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, color-mix(in srgb, var(--game-bg, #0b0d12) 72%, transparent) 0%, transparent 45%, color-mix(in srgb, var(--game-bg, #0b0d12) 45%, transparent) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-6 pb-8 pt-6">
        <Link
          href="/"
          className="mb-6 inline-flex w-fit self-start items-center gap-1.5 rounded-lg border border-white/10 bg-[#12161e]/70 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md transition hover:border-white/20 hover:text-white"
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
              {syncingDetails ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#66C0F4]/30 bg-[#66C0F4]/12 px-2 py-0.5 text-[11px] font-medium text-[#b9e2fb] backdrop-blur-md">
                  <RefreshCw
                    className="h-3 w-3 animate-spin"
                    aria-hidden="true"
                  />
                  Sincronizando con Steam...
                </span>
              ) : null}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {game.title}
            </h1>

            <div
              className="flex flex-wrap items-center gap-6 rounded-xl border p-4 backdrop-blur-xl"
              style={{
                backgroundColor: "var(--game-surface, rgba(18, 22, 30, 0.72))",
                borderColor: "var(--game-border, rgba(255, 255, 255, 0.08))",
              }}
            >
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Estado
                </span>
                <span
                  className={cn(
                    "inline-flex w-fit rounded-md border px-2.5 py-1 text-xs font-medium",
                    statusMeta.pillClass,
                  )}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Horas totales
                </span>
                <span className="font-mono text-sm font-semibold text-white">
                  {formatHours(game.hoursPlayed)}
                </span>
              </div>

              {hasAchievements ? (
                <div className="flex flex-col gap-1">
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
