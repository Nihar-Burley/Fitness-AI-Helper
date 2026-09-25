"use client";

import { Suspense, lazy } from "react";

// Spline's runtime is heavy (several hundred KB) and only ever needed on screens that actually
// show a scene, so it's code-split out of the main bundle rather than imported at module top.
const Spline = lazy(() => import("@splinetool/react-spline"));

/**
 * Renders a Spline scene, or nothing at all if no scene URL is configured.
 *
 * To use this you need two things Spline can only give you from its own editor:
 *   1. A published scene, exported as "Code / React" - you'll get a URL ending in .splinecode
 *   2. That URL passed in as `scene` (put it in an env var if it differs per environment)
 *
 * Without a URL this component renders null, so it's safe to leave mounted in the tree while
 * the scene is still being designed.
 */
export function SplineScene({
  scene,
  className,
  fallback = null,
}: {
  scene?: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  // Honour reduced-motion: Spline scenes animate continuously, which is exactly what this
  // preference exists to opt out of.
  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!scene || reduceMotion) return <>{fallback}</>;

  return (
    <div className={className}>
      <Suspense fallback={fallback}>
        <Spline scene={scene} style={{ width: "100%", height: "100%" }} />
      </Suspense>
    </div>
  );
}
