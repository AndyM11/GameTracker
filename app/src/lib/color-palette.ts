import sharp from "sharp";

export interface GameThemePalette {
  accent: string;
  accentSoft: string;
  bgPrimary: string;
  surfaceBg: string;
  border: string;
  glow: string;
}

export const DEFAULT_GAME_PALETTE: GameThemePalette = {
  accent: "#66c0f4",
  accentSoft: "rgba(102, 192, 244, 0.16)",
  bgPrimary: "#0b0d12",
  surfaceBg: "rgba(18, 22, 30, 0.72)",
  border: "rgba(255, 255, 255, 0.08)",
  glow: "rgba(102, 192, 244, 0.18)",
};

const ALLOWED_IMAGE_HOST_SUFFIXES = [
  "steamstatic.com",
  "akamaihd.net",
  "igdb.com",
  "steamgriddb.com",
];

const paletteCache = new Map<string, GameThemePalette>();

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return [0, 0, l];
  }

  const s =
    l > 0.5 ? delta / (2 - max - min) : delta / (max + min);

  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
  } else if (max === gn) {
    h = ((bn - rn) / delta + 2) / 6;
  } else {
    h = ((rn - gn) / delta + 4) / 6;
  }

  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    [rp, gp, bp] = [c, x, 0];
  } else if (hn < 120) {
    [rp, gp, bp] = [x, c, 0];
  } else if (hn < 180) {
    [rp, gp, bp] = [0, c, x];
  } else if (hn < 240) {
    [rp, gp, bp] = [0, x, c];
  } else if (hn < 300) {
    [rp, gp, bp] = [x, 0, c];
  } else {
    [rp, gp, bp] = [c, 0, x];
  }

  return [
    Math.round((rp + m) * 255),
    Math.round((gp + m) * 255),
    Math.round((bp + m) * 255),
  ];
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((c) => clamp(c, 0, 255).toString(16).padStart(2, "0")).join("")}`;
}

function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_IMAGE_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
}

// Compute a high-contrast dark theme palette derived from the artwork's dominant hue.
export function computeThemePaletteFromRgb(
  pixels: Uint8Array,
  channels: number,
): GameThemePalette {
  if (pixels.length < channels || channels < 3) {
    return DEFAULT_GAME_PALETTE;
  }

  let bestScore = 0;
  let sinSum = 0;
  let cosSum = 0;
  let weightSum = 0;
  let satSum = 0;

  for (let i = 0; i + 2 < pixels.length; i += channels) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);

    // Favor mid-luminance chromatic pixels so near-black and pure-white backgrounds do not dominate.
    if (s < 0.14 || l < 0.1 || l > 0.9) {
      continue;
    }

    const lumWeight = 1 - Math.abs(l - 0.5) * 1.6;
    const weight = s * Math.max(0.15, lumWeight);
    const rad = (h * Math.PI) / 180;
    sinSum += Math.sin(rad) * weight;
    cosSum += Math.cos(rad) * weight;
    satSum += s * weight;
    weightSum += weight;
    if (weight > bestScore) {
      bestScore = weight;
    }
  }

  // Fallback to a refined neutral slate palette for monochrome covers.
  if (weightSum < 0.5 || bestScore === 0) {
    return {
      accent: "#cbd5e1",
      accentSoft: "rgba(203, 213, 225, 0.15)",
      bgPrimary: "#111318",
      surfaceBg: "rgba(24, 27, 34, 0.72)",
      border: "rgba(255, 255, 255, 0.11)",
      glow: "rgba(203, 213, 225, 0.18)",
    };
  }

  const dominantHue =
    ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
  const avgSat = clamp(satSum / weightSum, 0.28, 0.78);

  // Build deep contrasting dark background + legible bright accent from the artwork hue.
  const [bgR, bgG, bgB] = hslToRgb(dominantHue, clamp(avgSat * 0.55, 0.24, 0.42), 0.09);
  const [surfR, surfG, surfB] = hslToRgb(
    dominantHue,
    clamp(avgSat * 0.45, 0.18, 0.34),
    0.14,
  );
  const [accR, accG, accB] = hslToRgb(
    dominantHue,
    clamp(avgSat * 1.05, 0.45, 0.85),
    0.66,
  );

  return {
    accent: toHex(accR, accG, accB),
    accentSoft: `rgba(${accR}, ${accG}, ${accB}, 0.16)`,
    bgPrimary: toHex(bgR, bgG, bgB),
    surfaceBg: `rgba(${surfR}, ${surfG}, ${surfB}, 0.72)`,
    border: `rgba(${accR}, ${accG}, ${accB}, 0.22)`,
    glow: `rgba(${accR}, ${accG}, ${accB}, 0.26)`,
  };
}

// Fetch and analyze a remote official game image on the server with caching and host validation.
export async function extractGameThemePalette(
  imageUrl: string | null | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<GameThemePalette> {
  if (!imageUrl || !isAllowedImageUrl(imageUrl)) {
    return DEFAULT_GAME_PALETTE;
  }

  const cached = paletteCache.get(imageUrl);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetchImpl(imageUrl);
    if (!response.ok) {
      return DEFAULT_GAME_PALETTE;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const { data, info } = await sharp(buffer)
      .resize(24, 24, { fit: "cover" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const palette = computeThemePaletteFromRgb(
      new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      info.channels,
    );
    paletteCache.set(imageUrl, palette);
    return palette;
  } catch {
    return DEFAULT_GAME_PALETTE;
  }
}
