import {
  calculateAchievementPercent,
  createGameSlug,
  formatHours,
  minutesToHours,
  parseJsonArray,
} from "@/lib/domain/game";

describe("domain/game helpers", () => {
  describe("minutesToHours", () => {
    it("converts positive minutes rounded to one decimal", () => {
      expect(minutesToHours(1470)).toBe(24.5);
      expect(minutesToHours(60)).toBe(1);
      expect(minutesToHours(95)).toBe(1.6);
    });

    it("returns 0 for zero, negative, or invalid numbers", () => {
      expect(minutesToHours(0)).toBe(0);
      expect(minutesToHours(-45)).toBe(0);
      expect(minutesToHours(Number.NaN)).toBe(0);
      expect(minutesToHours(Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe("formatHours", () => {
    it("formats hours cleanly with h suffix", () => {
      expect(formatHours(24.5)).toBe("24.5 h");
      expect(formatHours(10)).toBe("10 h");
      expect(formatHours(0)).toBe("0 h");
      expect(formatHours(-3)).toBe("0 h");
    });
  });

  describe("calculateAchievementPercent", () => {
    it("calculates rounded percentage within 0..100", () => {
      expect(calculateAchievementPercent(0, 50)).toBe(0);
      expect(calculateAchievementPercent(32, 50)).toBe(64);
      expect(calculateAchievementPercent(50, 50)).toBe(100);
      expect(calculateAchievementPercent(1, 3)).toBe(33);
    });

    it("handles zero total and out-of-range unlocked counts", () => {
      expect(calculateAchievementPercent(5, 0)).toBe(0);
      expect(calculateAchievementPercent(-2, 10)).toBe(0);
      expect(calculateAchievementPercent(120, 100)).toBe(100);
    });
  });

  describe("createGameSlug", () => {
    it("normalizes accents, symbols, and spaces", () => {
      expect(createGameSlug("The Witcher 3: Wild Hunt")).toBe(
        "the-witcher-3-wild-hunt",
      );
      expect(createGameSlug("Pokémon: Arceus")).toBe("pokemon-arceus");
    });

    it("appends suffix when provided and falls back on empty title", () => {
      expect(createGameSlug("Hades", 1145360)).toBe("hades-1145360");
      expect(createGameSlug("!!!", 42)).toBe("game-42");
    });
  });

  describe("parseJsonArray", () => {
    it("parses valid JSON arrays", () => {
      expect(parseJsonArray<string>('["a","b"]')).toEqual(["a", "b"]);
    });

    it("returns an empty array for invalid or non-array inputs", () => {
      expect(parseJsonArray(null)).toEqual([]);
      expect(parseJsonArray(undefined)).toEqual([]);
      expect(parseJsonArray("{}")).toEqual([]);
      expect(parseJsonArray("not-json")).toEqual([]);
    });
  });
});
