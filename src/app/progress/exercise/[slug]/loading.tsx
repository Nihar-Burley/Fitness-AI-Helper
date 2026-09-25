import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-20" />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>

      <div className="mt-6">
        <Skeleton className="mb-3 h-6 w-36" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}
