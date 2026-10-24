import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkoutBuilder } from "@/components/workout/builder/WorkoutBuilder";
import { getBuilderData } from "@/lib/workouts/builder";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const session = await auth();
  // Only the owner may see a workout's name, including in the tab title.
  const workout = session?.user
    ? await prisma.workout.findFirst({ where: { id, userId: session.user.id }, select: { name: true } })
    : null;
  return {
    title: workout?.name ?? "Workout",
    robots: { index: false, follow: false },
  };
}

export default async function WorkoutBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const workout = await getBuilderData(session!.user.id, id);
  if (!workout) notFound();

  return <WorkoutBuilder initial={workout} />;
}
