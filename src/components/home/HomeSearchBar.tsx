import { Search } from "lucide-react";

export function HomeSearchBar() {
  return (
    <form action="/exercises" method="GET" className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        name="q"
        placeholder="Search exercises... (e.g. chest, dumbbell shoulder)"
        aria-label="Search exercises"
        className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
      />
    </form>
  );
}
