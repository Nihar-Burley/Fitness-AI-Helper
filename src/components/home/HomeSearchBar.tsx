import { SearchBar } from "@/components/ui/search-bar";

export function HomeSearchBar() {
  return (
    <form action="/exercises" method="GET">
      <SearchBar
        size="lg"
        name="q"
        placeholder="Search exercises... (e.g. chest, dumbbell shoulder)"
        aria-label="Search exercises"
        className="shadow-sm"
      />
    </form>
  );
}
