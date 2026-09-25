"use client";

import { motion } from "motion/react";

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  /** Use for a smaller upward shift, e.g. inline text vs. a full card. */
  distance?: number;
  /** Element tag to render, e.g. "section" for a page landmark. Defaults to "div". */
  as?: "div" | "section";
}

/**
 * Fade+slide-up on scroll into view, once. Lives under the app-wide
 * MotionConfig(reducedMotion="user"), so it's automatically a no-op
 * for users with reduced motion enabled at the OS level.
 */
export function Reveal({ children, delay = 0, className, distance = 24, as = "div" }: RevealProps) {
  const MotionTag = as === "section" ? motion.section : motion.div;
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  );
}
