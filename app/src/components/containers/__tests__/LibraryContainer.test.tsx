import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LibraryContainer } from "@/components/containers/LibraryContainer";

function mockResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as Response;
}

describe("LibraryContainer", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("loads games, auto-syncs Steam on mount, and filters by store", async () => {
    const fetchMock = jest
      .fn()
      .mockImplementation((url: string, init?: RequestInit) => {
        if (init?.method === "POST" && url === "/api/steam/sync") {
          return Promise.resolve(
            mockResponse({ syncedCount: 2, createdCount: 1, updatedCount: 1 }),
          );
        }
        return Promise.resolve(
          mockResponse({
            games: [
              {
                id: "g1",
                title: "Hades",
                platform: "PC",
                store: "STEAM",
                status: "PLAYING",
                hoursPlayed: 24.5,
                lastPlayedAt: null,
                coverUrl: null,
                bannerUrl: null,
                achievementsUnlocked: 10,
                achievementsTotal: 49,
              },
            ],
            storeCounts: { STEAM: 1 },
            totalCount: 1,
          }),
        );
      });
    global.fetch = fetchMock;

    render(<LibraryContainer />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Hades" }),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/steam/sync", {
        method: "POST",
      });
    });

    await waitFor(() => {
      expect(
        screen.getByText("Steam actualizado · 2 juegos"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Steam/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("store=STEAM"),
      );
    });
  });

  it("keeps rendered cards visible without flashing skeletons during silent post-sync refresh", async () => {
    let resolveSync!: (value: Response) => void;
    let resolveRefresh!: (value: Response) => void;
    let gamesCalls = 0;

    const gamesPayload = {
      games: [
        {
          id: "g1",
          title: "Hades",
          platform: "PC",
          store: "STEAM",
          status: "PLAYING",
          hoursPlayed: 24.5,
          lastPlayedAt: null,
          coverUrl: null,
          bannerUrl: null,
          achievementsUnlocked: 10,
          achievementsTotal: 49,
        },
      ],
      storeCounts: { STEAM: 1 },
      totalCount: 1,
    };

    global.fetch = jest.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === "POST" && url === "/api/steam/sync") {
        return new Promise<Response>((resolve) => {
          resolveSync = resolve;
        });
      }
      gamesCalls += 1;
      if (gamesCalls === 1) {
        return Promise.resolve(mockResponse(gamesPayload));
      }
      return new Promise<Response>((resolve) => {
        resolveRefresh = resolve;
      });
    });

    render(<LibraryContainer />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
    });

    resolveSync(mockResponse({ syncedCount: 1 }));

    await waitFor(() => {
      expect(gamesCalls).toBe(2);
    });

    // While the silent post-sync refresh is still in flight, the card stays mounted.
    expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
    expect(screen.getByText("Sincronizando Steam...")).toBeInTheDocument();

    resolveRefresh(mockResponse(gamesPayload));
    await waitFor(() => {
      expect(
        screen.getByText("Steam actualizado · 1 juegos"),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
  });
});
