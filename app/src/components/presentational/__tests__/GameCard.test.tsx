import { render, screen } from "@testing-library/react";
import { GameCard } from "@/components/presentational/GameCard";
import type { LibraryGameSummary } from "@/lib/domain/store-meta";

const baseGame: LibraryGameSummary = {
  id: "game-1",
  title: "Hades",
  platform: "PC",
  store: "STEAM",
  status: "PLAYING",
  hoursPlayed: 24.5,
  lastPlayedAt: "2026-01-10T00:00:00.000Z",
  coverUrl: "https://shared.fastly.steamstatic.com/hades.jpg",
  bannerUrl: null,
  achievementsUnlocked: 12,
  achievementsTotal: 49,
};

describe("GameCard", () => {
  it("renders title, store badge, status, hours, and achievement progress", () => {
    render(<GameCard game={baseGame} />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/games/game-1");
    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(screen.getByText("Steam")).toBeInTheDocument();
    expect(screen.getByText("Jugando")).toBeInTheDocument();
    expect(screen.getByText("24.5 h")).toBeInTheDocument();
    expect(screen.getByText("12/49")).toBeInTheDocument();
  });

  it("hides achievement counter when total achievements is 0", () => {
    render(
      <GameCard
        game={{ ...baseGame, achievementsUnlocked: 0, achievementsTotal: 0 }}
      />,
    );

    expect(screen.queryByText("0/0")).not.toBeInTheDocument();
  });

  it("displays Completado without 100% label on PERFECT game cards", () => {
    render(
      <GameCard
        game={{
          ...baseGame,
          status: "PERFECT",
          achievementsUnlocked: 42,
          achievementsTotal: 42,
        }}
      />,
    );

    expect(screen.getByText("Completado")).toBeInTheDocument();
    expect(screen.queryByText(/100%/i)).not.toBeInTheDocument();
  });
});
