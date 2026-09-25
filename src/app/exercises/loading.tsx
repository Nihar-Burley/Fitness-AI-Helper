import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-1 h-8 w-40" />
      <Skeleton className="mb-5 h-4 w-72" />

      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
        <div className="hidden lg:block">
          <Skeleton className="h-96 rounded-xl" />
        </div>

        <div>
          <Skeleton className="mb-4 h-10 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
