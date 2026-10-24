import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-[1220px] flex-col gap-3.5 lg:grid lg:grid-cols-[500px_minmax(0,1fr)] lg:gap-x-9"
      aria-busy="true"
      aria-label="Loading exercise"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5 lg:hidden">
          <Skeleton className="size-11 rounded-[14px]" />
          <Skeleton className="h-6 flex-1" />
          <Skeleton className="size-11 rounded-[14px]" />
        </div>
        <Skeleton className="h-[230px] rounded-[22px] lg:h-[380px] lg:rounded-[26px]" />
        <Skeleton className="h-[150px] rounded-[22px]" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="hidden gap-1.5 lg:flex">
          <Skeleton className="h-7 w-16 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
        <Skeleton className="hidden h-10 w-2/3 lg:block" />
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-[74px] rounded-[18px]" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-8 shrink-0 rounded-[11px]" />
            <Skeleton className="h-5 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
