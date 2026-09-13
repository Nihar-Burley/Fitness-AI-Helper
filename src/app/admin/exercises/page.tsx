import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";

export default async function AdminExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const exercises = await prisma.exercise.findMany({
    where: q ? { name: { contains: q, mode: "insensitive" } } : undefined,
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: { id: true, name: true, slug: true, status: true, primaryMuscle: true },
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Exercises</h1>
        <Button asChild size="sm">
          <Link href="/admin/exercises/new">
            <Plus /> New
          </Link>
        </Button>
      </div>

      <form method="GET" className="mb-4">
        <Input type="search" name="q" defaultValue={q} placeholder="Search exercises..." className="max-w-sm" />
      </form>

      <ul className="flex flex-col gap-2">
        {exercises.map((ex) => (
          <li key={ex.id}>
            <Link
              href={`/admin/exercises/${ex.id}/edit`}
              className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-accent/40"
            >
              <div>
                <p className="font-medium text-foreground">{ex.name}</p>
                <p className="text-xs text-muted-foreground">{MUSCLE_LABELS[ex.primaryMuscle]}</p>
              </div>
              <Badge variant={ex.status === "PUBLISHED" ? "success" : ex.status === "ARCHIVED" ? "secondary" : "outline"}>
                {ex.status}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
