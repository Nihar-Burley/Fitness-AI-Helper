import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseExerciseFilters } from "@/lib/exercises/search";
import { getExercises } from "@/lib/exercises/queries";
import { paginationItems } from "@/lib/utils/pagination";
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

  const { items, total, pageSize, page } = await getExercises(filters, ownedEquipment);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <ExerciseCatalogControls resultCount={total} showEquipmentOwnedToggle={isAuthenticated}>
      {items.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No exercises match your filters"
          description="Try removing a filter or searching a broader term like a muscle group or piece of equipment."
        />
      ) : (
        <>
          <div
            className={
              view === "list"
                ? "flex flex-col gap-2.5"
                : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:[grid-template-columns:repeat(var(--exercise-cols,3),minmax(0,1fr))]"
            }
          >
            {items.map((exercise, i) => (
              <div
                key={exercise.id}
                className="animate-in fade-in-0 zoom-in-95 fill-mode-backwards"
                style={{ animationDelay: `${Math.min(i, 12) * 30}ms`, animationDuration: "260ms" }}
              >
                <ExerciseCard exercise={exercise} view={view} />
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {paginationItems(page, totalPages).map((p) => {
                if (typeof p !== "number") {
                  return (
                    <span key={p} className="w-6 text-center text-muted-foreground" aria-hidden>
                      &hellip;
                    </span>
                  );
                }
                const sp = new URLSearchParams(parsed);
                sp.set("page", String(p));
                return (
                  <Button key={p} asChild variant={p === page ? "default" : "outline"} size="icon-sm">
                    <Link
                      href={`/exercises?${sp.toString()}`}
                      aria-label={`Page ${p}`}
                      aria-current={p === page ? "page" : undefined}
                    >
                      {p}
                    </Link>
                  </Button>
                );
              })}
            </nav>
          )}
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
    <div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <CatalogResults searchParams={resolvedParams} />
      </Suspense>
    </div>
  );
}
