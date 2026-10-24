"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Design B "Step by step": setup and execution are one numbered sequence, and the picture shows
 * the start position during setup steps and the peak position during execution steps (when the
 * exercise has both pictures). One shared "current step" drives the picture, the dots, the phone
 * step cards and the highlighted row in the step list.
 */

export type Phase = "setup" | "execution";
export interface GuideStep {
  text: string;
  phase: Phase;
}
export type GuideMedia =
  | { kind: "video"; url: string; posterUrl: string | null }
  | { kind: "image"; peakUrl: string; startUrl: string | null }
  | { kind: "none" };

const PHASE_LABEL: Record<Phase, string> = { setup: "Setup", execution: "Execution" };

interface GuideState {
  steps: GuideStep[];
  current: number;
  setCurrent: (index: number) => void;
}
const GuideContext = createContext<GuideState | null>(null);

function useGuide() {
  const ctx = useContext(GuideContext);
  if (!ctx) throw new Error("StepGuide parts must be inside <StepGuideProvider>");
  return ctx;
}

export function StepGuideProvider({ steps, children }: { steps: GuideStep[]; children: React.ReactNode }) {
  const [current, setCurrentRaw] = useState(0);
  const setCurrent = useCallback(
    (index: number) => setCurrentRaw(Math.max(0, Math.min(steps.length - 1, index))),
    [steps.length]
  );
  return <GuideContext.Provider value={{ steps, current, setCurrent }}>{children}</GuideContext.Provider>;
}

function poseOf(step: GuideStep | undefined) {
  return step?.phase === "execution" ? "peak" : "start";
}

/** The picture, switching start/peak with the current step. The label adds the step number on desktop. */
export function StepPicture({ media, name, className }: { media: GuideMedia; name: string; className?: string }) {
  const { steps, current } = useGuide();
  const hasPoses = media.kind === "image" && Boolean(media.startUrl) && steps.length > 0;
  const pose = poseOf(steps[current]);

  return (
    <div className={cn("relative overflow-hidden bg-media text-media-foreground", className)}>
      {media.kind === "video" ? (
        <video src={media.url} poster={media.posterUrl ?? undefined} autoPlay loop muted playsInline className="size-full object-cover" />
      ) : media.kind === "image" ? (
        <>
          {/* Both poses stay mounted and crossfade, so switching steps never flashes blank. */}
          <Image
            src={media.peakUrl}
            alt={`${name}, ${hasPoses ? "peak position" : "demonstration"}`}
            fill
            priority
            sizes="(min-width: 1024px) 500px, 100vw"
            className={cn("object-contain transition-opacity duration-300", hasPoses && pose === "start" ? "opacity-0" : "opacity-100")}
          />
          {hasPoses && media.startUrl && (
            <Image
              src={media.startUrl}
              alt={`${name}, start position`}
              fill
              priority
              sizes="(min-width: 1024px) 500px, 100vw"
              className={cn("object-contain transition-opacity duration-300", pose === "start" ? "opacity-100" : "opacity-0")}
            />
          )}
        </>
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2">
          <Dumbbell className="size-10 opacity-60" aria-hidden />
          <p className="text-sm font-semibold">No picture yet</p>
        </div>
      )}
      {hasPoses && (
        <span className="absolute left-3 top-3 rounded-lg bg-black/55 px-2.5 py-1 text-xs font-bold text-white" aria-live="polite">
          {pose === "start" ? "Start position" : "Peak position"}
          <span className="hidden lg:inline"> · step {current + 1}</span>
        </span>
      )}
    </div>
  );
}

export function StepDots({ className }: { className?: string }) {
  const { steps, current, setCurrent } = useGuide();
  if (steps.length < 2) return null;
  return (
    <div className={cn("flex justify-center gap-1.5", className)}>
      {steps.map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => setCurrent(i)}
          aria-label={`Step ${i + 1}`}
          aria-current={i === current ? "step" : undefined}
          className="flex h-6 items-center"
        >
          <span className={cn("block h-[7px] rounded-full transition-all", i === current ? "w-5 bg-primary" : "w-[7px] bg-chart-muted")} />
        </button>
      ))}
    </div>
  );
}

/** Phone: one big step card at a time; swipe or use Previous / Next. */
export function StepCarousel() {
  const { steps, current, setCurrent } = useGuide();
  const [viewportRef, embla] = useEmblaCarousel({ align: "start" });

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setCurrent(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla, setCurrent]);

  useEffect(() => {
    if (embla && embla.selectedScrollSnap() !== current) embla.scrollTo(current);
  }, [embla, current]);

  if (steps.length === 0) return null;

  return (
    <div ref={viewportRef} className="overflow-hidden" role="region" aria-roledescription="carousel" aria-label="How to do it, one step at a time">
      <div className="flex">
        {steps.map((step, i) => (
          <div key={i} className="min-w-0 shrink-0 grow-0 basis-full pr-1" role="group" aria-roledescription="slide" aria-label={`Step ${i + 1} of ${steps.length}`}>
            <div className="flex flex-col gap-3 rounded-[22px] border bg-card p-[18px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-primary">
                  {PHASE_LABEL[step.phase]} · step {i + 1} of {steps.length}
                </span>
                {i < steps.length - 1 && <span className="text-[12.5px] text-muted-foreground">Swipe for next</span>}
              </div>
              <p className="min-h-[3.9em] font-heading text-[21px] font-semibold leading-[1.3] tracking-[-0.01em]">{step.text}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCurrent(i - 1)}
                  disabled={i === 0}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-secondary font-bold disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setCurrent(i + 1)}
                  disabled={i === steps.length - 1}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-primary font-bold text-primary-foreground disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The full numbered list, grouped into Setup and Execution. On desktop the step nearest the middle
 * of the screen becomes current as you scroll; clicking any step selects it.
 */
export function StepTimeline({ hasPoses }: { hasPoses: boolean }) {
  const { steps, current, setCurrent } = useGuide();
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    if (!desktop.matches || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        const index = Number((visible[0].target as HTMLElement).dataset.index);
        if (!Number.isNaN(index)) setCurrent(index);
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    itemRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [setCurrent, steps.length]);

  return (
    <div className="flex flex-col">
      {(["setup", "execution"] as const).map((phase) => {
        const inPhase = steps.map((s, i) => ({ ...s, i })).filter((s) => s.phase === phase);
        if (inPhase.length === 0) return null;
        return (
          <section key={phase} aria-labelledby={`phase-${phase}`}>
            <h2 id={`phase-${phase}`} className="mb-0.5 mt-2 font-heading text-sm font-semibold text-muted-foreground">
              {PHASE_LABEL[phase]}
            </h2>
            <ol>
              {inPhase.map((step) => {
                const state = step.i === current ? "current" : step.i < current ? "done" : "next";
                return (
                  <li
                    key={step.i}
                    ref={(el) => {
                      itemRefs.current[step.i] = el;
                    }}
                    data-index={step.i}
                  >
                    <button
                      type="button"
                      onClick={() => setCurrent(step.i)}
                      aria-current={state === "current" ? "step" : undefined}
                      className={cn(
                        "grid w-full grid-cols-[32px_1fr] items-start gap-3 rounded-2xl py-2.5 text-left transition-colors",
                        state === "current" ? "-mx-2.5 w-[calc(100%+20px)] bg-primary-soft px-2.5" : "hover:bg-accent/60"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 items-center justify-center rounded-[11px] text-[13px] font-extrabold tabular-nums",
                          state === "current" && "bg-primary text-primary-foreground",
                          state === "done" && "bg-primary-soft text-primary",
                          state === "next" && "bg-secondary text-muted-foreground"
                        )}
                      >
                        {step.i + 1}
                      </span>
                      <span className={cn("pt-1 text-[14.5px] leading-snug", state === "current" && "font-semibold")}>
                        {step.text}
                        {hasPoses && state === "current" && (
                          <span className="ml-1.5 inline-flex h-6 items-center rounded-lg bg-secondary px-2 align-middle text-xs font-bold text-muted-foreground">
                            {step.phase === "setup" ? "Start position" : "Peak position"}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
