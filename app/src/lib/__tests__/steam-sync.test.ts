import type { PrismaClient } from "@prisma/client";
import {
  SteamSyncError,
  syncSteamGameDetails,
  syncSteamLibrary,
} from "@/lib/steam-sync";

function createMockDb() {
  return {
    game: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    achievement: {
      upsert: jest.fn(),
    },
  } as unknown as Pick<PrismaClient, "game" | "achievement"> & {
    game: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    achievement: {
      upsert: jest.Mock;
    };
  };
}

describe("steam-sync service", () => {
  const credentials = { apiKey: "test-key", steamId: "12345" };

  describe("syncSteamLibrary", () => {
    it("creates new games and updates existing ones without overwriting user status", async () => {
      const db = createMockDb();
      db.game.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: "existing-id" });

      const fetchOwnedGames = jest.fn().mockResolvedValue([
        {
          steamAppId: 1145360,
          title: "Hades",
          hoursPlayed: 24.5,
          lastPlayedAt: new Date("2026-01-10T00:00:00Z"),
          coverUrl: "https://cdn/hades-cover.jpg",
          bannerUrl: "https://cdn/hades-banner.jpg",
        },
        {
          steamAppId: 620,
          title: "Portal 2",
          hoursPlayed: 10,
          lastPlayedAt: null,
          coverUrl: "https://cdn/portal-cover.jpg",
          bannerUrl: "https://cdn/portal-banner.jpg",
        },
      ]);

      const result = await syncSteamLibrary(db, credentials, {
        fetchOwnedGames,
      });

      expect(result).toEqual({
        syncedCount: 2,
        createdCount: 1,
        updatedCount: 1,
      });
      expect(db.game.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: "Hades",
          slug: "hades-1145360",
          steamAppId: 1145360,
          platform: "PC",
          store: "STEAM",
          status: "PLAYING",
          hoursPlayed: 24.5,
        }),
      });
      expect(db.game.update).toHaveBeenCalledWith({
        where: { id: "existing-id" },
        data: {
          title: "Portal 2",
          hoursPlayed: 10,
          lastPlayedAt: null,
          coverUrl: "https://cdn/portal-cover.jpg",
          bannerUrl: "https://cdn/portal-banner.jpg",
        },
      });
    });

    it("marks newly imported games with 0 hours as BACKLOG", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue(null);

      const fetchOwnedGames = jest.fn().mockResolvedValue([
        {
          steamAppId: 400,
          title: "Portal",
          hoursPlayed: 0,
          lastPlayedAt: null,
          coverUrl: "https://cdn/cover.jpg",
          bannerUrl: "https://cdn/banner.jpg",
        },
      ]);

      await syncSteamLibrary(db, credentials, { fetchOwnedGames });

      expect(db.game.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ status: "BACKLOG" }),
      });
    });
  });

  describe("syncSteamGameDetails", () => {
    it("upserts achievements, saves media, and sets status to PERFECT at 100%", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValue({
        id: "game-1",
        steamAppId: 1145360,
        status: "PLAYING",
      });

      const fetchAchievements = jest.fn().mockResolvedValue([
        {
          apiName: "ACH_1",
          name: "Escape",
          description: "Clear a run",
          iconUrl: "https://cdn/1.jpg",
          iconGrayUrl: "https://cdn/1-gray.jpg",
          unlocked: true,
          unlockedAt: new Date("2026-01-01T00:00:00Z"),
        },
      ]);
      const fetchStoreMedia = jest.fn().mockResolvedValue({
        screenshots: ["https://cdn/shot1.jpg"],
        videos: [
          {
            name: "Trailer",
            thumbnailUrl: "https://cdn/thumb.jpg",
            videoUrl: "https://cdn/video.mp4",
          },
        ],
      });

      const fetchStoreAssets = jest.fn().mockResolvedValue(
        new Map([
          [
            1145360,
            {
              coverUrl: "https://cdn/hashed-cover.jpg",
              bannerUrl: "https://cdn/hashed-banner.jpg",
            },
          ],
        ]),
      );

      const result = await syncSteamGameDetails(db, "game-1", credentials, {
        fetchAchievements,
        fetchStoreMedia,
        fetchStoreAssets,
      });

      expect(result).toEqual({
        gameId: "game-1",
        achievementsTotal: 1,
        achievementsUnlocked: 1,
        screenshotsCount: 1,
        videosCount: 1,
      });
      expect(db.achievement.upsert).toHaveBeenCalledTimes(1);
      expect(db.game.update).toHaveBeenCalledWith({
        where: { id: "game-1" },
        data: {
          screenshotsJson: JSON.stringify(["https://cdn/shot1.jpg"]),
          videosJson: JSON.stringify([
            {
              name: "Trailer",
              thumbnailUrl: "https://cdn/thumb.jpg",
              videoUrl: "https://cdn/video.mp4",
            },
          ]),
          achievementsTotal: 1,
          achievementsUnlocked: 1,
          coverUrl: "https://cdn/hashed-cover.jpg",
          bannerUrl: "https://cdn/hashed-banner.jpg",
          status: "PERFECT",
        },
      });
    });

    it("throws 404 when game does not exist and 400 when game has no steamAppId", async () => {
      const db = createMockDb();
      db.game.findUnique.mockResolvedValueOnce(null);

      await expect(
        syncSteamGameDetails(db, "missing", credentials),
      ).rejects.toMatchObject({
        name: "SteamSyncError",
        statusCode: 404,
      });

      db.game.findUnique.mockResolvedValueOnce({
        id: "gog-game",
        steamAppId: null,
        status: "BACKLOG",
      });

      await expect(
        syncSteamGameDetails(db, "gog-game", credentials),
      ).rejects.toBeInstanceOf(SteamSyncError);
    });
  });
});
