"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Drives the "floating pill nav" pattern: `scrolled` flips once the page moves past
 * `threshold`, and `hidden` flips true while actively scrolling down (past threshold) and
 * false again the moment the user scrolls up - so the header hides on the way down and
 * reappears on the way back up, like a standard modern site header.
 */
export function useScrollNav(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    function update() {
      const y = window.scrollY;
      const diff = y - lastY.current;
      const pastThreshold = y > threshold;
      setScrolled(pastThreshold);

      // Ignore small deltas - wheel/trackpad scroll deceleration commonly overshoots and
      // corrects by a few px right as it settles, which would otherwise register as a
      // spurious direction reversal mid-gesture. Always reveal once back near the top.
      if (!pastThreshold) {
        setHidden(false);
        lastY.current = y;
      } else if (Math.abs(diff) > 12) {
        setHidden(diff > 0);
        lastY.current = y;
      }

      ticking.current = false;
    }

    function onScroll() {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return { scrolled, hidden };
}
