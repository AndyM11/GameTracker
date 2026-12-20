import type { Prisma, PrismaClient } from "@prisma/client";
import { parseJsonArray, type OfficialVideo } from "@/lib/domain/game";

export type GameSortOption = "recent" | "hours" | "achievements" | "title";

export interface ListGamesFilters {
  store?: string;
  status?: string;
  search?: string;
  sort?: GameSortOption;
}

export interface UpdateGamePatch {
  status?: string;
  store?: string;
  hoursPlayed?: number;
  startedAt?: Date | null;
  finishedAt?: Date | null;
}

export class GameServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "GameServiceError";
  }
}

function buildOrderBy(
  sort: GameSortOption,
): Prisma.GameOrderByWithRelationInput[] {
  switch (sort) {
    case "hours":
      return [{ hoursPlayed: "desc" }, { title: "asc" }];
    case "achievements":
      return [{ achievementsUnlocked: "desc" }, { title: "asc" }];
    case "title":
      return [{ title: "asc" }];
    case "recent":
    default:
      return [{ lastPlayedAt: "desc" }, { hoursPlayed: "desc" }, { title: "asc" }];
  }
}

// List games with optional store/status/search filters, sorting, and store counts across PC.
export async function listGames(
  db: Pick<PrismaClient, "game">,
  filters: ListGamesFilters = {},
) {
  const where: Prisma.GameWhereInput = {};

  if (filters.store && filters.store !== "ALL") {
    where.store = filters.store;
  }
  if (filters.status && filters.status !== "ALL") {
    where.status =
      filters.status === "COMPLETED"
        ? { in: ["COMPLETED", "PERFECT"] }
        : filters.status;
  }
  if (filters.search && filters.search.trim().length > 0) {
    where.title = { contains: filters.search.trim() };
  }

  const sort = filters.sort ?? "recent";
  const [games, groupedCounts] = await Promise.all([
    db.game.findMany({
      where,
      orderBy: buildOrderBy(sort),
    }),
    db.game.groupBy({
      by: ["store"],
      _count: { _all: true },
    }),
  ]);

  const storeCounts: Record<string, number> = {};
  let totalCount = 0;
  for (const row of groupedCounts) {
    const count = row._count._all;
    storeCounts[row.store] = count;
    totalCount += count;
  }

  return {
    games,
    storeCounts,
    totalCount,
  };
}

// Fetch a single game with parsed official media and sorted achievements.
export async function getGameById(
  db: Pick<PrismaClient, "game">,
  id: string,
) {
  const game = await db.game.findUnique({
    where: { id },
    include: {
      achievements: {
        orderBy: [
          { unlocked: "desc" },
          { unlockedAt: "desc" },
          { name: "asc" },
        ],
      },
    },
  });

  if (!game) {
    throw new GameServiceError("Game not found", 404);
  }

  return {
    ...game,
    screenshots: parseJsonArray<string>(game.screenshotsJson),
    videos: parseJsonArray<OfficialVideo>(game.videosJson),
  };
}

// Update user-editable game metadata (status, store, total hours, and dates).
export async function updateGame(
  db: Pick<PrismaClient, "game">,
  id: string,
  patch: UpdateGamePatch,
) {
  const existing = await db.game.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new GameServiceError("Game not found", 404);
  }

  return db.game.update({
    where: { id },
    data: {
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.store !== undefined ? { store: patch.store } : {}),
      ...(patch.hoursPlayed !== undefined
        ? { hoursPlayed: Math.round(Math.max(0, patch.hoursPlayed) * 10) / 10 }
        : {}),
      ...(patch.startedAt !== undefined ? { startedAt: patch.startedAt } : {}),
      ...(patch.finishedAt !== undefined ? { finishedAt: patch.finishedAt } : {}),
    },
  });
}

// Toggle an achievement's unlock state and recalculate parent game achievement totals.
export async function toggleAchievement(
  db: Pick<PrismaClient, "achievement" | "game">,
  achievementId: string,
  unlocked: boolean,
) {
  const existing = await db.achievement.findUnique({
    where: { id: achievementId },
    select: { id: true, gameId: true },
  });

  if (!existing) {
    throw new GameServiceError("Achievement not found", 404);
  }

  const achievement = await db.achievement.update({
    where: { id: achievementId },
    data: {
      unlocked,
      unlockedAt: unlocked ? new Date() : null,
    },
  });

  const [achievementsUnlocked, achievementsTotal] = await Promise.all([
    db.achievement.count({
      where: { gameId: existing.gameId, unlocked: true },
    }),
    db.achievement.count({
      where: { gameId: existing.gameId },
    }),
  ]);

  await db.game.update({
    where: { id: existing.gameId },
    data: { achievementsUnlocked },
  });

  return {
    achievement,
    achievementsUnlocked,
    achievementsTotal,
  };
}
