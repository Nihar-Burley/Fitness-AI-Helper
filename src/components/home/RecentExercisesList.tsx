"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, History } from "lucide-react";
import { readRecentlyViewed, type RecentExerciseEntry } from "@/lib/exercises/recentlyViewed";

export function RecentExercisesList() {
  const [items, setItems] = useState<RecentExerciseEntry[] | null>(null);

  useEffect(() => {
    setItems(readRecentlyViewed());
  }, []);

  if (items === null) return null;
  if (items.length === 0) return null;

  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-center gap-1.5 text-lg font-semibold text-foreground">
        <History className="size-4.5 text-muted-foreground" aria-hidden />
        Recent
      </h2>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/exercises/${item.slug}`}
              className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-foreground/90 transition-colors hover:border-primary/30 hover:bg-accent/40"
            >
              {item.name}
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
