import {
  getSteamBannerUrl,
  getSteamCoverUrl,
  getSteamGameAchievements,
  getSteamOwnedGames,
  getSteamStoreAssets,
  getSteamStoreMedia,
} from "@/lib/steam";

function mockJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("steam API client", () => {
  it("builds official Steam cover and banner URLs", () => {
    expect(getSteamCoverUrl(1145360)).toBe(
      "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/library_600x900_2x.jpg",
    );
    expect(getSteamBannerUrl(1145360)).toBe(
      "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/library_hero.jpg",
    );
  });

  describe("getSteamOwnedGames", () => {
    it("maps Steam owned games with hours and prefers hashed asset URLs", async () => {
      const fetchMock = jest.fn().mockImplementation((url: string) => {
        if (url.includes("IStoreBrowseService")) {
          return Promise.resolve(
            mockJsonResponse({
              response: {
                store_items: [
                  {
                    appid: 1145360,
                    assets: {
                      asset_url_format: "steam/apps/1145360/${FILENAME}?t=123",
                      library_capsule_2x: "abc/library_capsule_2x.jpg",
                      library_hero_2x: "def/library_hero_2x.jpg",
                    },
                  },
                ],
              },
            }),
          );
        }
        return Promise.resolve(
          mockJsonResponse({
            response: {
              games: [
                {
                  appid: 1145360,
                  name: "Hades",
                  playtime_forever: 1470,
                  rtime_last_played: 1700000000,
                },
                {
                  appid: 620,
                  name: "Portal 2",
                  playtime_forever: 0,
                  rtime_last_played: 0,
                },
              ],
            },
          }),
        );
      });

      const games = await getSteamOwnedGames("key", "12345", fetchMock);

      expect(games).toHaveLength(2);
      expect(games[0]).toEqual({
        steamAppId: 1145360,
        title: "Hades",
        hoursPlayed: 24.5,
        lastPlayedAt: new Date(1700000000 * 1000),
        coverUrl:
          "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/abc/library_capsule_2x.jpg?t=123",
        bannerUrl:
          "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/def/library_hero_2x.jpg?t=123",
      });
      expect(games[1].hoursPlayed).toBe(0);
      expect(games[1].lastPlayedAt).toBeNull();
      expect(games[1].coverUrl).toBe(getSteamCoverUrl(620));
      expect(games[1].bannerUrl).toBe(getSteamBannerUrl(620));
    });

    it("throws on non-OK HTTP status", async () => {
      const fetchMock = jest.fn().mockResolvedValue(mockJsonResponse({}, 403));

      await expect(
        getSteamOwnedGames("bad-key", "12345", fetchMock),
      ).rejects.toThrow("Steam GetOwnedGames failed with status 403");
    });

    it("returns empty array when games list is missing (private profile)", async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValue(mockJsonResponse({ response: {} }));

      await expect(
        getSteamOwnedGames("key", "12345", fetchMock),
      ).resolves.toEqual([]);
    });
  });

  describe("getSteamStoreAssets", () => {
    it("resolves hashed library cover and hero URLs and ignores failed batches", async () => {
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse({
          response: {
            store_items: [
              {
                appid: 4115450,
                assets: {
                  asset_url_format: "steam/apps/4115450/${FILENAME}?t=1793261976",
                  library_capsule_2x: "471e/library_capsule_2x.jpg",
                  library_hero_2x: "1cd5/library_hero_2x.jpg",
                },
              },
            ],
          },
        }),
      );

      const assets = await getSteamStoreAssets([4115450], fetchMock);
      expect(assets.get(4115450)).toEqual({
        coverUrl:
          "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4115450/471e/library_capsule_2x.jpg?t=1793261976",
        bannerUrl:
          "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4115450/1cd5/library_hero_2x.jpg?t=1793261976",
      });

      const failFetch = jest.fn().mockResolvedValue(mockJsonResponse({}, 500));
      const emptyAssets = await getSteamStoreAssets([4115450], failFetch);
      expect(emptyAssets.size).toBe(0);
    });
  });

  describe("getSteamGameAchievements", () => {
    it("merges achievement schema (color/gray icons) with player unlock status", async () => {
      const fetchMock = jest.fn().mockImplementation((url: string) => {
        if (url.includes("GetSchemaForGame")) {
          return Promise.resolve(
            mockJsonResponse({
              game: {
                availableGameStats: {
                  achievements: [
                    {
                      name: "ACH_FIRST",
                      displayName: "First Escape",
                      description: "Escape once",
                      icon: "https://cdn/first-color.jpg",
                      icongray: "https://cdn/first-gray.jpg",
                    },
                    {
                      name: "ACH_SECOND",
                      displayName: "True Ending",
                      description: "See the ending",
                      icon: "https://cdn/second-color.jpg",
                      icongray: "https://cdn/second-gray.jpg",
                    },
                  ],
                },
              },
            }),
          );
        }
        return Promise.resolve(
          mockJsonResponse({
            playerstats: {
              success: true,
              achievements: [
                { apiname: "ACH_FIRST", achieved: 1, unlocktime: 1700001000 },
                { apiname: "ACH_SECOND", achieved: 0, unlocktime: 0 },
              ],
            },
          }),
        );
      });

      const result = await getSteamGameAchievements(
        "key",
        "12345",
        1145360,
        fetchMock,
      );

      expect(result).toEqual([
        {
          apiName: "ACH_FIRST",
          name: "First Escape",
          description: "Escape once",
          iconUrl: "https://cdn/first-color.jpg",
          iconGrayUrl: "https://cdn/first-gray.jpg",
          unlocked: true,
          unlockedAt: new Date(1700001000 * 1000),
        },
        {
          apiName: "ACH_SECOND",
          name: "True Ending",
          description: "See the ending",
          iconUrl: "https://cdn/second-color.jpg",
          iconGrayUrl: "https://cdn/second-gray.jpg",
          unlocked: false,
          unlockedAt: null,
        },
      ]);
    });

    it("returns empty array when game has no achievements schema", async () => {
      const fetchMock = jest.fn().mockResolvedValue(mockJsonResponse({}, 400));

      await expect(
        getSteamGameAchievements("key", "12345", 999, fetchMock),
      ).resolves.toEqual([]);
    });
  });

  describe("getSteamStoreMedia", () => {
    it("extracts official screenshots and trailers", async () => {
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse({
          "1145360": {
            success: true,
            data: {
              screenshots: [
                {
                  path_full: "https://cdn/shot1-full.jpg",
                  path_thumbnail: "https://cdn/shot1-thumb.jpg",
                },
                { path_thumbnail: "https://cdn/shot2-thumb.jpg" },
              ],
              movies: [
                {
                  name: "Launch Trailer",
                  thumbnail: "https://cdn/movie-thumb.jpg",
                  mp4: { max: "https://cdn/movie.mp4" },
                },
                {
                  name: "Empty Movie",
                  thumbnail: "https://cdn/empty.jpg",
                },
              ],
            },
          },
        }),
      );

      const media = await getSteamStoreMedia(1145360, fetchMock);

      expect(media).toEqual({
        screenshots: [
          "https://cdn/shot1-full.jpg",
          "https://cdn/shot2-thumb.jpg",
        ],
        videos: [
          {
            name: "Launch Trailer",
            thumbnailUrl: "https://cdn/movie-thumb.jpg",
            videoUrl: "https://cdn/movie.mp4",
          },
        ],
      });
    });

    it("returns empty arrays when store API fails or returns success false", async () => {
      const failFetch = jest.fn().mockResolvedValue(mockJsonResponse({}, 500));
      await expect(getSteamStoreMedia(1145360, failFetch)).resolves.toEqual({
        screenshots: [],
        videos: [],
      });

      const emptyFetch = jest
        .fn()
        .mockResolvedValue(mockJsonResponse({ "1145360": { success: false } }));
      await expect(getSteamStoreMedia(1145360, emptyFetch)).resolves.toEqual({
        screenshots: [],
        videos: [],
      });
    });
  });
});
