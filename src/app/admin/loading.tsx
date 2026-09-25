import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-5 h-8 w-24" />
      <Skeleton className="h-24 rounded-xl" />
    </div>
  );
}
