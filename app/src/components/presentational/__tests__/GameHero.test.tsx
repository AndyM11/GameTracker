import { fireEvent, render, screen } from "@testing-library/react";
import { GameHero } from "@/components/presentational/GameHero";

describe("GameHero", () => {
  const baseGame = {
    id: "g1",
    title: "Elden Ring",
    platform: "PC",
    store: "STEAM",
    status: "PLAYING",
    steamAppId: 1245620,
    hoursPlayed: 1312.8,
    lastPlayedAt: "2026-12-20T00:00:00.000Z",
    coverUrl: "https://cdn/cover.jpg",
    bannerUrl: "https://cdn/banner.jpg",
    achievementsUnlocked: 42,
    achievementsTotal: 42,
  };

  it("displays read-only hours and achievements without editable inputs or manual sync button", () => {
    const onStatusChange = jest.fn();

    render(
      <GameHero
        game={baseGame}
        syncingDetails
        savingMeta={false}
        feedbackMessage={null}
        onStatusChange={onStatusChange}
      />,
    );

    expect(screen.getByText("1312.8 h")).toBeInTheDocument();
    expect(screen.getByText("42 / 42")).toBeInTheDocument();
    expect(screen.getByText("Sincronizando con Steam...")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Sincronizar/i }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Estado"), {
      target: { value: "PERFECT" },
    });
    expect(onStatusChange).toHaveBeenCalledWith("PERFECT");
  });
});
