/**
 * Resolves a CSS custom property (e.g. "--primary") to a concrete color the browser has
 * already computed (oklch -> rgb), scoped to `container` so theme scopes like the guest
 * landing page's forced `.dark` wrapper or Gym Mode resolve to the right value instead of
 * whatever the document root happens to be.
 */
export function resolveCssColor(container: HTMLElement, cssVar: string, fallback: string): string {
  const probe = document.createElement("span");
  probe.style.position = "absolute";
  probe.style.width = "0";
  probe.style.height = "0";
  probe.style.overflow = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.color = `var(${cssVar})`;
  container.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  container.removeChild(probe);
  return resolved || fallback;
}
