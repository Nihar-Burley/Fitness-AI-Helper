import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-[18px]" aria-busy="true" aria-label="Loading your workouts">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3.5 sm:flex-nowrap sm:items-end">
        <div className="flex-1">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-2 h-4 w-24" />
        </div>
        <Skeleton className="order-last h-12 w-full rounded-lg sm:order-none sm:w-[280px]" />
        <Skeleton className="size-11 rounded-lg sm:h-12 sm:w-32" />
        <Skeleton className="size-11 rounded-lg sm:h-12 sm:w-40" />
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[250px] rounded-[22px] lg:h-[280px]" />
        ))}
      </div>
    </div>
  );
}
