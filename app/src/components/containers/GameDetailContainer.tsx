"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { GameHero, type GameHeroData } from "@/components/presentational/GameHero";
import { MediaGallery } from "@/components/presentational/MediaGallery";
import {
  AchievementsSection,
  type AchievementViewItem,
} from "@/components/presentational/AchievementsSection";
import {
  DEFAULT_GAME_PALETTE,
  type GameThemePalette,
} from "@/lib/domain/theme";
import type { OfficialVideo } from "@/lib/domain/game";

interface GameDetailPayload extends GameHeroData {
  screenshots: string[];
  videos: OfficialVideo[];
  achievements: AchievementViewItem[];
  themePalette?: GameThemePalette;
}

export interface GameDetailContainerProps {
  gameId: string;
}

// Smart container managing game detail fetch and automatic Steam details sync on entry.
export function GameDetailContainer({ gameId }: GameDetailContainerProps) {
  const [game, setGame] = useState<GameDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncingDetails, setSyncingDetails] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const autoSyncedGameIdRef = useRef<string | null>(null);

  const fetchGameData = useCallback(async () => {
    const response = await fetch(`/api/games/${gameId}`);
    if (!response.ok) {
      throw new Error(
        response.status === 404
          ? "Juego no encontrado."
          : "No se pudo cargar el juego.",
      );
    }
    return (await response.json()) as GameDetailPayload;
  }, [gameId]);

  useEffect(() => {
    let cancelled = false;

    const loadAndAutoSync = async () => {
      setLoading(true);
      setError(null);
      setFeedbackMessage(null);
      try {
        const initialGame = await fetchGameData();
        if (cancelled) return;
        setGame(initialGame);
        setLoading(false);

        if (
          initialGame.steamAppId &&
          autoSyncedGameIdRef.current !== initialGame.id
        ) {
          autoSyncedGameIdRef.current = initialGame.id;
          setSyncingDetails(true);
          try {
            const syncRes = await fetch("/api/steam/sync", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ gameId: initialGame.id }),
            });
            if (!syncRes.ok) {
              const payload = (await syncRes.json()) as { error?: string };
              throw new Error(
                payload.error || "No se pudo sincronizar con Steam.",
              );
            }
            const refreshedGame = await fetchGameData();
            if (!cancelled) {
              setGame(refreshedGame);
            }
          } catch (syncErr) {
            if (!cancelled) {
              setFeedbackMessage(
                syncErr instanceof Error
                  ? syncErr.message
                  : "Error al sincronizar con Steam.",
              );
            }
          } finally {
            if (!cancelled) {
              setSyncingDetails(false);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Error cargando el juego.",
          );
          setLoading(false);
        }
      }
    };

    void loadAndAutoSync();
    return () => {
      cancelled = true;
    };
  }, [fetchGameData]);

  const handleToggleAchievement = useCallback(
    async (achievementId: string, unlocked: boolean) => {
      setTogglingId(achievementId);
      try {
        const response = await fetch(`/api/achievements/${achievementId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unlocked }),
        });
        if (!response.ok) {
          throw new Error("No se pudo actualizar el logro.");
        }
        const result = (await response.json()) as {
          achievement: AchievementViewItem;
          achievementsUnlocked: number;
          achievementsTotal: number;
        };
        setGame((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            achievementsUnlocked: result.achievementsUnlocked,
            achievementsTotal: result.achievementsTotal,
            achievements: prev.achievements.map((item) =>
              item.id === achievementId ? result.achievement : item,
            ),
          };
        });
      } catch (err) {
        setFeedbackMessage(
          err instanceof Error ? err.message : "Error actualizando logro.",
        );
      } finally {
        setTogglingId(null);
      }
    },
    [],
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
        <div className="h-48 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
      </main>
    );
  }

  if (error || !game) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <div className="rounded-2xl border border-white/10 bg-[#12161e]/75 p-8 backdrop-blur-md">
          <h1 className="text-lg font-semibold text-white">
            {error || "Juego no encontrado"}
          </h1>
          <Link
            href="/"
            className="mt-5 inline-flex items-center rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
          >
            Volver a biblioteca
          </Link>
        </div>
      </main>
    );
  }

  const palette = game.themePalette ?? DEFAULT_GAME_PALETTE;
  const themeStyle = {
    "--game-bg": palette.bgPrimary,
    "--game-surface": palette.surfaceBg,
    "--game-accent": palette.accent,
    "--game-accent-soft": palette.accentSoft,
    "--game-border": palette.border,
    "--game-glow": palette.glow,
    backgroundColor: palette.bgPrimary,
    backgroundImage: `radial-gradient(ellipse 80% 55% at 50% 0%, ${palette.glow}, transparent 70%)`,
  } as CSSProperties;

  return (
    <main
      data-game-theme="dynamic"
      style={themeStyle}
      className="min-h-screen pb-16 transition-colors duration-500"
    >
      <GameHero
        game={game}
        syncingDetails={syncingDetails}
        feedbackMessage={feedbackMessage}
      />

      <div className="mx-auto mt-8 max-w-6xl space-y-6 px-6">
        <MediaGallery
          title={game.title}
          screenshots={game.screenshots}
          videos={game.videos}
        />

        <AchievementsSection
          achievements={game.achievements}
          readOnly={Boolean(game.steamAppId)}
          togglingId={togglingId}
          onToggleAchievement={(id, unlocked) =>
            void handleToggleAchievement(id, unlocked)
          }
        />
      </div>
    </main>
  );
}
