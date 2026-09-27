"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox, useGLTF } from "@react-three/drei";
import { Color, Mesh, MeshStandardMaterial, type Group } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { MuscleGroup } from "@prisma/client";
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BODY_HEX, readMuscleHexColors } from "@/lib/exercises/muscleColors";
import { useTheme } from "@/components/providers/ThemeProvider";

type MuscleHexColors = ReturnType<typeof readMuscleHexColors>;
// Unmatched meshes (the ~600-mesh "body") render this transparent, so the matched muscles glow
// through instead of being buried under them; matched meshes stay fully opaque with a stronger
// emissive kick so the highlight colour still reads once the surrounding lights are dimmed.
const UNMATCHED_OPACITY = 0.18;
const MATCHED_EMISSIVE_INTENSITY = 0.4;

// The figure spans roughly y = -1.28 (feet) to y = 1.56 (top of head) in world space once the
// group's own -0.2 offset is applied, so it's ~2.84 units tall centred just above the origin.
// OrbitControls looks at its target, NOT at the camera's initial lookAt, so the target has to
// be the body's centre or the head ends up cropped off the top of the frame.
const FIGURE_CENTER_Y = 0.14;
const FLOOR_Y = -1.32;

// Matches the Canvas's initial camera prop below - kept as a constant so the reset-view button
// can restore this exact framing instead of relying on OrbitControls' own reset() state, which
// snapshots at construction time (before the `target` prop below has been applied) and would
// reset to the world origin rather than the figure's centre.
const CAMERA_INITIAL_POSITION: [number, number, number] = [0, 0.6, 5.2];
const CAMERA_FOV = 38;
// Close enough to inspect one highlighted muscle without the camera clipping into the mesh,
// far enough out that zooming out still keeps the whole figure recognisable.
const MIN_ZOOM_DISTANCE = 2.2;
const MAX_ZOOM_DISTANCE = 9;
// dollyIn/dollyOut treat this as a shrink factor (<1), not a step size - see OrbitControls'
// own wheel handler, which always passes a sub-1 value for both directions.
const ZOOM_STEP = 0.8;

type Region = {
  /** [x, y, z] - figure stands at the origin, +z is front, ~3.4 units tall. */
  position: [number, number, number];
  scale: [number, number, number];
  /** Regions present on both sides are mirrored across x automatically. */
  mirrored?: boolean;
};

// Where each muscle group sits on the PROCEDURAL figure. Keys must match the MuscleGroup enum
// in schema.prisma - an unmatched key just doesn't highlight (no crash), so if a group stays
// grey when it shouldn't, check the enum spelling here first.
const MUSCLE_REGIONS: Partial<Record<MuscleGroup, Region>> = {
  CHEST: { position: [0.17, 1.14, 0.17], scale: [0.28, 0.22, 0.09], mirrored: true },
  ABS_CORE: { position: [0, 0.8, 0.16], scale: [0.3, 0.32, 0.08] },
  FRONT_DELTS: { position: [0.37, 1.24, 0.09], scale: [0.18, 0.19, 0.15], mirrored: true },
  SIDE_DELTS: { position: [0.43, 1.24, 0], scale: [0.16, 0.19, 0.19], mirrored: true },
  REAR_DELTS: { position: [0.37, 1.24, -0.09], scale: [0.18, 0.19, 0.15], mirrored: true },
  BICEPS: { position: [0.47, 0.99, 0.08], scale: [0.14, 0.26, 0.11], mirrored: true },
  TRICEPS: { position: [0.47, 0.99, -0.08], scale: [0.14, 0.26, 0.11], mirrored: true },
  FOREARMS: { position: [0.53, 0.55, 0], scale: [0.13, 0.27, 0.14], mirrored: true },
  TRAPS: { position: [0.17, 1.3, -0.08], scale: [0.21, 0.17, 0.11], mirrored: true },
  UPPER_BACK: { position: [0.17, 1.08, -0.17], scale: [0.27, 0.25, 0.09], mirrored: true },
  LATS: { position: [0.28, 0.92, -0.14], scale: [0.18, 0.32, 0.13], mirrored: true },
  GLUTES: { position: [0.15, 0.42, -0.16], scale: [0.23, 0.23, 0.13], mirrored: true },
  QUADS: { position: [0.18, 0.1, 0.12], scale: [0.21, 0.44, 0.11], mirrored: true },
  HAMSTRINGS: { position: [0.18, 0.1, -0.12], scale: [0.21, 0.44, 0.11], mirrored: true },
  CALVES: { position: [0.18, -0.62, -0.09], scale: [0.17, 0.31, 0.11], mirrored: true },
};

// The Blender export names highlightable meshes after the MuscleGroup enum value, split into
// several sub-meshes per group with a "_<n>" suffix (CHEST_1, CHEST_2, LATS_1, ...). The
// remaining ~600 background meshes keep their anatomical names (adductor_minimus, ...) and
// never match, so they fall through to BODY_HEX.

function useSpin(enabled: boolean) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (enabled && ref.current) ref.current.rotation.y += delta * 0.25;
  });
  return ref;
}

/** Drives a real anatomical model: walks its meshes once and recolors the ones whose names
 * match the target muscles. Materials are cloned first so highlighting one exercise's muscles
 * doesn't bleed into every other mesh sharing that material. */
function AnatomyModel({
  url,
  primaryMuscle,
  secondaryMuscles,
  spin,
  colors,
}: {
  url: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  spin: boolean;
  colors: MuscleHexColors;
}) {
  const { scene } = useGLTF(url, "/draco/");
  const ref = useSpin(spin);

  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    const wanted: { muscle: MuscleGroup; hex: string }[] = [
      { muscle: primaryMuscle, hex: colors.primary },
      ...secondaryMuscles
        .filter((m) => m !== primaryMuscle)
        .map((m) => ({ muscle: m, hex: colors.secondary })),
    ];

    cloned.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      // The export splits each group into multiple parts (left/right, sub-regions), suffixed
      // "_<n>" (e.g. CHEST_1, CHEST_2) - strip that suffix before comparing to the enum value.
      const name = node.name.toUpperCase().replace(/_\d+$/, "");
      const match = wanted.find(({ muscle }) => name === muscle);

      // Z-Anatomy has no single "skin" mesh - the grey body silhouette is the ~600 unmatched
      // fascia/muscle/organ meshes stacked in front of the target muscles. Rendering all of them
      // semi-transparent (and NOT writing depth, so they don't hide what's behind them) is what
      // lets the matched muscles read as glowing through the body rather than being buried under it.
      const material = new MeshStandardMaterial({
        color: new Color(match ? match.hex : BODY_HEX),
        roughness: match ? 0.45 : 0.8,
        metalness: 0.05,
        transparent: !match,
        opacity: match ? 1 : UNMATCHED_OPACITY,
        depthWrite: Boolean(match),
      });
      if (match) {
        material.emissive = new Color(match.hex);
        material.emissiveIntensity = MATCHED_EMISSIVE_INTENSITY;
      }
      node.material = material;
      // Opaque matched meshes already draw before the transparent queue, but pin the order
      // explicitly so a matched mesh never loses a transparency-sort tie to an unmatched one.
      node.renderOrder = match ? 1 : 0;
    });
  }, [cloned, primaryMuscle, secondaryMuscles, colors]);

  return <primitive ref={ref} object={cloned} />;
}

/** Fallback figure built from primitives - no asset to fetch or license. Deliberately reads as
 * a stylized mannequin rather than pretending to be anatomy it isn't. */
function ProceduralFigure({
  primaryMuscle,
  secondaryMuscles,
  spin,
  colors,
}: {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  spin: boolean;
  colors: MuscleHexColors;
}) {
  const ref = useSpin(spin);

  const highlights = useMemo(() => {
    const out: { key: string; region: Region; hex: string; opacity: number }[] = [];
    const push = (muscle: MuscleGroup, hex: string, opacity: number) => {
      const region = MUSCLE_REGIONS[muscle];
      if (!region) return;
      out.push({ key: `${muscle}-r`, region, hex, opacity });
      if (region.mirrored) {
        out.push({
          key: `${muscle}-l`,
          region: { ...region, position: [-region.position[0], region.position[1], region.position[2]] },
          hex,
          opacity,
        });
      }
    };
    push(primaryMuscle, colors.primary, 0.98);
    secondaryMuscles.filter((m) => m !== primaryMuscle).forEach((m) => push(m, colors.secondary, 0.7));
    return out;
  }, [primaryMuscle, secondaryMuscles, colors]);

  const body = <meshStandardMaterial color={BODY_HEX} roughness={0.72} metalness={0.04} />;

  return (
    <group ref={ref} position={[0, -0.2, 0]}>
      <mesh position={[0, 1.54, 0]} scale={[0.9, 1.1, 0.95]}>
        <sphereGeometry args={[0.2, 28, 28]} />
        {body}
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.085, 0.11, 0.14, 18]} />
        {body}
      </mesh>

      {/* Tapered torso - chest wider than waist, so the silhouette reads as a trained body
          rather than a stack of identical boxes. */}
      <RoundedBox args={[0.68, 0.32, 0.33]} radius={0.09} smoothness={4} position={[0, 1.14, 0]}>
        {body}
      </RoundedBox>
      <RoundedBox args={[0.6, 0.28, 0.31]} radius={0.09} smoothness={4} position={[0, 0.87, 0]}>
        {body}
      </RoundedBox>
      <RoundedBox args={[0.5, 0.24, 0.28]} radius={0.08} smoothness={4} position={[0, 0.64, 0]}>
        {body}
      </RoundedBox>
      <RoundedBox args={[0.55, 0.3, 0.3]} radius={0.1} smoothness={4} position={[0, 0.44, 0]}>
        {body}
      </RoundedBox>

      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.39, 1.24, 0]} scale={[1, 0.95, 1]}>
            <sphereGeometry args={[0.15, 22, 22]} />
            {body}
          </mesh>
          <mesh position={[side * 0.44, 1.0, 0]}>
            <capsuleGeometry args={[0.105, 0.28, 4, 14]} />
            {body}
          </mesh>
          <mesh position={[side * 0.5, 0.56, 0]}>
            <capsuleGeometry args={[0.085, 0.28, 4, 14]} />
            {body}
          </mesh>
          <mesh position={[side * 0.53, 0.3, 0]}>
            <sphereGeometry args={[0.075, 18, 18]} />
            {body}
          </mesh>
          <mesh position={[side * 0.18, 0.08, 0]}>
            <capsuleGeometry args={[0.145, 0.42, 4, 14]} />
            {body}
          </mesh>
          <mesh position={[side * 0.18, -0.6, 0]}>
            <capsuleGeometry args={[0.105, 0.36, 4, 14]} />
            {body}
          </mesh>
          <mesh position={[side * 0.18, -1.02, 0.04]} scale={[1, 0.6, 1.4]}>
            <sphereGeometry args={[0.1, 16, 16]} />
            {body}
          </mesh>
        </group>
      ))}

      {highlights.map(({ key, region, hex, opacity }) => (
        <mesh key={key} position={region.position} scale={region.scale}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshStandardMaterial
            color={hex}
            emissive={hex}
            emissiveIntensity={0.5}
            transparent
            opacity={opacity}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

// Warms the model on first mount so moving between exercises swaps materials on geometry
// that's already in memory rather than refetching. useGLTF caches by URL app-wide, so the
// 150 exercises in the catalogue share one download.
export function preloadAnatomyModel(url: string) {
  useGLTF.preload(url, "/draco/");
}

export default function MuscleViewer3D({
  primaryMuscle,
  secondaryMuscles,
  modelUrl,
  className,
}: {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  /** Path to an anatomical .glb in /public. Omit to use the procedural mannequin. */
  modelUrl?: string;
  className?: string;
}) {
  const { accent, theme } = useTheme();
  // Re-resolve when the app colour or theme changes; three.js can't read CSS variables itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const colors = useMemo(() => readMuscleHexColors(), [accent, theme]);
  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spin = !reduceMotion;

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [expanded, setExpanded] = useState(false);

  // Grows the canvas in place rather than portaling to a fixed-position overlay: PageTransition
  // wraps every route in a motion.div that keeps a `transform` applied after animating in, which
  // would make `position: fixed` resolve against that box instead of the viewport (the same
  // containing-block trap behind the earlier dialog-positioning bug). Escape still collapses it
  // as a convenience, same as a modal would offer.
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const zoomIn = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.dollyIn(ZOOM_STEP);
    controls.update();
  };
  const zoomOut = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.dollyOut(ZOOM_STEP);
    controls.update();
  };
  const resetView = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(...CAMERA_INITIAL_POSITION);
    controls.target.set(0, FIGURE_CENTER_Y, 0);
    controls.update();
  };

  return (
    <div
      className={cn(
        "relative transition-[height] duration-300 ease-out",
        className,
        expanded && "h-[min(70dvh,40rem)]"
      )}
      // Dark studio backdrop in CSS rather than a 3D skybox - same look, no extra draw call.
      style={{ background: "radial-gradient(120% 100% at 50% 0%, #1b2440 0%, #0a0d16 70%)" }}
    >
      <Canvas
        // Capped DPR: a muscle diagram gains nothing from rendering at 3x on a phone, and it
        // costs real battery to do so.
        dpr={[1, 1.75]}
        // Far enough back that the ~2.84-unit figure clears the frame at fov 38: the visible
        // height here is ~3.6 units, leaving headroom above the head and below the feet.
        camera={{ position: CAMERA_INITIAL_POSITION, fov: CAMERA_FOV }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Key light front, plus two blue rim lights raking from behind - the studio setup that
            gives the reference renders their cold edge glow against a dark background. */}
        <ambientLight intensity={0.45} />
        <directionalLight position={[2.5, 4, 5]} intensity={1.15} />
        {/* Halved from 2.2/1.8 - at full strength these washed out the red/blue highlight
            colours on the now-visible-through-the-body matched muscles. */}
        <directionalLight position={[-4, 1.5, -3]} intensity={1.1} color="#2f6cff" />
        <directionalLight position={[4, 1.5, -3]} intensity={0.9} color="#2f6cff" />

        <Suspense fallback={null}>
          {modelUrl ? (
            <AnatomyModel
              url={modelUrl}
              primaryMuscle={primaryMuscle}
              secondaryMuscles={secondaryMuscles}
              spin={spin}
              colors={colors}
            />
          ) : (
            <ProceduralFigure primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} spin={spin} colors={colors} />
          )}
          <ContactShadows position={[0, FLOOR_Y, 0]} opacity={0.45} scale={6} blur={2.4} far={3} />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          target={[0, FIGURE_CENTER_Y, 0]}
          enablePan={false}
          enableZoom
          minDistance={MIN_ZOOM_DISTANCE}
          maxDistance={MAX_ZOOM_DISTANCE}
          // Full vertical freedom - drag up/down to look at the figure from overhead or from
          // below, not just around it. The small epsilon keeps the controls off the exact poles,
          // where the up-vector flips and the model appears to snap round.
          minPolarAngle={0.01}
          maxPolarAngle={Math.PI - 0.01}
        />
      </Canvas>

      <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-1.5">
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          className="rounded-full bg-background/85 shadow-md backdrop-blur-sm hover:bg-background"
          onClick={zoomIn}
          aria-label="Zoom in"
        >
          <ZoomIn className="size-4" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          className="rounded-full bg-background/85 shadow-md backdrop-blur-sm hover:bg-background"
          onClick={zoomOut}
          aria-label="Zoom out"
        >
          <ZoomOut className="size-4" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          className="rounded-full bg-background/85 shadow-md backdrop-blur-sm hover:bg-background"
          onClick={resetView}
          aria-label="Reset view"
        >
          <RotateCcw className="size-4" aria-hidden />
        </Button>
      </div>

      <Button
        type="button"
        variant="secondary"
        size="icon-sm"
        className="absolute top-3 right-3 z-10 rounded-full bg-background/85 shadow-md backdrop-blur-sm hover:bg-background"
        onClick={() => setExpanded((value) => !value)}
        aria-label={expanded ? "Collapse viewer" : "Expand viewer"}
        aria-pressed={expanded}
      >
        {expanded ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
      </Button>
    </div>
  );
}