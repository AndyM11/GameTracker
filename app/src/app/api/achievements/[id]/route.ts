import { NextResponse } from "next/server";
import { z } from "zod";
import { GameServiceError, toggleAchievement } from "@/lib/games-service";
import { prisma } from "@/lib/prisma";

const toggleSchema = z.object({
  unlocked: z.boolean(),
});

// PATCH /api/achievements/[id]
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

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const result = await toggleAchievement(prisma, id, parsed.data.unlocked);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GameServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to toggle achievement:", error);
    return NextResponse.json(
      { error: "Failed to update achievement" },
      { status: 500 },
    );
  }
}
