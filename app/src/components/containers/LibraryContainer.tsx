"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoreSidebar } from "@/components/presentational/StoreSidebar";
import { LibraryToolbar } from "@/components/presentational/LibraryToolbar";
import { GameGrid } from "@/components/presentational/GameGrid";
import type { LibraryGameSummary } from "@/lib/domain/store-meta";
import type { GameSortOption } from "@/lib/games-service";

interface GamesApiResponse {
  games: LibraryGameSummary[];
  storeCounts: Record<string, number>;
  totalCount: number;
}

// Smart container owning library filters, API fetching, and automatic Steam sync on entry.
export function LibraryContainer() {
  const [games, setGames] = useState<LibraryGameSummary[]>([]);
  const [storeCounts, setStoreCounts] = useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<GameSortOption>("recent");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasAutoSyncedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const loadGames = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setLoading(true);
      }
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedStore !== "ALL") params.set("store", selectedStore);
        if (selectedStatus !== "ALL") params.set("status", selectedStatus);
        if (search.trim().length > 0) params.set("search", search.trim());
        params.set("sort", sort);

        const response = await fetch(`/api/games?${params.toString()}`);
        if (!response.ok) {
          throw new Error("No se pudo cargar la biblioteca.");
        }

        const data = (await response.json()) as GamesApiResponse;
        setGames(data.games ?? []);
        setStoreCounts(data.storeCounts ?? {});
        setTotalCount(data.totalCount ?? 0);
        hasLoadedOnceRef.current = true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Error cargando la biblioteca.",
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedStore, selectedStatus, search, sort],
  );

  useEffect(() => {
    void loadGames();
  }, [loadGames]);

  // Run Steam library sync once on mount while showing cached games immediately.
  useEffect(() => {
    if (hasAutoSyncedRef.current) return;
    hasAutoSyncedRef.current = true;

    let cancelled = false;
    const autoSync = async () => {
      setSyncing(true);
      try {
        const response = await fetch("/api/steam/sync", { method: "POST" });
        const payload = (await response.json()) as {
          syncedCount?: number;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(payload.error || "Error al sincronizar con Steam.");
        }
        if (!cancelled) {
          setSyncMessage(
            `Steam actualizado · ${payload.syncedCount ?? 0} juegos`,
          );
          await loadGames({ silent: true });
        }
      } catch (err) {
        if (!cancelled) {
          setSyncMessage(
            err instanceof Error
              ? err.message
              : "Error al sincronizar con Steam.",
          );
        }
      } finally {
        if (!cancelled) {
          setSyncing(false);
        }
      }
    };

    void autoSync();
    return () => {
      cancelled = true;
    };
  }, [loadGames]);

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-[#1a1d24] via-[#13161c] to-[#0d0f14] lg:flex-row">
      {/* Subtle ambient glow at the top of the library */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-white/[0.04] via-transparent to-transparent"
        aria-hidden="true"
      />

      <StoreSidebar
        selectedStore={selectedStore}
        storeCounts={storeCounts}
        totalCount={totalCount}
        syncing={syncing}
        syncMessage={syncMessage}
        onSelectStore={setSelectedStore}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <LibraryToolbar
          search={search}
          selectedStatus={selectedStatus}
          sort={sort}
          resultsCount={games.length}
          onSearchChange={setSearch}
          onStatusChange={setSelectedStatus}
          onSortChange={setSort}
        />

        {error ? (
          <div className="mx-6 mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        ) : null}

        <GameGrid games={games} loading={loading} syncing={syncing} />
      </main>
    </div>
  );
}
