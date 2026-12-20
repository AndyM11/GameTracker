import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  SteamSyncError,
  syncSteamGameDetails,
  syncSteamLibrary,
} from "@/lib/steam-sync";

const syncRequestSchema = z
  .object({
    gameId: z.string().min(1).optional(),
  })
  .optional();

// POST /api/steam/sync
// Syncs the full Steam library or, when gameId is provided, one game's achievements and media.
export async function POST(request: Request) {
  const apiKey = process.env.STEAM_API_KEY;
  const steamId = process.env.STEAM_USER_ID;

  if (!apiKey || !steamId) {
    return NextResponse.json(
      { error: "Steam API credentials are not configured on the server" },
      { status: 500 },
    );
  }

  let rawBody: unknown = undefined;
  const text = await request.text();
  if (text.trim().length > 0) {
    try {
      rawBody = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 },
      );
    }
  }

  const parsed = syncRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const credentials = { apiKey, steamId };
    if (parsed.data?.gameId) {
      const result = await syncSteamGameDetails(
        prisma,
        parsed.data.gameId,
        credentials,
      );
      return NextResponse.json(result);
    }

    const result = await syncSteamLibrary(prisma, credentials);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof SteamSyncError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Steam sync failed:", error);
    return NextResponse.json(
      { error: "Failed to sync with Steam Web API" },
      { status: 502 },
    );
  }
}
