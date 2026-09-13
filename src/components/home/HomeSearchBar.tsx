import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export function HomeSearchBar() {
  return (
    <form action="/exercises" method="GET" className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        name="q"
        placeholder="Search exercises... (e.g. chest, dumbbell shoulder)"
        aria-label="Search exercises"
        className="h-12 rounded-xl pl-10 text-sm shadow-sm"
      />
    </form>
  );
}
