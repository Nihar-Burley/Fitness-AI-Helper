"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { cn } from "@/lib/utils";

interface MagneticProps {
  children: ReactNode;
  className?: string;
  /** Max pixel pull toward the pointer. */
  strength?: number;
}

/**
 * Wraps interactive content (typically a CTA Button) with a magnetic hover pull toward the
 * pointer, GSAP-driven for a smooth quickTo tween. Skipped for touch pointers (no hover concept,
 * and this app is mobile-first for real gym use) and for prefers-reduced-motion. Cleans up its
 * own listeners/tweens on unmount, safe to mount/unmount repeatedly across client-side navigation.
 */
export function Magnetic({ children, className, strength = 16 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const applyX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const applyY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });

    function handleMove(event: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      const relativeX = event.clientX - (rect.left + rect.width / 2);
      const relativeY = event.clientY - (rect.top + rect.height / 2);
      applyX(gsap.utils.clamp(-strength, strength, relativeX * 0.35));
      applyY(gsap.utils.clamp(-strength, strength, relativeY * 0.35));
    }

    function handleLeave() {
      applyX(0);
      applyY(0);
    }

    el.addEventListener("pointermove", handleMove);
    el.addEventListener("pointerleave", handleLeave);

    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform" });
    };
  }, [strength]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
