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
