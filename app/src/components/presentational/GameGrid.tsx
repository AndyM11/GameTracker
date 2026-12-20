import { RefreshCw } from "lucide-react";
import type { LibraryGameSummary } from "@/lib/domain/store-meta";
import { GameCard } from "@/components/presentational/GameCard";

export interface GameGridProps {
  games: LibraryGameSummary[];
  loading: boolean;
  syncing: boolean;
  onSyncSteam: () => void;
}

// Pure presentational grid displaying game cards, loading skeletons, or an empty state.
export function GameGrid({
  games,
  loading,
  syncing,
  onSyncSteam,
}: GameGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.03]"
          >
            <div className="aspect-[2/3] w-full bg-white/[0.05]" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-3/4 rounded bg-white/[0.08]" />
              <div className="h-2.5 w-1/2 rounded bg-white/[0.05]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#12161e]/75 p-8 backdrop-blur-md">
          <h2 className="text-base font-semibold text-white">
            No hay juegos para mostrar
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Sincroniza tu biblioteca de Steam para importar tus juegos, horas
            totales y portadas oficiales automáticamente.
          </p>
          <button
            type="button"
            onClick={onSyncSteam}
            disabled={syncing}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#66C0F4]/35 bg-[#66C0F4]/15 px-4 py-2 text-xs font-medium text-[#b9e2fb] transition hover:bg-[#66C0F4]/25 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {syncing ? "Sincronizando..." : "Sincronizar Steam"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
