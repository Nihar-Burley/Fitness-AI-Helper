"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial } from "@react-three/drei";
import type { Mesh } from "three";
import { resolveCssColor } from "@/lib/three/resolveCssColor";

interface SceneColors {
  primary: string;
  highlight: string;
}

function SpinningKnot({ colors }: { colors: SceneColors }) {
  const meshRef = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * 0.09;
    meshRef.current.rotation.y += delta * 0.14;
  });

  return (
    <Float speed={1.4} rotationIntensity={0.5} floatIntensity={1.1}>
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[1.6, 8]} />
        <MeshDistortMaterial
          color={colors.primary}
          emissive={colors.highlight}
          emissiveIntensity={0.12}
          distort={0.35}
          speed={1.6}
          roughness={0.2}
          metalness={0.35}
        />
      </mesh>
    </Float>
  );
}

function StillKnot({ colors }: { colors: SceneColors }) {
  return (
    <mesh>
      <icosahedronGeometry args={[1.6, 8]} />
      <MeshDistortMaterial
        color={colors.primary}
        emissive={colors.highlight}
        emissiveIntensity={0.12}
        distort={0.18}
        speed={0}
        roughness={0.2}
        metalness={0.35}
      />
    </mesh>
  );
}

/**
 * Ambient 3D hero centerpiece. Colors are resolved from this app's live CSS custom properties
 * (not hardcoded) so it stays correct across theme changes. Rendered only via HeroSceneLoader's
 * client-only dynamic import - never during SSR.
 */
export function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [colors, setColors] = useState<SceneColors | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setColors({
      primary: resolveCssColor(container, "--primary", "#7c6cf5"),
      highlight: resolveCssColor(container, "--highlight", "#ff8a5c"),
    });
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <div ref={containerRef} aria-hidden className="pointer-events-none absolute inset-0">
      {colors && (
        <Canvas
          dpr={[1, 1.75]}
          frameloop={reduceMotion ? "demand" : "always"}
          camera={{ position: [0, 0, 5.5], fov: 42 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 4, 4]} intensity={1.1} color={colors.highlight} />
          <directionalLight position={[-4, -2, -3]} intensity={0.5} color={colors.primary} />
          <Suspense fallback={null}>
            {reduceMotion ? <StillKnot colors={colors} /> : <SpinningKnot colors={colors} />}
          </Suspense>
        </Canvas>
      )}
    </div>
  );
}
