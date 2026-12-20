"use client";

import { useState } from "react";
import { Award, Trophy } from "lucide-react";
import { calculateAchievementPercent } from "@/lib/domain/game";
import { cn } from "@/lib/cn";

export interface AchievementViewItem {
  id: string;
  apiName: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  iconGrayUrl: string | null;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface AchievementsSectionProps {
  achievements: AchievementViewItem[];
  readOnly?: boolean;
  onToggleAchievement?: (achievementId: string, unlocked: boolean) => void;
  togglingId?: string | null;
}

type AchievementFilter = "ALL" | "UNLOCKED" | "LOCKED";

function formatUnlockDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Pure presentational Steam-style achievements view (unlocked in color, locked in grayscale).
export function AchievementsSection({
  achievements,
  readOnly = false,
  onToggleAchievement,
  togglingId = null,
}: AchievementsSectionProps) {
  const [filter, setFilter] = useState<AchievementFilter>("ALL");
  const [failedIconIds, setFailedIconIds] = useState<Record<string, boolean>>(
    {},
  );

  if (achievements.length === 0) {
    return null;
  }

  const total = achievements.length;
  const unlockedCount = achievements.filter((item) => item.unlocked).length;
  const percent = calculateAchievementPercent(unlockedCount, total);

  const visibleAchievements = achievements.filter((item) => {
    if (filter === "UNLOCKED") return item.unlocked;
    if (filter === "LOCKED") return !item.unlocked;
    return true;
  });

  return (
    <section
      className="rounded-2xl border p-6 backdrop-blur-xl"
      style={{
        backgroundColor: "var(--game-surface, rgba(18, 22, 30, 0.72))",
        borderColor: "var(--game-border, rgba(255, 255, 255, 0.08))",
      }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Trophy
              className={cn("h-4 w-4", percent === 100 && "text-amber-400")}
              style={
                percent === 100
                  ? undefined
                  : { color: "var(--game-accent, #66c0f4)" }
              }
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-white">Logros</h2>
            <span className="font-mono text-xs text-zinc-400">
              {unlockedCount} / {total} — {percent}%
            </span>
            {percent === 100 ? (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                100%
              </span>
            ) : null}
          </div>
          <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                percent === 100 && "bg-amber-400",
              )}
              style={{
                width: `${percent}%`,
                ...(percent === 100
                  ? {}
                  : { backgroundColor: "var(--game-accent, #66c0f4)" }),
              }}
            />
          </div>
        </div>

        <div className="flex gap-1.5" role="group" aria-label="Filtrar logros">
          {(
            [
              { id: "ALL", label: "Todos" },
              { id: "UNLOCKED", label: "Desbloqueados" },
              { id: "LOCKED", label: "Pendientes" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-medium transition",
                filter === tab.id
                  ? "border-white/20 bg-white/12 text-white"
                  : "border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visibleAchievements.map((achievement) => {
          const iconSrc = achievement.unlocked
            ? achievement.iconUrl || achievement.iconGrayUrl
            : achievement.iconGrayUrl || achievement.iconUrl;
          const useCssGrayscale =
            !achievement.unlocked && !achievement.iconGrayUrl;
          const dateLabel = achievement.unlocked
            ? formatUnlockDate(achievement.unlockedAt)
            : null;
          const isToggling = togglingId === achievement.id;
          const showIcon = Boolean(iconSrc) && !failedIconIds[achievement.id];

          const cardClasses = cn(
            "flex items-center gap-3 rounded-xl border p-3 text-left transition",
            achievement.unlocked
              ? "border-white/15 bg-white/[0.06]"
              : "border-white/[0.05] bg-black/25 opacity-60",
            !readOnly &&
              (achievement.unlocked
                ? "hover:border-white/25 hover:bg-white/[0.09]"
                : "hover:opacity-85"),
            isToggling && "cursor-wait opacity-50",
          );

          const cardContent = (
            <>
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-[#0d1016]",
                  achievement.unlocked
                    ? "border-white/20 shadow-md"
                    : "border-white/[0.06]",
                )}
              >
                {showIcon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={iconSrc ?? ""}
                    alt={achievement.name}
                    loading="lazy"
                    onError={() =>
                      setFailedIconIds((prev) => ({
                        ...prev,
                        [achievement.id]: true,
                      }))
                    }
                    className={cn(
                      "h-full w-full object-cover",
                      useCssGrayscale && "grayscale",
                    )}
                  />
                ) : (
                  <Award
                    className={cn(
                      "h-6 w-6",
                      achievement.unlocked
                        ? "text-amber-300"
                        : "text-zinc-600 grayscale",
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={cn(
                      "truncate text-xs font-semibold",
                      achievement.unlocked ? "text-white" : "text-zinc-400",
                    )}
                  >
                    {achievement.name}
                  </p>
                  {dateLabel ? (
                    <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                      {dateLabel}
                    </span>
                  ) : null}
                </div>
                {achievement.description ? (
                  <p
                    className={cn(
                      "mt-0.5 line-clamp-2 text-[11px]",
                      achievement.unlocked ? "text-zinc-300" : "text-zinc-500",
                    )}
                  >
                    {achievement.description}
                  </p>
                ) : null}
              </div>
            </>
          );

          if (readOnly) {
            return (
              <div
                key={achievement.id}
                data-achievement-card="true"
                data-unlocked={achievement.unlocked ? "true" : "false"}
                className={cardClasses}
              >
                {cardContent}
              </div>
            );
          }

          return (
            <button
              key={achievement.id}
              type="button"
              data-achievement-card="true"
              data-unlocked={achievement.unlocked ? "true" : "false"}
              disabled={isToggling}
              onClick={() =>
                onToggleAchievement?.(achievement.id, !achievement.unlocked)
              }
              className={cardClasses}
            >
              {cardContent}
            </button>
          );
        })}
      </div>
    </section>
  );
}
