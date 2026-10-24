import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading exercises">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-[52px] w-full rounded-[18px] lg:max-w-[560px]" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-12 w-full rounded-[14px] sm:w-80" />
        <Skeleton className="hidden h-10 w-28 rounded-full lg:block" />
        <Skeleton className="hidden h-10 w-32 rounded-full lg:block" />
        <Skeleton className="hidden h-10 w-24 rounded-full lg:block" />
      </div>
      <div className="flex gap-2 overflow-hidden lg:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-5 w-28" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-[20px] border bg-card">
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
