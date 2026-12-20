import { minutesToHours, type OfficialVideo } from "@/lib/domain/game";

export interface SteamOwnedGame {
  steamAppId: number;
  title: string;
  hoursPlayed: number;
  lastPlayedAt: Date | null;
  coverUrl: string;
  bannerUrl: string;
}

export interface SteamAchievementItem {
  apiName: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  iconGrayUrl: string | null;
  unlocked: boolean;
  unlockedAt: Date | null;
}

export interface SteamStoreMedia {
  screenshots: string[];
  videos: OfficialVideo[];
}

export interface SteamResolvedAssets {
  coverUrl?: string;
  bannerUrl?: string;
}

interface SteamStoreBrowseResponse {
  response?: {
    store_items?: Array<{
      appid?: number;
      assets?: {
        asset_url_format?: string;
        library_capsule_2x?: string;
        library_capsule?: string;
        header_2x?: string;
        header?: string;
        library_hero_2x?: string;
        library_hero?: string;
        raw_page_background?: string;
        page_background?: string;
      };
    }>;
  };
}

interface SteamOwnedGamesResponse {
  response?: {
    games?: Array<{
      appid: number;
      name?: string;
      playtime_forever?: number;
      rtime_last_played?: number;
    }>;
  };
}

interface SteamSchemaResponse {
  game?: {
    availableGameStats?: {
      achievements?: Array<{
        name: string;
        displayName?: string;
        description?: string;
        icon?: string;
        icongray?: string;
      }>;
    };
  };
}

interface SteamPlayerAchievementsResponse {
  playerstats?: {
    success?: boolean;
    achievements?: Array<{
      apiname: string;
      achieved?: number;
      unlocktime?: number;
    }>;
  };
}

interface SteamAppDetailsResponse {
  [appId: string]: {
    success?: boolean;
    data?: {
      screenshots?: Array<{
        path_full?: string;
        path_thumbnail?: string;
      }>;
      movies?: Array<{
        name?: string;
        thumbnail?: string;
        mp4?: { max?: string; "480"?: string };
        webm?: { max?: string; "480"?: string };
        hls_h264?: string;
      }>;
    };
  };
}

const STEAM_API_BASE = "https://api.steampowered.com";
const STEAM_STORE_BASE = "https://store.steampowered.com/api";
const STEAM_ASSETS_CDN_BASE = "https://shared.fastly.steamstatic.com/store_item_assets";
const STORE_BROWSE_BATCH_SIZE = 50;

function buildAssetUrl(format: string, filename: string): string {
  return `${STEAM_ASSETS_CDN_BASE}/${format.replace("${FILENAME}", filename)}`;
}

// Resolve hashed Steam library asset URLs in batches for newer games that no longer use legacy paths.
export async function getSteamStoreAssets(
  appIds: number[],
  fetchImpl: typeof fetch = fetch,
): Promise<Map<number, SteamResolvedAssets>> {
  const result = new Map<number, SteamResolvedAssets>();
  const uniqueIds = Array.from(new Set(appIds.filter((id) => Number.isInteger(id) && id > 0)));

  for (let i = 0; i < uniqueIds.length; i += STORE_BROWSE_BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + STORE_BROWSE_BATCH_SIZE);
    const inputJson = JSON.stringify({
      ids: batch.map((appid) => ({ appid })),
      context: { language: "english", country_code: "US" },
      data_request: { include_assets: true },
    });
    const url = `${STEAM_API_BASE}/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(inputJson)}`;

    try {
      const response = await fetchImpl(url);
      if (!response.ok) {
        continue;
      }
      const payload = (await response.json()) as SteamStoreBrowseResponse;
      for (const item of payload.response?.store_items ?? []) {
        const assets = item.assets;
        if (!item.appid || !assets?.asset_url_format) {
          continue;
        }
        const coverFile =
          assets.library_capsule_2x ||
          assets.library_capsule ||
          assets.header_2x ||
          assets.header;
        const bannerFile =
          assets.library_hero_2x ||
          assets.library_hero ||
          assets.raw_page_background ||
          assets.page_background;

        result.set(item.appid, {
          coverUrl: coverFile
            ? buildAssetUrl(assets.asset_url_format, coverFile)
            : undefined,
          bannerUrl: bannerFile
            ? buildAssetUrl(assets.asset_url_format, bannerFile)
            : undefined,
        });
      }
    } catch {
      // Keep sync resilient by falling back to legacy CDN URLs on batch failure.
      continue;
    }
  }

  return result;
}

// Build vertical 600x900 library cover URL hosted by Steam CDN.
export function getSteamCoverUrl(appId: number): string {
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900_2x.jpg`;
}

// Build wide hero banner URL hosted by Steam CDN.
export function getSteamBannerUrl(appId: number): string {
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`;
}

// Fetch the user's owned Steam games including free played titles and total playtime.
export async function getSteamOwnedGames(
  apiKey: string,
  steamId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SteamOwnedGame[]> {
  const url =
    `${STEAM_API_BASE}/IPlayerService/GetOwnedGames/v1/` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&steamid=${encodeURIComponent(steamId)}` +
    `&include_appinfo=1&include_played_free_games=1`;

  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`Steam GetOwnedGames failed with status ${response.status}`);
  }

  const data = (await response.json()) as SteamOwnedGamesResponse;
  const games = data.response?.games ?? [];
  const resolvedAssets =
    games.length > 0
      ? await getSteamStoreAssets(
          games.map((game) => game.appid),
          fetchImpl,
        )
      : new Map<number, SteamResolvedAssets>();

  return games.map((game) => {
    const assets = resolvedAssets.get(game.appid);
    return {
      steamAppId: game.appid,
      title: game.name?.trim() || `Steam App ${game.appid}`,
      hoursPlayed: minutesToHours(game.playtime_forever ?? 0),
      lastPlayedAt:
        game.rtime_last_played && game.rtime_last_played > 0
          ? new Date(game.rtime_last_played * 1000)
          : null,
      coverUrl: assets?.coverUrl ?? getSteamCoverUrl(game.appid),
      bannerUrl: assets?.bannerUrl ?? getSteamBannerUrl(game.appid),
    };
  });
}

// Fetch achievement catalog (color + gray icons) merged with the player's unlock status.
export async function getSteamGameAchievements(
  apiKey: string,
  steamId: string,
  appId: number,
  fetchImpl: typeof fetch = fetch,
): Promise<SteamAchievementItem[]> {
  const schemaUrl =
    `${STEAM_API_BASE}/ISteamUserStats/GetSchemaForGame/v2/` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&appid=${appId}&l=english`;
  const playerUrl =
    `${STEAM_API_BASE}/ISteamUserStats/GetPlayerAchievements/v1/` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&steamid=${encodeURIComponent(steamId)}` +
    `&appid=${appId}&l=english`;

  const [schemaRes, playerRes] = await Promise.all([
    fetchImpl(schemaUrl),
    fetchImpl(playerUrl),
  ]);

  // Many games have no achievement stats and Steam returns 400/403.
  if (!schemaRes.ok) {
    return [];
  }

  const schemaData = (await schemaRes.json()) as SteamSchemaResponse;
  const schemaList = schemaData.game?.availableGameStats?.achievements ?? [];
  if (schemaList.length === 0) {
    return [];
  }

  const playerMap = new Map<string, { unlocked: boolean; unlockedAt: Date | null }>();
  if (playerRes.ok) {
    const playerData = (await playerRes.json()) as SteamPlayerAchievementsResponse;
    const playerList = playerData.playerstats?.achievements ?? [];
    for (const item of playerList) {
      const unlocked = item.achieved === 1;
      playerMap.set(item.apiname, {
        unlocked,
        unlockedAt:
          unlocked && item.unlocktime && item.unlocktime > 0
            ? new Date(item.unlocktime * 1000)
            : null,
      });
    }
  }

  return schemaList.map((entry) => {
    const progress = playerMap.get(entry.name);
    return {
      apiName: entry.name,
      name: entry.displayName?.trim() || entry.name,
      description: entry.description?.trim() || null,
      iconUrl: entry.icon || null,
      iconGrayUrl: entry.icongray || null,
      unlocked: progress?.unlocked ?? false,
      unlockedAt: progress?.unlockedAt ?? null,
    };
  });
}

// Fetch official screenshots and trailers for a Steam app from the public Store API.
export async function getSteamStoreMedia(
  appId: number,
  fetchImpl: typeof fetch = fetch,
): Promise<SteamStoreMedia> {
  const url = `${STEAM_STORE_BASE}/appdetails?appids=${appId}&l=english`;
  const response = await fetchImpl(url);

  if (!response.ok) {
    return { screenshots: [], videos: [] };
  }

  const payload = (await response.json()) as SteamAppDetailsResponse;
  const entry = payload[String(appId)];
  if (!entry?.success || !entry.data) {
    return { screenshots: [], videos: [] };
  }

  const screenshots = (entry.data.screenshots ?? [])
    .map((shot) => shot.path_full || shot.path_thumbnail || "")
    .filter((shotUrl) => shotUrl.length > 0);

  const videos: OfficialVideo[] = [];
  for (const movie of entry.data.movies ?? []) {
    const videoUrl =
      movie.mp4?.max ||
      movie.mp4?.["480"] ||
      movie.webm?.max ||
      movie.webm?.["480"] ||
      movie.hls_h264 ||
      "";
    if (!videoUrl) {
      continue;
    }
    videos.push({
      name: movie.name?.trim() || "Trailer",
      thumbnailUrl: movie.thumbnail || "",
      videoUrl,
    });
  }

  return { screenshots, videos };
}
