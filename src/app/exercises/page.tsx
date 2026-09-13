import { Suspense } from "react";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseExerciseFilters } from "@/lib/exercises/search";
import { getExercises } from "@/lib/exercises/queries";
import { ExerciseCard } from "@/components/exercise/ExerciseCard";
import { ExerciseCatalogControls } from "@/components/exercise/ExerciseCatalogControls";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import type { Equipment } from "@prisma/client";

function toSearchParams(sp: Record<string, string | string[] | undefined>): URLSearchParams {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => out.append(key, v));
    else out.set(key, value);
  }
  return out;
}

async function CatalogResults({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const parsed = toSearchParams(searchParams);
  const filters = parseExerciseFilters(parsed);

  let ownedEquipment: Equipment[] | undefined;
  let isAuthenticated = false;
  const session = await auth();
  if (session?.user?.id) {
    isAuthenticated = true;
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { availableEquipment: true },
    });
    ownedEquipment = user?.availableEquipment;
  }

  const { items, total, pageSize, page } = await getExercises(filters, ownedEquipment);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <ExerciseCatalogControls resultCount={total} showEquipmentOwnedToggle={isAuthenticated} />

      {items.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No exercises match your filters"
          description="Try removing a filter or searching a broader term like a muscle group or piece of equipment."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((exercise, i) => (
              <div
                key={exercise.id}
                className="animate-in fade-in-0 zoom-in-95 fill-mode-backwards"
                style={{ animationDelay: `${Math.min(i, 12) * 30}ms`, animationDuration: "260ms" }}
              >
                <ExerciseCard exercise={exercise} />
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                const sp = new URLSearchParams(parsed);
                sp.set("page", String(p));
                return (
                  <Button key={p} asChild variant={p === page ? "default" : "outline"} size="icon-sm">
                    <Link href={`/exercises?${sp.toString()}`}>{p}</Link>
                  </Button>
                );
              })}
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Exercises</h1>
      <p className="mb-5 text-sm text-muted-foreground">
        Search by name, muscle, or equipment - no need to know exact exercise names.
      </p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <CatalogResults searchParams={resolvedParams} />
      </Suspense>
    </div>
  );
}
