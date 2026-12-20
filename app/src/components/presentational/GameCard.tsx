"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Gamepad2, Trophy } from "lucide-react";
import {
  calculateAchievementPercent,
  formatHours,
} from "@/lib/domain/game";
import {
  getStatusMeta,
  getStoreMeta,
  type LibraryGameSummary,
} from "@/lib/domain/store-meta";
import { cn } from "@/lib/cn";

export interface GameCardProps {
  game: LibraryGameSummary;
}

// Pure presentational 2:3 vertical game cover card inspired by Steam / GOG Galaxy.
export function GameCard({ game }: GameCardProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [game.coverUrl]);
  const storeMeta = getStoreMeta(game.store);
  const statusMeta = getStatusMeta(game.status);
  const hasAchievements = game.achievementsTotal > 0;
  const percent = calculateAchievementPercent(
    game.achievementsUnlocked,
    game.achievementsTotal,
  );
  const showCover = Boolean(game.coverUrl) && !imageError;

  return (
    <Link
      href={`/games/${game.id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-t-white/10 border-white/[0.06] bg-[#131722]/70 shadow-lg shadow-black/40 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:border-white/20 hover:shadow-2xl hover:shadow-black/60"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0e1118]">
        {showCover ? (
          // Use a standard img element so any Steam CDN subdomain loads reliably without Next image proxy failures.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={game.coverUrl ?? ""}
            alt={game.title}
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-zinc-500">
            <Gamepad2 className="h-8 w-8 opacity-60" aria-hidden="true" />
            <span className="line-clamp-2 text-xs font-medium text-zinc-400">
              {game.title}
            </span>
          </div>
        )}

        {/* Subtle diagonal sheen on hover */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.06] to-transparent opacity-0 transition duration-300 group-hover:opacity-100"
          aria-hidden="true"
        />

        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1">
          <span
            className={cn(
              "rounded-md border px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-md",
              storeMeta.badgeClass,
            )}
          >
            {storeMeta.label}
          </span>
          <span
            className={cn(
              "rounded-md border px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-md",
              statusMeta.pillClass,
            )}
          >
            {statusMeta.label}
          </span>
        </div>

        <div
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <h2 className="line-clamp-1 text-xs font-semibold text-zinc-100 group-hover:text-white">
          {game.title}
        </h2>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3 text-zinc-500" aria-hidden="true" />
              {formatHours(game.hoursPlayed)}
            </span>
            {hasAchievements ? (
              <span className="flex items-center gap-1 font-mono text-zinc-300">
                <Trophy
                  className={cn(
                    "h-3 w-3",
                    percent === 100 ? "text-amber-400" : "text-zinc-500",
                  )}
                  aria-hidden="true"
                />
                {game.achievementsUnlocked}/{game.achievementsTotal}
              </span>
            ) : null}
          </div>

          {hasAchievements ? (
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  percent === 100 ? "bg-amber-400" : "bg-[#66C0F4]",
                )}
                style={{ width: `${percent}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
