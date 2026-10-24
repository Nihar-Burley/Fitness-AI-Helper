import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import type { Equipment } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseExerciseFilters } from "@/lib/exercises/search";
import { getExercises } from "@/lib/exercises/queries";
import { getExerciseFacets } from "@/lib/exercises/facets";
import { ExerciseCard } from "@/components/exercise/ExerciseCard";
import { ExerciseCatalogControls } from "@/components/exercise/ExerciseCatalogControls";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import CatalogLoading from "./loading";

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
  const view = parsed.get("view") === "list" ? "list" : "grid";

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

  // "Load more" keeps ?page=N in the URL and shows everything up to that page, so reload and Back
  // return the same list.
  const [{ items, total, pageSize, page }, facets, libraryTotal] = await Promise.all([
    getExercises(filters, ownedEquipment, { throughPage: true }),
    getExerciseFacets(filters, ownedEquipment),
    prisma.exercise.count({ where: { status: "PUBLISHED" } }),
  ]);
  const hasMore = page * pageSize < total;
  const nextParams = new URLSearchParams(parsed);
  nextParams.set("page", String(page + 1));
  const firstNewIndex = (page - 1) * pageSize;

  return (
    <ExerciseCatalogControls resultCount={total} libraryTotal={libraryTotal} showEquipmentOwnedToggle={isAuthenticated} facets={facets}>
      {items.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No exercises match"
          description="Try removing a filter, or search a broader word like a muscle (“chest”) or equipment (“dumbbell”)."
          action={
            <Button asChild variant="secondary">
              <Link href="/exercises">Clear search and filters</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div
            className={
              view === "list"
                ? "grid gap-2.5 lg:grid-cols-2"
                : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5"
            }
          >
            {items.map((exercise, i) => (
              <div
                key={exercise.id}
                className="animate-in fade-in-0 zoom-in-95 fill-mode-backwards"
                // Only the newly loaded batch animates in.
                style={{ animationDelay: `${Math.max(0, Math.min(i - firstNewIndex, 12)) * 30}ms`, animationDuration: "260ms" }}
              >
                <ExerciseCard exercise={exercise} view={view} />
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center gap-3">
            <p className="text-sm tabular-nums text-muted-foreground">
              Showing {items.length} of {total}
            </p>
            {hasMore && (
              <Button asChild variant="secondary" className="w-full sm:w-auto sm:min-w-60">
                <Link href={`/exercises?${nextParams.toString()}`} scroll={false}>
                  Load {Math.min(pageSize, total - items.length)} more
                </Link>
              </Button>
            )}
          </div>
        </>
      )}
    </ExerciseCatalogControls>
  );
}

export const metadata: Metadata = {
  title: "Exercise Library",
  description: "Browse the full exercise catalog by muscle group, equipment, and difficulty.",
};

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;

  return (
    <Suspense fallback={<CatalogLoading />}>
      <CatalogResults searchParams={resolvedParams} />
    </Suspense>
  );
}
