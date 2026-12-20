import { expect, test } from "@playwright/test";

const mockGame = {
  id: "game-hades",
  title: "Hades",
  platform: "PC",
  store: "STEAM",
  status: "PLAYING",
  steamAppId: 1145360,
  hoursPlayed: 24.5,
  lastPlayedAt: "2026-01-10T00:00:00.000Z",
  coverUrl: null,
  bannerUrl: null,
  achievementsUnlocked: 1,
  achievementsTotal: 2,
};

const mockGameDetail = {
  ...mockGame,
  screenshots: [
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Crect width='640' height='360' fill='%23182230'/%3E%3C/svg%3E",
  ],
  videos: [],
  themePalette: {
    accent: "#ef8a62",
    accentSoft: "rgba(239, 138, 98, 0.16)",
    bgPrimary: "#1b1210",
    surfaceBg: "rgba(38, 25, 22, 0.72)",
    border: "rgba(239, 138, 98, 0.22)",
    glow: "rgba(239, 138, 98, 0.26)",
  },
  achievements: [
    {
      id: "ach-1",
      apiName: "ACH_ESCAPE",
      name: "First Escape",
      description: "Clear your first run",
      iconUrl: null,
      iconGrayUrl: null,
      unlocked: true,
      unlockedAt: "2026-01-12T00:00:00.000Z",
    },
    {
      id: "ach-2",
      apiName: "ACH_TRUE_END",
      name: "True Ending",
      description: "Finish the main story",
      iconUrl: null,
      iconGrayUrl: null,
      unlocked: false,
      unlockedAt: null,
    },
  ],
};

test("auto-syncs library, filters by Steam, shows read-only hours and achievements, and opens lightbox", async ({
  page,
}) => {
  await page.route("**/api/steam/sync", async (route) => {
    const body = route.request().postDataJSON() as { gameId?: string } | null;
    if (body?.gameId) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          gameId: body.gameId,
          achievementsTotal: 2,
          achievementsUnlocked: 1,
          screenshotsCount: 1,
          videosCount: 0,
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        syncedCount: 1,
        createdCount: 0,
        updatedCount: 1,
      }),
    });
  });

  await page.route("**/api/games?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        games: [mockGame],
        storeCounts: { STEAM: 1 },
        totalCount: 1,
      }),
    });
  });

  await page.route("**/api/games/game-hades", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(mockGameDetail),
    });
  });

  await page.goto("/");

  await expect(page.getByText("Todas (PC)")).toBeVisible();
  const card = page.getByRole("link", { name: /Hades/i });
  await expect(card).toBeVisible();
  await card.hover();
  await expect(page.getByRole("heading", { name: "Hades" })).toBeVisible();
  await expect(page.getByText("24.5 h")).toBeVisible();
  await expect(page.getByText("1/2")).toBeVisible();
  await expect(
    page.getByText("Steam actualizado · 1 juegos"),
  ).toBeVisible();

  await page.getByRole("button", { name: /^Steam/i }).click();
  await page.getByRole("link", { name: /Hades/i }).click();

  await expect(page).toHaveURL(/\/games\/game-hades$/);
  await expect(page.locator('main[data-game-theme="dynamic"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hades" })).toBeVisible();
  await expect(page.getByText("24.5 h")).toBeVisible();
  await expect(page.locator('input[type="number"]')).toHaveCount(0);
  await expect(page.getByText("1 / 2 — 50%")).toBeVisible();

  // Verify read-only Steam achievement cards with unlocked vs locked states.
  const unlockedCard = page
    .locator("[data-achievement-card]")
    .filter({ hasText: "First Escape" });
  const lockedCard = page
    .locator("[data-achievement-card]")
    .filter({ hasText: "True Ending" });
  await expect(unlockedCard).toHaveAttribute("data-unlocked", "true");
  await expect(lockedCard).toHaveAttribute("data-unlocked", "false");

  // Verify achievement filtering tabs.
  await page.getByRole("button", { name: "Pendientes" }).click();
  await expect(unlockedCard).toBeHidden();
  await expect(lockedCard).toBeVisible();

  // Verify official media lightbox opens and closes.
  await page.getByRole("button", { name: "Ver captura 1 de Hades" }).click();
  await expect(
    page.getByRole("dialog", { name: "Visor de galería" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar visor" }).click();
  await expect(
    page.getByRole("dialog", { name: "Visor de galería" }),
  ).toBeHidden();
});
