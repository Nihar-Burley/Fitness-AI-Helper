import { prisma } from "@/lib/prisma";

/** Matches Prisma's `scheduledWeekdays` encoding: 0=Sunday..6=Saturday (JS Date#getDay()). */
export function isScheduledOn(scheduledWeekdays: number[], date: Date): boolean {
  return scheduledWeekdays.includes(date.getDay());
}

/** The user's workout(s) recurring on the given date's weekday, most recently updated first. */
export async function getWorkoutsScheduledFor(userId: string, date: Date) {
  return prisma.workout.findMany({
    where: { userId, archivedAt: null, scheduledWeekdays: { has: date.getDay() } },
    orderBy: { updatedAt: "desc" },
    include: { exercises: { select: { targetSets: true, restSeconds: true } } },
  });
}
