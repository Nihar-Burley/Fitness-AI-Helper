import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-3" aria-busy="true" aria-label="Loading workout">
      <Skeleton className="h-[38px] w-28" />
      <div className="grid gap-3 lg:grid-cols-[330px_minmax(0,1fr)_360px] lg:gap-[22px]">
        <Skeleton className="h-[172px] rounded-2xl" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="ml-10 h-[72px] rounded-[18px]" />
          ))}
        </div>
        <Skeleton className="hidden h-[480px] rounded-[22px] lg:block" />
      </div>
    </div>
  );
}
