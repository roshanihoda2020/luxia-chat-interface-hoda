import { useLayoutEffect, useRef, useState } from "react";

/** Concave lower-corner radius and top-corner radius (match connectedWorkspaceTabs.css). */
const R_CONCAVE = 10;
const R_TOP = 12;

/**
 * DESIGN EXPERIMENT (connected workspace tabs): the active tab's whole outline as ONE SVG path, from
 * the workspace's top edge, up the left concave curve, over the rounded top, down and out through the
 * right concave curve. One stroke and one fill, so the curves meet the sides tangentially with the same
 * 1px thickness and no seams between pieces (the earlier CSS-border + gradient pieces could not stay
 * pixel-aligned at every zoom). Decorative: no pointer events, hidden from assistive tech.
 *
 * Rendered inside the active tab; sized to it with a ResizeObserver. The tab keeps its own box (a
 * transparent 1px border), so tab dimensions, spacing and position do not change.
 */
export function ConnectedTabOutline() {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const tab = ref.current?.parentElement;
    if (!tab) return;
    const measure = () => setSize({ w: tab.offsetWidth, h: tab.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(tab);
    return () => observer.disconnect();
  }, []);

  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  const W = w + 2 * R_CONCAVE;
  // Stroke centre lines on half pixels: 1px lines exactly cover one pixel row/column at 100%.
  const yb = h - 0.5;                 // baseline (the workspace's top-border row)
  const xl = R_CONCAVE + 0.5;         // left side
  const xr = R_CONCAVE + w - 0.5;     // right side
  const rt = R_TOP - 0.5;             // top-corner radius on the stroke centre line
  const outline = size
    ? [
      `M 0 ${yb}`,
      `L 0.5 ${yb}`,
      `A ${R_CONCAVE} ${R_CONCAVE} 0 0 0 ${xl} ${yb - R_CONCAVE}`,
      `L ${xl} ${0.5 + rt}`,
      `A ${rt} ${rt} 0 0 1 ${xl + rt} 0.5`,
      `L ${xr - rt} 0.5`,
      `A ${rt} ${rt} 0 0 1 ${xr} ${0.5 + rt}`,
      `L ${xr} ${yb - R_CONCAVE}`,
      `A ${R_CONCAVE} ${R_CONCAVE} 0 0 0 ${xr + R_CONCAVE} ${yb}`,
      `L ${W} ${yb}`,
    ].join(" ")
    : "";
  // Fill: the same shape closed along the bottom, covering the workspace border under the tab.
  const fill = size ? `${outline} L ${W} ${h} L 0 ${h} Z` : "";

  return (
    <svg
      ref={ref}
      aria-hidden
      focusable="false"
      className="lx-ctab-outline"
      width={W || 0}
      height={h || 0}
      viewBox={`0 0 ${W || 1} ${h || 1}`}
      shapeRendering="geometricPrecision"
    >
      {size ? (
        <>
          <path d={fill} className="lx-ctab-outline__fill" />
          <path d={outline} className="lx-ctab-outline__stroke" />
        </>
      ) : null}
    </svg>
  );
}
