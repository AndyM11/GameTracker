import { RefreshCw } from "lucide-react";
import type { LibraryGameSummary } from "@/lib/domain/store-meta";
import { GameCard } from "@/components/presentational/GameCard";

export interface GameGridProps {
  games: LibraryGameSummary[];
  loading: boolean;
  syncing: boolean;
}

// Pure presentational GOG Galaxy-style dense cover art matrix, loading skeletons, or empty state.
export function GameGrid({ games, loading, syncing }: GameGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-4 p-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-9">
        {Array.from({ length: 18 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] w-full animate-pulse rounded-md bg-white/[0.05] ring-1 ring-white/[0.06]"
          />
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
    <div className="grid grid-cols-3 gap-4 p-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-9">
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
