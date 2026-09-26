import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { getOwnedSessionExerciseOrThrow } from "@/lib/workouts/sessionOwnership";
import { TARGET_AMOUNT_MAX } from "@/lib/validation/workouts";

const patchSchema = z.object({
  targetSets: z.number().int().min(1).max(20).optional(),
  targetRepMin: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetRepMax: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetWeight: z.number().min(0).max(2000).nullable().optional(),
  restSeconds: z.number().int().min(0).max(900).optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

/**
 * Adjusts the CURRENT session's exercise prescription only (e.g. bumping rest time
 * mid-workout). This intentionally does not touch the WorkoutExercise template or
 * any other historical session - see Rule 4 in PRD Data Integrity Rules.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; seId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, seId } = await params;
    await getOwnedSessionExerciseOrThrow(userId, id, seId);

    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const sessionExercise = await prisma.sessionExercise.update({
      where: { id: seId },
      data: parsed.data,
    });

    return NextResponse.json({ sessionExercise });
  } catch (error) {
    return handleApiError(error);
  }
}
