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

// Pure presentational 2:3 poster card modeled after GOG Galaxy 2.0's clean cover art matrix.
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
      className="group relative block aspect-[2/3] w-full overflow-hidden rounded-md bg-[#11141a] shadow-lg shadow-black/50 ring-1 ring-white/10 transition duration-200 hover:z-10 hover:scale-[1.03] hover:shadow-2xl hover:shadow-black/80 hover:ring-white/30 focus-visible:z-10 focus-visible:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66C0F4]/70"
    >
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
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-zinc-500">
          <Gamepad2 className="h-8 w-8 opacity-60" aria-hidden="true" />
          <span className="line-clamp-2 text-[11px] font-medium text-zinc-300">
            {game.title}
          </span>
        </div>
      )}

      {/* Subtle bottom progress indicator visible at rest for games with tracked achievements */}
      {hasAchievements && game.achievementsUnlocked > 0 ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-black/50 transition-opacity duration-200 group-hover:opacity-0"
          aria-hidden="true"
        >
          <div
            className={cn(
              "h-full",
              percent === 100 ? "bg-amber-400" : "bg-[#66C0F4]",
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
      ) : null}

      {/* GOG-style hover/focus overlay revealing badges, title, hours, and achievement progress */}
      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/95 via-black/35 to-black/75 p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        <div className="flex items-start justify-between gap-1">
          <span
            className={cn(
              "rounded border px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-md",
              storeMeta.badgeClass,
            )}
          >
            {storeMeta.label}
          </span>
          <span
            className={cn(
              "rounded border px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-md",
              statusMeta.pillClass,
            )}
          >
            {statusMeta.label}
          </span>
        </div>

        <div className="space-y-1.5">
          <h2 className="line-clamp-2 text-xs font-semibold leading-tight text-white drop-shadow">
            {game.title}
          </h2>

          <div className="flex items-center justify-between text-[11px] text-zinc-200">
            <span className="flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
              {formatHours(game.hoursPlayed)}
            </span>
            {hasAchievements ? (
              <span className="flex items-center gap-1 font-mono">
                <Trophy
                  className={cn(
                    "h-3 w-3",
                    percent === 100 ? "text-amber-400" : "text-zinc-400",
                  )}
                  aria-hidden="true"
                />
                {game.achievementsUnlocked}/{game.achievementsTotal}
              </span>
            ) : null}
          </div>

          {hasAchievements ? (
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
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
