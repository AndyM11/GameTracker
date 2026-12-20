import { render, screen, waitFor } from "@testing-library/react";
import { GameDetailContainer } from "@/components/containers/GameDetailContainer";

function mockResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as Response;
}

describe("GameDetailContainer", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("auto-syncs Steam details on entry and displays read-only hours and achievements", async () => {
    const fetchMock = jest
      .fn()
      .mockImplementation((url: string, init?: RequestInit) => {
        if (init?.method === "POST" && url === "/api/steam/sync") {
          return Promise.resolve(
            mockResponse({
              gameId: "g1",
              achievementsTotal: 1,
              achievementsUnlocked: 1,
              screenshotsCount: 0,
              videosCount: 0,
            }),
          );
        }
        return Promise.resolve(
          mockResponse({
            id: "g1",
            title: "Phantom Blade Zero",
            platform: "PC",
            store: "STEAM",
            status: "PERFECT",
            steamAppId: 4115450,
            hoursPlayed: 132,
            lastPlayedAt: "2026-12-20T00:00:00.000Z",
            coverUrl: null,
            bannerUrl: null,
            achievementsUnlocked: 1,
            achievementsTotal: 1,
            screenshots: [],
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
                id: "a1",
                apiName: "ACH_1",
                name: "Master",
                description: "All achievements unlocked",
                iconUrl: null,
                iconGrayUrl: null,
                unlocked: true,
                unlockedAt: "2026-12-18T00:00:00.000Z",
              },
            ],
          }),
        );
      });
    global.fetch = fetchMock;

    render(<GameDetailContainer gameId="g1" />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Phantom Blade Zero" }),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/steam/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: "g1" }),
      });
    });

    expect(screen.getByText("132 h")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getByText("Master").closest("[data-achievement-card]")?.tagName).toBe(
      "DIV",
    );
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("data-game-theme", "dynamic");
    expect(main.style.getPropertyValue("--game-bg")).toBe("#1b1210");
    expect(main.style.getPropertyValue("--game-accent")).toBe("#ef8a62");
  });
});
