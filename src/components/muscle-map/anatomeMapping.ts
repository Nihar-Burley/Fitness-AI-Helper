import type { MuscleGroup } from "@prisma/client";
import type { BodyView } from "@/lib/exercises/muscleViews";
import { FRONT_PATHS, BACK_PATHS, type AnatomeRegion } from "./anatomeBodyData";

/**
 * Turns anatome's regions (see anatomeBodyData.ts) into diagram regions that line up 1:1 with
 * our 15-value MuscleGroup enum - the same granularity the 3D model's meshes use - so the 2D
 * and 3D views always light up the same muscles.
 *
 * anatome's own taxonomy is coarser than ours in two places, which are resolved here rather
 * than by collapsing our groups together:
 *
 * - "deltoids" is one blob per shoulder per view. On the front view its medial part is the
 *   anterior head and its outer cap the lateral head; on the back view, the medial part is the
 *   posterior head and the outer cap again the lateral head. Each blob is drawn twice, clipped
 *   at a fixed x (DELT_SPLIT_X) into those two parts.
 * - "upper-back" is six shapes: per side, two scapular muscles (infraspinatus / teres, the
 *   "upper back" proper) and the latissimus dorsi below them (y 401-584 in the viewBox). The
 *   lat shapes are split out as LATS by path index.
 *
 * ABS_CORE covers two anatome regions (rectus abdominis AND obliques), since we don't split
 * them. Anatome regions we have no MuscleGroup for (neck, lower-back, adductors, ...) are kept
 * as unworked geometry so the figure stays complete.
 */

const DIRECT: Record<string, MuscleGroup> = {
  chest: "CHEST",
  abs: "ABS_CORE",
  obliques: "ABS_CORE",
  biceps: "BICEPS",
  triceps: "TRICEPS",
  forearm: "FOREARMS",
  trapezius: "TRAPS",
  gluteal: "GLUTES",
  quadriceps: "QUADS",
  hamstring: "HAMSTRINGS",
  calves: "CALVES",
};

/** Indexes of the latissimus dorsi shapes within anatome's back-view "upper-back" region. */
const LAT_PATH_INDEXES = new Set([1, 5]);

/**
 * Where each deltoid blob is cut between its medial head and its lateral cap, in viewBox units.
 * Measured from the rasterised paths: front blobs span x 195-277 / 450-532, back blobs
 * x 914-980 / 1186-1252; the cut sits ~38% in from the outer edge. Index = path index
 * (0 = left of the image, 1 = right).
 */
const DELT_SPLIT_X: Record<BodyView, [number, number]> = {
  front: [226, 501],
  back: [939, 1227],
};

/** Half-width of the gap left at each cut, so a split reads like the seams between other muscles. */
const SPLIT_GAP = 2.5;

const VIEW_X0: Record<BodyView, number> = { front: 0, back: 724 };
const VIEW_WIDTH = 724;
const VIEW_HEIGHT = 1448;

/** Tooltip anchors for the regions this file derives (centre of the left-hand piece). */
const DERIVED_LABELS: Record<string, { x: number; y: number }> = {
  "front:FRONT_DELTS": { x: 251, y: 345 },
  "front:SIDE_DELTS": { x: 210, y: 350 },
  "back:REAR_DELTS": { x: 960, y: 350 },
  "back:SIDE_DELTS": { x: 926, y: 350 },
  "back:UPPER_BACK": { x: 995, y: 365 },
  "back:LATS": { x: 1014, y: 492 },
};

export interface ClipRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DiagramPart {
  d: string;
  /** Only this rectangle of the path is drawn - used to split a shared anatome shape. */
  clip?: ClipRect;
}

export interface DiagramRegion {
  key: string;
  /** null = drawn as unworked anatomy, never highlighted. */
  muscle: MuscleGroup | null;
  parts: DiagramPart[];
  labelX: number;
  labelY: number;
}

function splitDeltoids(view: BodyView, region: AnatomeRegion): DiagramRegion[] {
  const medialMuscle: MuscleGroup = view === "front" ? "FRONT_DELTS" : "REAR_DELTS";
  const x0 = VIEW_X0[view];
  const x1 = x0 + VIEW_WIDTH;
  const medial: DiagramPart[] = [];
  const lateral: DiagramPart[] = [];

  region.paths.forEach((d, i) => {
    const split = DELT_SPLIT_X[view][i];
    if (split === undefined) return;
    // Path 0 is on the left of the image, so its lateral cap is left of the cut; path 1 mirrors that.
    const left: ClipRect = { x: x0, y: 0, width: split - SPLIT_GAP - x0, height: VIEW_HEIGHT };
    const right: ClipRect = { x: split + SPLIT_GAP, y: 0, width: x1 - split - SPLIT_GAP, height: VIEW_HEIGHT };
    lateral.push({ d, clip: i === 0 ? left : right });
    medial.push({ d, clip: i === 0 ? right : left });
  });

  return [
    { key: `${view}:${medialMuscle}`, muscle: medialMuscle, parts: medial },
    { key: `${view}:SIDE_DELTS`, muscle: "SIDE_DELTS" as MuscleGroup, parts: lateral },
  ].map((r) => ({ ...r, labelX: DERIVED_LABELS[r.key].x, labelY: DERIVED_LABELS[r.key].y }));
}

function splitUpperBack(region: AnatomeRegion): DiagramRegion[] {
  const lats = region.paths.filter((_, i) => LAT_PATH_INDEXES.has(i));
  const upper = region.paths.filter((_, i) => !LAT_PATH_INDEXES.has(i));
  return [
    { key: "back:UPPER_BACK", muscle: "UPPER_BACK" as MuscleGroup, parts: upper.map((d) => ({ d })) },
    { key: "back:LATS", muscle: "LATS" as MuscleGroup, parts: lats.map((d) => ({ d })) },
  ].map((r) => ({ ...r, labelX: DERIVED_LABELS[r.key].x, labelY: DERIVED_LABELS[r.key].y }));
}

function buildRegions(view: BodyView): DiagramRegion[] {
  const source = view === "front" ? FRONT_PATHS : BACK_PATHS;
  return source.flatMap((region): DiagramRegion[] => {
    if (region.slug === "deltoids") return splitDeltoids(view, region);
    if (region.slug === "upper-back" && view === "back") return splitUpperBack(region);
    return [
      {
        key: `${view}:${region.slug}`,
        muscle: DIRECT[region.slug] ?? null,
        parts: region.paths.map((d) => ({ d })),
        labelX: region.labelX,
        labelY: region.labelY,
      },
    ];
  });
}

// Static geometry - built once per view at module load, not per render.
const REGIONS: Record<BodyView, DiagramRegion[]> = {
  front: buildRegions("front"),
  back: buildRegions("back"),
};

export function diagramRegions(view: BodyView): DiagramRegion[] {
  return REGIONS[view];
}

export type Highlight = "primary" | "secondary";

/** Primary wins if an exercise lists its primary muscle among its secondaries too. */
export function highlightFor(
  muscle: MuscleGroup | null,
  primaryMuscle: MuscleGroup,
  secondaryMuscles: MuscleGroup[]
): Highlight | null {
  if (!muscle) return null;
  if (muscle === primaryMuscle) return "primary";
  return secondaryMuscles.includes(muscle) ? "secondary" : null;
}
