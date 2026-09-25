import Link from "next/link";
import type { Metadata } from "next";
import { Dumbbell, ChevronRight, Users, ClipboardList, ImageOff, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ALL_MUSCLE_GROUPS } from "@/lib/exercises/taxonomy";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

async function getAdminStats() {
  const [statusCounts, userCount, completedSessionCount, missingMediaCount, coveredMuscles] =
    await Promise.all([
      prisma.exercise.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.user.count(),
      prisma.workoutSession.count({ where: { status: "COMPLETED" } }),
      prisma.exercise.count({ where: { media: { none: {} } } }),
      prisma.exercise.findMany({
        where: { status: "PUBLISHED" },
        select: { primaryMuscle: true },
        distinct: ["primaryMuscle"],
      }),
    ]);

  const byStatus = { PUBLISHED: 0, DRAFT: 0, ARCHIVED: 0 } as Record<string, number>;
  for (const row of statusCounts) byStatus[row.status] = row._count._all;

  return {
    published: byStatus.PUBLISHED,
    draft: byStatus.DRAFT,
    archived: byStatus.ARCHIVED,
    total: byStatus.PUBLISHED + byStatus.DRAFT + byStatus.ARCHIVED,
    userCount,
    completedSessionCount,
    missingMediaCount,
    muscleCoverage: coveredMuscles.length,
    muscleTotal: ALL_MUSCLE_GROUPS.length,
  };
}

export default async function AdminHomePage() {
  const stats = await getAdminStats();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Admin</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="items-center gap-1 py-4 text-center">
          <Users className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{stats.userCount}</p>
          <p className="text-xs text-muted-foreground">users</p>
        </Card>
        <Card className="items-center gap-1 py-4 text-center">
          <ClipboardList className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{stats.completedSessionCount}</p>
          <p className="text-xs text-muted-foreground">workouts completed</p>
        </Card>
        <Card className="items-center gap-1 py-4 text-center">
          <CheckCircle2 className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">
            {stats.muscleCoverage}/{stats.muscleTotal}
          </p>
          <p className="text-xs text-muted-foreground">muscle groups covered</p>
        </Card>
        <Card className="items-center gap-1 py-4 text-center">
          <ImageOff className="size-4.5 text-highlight" aria-hidden />
          <p className="text-xl font-bold text-foreground">{stats.missingMediaCount}</p>
          <p className="text-xs text-muted-foreground">exercises missing media</p>
        </Card>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <Card className="flex-row items-center gap-4 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Dumbbell className="size-5" aria-hidden />
          </span>
          <CardContent className="flex-1 p-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-foreground">Exercise Content</p>
              <Badge variant="success">{stats.published} published</Badge>
              {stats.draft > 0 && <Badge variant="outline">{stats.draft} draft</Badge>}
              {stats.archived > 0 && <Badge variant="secondary">{stats.archived} archived</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">
              Create, edit, publish, and archive exercises without a deployment.
            </p>
            <Button asChild size="sm" className="mt-3">
              <Link href="/admin/exercises">
                Manage exercises
                <ChevronRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
