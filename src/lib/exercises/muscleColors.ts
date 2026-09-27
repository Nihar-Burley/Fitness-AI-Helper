/**
 * Muscle highlight colours, shared by the 2D muscle map (BodyDiagram), its legend (TargetMuscles)
 * and the 3D viewer (MuscleViewer3D) so every view means the same thing: the main muscle in the
 * app's main colour, helper muscles in a lighter mix of it. Kept dependency-free - MuscleViewer3D
 * pulls in three.js at module scope, so anything that only needs these values imports from here.
 */

/** CSS colours for SVG/HTML: follow the user's app colour and light/dark theme automatically. */
export const PRIMARY_COLOR = "var(--primary)";
export const SECONDARY_COLOR = "color-mix(in srgb, var(--primary) 40%, var(--chart-muted))";
export const UNWORKED_COLOR = "var(--chart-muted)";
export const SILHOUETTE_COLOR = "var(--border)";

/** The neutral "unworked muscle" grey for the 3D body. */
export const BODY_HEX = "#c9ccd2";
const FALLBACK_PRIMARY_HEX = "#0b7a6c";

function mixHex(a: string, b: string, amountOfA: number): string {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [ca, cb] = [parse(a), parse(b)];
  return `#${ca.map((v, i) => Math.round(v * amountOfA + cb[i] * (1 - amountOfA)).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * three.js needs concrete hex values, not CSS variables, so the 3D viewer resolves the current
 * main colour from the page at runtime. Re-run when the app colour or theme changes.
 */
export function readMuscleHexColors(): { primary: string; secondary: string } {
  let primary = FALLBACK_PRIMARY_HEX;
  if (typeof document !== "undefined") {
    const value = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    if (/^#[0-9a-f]{6}$/i.test(value)) primary = value;
  }
  return { primary, secondary: mixHex(primary, BODY_HEX, 0.55) };
}
