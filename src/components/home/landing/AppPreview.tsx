import Image from "next/image";
import { Play } from "lucide-react";
import type { LandingPreview } from "@/lib/home/landing";
import type { MuscleShortcut } from "@/lib/home/dashboard";

/**
 * A still picture of the signed-in Home screen, drawn with the same tokens as the real one. The
 * workout is the first day of a real preset plan; the tiles use live exercise counts. It's
 * decorative (hidden from screen readers) and labelled "Example" for sighted users.
 */
export function AppPreview({ preview, muscles }: { preview: LandingPreview; muscles: MuscleShortcut[] }) {
  return (
    <figure className="hidden flex-col items-center gap-3 lg:flex">
      <div
        aria-hidden
        className="relative grid w-[300px] content-start gap-3 rounded-[40px] border-8 border-inverse bg-background px-3.5 py-[18px] shadow-pop"
      >
        <div className="flex items-center gap-2">
          <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-primary-soft text-[11px] font-extrabold text-primary">
            You
          </span>
          <span className="font-heading text-[15px] font-semibold">Hi there</span>
        </div>

        <div className="relative isolate overflow-hidden rounded-[22px] bg-primary p-4 text-primary-foreground">
          <span className="absolute -right-12 -top-12 -z-10 size-40 rounded-full border-[26px] border-current opacity-[0.08]" />
          <p className="text-[11.5px] font-semibold opacity-85">Today</p>
          <p className="font-heading text-2xl font-bold">{preview.workoutName}</p>
          <div className="mt-2.5 flex gap-4">
            {[
              [preview.exerciseCount, "exercises"],
              [preview.setCount, "sets"],
              [preview.minutes, "minutes"],
            ].map(([value, label]) => (
              <div key={label}>
                <p className="font-heading text-[22px] font-bold leading-none tabular-nums">{value}</p>
                <p className="mt-0.5 text-[11.5px] opacity-80">{label}</p>
              </div>
            ))}
          </div>
          <span className="mt-3 flex h-[42px] items-center justify-center gap-2 rounded-[14px] bg-primary-foreground text-[15px] font-extrabold text-primary">
            <Play className="size-4 fill-current" />
            Start workout
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {muscles.map((m) => (
            <div key={m.label} className="flex h-[84px] flex-col justify-between rounded-[18px] border bg-card p-2.5">
              <span className="font-heading text-lg font-bold tabular-nums">{m.count}</span>
              <span className="text-[12.5px] font-bold">{m.label}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {preview.imageUrls.map((url) => (
            <span key={url} className="relative block h-[84px] overflow-hidden rounded-[14px] bg-media">
              <Image src={url} alt="" fill sizes="84px" className="object-contain" />
            </span>
          ))}
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">Example Home screen</figcaption>
    </figure>
  );
}
