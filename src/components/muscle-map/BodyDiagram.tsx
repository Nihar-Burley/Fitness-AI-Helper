"use client";

import { useId, useState } from "react";
import type { MuscleGroup } from "@prisma/client";
import type { BodyView } from "@/lib/exercises/muscleViews";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
// Deliberately from muscleColors, NOT from MuscleViewer3D - that file pulls in the whole
// three.js/@react-three bundle, and this component is NOT lazy-loaded like the 3D viewer is
// (MuscleMap/BodyDiagram render server-side by default). muscleColors.ts is the actual shared
// source; MuscleViewer3D.tsx merely re-exports the same constants from it for its own callers.
import { PRIMARY_HEX, SECONDARY_HEX } from "@/lib/exercises/muscleColors";
import { VIEW_BOX_FRONT, VIEW_BOX_BACK, OUTLINE_FRONT, OUTLINE_BACK } from "./anatomeBodyData";
import { diagramRegions, highlightFor } from "./anatomeMapping";

// Muted, dark schematic palette - distinct from the light BODY_HEX/--muted tokens used
// elsewhere, so this reads as a clean anatomical diagram rather than trying to blend into the
// light card surface around it (the dark backdrop below gives it its own visual frame, the
// same way the 3D viewer gets its own dark studio backdrop).
const UNWORKED_HEX = "#3a3d42";
const SILHOUETTE_HEX = "#2a2d32";

interface BodyDiagramProps {
  view: BodyView;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
}

interface ActiveLabel {
  key: string;
  text: string;
  x: number;
  y: number;
}

export function BodyDiagram({ view, primaryMuscle, secondaryMuscles }: BodyDiagramProps) {
  const isFront = view === "front";
  const regions = diagramRegions(view);
  const viewBox = isFront ? VIEW_BOX_FRONT : VIEW_BOX_BACK;
  const outline = isFront ? OUTLINE_FRONT : OUTLINE_BACK;

  const [active, setActive] = useState<ActiveLabel | null>(null);
  // Clip-path ids must be unique per diagram instance (the page renders front and back side by
  // side, and lists can render several), and useId's punctuation isn't safe inside url(#...).
  const clipPrefix = `bd${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const show = (key: string, text: string, x: number, y: number) => setActive({ key, text, x, y });
  const hide = (key: string) => setActive((cur) => (cur?.key === key ? null : cur));
  const toggle = (key: string, text: string, x: number, y: number) =>
    setActive((cur) => (cur?.key === key ? null : { key, text, x, y }));

  return (
    <svg
      viewBox={viewBox}
      className="h-auto w-full max-w-[160px] overflow-visible"
      role="img"
      aria-label={`${isFront ? "Front" : "Back"} view of body highlighting targeted muscles`}
    >
      <path d={outline} fill={SILHOUETTE_HEX} stroke={SILHOUETTE_HEX} />

      {regions.map((region) => {
        const highlight = highlightFor(region.muscle, primaryMuscle, secondaryMuscles);
        const fill = highlight ? (highlight === "primary" ? PRIMARY_HEX : SECONDARY_HEX) : UNWORKED_HEX;
        const interactive = Boolean(highlight);
        const label = highlight && region.muscle ? MUSCLE_LABELS[region.muscle] : undefined;

        const activate = () => label && show(region.key, label, region.labelX, region.labelY);
        const deactivate = () => hide(region.key);
        const onToggle = () => label && toggle(region.key, label, region.labelX, region.labelY);

        return (
          <g
            key={region.key}
            className={interactive ? "cursor-pointer transition-opacity duration-200 hover:opacity-80" : undefined}
            tabIndex={interactive ? 0 : undefined}
            role={interactive ? "button" : undefined}
            aria-label={label}
            onMouseEnter={interactive ? activate : undefined}
            onMouseLeave={interactive ? deactivate : undefined}
            onFocus={interactive ? activate : undefined}
            onBlur={interactive ? deactivate : undefined}
            onClick={interactive ? onToggle : undefined}
            onKeyDown={
              interactive
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onToggle();
                    }
                  }
                : undefined
            }
          >
            {region.parts.map((part, i) => {
              if (!part.clip) return <path key={i} d={part.d} fill={fill} />;
              const clipId = `${clipPrefix}-${region.key.replace(/[^a-zA-Z0-9_-]/g, "-")}-${i}`;
              return (
                <g key={i}>
                  <clipPath id={clipId}>
                    <rect {...part.clip} />
                  </clipPath>
                  <path d={part.d} fill={fill} clipPath={`url(#${clipId})`} />
                </g>
              );
            })}
          </g>
        );
      })}

      {active && (
        <foreignObject
          x={active.x - 55}
          y={active.y - 34}
          width={110}
          height={28}
          className="pointer-events-none overflow-visible"
        >
          <div className="mx-auto w-fit max-w-[110px] rounded-md bg-foreground px-2 py-1 text-center text-[10px] leading-tight font-medium text-nowrap text-background shadow-md">
            {active.text}
          </div>
        </foreignObject>
      )}
    </svg>
  );
}
