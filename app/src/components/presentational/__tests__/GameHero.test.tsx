import { render, screen } from "@testing-library/react";
import { GameHero } from "@/components/presentational/GameHero";

describe("GameHero", () => {
  const baseGame = {
    id: "g1",
    title: "Elden Ring",
    platform: "PC",
    store: "STEAM",
    status: "PERFECT",
    steamAppId: 1245620,
    hoursPlayed: 1312.8,
    lastPlayedAt: "2026-12-20T00:00:00.000Z",
    coverUrl: "https://cdn/cover.jpg",
    bannerUrl: "https://cdn/banner.jpg",
    achievementsUnlocked: 42,
    achievementsTotal: 42,
  };

  it("displays read-only status, hours, and achievements without editable controls or sync button", () => {
    render(
      <GameHero
        game={baseGame}
        syncingDetails
        feedbackMessage={null}
      />,
    );

    expect(screen.getByText("Completado")).toBeInTheDocument();
    expect(screen.getByText("(100%)")).toBeInTheDocument();
    expect(screen.getByText("1312.8 h")).toBeInTheDocument();
    expect(screen.getByText("42 / 42")).toBeInTheDocument();
    expect(screen.getByText("Sincronizando con Steam...")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Sincronizar/i }),
    ).not.toBeInTheDocument();

    const backLink = screen.getByRole("link", { name: /Volver a biblioteca/i });
    expect(backLink).toHaveClass("w-fit", "self-start");

    const banner = document.querySelector("[data-hero-banner]");
    expect(banner).toBeInTheDocument();
    expect(banner).not.toHaveClass("blur-sm");
    expect(banner?.closest("section")).not.toHaveClass("border-b");
  });
});
