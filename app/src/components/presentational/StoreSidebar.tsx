import { Gamepad2, Monitor, RefreshCw } from "lucide-react";
import { PC_STORES } from "@/lib/domain/game";
import { getStoreMeta } from "@/lib/domain/store-meta";
import { cn } from "@/lib/cn";

export interface StoreSidebarProps {
  selectedStore: string;
  storeCounts: Record<string, number>;
  totalCount: number;
  syncing: boolean;
  syncMessage: string | null;
  onSelectStore: (store: string) => void;
  onSyncSteam: () => void;
}

// Pure presentational sidebar displaying PC store filters and Steam sync controls.
export function StoreSidebar({
  selectedStore,
  storeCounts,
  totalCount,
  syncing,
  syncMessage,
  onSelectStore,
  onSyncSteam,
}: StoreSidebarProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-white/[0.06] bg-[#10141c]/75 p-4 backdrop-blur-xl lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-2.5 px-2 pb-5 pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-[#66C0F4]">
          <Gamepad2 className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-white">
            Game Tracker
          </p>
          <p className="flex items-center gap-1 text-[11px] text-zinc-400">
            <Monitor className="h-3 w-3" aria-hidden="true" />
            PC Library
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1" aria-label="Filtrar por tienda">
        <button
          type="button"
          onClick={() => onSelectStore("ALL")}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition",
            selectedStore === "ALL"
              ? "border-white/15 bg-white/10 text-white shadow-sm"
              : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
          )}
        >
          <span>Todas (PC)</span>
          <span className="font-mono text-[11px] text-zinc-400">
            {totalCount}
          </span>
        </button>

        <div className="px-2 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          Tiendas
        </div>

        {PC_STORES.map((storeId) => {
          const meta = getStoreMeta(storeId);
          const count = storeCounts[storeId] ?? 0;
          const active = selectedStore === storeId;

          return (
            <button
              key={storeId}
              type="button"
              onClick={() => onSelectStore(storeId)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition",
                active
                  ? "border-white/15 bg-white/10 text-white shadow-sm"
                  : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: meta.accentHex }}
                  aria-hidden="true"
                />
                {meta.label}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-6 border-t border-white/[0.06] pt-4">
        <button
          type="button"
          onClick={onSyncSteam}
          disabled={syncing}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#66C0F4]/35 bg-[#66C0F4]/15 px-3 py-2.5 text-xs font-medium text-[#b9e2fb] transition hover:bg-[#66C0F4]/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", syncing && "animate-spin")}
            aria-hidden="true"
          />
          {syncing ? "Sincronizando..." : "Sincronizar Steam"}
        </button>
        {syncMessage ? (
          <p className="mt-2 text-center text-[11px] text-zinc-400">
            {syncMessage}
          </p>
        ) : null}
      </div>
    </aside>
  );
}
