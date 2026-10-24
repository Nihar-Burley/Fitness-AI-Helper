import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { getActiveSession } from "@/lib/workouts/unfinishedSessions";

/** Data for the "Start a workout" sheet opened from the phone dock: an unfinished session to
 * resume, and the user's workouts with today's scheduled ones first. */
export async function GET() {
  try {
    const userId = await requireUserId();
    const today = new Date().getDay();

    const [activeSession, workouts] = await Promise.all([
      getActiveSession(userId),
      prisma.workout.findMany({
        where: { userId, archivedAt: null },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          scheduledWeekdays: true,
          exercises: { select: { targetSets: true, restSeconds: true } },
        },
      }),
    ]);

    const items = workouts
      .map((w) => ({
        id: w.id,
        name: w.name,
        exerciseCount: w.exercises.length,
        minutes: w.exercises.length ? estimateWorkoutMinutes(w.exercises) : 0,
        scheduledToday: w.scheduledWeekdays.includes(today),
      }))
      .sort((a, b) => Number(b.scheduledToday) - Number(a.scheduledToday));

    return NextResponse.json({
      activeSession: activeSession
        ? { id: activeSession.id, workoutName: activeSession.workoutName, setCount: activeSession.setCount }
        : null,
      workouts: items,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
