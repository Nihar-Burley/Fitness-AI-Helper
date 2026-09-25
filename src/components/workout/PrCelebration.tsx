"use client";

import { useEffect, useRef } from "react";
import { Trophy } from "lucide-react";
import { gsap } from "gsap";

interface PrCelebrationProps {
  message: string;
  onDone: () => void;
}

const PARTICLE_COUNT = 14;

export function PrCelebration({ message, onDone }: PrCelebrationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
  // Read through a ref rather than in the effect's dependency array, so a caller passing a new
  // inline callback on every render (e.g. because something else in that component re-renders
  // often, like a countdown timer) can't tear down and restart this animation mid-flight.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      const timeout = setTimeout(() => onDoneRef.current(), 2200);
      return () => clearTimeout(timeout);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => onDoneRef.current() });

      tl.set(containerRef.current, { autoAlpha: 1 })
        .fromTo(
          badgeRef.current,
          { scale: 0.3, rotate: -25, autoAlpha: 0 },
          { scale: 1, rotate: 0, autoAlpha: 1, duration: 0.55, ease: "back.out(2.2)" }
        )
        .fromTo(textRef.current, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: "power2.out" }, "-=0.25")
        .fromTo(
          particlesRef.current?.children ?? [],
          { scale: 0, x: 0, y: 0, autoAlpha: 1 },
          {
            scale: 1,
            x: (i) => Math.cos((i / PARTICLE_COUNT) * Math.PI * 2) * 90,
            y: (i) => Math.sin((i / PARTICLE_COUNT) * Math.PI * 2) * 90,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.01,
          },
          "-=0.4"
        )
        .to(particlesRef.current?.children ?? [], { autoAlpha: 0, duration: 0.4 }, "-=0.1")
        .to(badgeRef.current, { scale: 0.9, duration: 0.2 }, "-=0.3")
        .to(containerRef.current, { autoAlpha: 0, duration: 0.3 }, "+=0.9");
    }, containerRef);

    return () => ctx.revert();
    // Deliberately keyed on `message`, not `onDone` - see the onDoneRef comment above.
  }, [message]);

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 opacity-0"
    >
      <div className="relative flex items-center justify-center">
        <div ref={particlesRef} className="absolute inset-0">
          {Array.from({ length: PARTICLE_COUNT }, (_, i) => (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: i % 2 === 0 ? "var(--primary)" : "var(--chart-2)" }}
            />
          ))}
        </div>
        <div
          ref={badgeRef}
          className="flex size-24 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/40"
        >
          <Trophy className="size-11" aria-hidden />
        </div>
      </div>
      <p ref={textRef} className="max-w-xs rounded-full bg-card px-4 py-2 text-center text-sm font-semibold text-foreground shadow-lg">
        {message}
      </p>
    </div>
  );
}
