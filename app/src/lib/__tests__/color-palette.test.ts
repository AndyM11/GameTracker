import {
  computeThemePaletteFromRgb,
  DEFAULT_GAME_PALETTE,
  extractGameThemePalette,
} from "@/lib/color-palette";

function makeSolidRgbBuffer(
  r: number,
  g: number,
  b: number,
  pixels = 16,
): Uint8Array {
  const buf = new Uint8Array(pixels * 3);
  for (let i = 0; i < pixels; i += 1) {
    buf[i * 3] = r;
    buf[i * 3 + 1] = g;
    buf[i * 3 + 2] = b;
  }
  return buf;
}

describe("color-palette", () => {
  it("extracts a warm contrasting dark theme from red artwork", () => {
    const palette = computeThemePaletteFromRgb(
      makeSolidRgbBuffer(210, 40, 45),
      3,
    );

    expect(palette.bgPrimary).not.toBe(DEFAULT_GAME_PALETTE.bgPrimary);
    expect(palette.accent).toMatch(/^#[0-9a-f]{6}$/);
    expect(palette.bgPrimary).toMatch(/^#[0-9a-f]{6}$/);
    expect(palette.glow).toContain("rgba(");
  });

  it("extracts a distinct blue palette from blue artwork", () => {
    const redPalette = computeThemePaletteFromRgb(
      makeSolidRgbBuffer(210, 40, 45),
      3,
    );
    const bluePalette = computeThemePaletteFromRgb(
      makeSolidRgbBuffer(35, 110, 220),
      3,
    );

    expect(bluePalette.accent).not.toBe(redPalette.accent);
    expect(bluePalette.bgPrimary).not.toBe(redPalette.bgPrimary);
  });

  it("falls back to neutral slate palette for monochrome artwork", () => {
    const palette = computeThemePaletteFromRgb(
      makeSolidRgbBuffer(120, 120, 120),
      3,
    );

    expect(palette.accent).toBe("#cbd5e1");
    expect(palette.bgPrimary).toBe("#111318");
  });

  it("returns default palette for missing or untrusted URLs without calling fetch", async () => {
    const fetchMock = jest.fn();

    await expect(extractGameThemePalette(null, fetchMock)).resolves.toEqual(
      DEFAULT_GAME_PALETTE,
    );
    await expect(
      extractGameThemePalette("https://evil.example.com/a.jpg", fetchMock),
    ).resolves.toEqual(DEFAULT_GAME_PALETTE);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
