import { prisma } from "@/lib/prisma";

/**
 * Sessions people walk away from without tapping "Finish". Progress, history, and "last time"
 * numbers only read COMPLETED sessions, so an unfinished session's sets would otherwise never show
 * up anywhere. After STALE_SESSION_MS of inactivity a session is closed out for the user: with at
 * least one logged set it becomes COMPLETED (ending at its last set), with none it's ABANDONED.
 *
 * The window is deliberately generous - offline sets for a session are rejected once it's no
 * longer IN_PROGRESS, so it has to comfortably outlast a real gym session spent offline.
 */
export const STALE_SESSION_MS = 6 * 60 * 60 * 1000;

/** Pure: how an idle session should be closed, or null if it's still active. */
export function staleSessionOutcome(
  session: { startedAt: Date; lastSetAt: Date | null },
  now: Date,
  staleAfterMs = STALE_SESSION_MS
): { status: "COMPLETED"; completedAt: Date; durationSeconds: number } | { status: "ABANDONED"; completedAt: Date } | null {
  const lastActivity = session.lastSetAt ?? session.startedAt;
  if (now.getTime() - lastActivity.getTime() < staleAfterMs) return null;
  if (!session.lastSetAt) return { status: "ABANDONED", completedAt: session.startedAt };
  return {
    status: "COMPLETED",
    completedAt: session.lastSetAt,
    durationSeconds: Math.max(0, Math.round((session.lastSetAt.getTime() - session.startedAt.getTime()) / 1000)),
  };
}

/** Closes out this user's idle IN_PROGRESS sessions. Returns how many were changed. */
export async function finalizeStaleSessions(userId: string, now = new Date()): Promise<number> {
  const open = await prisma.workoutSession.findMany({
    where: { userId, status: "IN_PROGRESS", startedAt: { lt: new Date(now.getTime() - STALE_SESSION_MS) } },
    select: {
      id: true,
      startedAt: true,
      exercises: { select: { setLogs: { select: { completedAt: true }, orderBy: { completedAt: "desc" }, take: 1 } } },
    },
  });

  let changed = 0;
  for (const session of open) {
    const lastSetAt = session.exercises
      .flatMap((e) => e.setLogs.map((s) => s.completedAt))
      .reduce<Date | null>((latest, at) => (!latest || at > latest ? at : latest), null);
    const outcome = staleSessionOutcome({ startedAt: session.startedAt, lastSetAt }, now);
    if (!outcome) continue;
    // Guarded on status so a "Finish" tap racing this doesn't get overwritten.
    const { count } = await prisma.workoutSession.updateMany({
      where: { id: session.id, status: "IN_PROGRESS" },
      data: outcome,
    });
    changed += count;
  }
  return changed;
}

export interface ActiveSessionSummary {
  id: string;
  workoutName: string;
  startedAt: Date;
  setCount: number;
}

/** The user's most recent still-open session, for "you have an unfinished workout" prompts. */
export async function getActiveSession(userId: string): Promise<ActiveSessionSummary | null> {
  const session = await prisma.workoutSession.findFirst({
    where: { userId, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      workoutName: true,
      startedAt: true,
      exercises: { select: { _count: { select: { setLogs: true } } } },
    },
  });
  if (!session) return null;
  return {
    id: session.id,
    workoutName: session.workoutName,
    startedAt: session.startedAt,
    setCount: session.exercises.reduce((sum, e) => sum + e._count.setLogs, 0),
  };
}
