import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl pb-28 md:pb-10">
      <Skeleton className="mb-4 h-5 w-32" />

      <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-8">
        <div>
          <Skeleton className="h-8 w-64" />
          <div className="mt-2 flex gap-1.5">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>

          <Skeleton className="mt-5 h-52 rounded-2xl sm:h-64" />
          <Skeleton className="mt-6 h-14 rounded-2xl" />

          <div className="mt-6 flex gap-6 border-b border-border pb-3">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>

          <div className="mt-6">
            <Skeleton className="mb-3 h-5 w-24" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 hidden lg:block">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="mt-4 h-11 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
