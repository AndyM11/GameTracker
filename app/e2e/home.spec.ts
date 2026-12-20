import { expect, test } from "@playwright/test";

test("muestra la pantalla inicial y las tiendas de PC", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Game Tracker" }),
  ).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Steam" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "GOG" })).toBeVisible();
});
