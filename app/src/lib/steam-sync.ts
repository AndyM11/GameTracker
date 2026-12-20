import type { PrismaClient } from "@prisma/client";
import { createGameSlug } from "@/lib/domain/game";
import {
  getSteamGameAchievements,
  getSteamOwnedGames,
  getSteamStoreAssets,
  getSteamStoreMedia,
  type SteamAchievementItem,
  type SteamOwnedGame,
  type SteamResolvedAssets,
  type SteamStoreMedia,
} from "@/lib/steam";

export interface SteamCredentials {
  apiKey: string;
  steamId: string;
}

export interface SteamLibrarySyncResult {
  syncedCount: number;
  createdCount: number;
  updatedCount: number;
}

export interface SteamGameDetailsSyncResult {
  gameId: string;
  achievementsTotal: number;
  achievementsUnlocked: number;
  screenshotsCount: number;
  videosCount: number;
}

export class SteamSyncError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "SteamSyncError";
  }
}

export interface SteamLibrarySyncDeps {
  fetchOwnedGames?: (
    apiKey: string,
    steamId: string,
  ) => Promise<SteamOwnedGame[]>;
}

export interface SteamGameDetailsSyncDeps {
  fetchAchievements?: (
    apiKey: string,
    steamId: string,
    appId: number,
  ) => Promise<SteamAchievementItem[]>;
  fetchStoreMedia?: (appId: number) => Promise<SteamStoreMedia>;
  fetchStoreAssets?: (
    appIds: number[],
  ) => Promise<Map<number, SteamResolvedAssets>>;
}

// Sync the user's Steam library into SQLite without overwriting user-managed status/dates.
export async function syncSteamLibrary(
  db: Pick<PrismaClient, "game">,
  credentials: SteamCredentials,
  deps: SteamLibrarySyncDeps = {},
): Promise<SteamLibrarySyncResult> {
  const fetchOwnedGames = deps.fetchOwnedGames ?? getSteamOwnedGames;
  const ownedGames = await fetchOwnedGames(
    credentials.apiKey,
    credentials.steamId,
  );

  let createdCount = 0;
  let updatedCount = 0;

  for (const game of ownedGames) {
    const existing = await db.game.findUnique({
      where: { steamAppId: game.steamAppId },
      select: { id: true },
    });

    if (existing) {
      await db.game.update({
        where: { id: existing.id },
        data: {
          title: game.title,
          hoursPlayed: game.hoursPlayed,
          lastPlayedAt: game.lastPlayedAt,
          coverUrl: game.coverUrl,
          bannerUrl: game.bannerUrl,
        },
      });
      updatedCount += 1;
    } else {
      await db.game.create({
        data: {
          title: game.title,
          slug: createGameSlug(game.title, game.steamAppId),
          steamAppId: game.steamAppId,
          platform: "PC",
          store: "STEAM",
          status: game.hoursPlayed > 0 ? "PLAYING" : "BACKLOG",
          hoursPlayed: game.hoursPlayed,
          lastPlayedAt: game.lastPlayedAt,
          coverUrl: game.coverUrl,
          bannerUrl: game.bannerUrl,
        },
      });
      createdCount += 1;
    }
  }

  return {
    syncedCount: ownedGames.length,
    createdCount,
    updatedCount,
  };
}

// Sync achievements (color + gray icons) and official Steam Store media for a single game.
export async function syncSteamGameDetails(
  db: Pick<PrismaClient, "game" | "achievement">,
  gameId: string,
  credentials: SteamCredentials,
  deps: SteamGameDetailsSyncDeps = {},
): Promise<SteamGameDetailsSyncResult> {
  const game = await db.game.findUnique({
    where: { id: gameId },
    select: { id: true, steamAppId: true, status: true },
  });

  if (!game) {
    throw new SteamSyncError("Game not found", 404);
  }
  if (!game.steamAppId) {
    throw new SteamSyncError("Game is not linked to a Steam App ID", 400);
  }

  const fetchAchievements = deps.fetchAchievements ?? getSteamGameAchievements;
  const fetchStoreMedia = deps.fetchStoreMedia ?? getSteamStoreMedia;
  const fetchStoreAssets = deps.fetchStoreAssets ?? getSteamStoreAssets;

  const [achievements, media, assetsMap] = await Promise.all([
    fetchAchievements(credentials.apiKey, credentials.steamId, game.steamAppId),
    fetchStoreMedia(game.steamAppId),
    fetchStoreAssets([game.steamAppId]),
  ]);
  const resolvedAssets = assetsMap.get(game.steamAppId);

  for (const achievement of achievements) {
    await db.achievement.upsert({
      where: {
        gameId_apiName: {
          gameId: game.id,
          apiName: achievement.apiName,
        },
      },
      create: {
        gameId: game.id,
        apiName: achievement.apiName,
        name: achievement.name,
        description: achievement.description,
        iconUrl: achievement.iconUrl,
        iconGrayUrl: achievement.iconGrayUrl,
        unlocked: achievement.unlocked,
        unlockedAt: achievement.unlockedAt,
      },
      update: {
        name: achievement.name,
        description: achievement.description,
        iconUrl: achievement.iconUrl,
        iconGrayUrl: achievement.iconGrayUrl,
        unlocked: achievement.unlocked,
        unlockedAt: achievement.unlockedAt,
      },
    });
  }

  const achievementsTotal = achievements.length;
  const achievementsUnlocked = achievements.filter((item) => item.unlocked).length;
  const isPerfect =
    achievementsTotal > 0 && achievementsUnlocked === achievementsTotal;

  await db.game.update({
    where: { id: game.id },
    data: {
      screenshotsJson: JSON.stringify(media.screenshots),
      videosJson: JSON.stringify(media.videos),
      achievementsTotal,
      achievementsUnlocked,
      ...(resolvedAssets?.coverUrl ? { coverUrl: resolvedAssets.coverUrl } : {}),
      ...(resolvedAssets?.bannerUrl
        ? { bannerUrl: resolvedAssets.bannerUrl }
        : {}),
      ...(isPerfect ? { status: "PERFECT" } : {}),
    },
  });

  return {
    gameId: game.id,
    achievementsTotal,
    achievementsUnlocked,
    screenshotsCount: media.screenshots.length,
    videosCount: media.videos.length,
  };
}
