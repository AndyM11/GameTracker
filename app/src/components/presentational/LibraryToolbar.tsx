import { Search } from "lucide-react";
import { GAME_STATUSES } from "@/lib/domain/game";
import { getStatusMeta } from "@/lib/domain/store-meta";
import type { GameSortOption } from "@/lib/games-service";
import { cn } from "@/lib/cn";

export interface LibraryToolbarProps {
  search: string;
  selectedStatus: string;
  sort: GameSortOption;
  resultsCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: string) => void;
  onSortChange: (sort: GameSortOption) => void;
}

// Pure presentational toolbar with search, status pills, and sort selector.
export function LibraryToolbar({
  search,
  selectedStatus,
  sort,
  resultsCount,
  onSearchChange,
  onStatusChange,
  onSortChange,
}: LibraryToolbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#0b0d12]/75 px-6 py-4 backdrop-blur-xl">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar juego..."
            aria-label="Buscar juego"
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-500 outline-none transition focus:border-[#66C0F4]/50 focus:bg-white/[0.06]"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-zinc-500">
            {resultsCount} {resultsCount === 1 ? "juego" : "juegos"}
          </span>
          <select
            value={sort}
            onChange={(event) =>
              onSortChange(event.target.value as GameSortOption)
            }
            aria-label="Ordenar juegos"
            className="rounded-lg border border-white/[0.08] bg-[#141821] px-3 py-2 text-xs text-zinc-200 outline-none transition focus:border-[#66C0F4]/50"
          >
            <option value="recent">Recientes</option>
            <option value="hours">Más horas</option>
            <option value="achievements">Más logros</option>
            <option value="title">A–Z</option>
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por estado">
        <button
          type="button"
          onClick={() => onStatusChange("ALL")}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
            selectedStatus === "ALL"
              ? "border-white/20 bg-white/12 text-white"
              : "border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200",
          )}
        >
          Todos
        </button>

        {GAME_STATUSES.map((statusId) => {
          const meta = getStatusMeta(statusId);
          const active = selectedStatus === statusId;
          return (
            <button
              key={statusId}
              type="button"
              onClick={() => onStatusChange(statusId)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                active
                  ? meta.pillClass
                  : "border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200",
              )}
            >
              {meta.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
