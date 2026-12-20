import { NextResponse } from "next/server";
import { z } from "zod";
import { extractGameThemePalette } from "@/lib/color-palette";
import { GAME_STATUSES, PC_STORES } from "@/lib/domain/game";
import {
  GameServiceError,
  getGameById,
  updateGame,
} from "@/lib/games-service";
import { prisma } from "@/lib/prisma";

const updateGameSchema = z.object({
  status: z.enum(GAME_STATUSES).optional(),
  store: z.enum(PC_STORES).optional(),
  hoursPlayed: z.number().finite().min(0).optional(),
  startedAt: z.string().datetime().nullable().optional(),
  finishedAt: z.string().datetime().nullable().optional(),
});

// GET /api/games/[id]
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const game = await getGameById(prisma, id);
    const themePalette = await extractGameThemePalette(
      game.coverUrl ?? game.bannerUrl,
    );
    return NextResponse.json({ ...game, themePalette });
  } catch (error) {
    if (error instanceof GameServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to fetch game:", error);
    return NextResponse.json(
      { error: "Failed to load game details" },
      { status: 500 },
    );
  }
}

// PATCH /api/games/[id]
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 },
    );
  }

  const parsed = updateGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const updated = await updateGame(prisma, id, {
      status: parsed.data.status,
      store: parsed.data.store,
      hoursPlayed: parsed.data.hoursPlayed,
      startedAt:
        parsed.data.startedAt === undefined
          ? undefined
          : parsed.data.startedAt === null
            ? null
            : new Date(parsed.data.startedAt),
      finishedAt:
        parsed.data.finishedAt === undefined
          ? undefined
          : parsed.data.finishedAt === null
            ? null
            : new Date(parsed.data.finishedAt),
    });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof GameServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to update game:", error);
    return NextResponse.json(
      { error: "Failed to update game" },
      { status: 500 },
    );
  }
}
