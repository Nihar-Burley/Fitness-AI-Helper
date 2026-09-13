import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Exercises</h1>
        <LinkButton href="/admin/exercises/new" size="sm">
          <Plus className="size-4" aria-hidden />
          New
        </LinkButton>
      </div>

      <form method="GET" className="mb-4">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search exercises..."
          className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </form>

      <ul className="flex flex-col gap-2">
        {exercises.map((ex) => (
          <li key={ex.id}>
            <Link
              href={`/admin/exercises/${ex.id}/edit`}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
            >
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{ex.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{MUSCLE_LABELS[ex.primaryMuscle]}</p>
              </div>
              <Badge
                className={
                  ex.status === "PUBLISHED"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : ex.status === "ARCHIVED"
                      ? "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      : ""
                }
              >
                {ex.status}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
