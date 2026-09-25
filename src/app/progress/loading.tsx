import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-5 h-8 w-36" />

      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>

      <div className="mt-6">
        <Skeleton className="mb-3 h-6 w-32" />
        <Skeleton className="h-56 rounded-xl" />
      </div>

      <div className="mt-6">
        <Skeleton className="mb-3 h-6 w-28" />
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
