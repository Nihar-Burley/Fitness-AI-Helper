import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";

export async function GET() {
  try {
    const userId = await requireUserId();

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        availableEquipment: true,
        unitPreference: true,
        gymModeDefault: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    const workouts = await prisma.workout.findMany({
      where: { userId },
      include: { exercises: { include: { exercise: { select: { name: true, slug: true } } } } },
      orderBy: { createdAt: "asc" },
    });

    const sessions = await prisma.workoutSession.findMany({
      where: { userId },
      include: {
        exercises: {
          include: {
            exercise: { select: { name: true, slug: true } },
            setLogs: true,
          },
        },
      },
      orderBy: { startedAt: "asc" },
    });

    const personalRecords = await prisma.personalRecord.findMany({
      where: { userId },
      include: { exercise: { select: { name: true, slug: true } } },
      orderBy: { achievedAt: "asc" },
    });

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      profile: user,
      workouts,
      workoutSessions: sessions,
      personalRecords,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="fitness-gym-companion-export-${userId}.json"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
