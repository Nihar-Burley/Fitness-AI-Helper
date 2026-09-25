"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { cn } from "@/lib/utils";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Max tilt in degrees at the pointer's furthest point from center. */
  maxTilt?: number;
}

/**
 * Wraps a card with a pointer-tracked 3D tilt (perspective rotateX/rotateY + a touch of scale),
 * GSAP quickTo-driven like `Magnetic`. Skipped for touch pointers (no hover concept) and
 * prefers-reduced-motion. Composes with `.card-interactive`'s own CSS hover lift since each lives
 * on a different element. Cleans up its own listeners/tweens on unmount.
 */
export function TiltCard({ children, className, maxTilt = 8 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    gsap.set(el, { transformPerspective: 800 });
    const applyRotateX = gsap.quickTo(el, "rotationX", { duration: 0.4, ease: "power3.out" });
    const applyRotateY = gsap.quickTo(el, "rotationY", { duration: 0.4, ease: "power3.out" });
    const applyScale = gsap.quickTo(el, "scale", { duration: 0.4, ease: "power3.out" });

    function handleMove(event: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      const relativeX = (event.clientX - rect.left) / rect.width - 0.5;
      const relativeY = (event.clientY - rect.top) / rect.height - 0.5;
      applyRotateY(relativeX * maxTilt * 2);
      applyRotateX(-relativeY * maxTilt * 2);
      applyScale(1.015);
    }

    function handleLeave() {
      applyRotateX(0);
      applyRotateY(0);
      applyScale(1);
    }

    el.addEventListener("pointermove", handleMove);
    el.addEventListener("pointerleave", handleLeave);

    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform" });
    };
  }, [maxTilt]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
