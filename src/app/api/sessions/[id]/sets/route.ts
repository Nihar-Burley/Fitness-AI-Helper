import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedSessionOrThrow, getOwnedSessionExerciseOrThrow } from "@/lib/workouts/sessionOwnership";
import { logSetSchema } from "@/lib/validation/sessions";
import { checkPersonalRecord } from "@/lib/progress/calculations";
import { getAllTimeBestSet } from "@/lib/progress/bestPerformance";
import { validateSetForType } from "@/lib/exercises/trackingType";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const session = await getOwnedSessionOrThrow(userId, id);

    if (session.status !== "IN_PROGRESS") {
      throw new ApiError(409, "Cannot log sets on a session that is not in progress");
    }

    const body = await request.json().catch(() => null);
    const parsed = logSetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { sessionExerciseId, clientId, ...data } = parsed.data;

    if (clientId) {
      const existing = await prisma.setLog.findUnique({ where: { clientId } });
      if (existing) {
        return NextResponse.json({ set: existing, isNewPr: false, personalRecordId: null }, { status: 200 });
      }
    }

    const sessionExercise = await getOwnedSessionExerciseOrThrow(userId, id, sessionExerciseId);
    const { trackingType } = sessionExercise.exercise;

    const measurement = {
      weight: data.weight,
      reps: data.reps,
      durationSeconds: data.durationSeconds ?? null,
      distanceMeters: data.distanceMeters ?? null,
    };
    const invalid = validateSetForType(measurement, trackingType);
    if (invalid) {
      return NextResponse.json({ error: invalid }, { status: 400 });
    }

    const previousBest = await getAllTimeBestSet(userId, sessionExercise.exerciseId, trackingType);
    const prCheck = checkPersonalRecord(measurement, previousBest, trackingType);

    const set = await prisma.setLog.create({
      data: {
        sessionExerciseId,
        setNumber: data.setNumber,
        ...measurement,
        rpe: data.rpe ?? undefined,
        notes: data.notes ?? undefined,
        completedAt: data.completedAt ? new Date(data.completedAt) : new Date(),
        clientId,
      },
    });

    let personalRecordId: string | null = null;
    if (prCheck.isNewPr) {
      const personalRecord = await prisma.personalRecord.create({
        data: {
          userId,
          exerciseId: sessionExercise.exerciseId,
          setLogId: set.id,
          weight: set.weight,
          reps: set.reps,
          durationSeconds: set.durationSeconds,
          distanceMeters: set.distanceMeters,
          estimated1RM: prCheck.estimated1RM,
          achievedAt: set.completedAt,
        },
      });
      personalRecordId = personalRecord.id;
    }

    return NextResponse.json({ set, isNewPr: prCheck.isNewPr, personalRecordId }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
