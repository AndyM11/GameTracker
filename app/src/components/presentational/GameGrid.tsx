import { RefreshCw } from "lucide-react";
import type { LibraryGameSummary } from "@/lib/domain/store-meta";
import { GameCard } from "@/components/presentational/GameCard";

export interface GameGridProps {
  games: LibraryGameSummary[];
  loading: boolean;
  syncing: boolean;
}

// Pure presentational grid displaying game cards, loading skeletons, or an empty state.
export function GameGrid({ games, loading, syncing }: GameGridProps) {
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
            {syncing
              ? "Sincronizando tu biblioteca de Steam..."
              : "No hay juegos para mostrar"}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            {syncing
              ? "Estamos importando tus juegos, horas totales y portadas oficiales automáticamente."
              : "No se encontraron juegos con los filtros actuales."}
          </p>
          {syncing ? (
            <div className="mt-4 flex justify-center">
              <RefreshCw
                className="h-5 w-5 animate-spin text-[#66C0F4]"
                aria-hidden="true"
              />
            </div>
          ) : null}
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
