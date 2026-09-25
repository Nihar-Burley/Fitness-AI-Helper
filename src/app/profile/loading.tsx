import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-md">
      <Skeleton className="mb-5 h-8 w-28" />
      <Skeleton className="mb-6 h-20 rounded-xl" />
      <Skeleton className="mb-2 h-6 w-32" />
      <Skeleton className="mb-6 h-24 rounded-xl" />
      <Skeleton className="mb-2 h-6 w-28" />
      <Skeleton className="h-24 rounded-xl" />
    </div>
  );
}
