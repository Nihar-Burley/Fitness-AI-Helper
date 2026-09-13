"use client";

import { motion } from "motion/react";
import { Dumbbell, Trophy, Flame } from "lucide-react";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { Badge } from "@/components/ui/badge";

/**
 * An abstract floating-card composition for the hero section, built entirely from the app's
 * own real UI primitives (MuscleMap, Badge) rather than a fabricated device/screenshot mockup.
 */
export function HeroVisual() {
  return (
    <div className="relative mx-auto h-[360px] w-full max-w-sm sm:h-[420px]">
      <motion.div
        className="absolute left-1/2 top-6 w-56 -translate-x-[85%] rounded-2xl border border-border bg-card p-4 shadow-xl shadow-primary/10"
        initial={{ opacity: 0, y: 20, rotate: -6 }}
        animate={{ opacity: 1, y: [0, -10, 0], rotate: -6 }}
        transition={{
          opacity: { duration: 0.5 },
          y: { duration: 5, repeat: Infinity, ease: "easeInOut" },
        }}
      >
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Dumbbell className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">Barbell Bench Press</p>
            <p className="text-xs text-muted-foreground">Chest &middot; Barbell</p>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          <Badge variant="secondary">Push</Badge>
          <Badge variant="secondary">Intermediate</Badge>
        </div>
      </motion.div>

      <motion.div
        className="absolute left-1/2 top-24 w-40 -translate-x-[10%] rounded-2xl border border-border bg-card p-3 shadow-xl shadow-highlight/10"
        initial={{ opacity: 0, y: 20, rotate: 8 }}
        animate={{ opacity: 1, y: [0, 12, 0], rotate: 8 }}
        transition={{
          opacity: { duration: 0.5, delay: 0.15 },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.3 },
        }}
      >
        <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Target muscles
        </p>
        <MuscleMap primaryMuscle="CHEST" secondaryMuscles={["TRICEPS", "FRONT_DELTS"]} compact />
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-1/2 w-48 -translate-x-[55%] rounded-2xl border border-highlight/30 bg-highlight/10 p-4 shadow-xl shadow-highlight/10"
        initial={{ opacity: 0, y: 20, rotate: -3 }}
        animate={{ opacity: 1, y: [0, -8, 0], rotate: -3 }}
        transition={{
          opacity: { duration: 0.5, delay: 0.3 },
          y: { duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 },
        }}
      >
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-highlight/20 text-highlight">
            <Trophy className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">New PR!</p>
            <p className="text-xs text-muted-foreground">85 kg &times; 8 reps</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="absolute right-0 top-0 flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-lg"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        <Flame className="size-3.5 text-primary" aria-hidden />
        Offline-ready
      </motion.div>
    </div>
  );
}
