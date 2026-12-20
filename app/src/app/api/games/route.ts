import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { listGames, type GameSortOption } from "@/lib/games-service";

const VALID_SORTS = new Set<GameSortOption>([
  "recent",
  "hours",
  "achievements",
  "title",
]);

// GET /api/games?store=STEAM&status=PLAYING&search=hades&sort=hours
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const store = searchParams.get("store") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const rawSort = searchParams.get("sort") as GameSortOption | null;
    const sort = rawSort && VALID_SORTS.has(rawSort) ? rawSort : "recent";

    const result = await listGames(prisma, { store, status, search, sort });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to list games:", error);
    return NextResponse.json(
      { error: "Failed to load game library" },
      { status: 500 },
    );
  }
}
