"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
      <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Recent</h2>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/exercises/${item.slug}`}
              className="block rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
