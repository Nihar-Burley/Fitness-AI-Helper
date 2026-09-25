import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchBar } from "@/components/ui/search-bar";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Manage Exercises",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 100;

export default async function AdminExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; review?: string }>;
}) {
  const { q, review } = await searchParams;
  const reviewOnly = review === "1";

  const where: Prisma.ExerciseWhereInput = {
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    // Imported exercises whose coaching text was AI-drafted and hasn't been saved by an admin yet.
    ...(reviewOnly ? { contentOrigin: "AI_DRAFTED" } : {}),
  };

  const [exercises, total, needsReview] = await Promise.all([
    prisma.exercise.findMany({
      where,
      orderBy: reviewOnly ? { name: "asc" } : { updatedAt: "desc" },
      take: PAGE_SIZE,
      select: { id: true, name: true, slug: true, status: true, primaryMuscle: true, contentOrigin: true },
    }),
    prisma.exercise.count({ where }),
    prisma.exercise.count({ where: { contentOrigin: "AI_DRAFTED" } }),
  ]);

  const filterHref = (nextReview: boolean) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (nextReview) params.set("review", "1");
    const query = params.toString();
    return query ? `/admin/exercises?${query}` : "/admin/exercises";
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Exercises</h1>
        <Button asChild size="sm">
          <Link href="/admin/exercises/new">
            <Plus /> New
          </Link>
        </Button>
      </div>

      <form method="GET" className="mb-3">
        {reviewOnly && <input type="hidden" name="review" value="1" />}
        <SearchBar
          name="q"
          defaultValue={q}
          placeholder="Search exercises..."
          aria-label="Search exercises"
          containerClassName="max-w-sm"
        />
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter exercises">
        <Link
          href={filterHref(false)}
          aria-current={!reviewOnly ? "page" : undefined}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            !reviewOnly ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
          )}
        >
          All
        </Link>
        <Link
          href={filterHref(true)}
          aria-current={reviewOnly ? "page" : undefined}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            reviewOnly ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
          )}
        >
          Needs review ({needsReview})
        </Link>
        <span className="ml-auto text-xs text-muted-foreground">
          {total > PAGE_SIZE ? `Showing ${PAGE_SIZE} of ${total} - search to narrow down` : `${total} exercises`}
        </span>
      </div>

      {reviewOnly && needsReview > 0 && (
        <p className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
          These exercises were imported with AI-drafted coaching text (breathing, mistakes, safety notes, and
          &quot;Why this exercise?&quot;). Open one, check the text, and save it to mark it reviewed.
        </p>
      )}

      {exercises.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {reviewOnly ? "Nothing left to review." : "No exercises match your search."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {exercises.map((ex) => (
            <li key={ex.id}>
              <Link
                href={`/admin/exercises/${ex.id}/edit`}
                className="card-interactive flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{ex.name}</p>
                  <p className="text-xs text-muted-foreground">{MUSCLE_LABELS[ex.primaryMuscle]}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {ex.contentOrigin === "AI_DRAFTED" && <Badge variant="warning">AI draft</Badge>}
                  <Badge variant={ex.status === "PUBLISHED" ? "success" : ex.status === "ARCHIVED" ? "secondary" : "outline"}>
                    {ex.status}
                  </Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
