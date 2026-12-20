import type { PrismaClient } from "@prisma/client";
import {
  GameServiceError,
  getGameById,
  listGames,
  toggleAchievement,
  updateGame,
} from "@/lib/games-service";

function createMockDb() {
  return {
    game: {
      findMany: jest.fn(),
      groupBy: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    achievement: {
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  } as unknown as Pick<PrismaClient, "game" | "achievement"> & {
    game: {
      findMany: jest.Mock;
      groupBy: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    achievement: {
      findUnique: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
  };
}

describe("games-service", () => {
  describe("listGames", () => {
    it("filters games, applies sorting, and computes store counts", async () => {
      const db = createMockDb();
      db.game.findMany.mockResolvedValue([{ id: "g1", title: "Hades" }]);
      db.game.groupBy.mockResolvedValue([
        { store: "STEAM", _count: { _all: 4 } },
        { store: "GOG", _count: { _all: 2 } },
      ]);

      const result = await listGames(db, {
        store: "STEAM",
        status: "PLAYING",
        search: "  had ",
        sort: "hours",
      });

      expect(db.game.findMany).toHaveBeenCalledWith({
        where: {
          store: "STEAM",
          status: "PLAYING",
          title: { contains: "had" },
        },
        orderBy: [{ hoursPlayed: "desc" }, { title: "asc" }],
      });
      expect(result).toEqual({
        games: [{ id: "g1", title: "Hades" }],
        storeCounts: { STEAM: 4, GOG: 2 },
        totalCount: 6,
      });
    });

    it("ignores ALL filter values", async () => {
      const db = createMockDb();
      db.game.findMany.mockResolvedValue([]);
      db.game.groupBy.mockResolvedValue([]);

      await listGames(db, { store: "ALL", status: "ALL" });

      expect(db.game.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: [
          { lastPlayedAt: "desc" },
          { hoursPlayed: "desc" },
          { title: "asc" },
        ],
      });
    });

    it("includes PERFECT games when filtering by COMPLETED status", async () => {
      const db = createMockDb();
      db.game.findMany.mockResolvedValue([]);
      db.game.groupBy.mockResolvedValue([]);

      await listGames(db, { status: "COMPLETED" });

      expect(db.game.findMany).toHaveBeenCalledWith({
        where: { status: { in: ["COMPLETED", "PERFECT"] } },
        orderBy: [
          { lastPlayedAt: "desc" },
          { hoursPlayed: "desc" },
          { title: "asc" },
        ],
      });
    });
  });

  describe("getGameById", () => {
    it("parses screenshots and videos JSON arrays", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue({
        id: "g1",
        title: "Hades",
        screenshotsJson: '["https://cdn/shot1.jpg"]',
        videosJson:
          '[{"name":"Trailer","thumbnailUrl":"https://cdn/t.jpg","videoUrl":"https://cdn/v.mp4"}]',
        achievements: [],
      });

      const game = await getGameById(db, "g1");

      expect(game.screenshots).toEqual(["https://cdn/shot1.jpg"]);
      expect(game.videos).toEqual([
        {
          name: "Trailer",
          thumbnailUrl: "https://cdn/t.jpg",
          videoUrl: "https://cdn/v.mp4",
        },
      ]);
    });

    it("throws 404 when game is missing", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue(null);

      await expect(getGameById(db, "missing")).rejects.toMatchObject({
        name: "GameServiceError",
        statusCode: 404,
      });
    });
  });

  describe("updateGame", () => {
    it("rounds hoursPlayed and updates provided fields", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue({ id: "g1" });
      db.game.update.mockResolvedValue({
        id: "g1",
        status: "COMPLETED",
        hoursPlayed: 32.5,
      });

      await updateGame(db, "g1", { status: "COMPLETED", hoursPlayed: 32.46 });

      expect(db.game.update).toHaveBeenCalledWith({
        where: { id: "g1" },
        data: { status: "COMPLETED", hoursPlayed: 32.5 },
      });
    });

    it("throws 404 when updating a missing game", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue(null);

      await expect(
        updateGame(db, "missing", { status: "COMPLETED" }),
      ).rejects.toBeInstanceOf(GameServiceError);
    });
  });

  describe("toggleAchievement", () => {
    it("updates unlock status and recalculates parent game totals", async () => {
      const db = createMockDb();
      db.achievement.findUnique.mockResolvedValue({ id: "a1", gameId: "g1" });
      db.achievement.update.mockResolvedValue({
        id: "a1",
        gameId: "g1",
        unlocked: true,
      });
      db.achievement.count
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(10);

      const result = await toggleAchievement(db, "a1", true);

      expect(db.achievement.update).toHaveBeenCalledWith({
        where: { id: "a1" },
        data: { unlocked: true, unlockedAt: expect.any(Date) },
      });
      expect(db.game.update).toHaveBeenCalledWith({
        where: { id: "g1" },
        data: { achievementsUnlocked: 3 },
      });
      expect(result.achievementsUnlocked).toBe(3);
      expect(result.achievementsTotal).toBe(10);
    });

    it("throws 404 when achievement does not exist", async () => {
      const db = createMockDb();
      db.achievement.findUnique.mockResolvedValue(null);

      await expect(toggleAchievement(db, "missing", true)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
