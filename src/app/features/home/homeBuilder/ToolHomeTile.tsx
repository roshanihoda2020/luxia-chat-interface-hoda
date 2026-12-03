import { Button } from "@/app/components/ui/button";
import { LuxiaArrowRightIcon } from "@/assets/icons";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import type { LuxiaToolDefinition } from "@/app/features/tools/types";
import { ToolHighlights } from "@/app/features/tools/ToolHighlights";
import { ToolIllustration } from "@/app/features/tools/ToolIllustration";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileStatus,
  HomeTileSurface,
  HomeTileText,
  HomeTileTitleAction,
  type HomeTileDensity,
} from "./HomeTileSurface";
import { CardArrow, GlyphChip, HOME_TILE_CTA_FOOTER, isNarrowCollection, HOME_TILE_FOCUS_RING, HomeTilePrimaryAction, OpenCue, plural, type HomeTileViewAll } from "./homeTileVisuals";
import { ChevronRight, Clock3 } from "lucide-react";
import type { ReactNode } from "react";
import { LuxiaProjectsIcon, LuxiaToolsGalleryIcon, LuxiaVirtualAssistantIcon } from "@/assets/icons";
import { ENABLE_HOME_TOOL_AVAILABILITY, ENABLE_REFINED_HOME_TOOL_TILES, ENABLE_REFINED_HOME_VIDGET_TILES } from "../homeAskLuxiaFlags";
import { useFittingCount, type HomeCollectionEmptyState } from "./CollectionHomeTile";
import { useId, useLayoutEffect, useRef, useState } from "react";

const STATUS_LABEL: Record<NonNullable<LuxiaToolDefinition["status"]>, string> = {
  beta: "Beta",
  available: "Available",
};

/**
 * Tool shortcut Home Tile (e.g. Writing Assistant). A launcher, not the tool:
 * Small opens from anywhere on the card; Medium and Large are product cards
 * with the tool's illustration, description, feature chips and an Open action.
 * Each size has its own composition (homeTileSurfaces.css); the scene is always
 * the tool's own drawing at its own 4:3 shape.
 */
export function ToolHomeTile(props: {
  tool: LuxiaToolDefinition;
  density: "small" | "medium" | "large";
  onOpen: () => void;
  /** Why this user can't run the tool yet (shown instead of Open). Only with ENABLE_HOME_TOOL_AVAILABILITY. */
  unavailableReason?: string;
}) {
  return ENABLE_REFINED_HOME_TOOL_TILES ? <RefinedToolHomeTile {...props} /> : <LegacyToolHomeTile {...props} />;
}

/** A tool the user can see but not run yet: the reason in place of the Open action. */
function ToolUnavailableNote({ reason }: { reason: string }) {
  return (
    <p className="min-w-0" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }} data-home-tool-unavailable="">
      {reason}
    </p>
  );
}

/** A tool's name where it can't be opened (no link). */
function ToolName({ name, size }: { name: string; size: TitleSize }) {
  return (
    <span className="block max-w-full min-w-0 truncate font-bold" style={{ ...TITLE[size], color: HT.text }} onPointerEnter={tooltipIfCut(name)}>{name}</span>
  );
}

/** At most this many tools appear inside a Tools collection; the rest are one View all tools away. */
export const TOOLS_COLLECTION_CARD_LIMIT = 2;
export const TOOLS_COLLECTION_ROW_LIMIT = 3;
export const TOOLS_COLLECTION_GRID_LIMIT = 4;

export type ToolsCollectionLayout = "rows" | "stack" | "cards" | "grid";

/**
 * How a Tools collection composes its tools, from the tile's size, the number of tools and the room
 * it has (pure, so it holds for any inventory). Small: compact rows. Medium: stacked rows. Two-thirds:
 * the Tools page's product cards side by side for up to two tools, a two-column list beyond that,
 * and the Medium stack when the tile is too narrow. Never more than fits; View all covers the rest.
 */
export function toolsCollectionComposition(
  density: "small" | "medium" | "two-thirds",
  n: number,
  width: number,
  capped = ENABLE_HOME_TOOL_AVAILABILITY,
): { layout: ToolsCollectionLayout; shown: number } {
  if (!capped) {
    const sideBySide = width === 0 || width >= n * 230 + (n - 1) * 12;
    if (density === "small") return { layout: "rows", shown: n };
    if (density === "medium" || !sideBySide) return { layout: "stack", shown: n };
    return { layout: "cards", shown: n };
  }
  if (density === "small") return { layout: "rows", shown: Math.min(n, TOOLS_COLLECTION_ROW_LIMIT) };
  if (density === "medium") return { layout: "stack", shown: Math.min(n, TOOLS_COLLECTION_ROW_LIMIT) };
  if (n <= TOOLS_COLLECTION_CARD_LIMIT) {
    const fits = width === 0 || width >= n * 230 + (n - 1) * 12;
    return fits ? { layout: "cards", shown: n } : { layout: "stack", shown: n };
  }
  const twoColumns = width === 0 || width >= 2 * 260 + 12;
  return twoColumns
    ? { layout: "grid", shown: Math.min(n, TOOLS_COLLECTION_GRID_LIMIT) }
    : { layout: "stack", shown: Math.min(n, TOOLS_COLLECTION_ROW_LIMIT) };
}

/** The previous design (flag off); kept for rollback. */
export function LegacyToolHomeTile({
  tool,
  density,
  onOpen,
}: {
  tool: LuxiaToolDefinition;
  density: "small" | "medium" | "large";
  onOpen: () => void;
  /** Ignored by the previous design (flag rollback keeps its behaviour). */
  unavailableReason?: string;
}) {
  const status = tool.status ? STATUS_LABEL[tool.status] : undefined;
  const corner = { icon: (size: number) => <LuxiaToolIcon toolId={tool.id} size={size} /> };

  if (density === "small") {
    // A launcher; the whole card opens the tool. On the grid the scene sits in a band above the name
    // (the card is taller than it is wide enough for a split); stacked, beside it.
    return (
      <HomeTileSurface density="small" label={`Tool ${tool.name}`} corner={corner}>
        <div className="lx-tool-mini" data-tool={tool.id}>
          <div className="lx-tool-mini__band" data-tool-tile-illustration="" aria-hidden>
            <ToolIllustration toolId={tool.id} className="lx-tool-mini__art" />
          </div>
          <div className="lx-tool-mini__body">
            <div className={`lx-tool-mini__title ${HOME_TILE_CORNER_CLEARANCE.small}`}>
              <HomeTileTitleAction title={tool.name} onOpen={onOpen} ariaLabel={`Open ${tool.name}`} stretched size="dense" />
            </div>
            <HomeTileText lines={2}>{tool.description}</HomeTileText>
            <div className="lx-tool-mini__open flex min-w-0 items-center justify-between gap-2">
              {status ? <HomeTileStatus>{status}</HomeTileStatus> : <span />}
              <span className="ml-auto luxia-type-label-small" style={{ color: HT.link }}>Open</span>
              <CardArrow />
            </div>
          </div>
        </div>
      </HomeTileSurface>
    );
  }

  // A product card: the tool's own scene (shared registry, the same drawing as on the Tools page) on a
  // soft panel that bleeds to the card's edges, and the name, description, feature chips and Open.
  // homeTileSurfaces.css puts the panel beside the text in Large (and stacked) cards and above it in
  // Medium ones, whose grid slot is tall rather than wide.
  return (
    <HomeTileSurface density="medium" label={`Tool ${tool.name}`} corner={corner}>
      <div className="lx-tool-tile" data-tool={tool.id} data-size={density}>
        <div className="lx-tool-tile__layout">
          <div className="lx-tool-tile__panel" data-tool-tile-illustration="" aria-hidden>
            <ToolIllustration toolId={tool.id} className="lx-tool-tile__art" />
          </div>
          <div className="lx-tool-tile__content">
            <div className="min-w-0 space-y-1">
              <div className="lx-tool-tile__title flex min-w-0 items-center gap-2">
                <HomeTileTitleAction title={tool.name} onOpen={onOpen} ariaLabel={`Open ${tool.name}`} />
                {status ? <HomeTileStatus>{status}</HomeTileStatus> : null}
              </div>
              <HomeTileText lines={2}>{tool.description}</HomeTileText>
            </div>
            <ToolHighlights tool={tool} />
            <div>
              <Button type="button" variant="primary" size="compact" onClick={onOpen} aria-label={`Open ${tool.name}`}>
                Open {tool.name}
                <LuxiaArrowRightIcon size={13} color="currentColor" aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

// =============================================================================================
// Refined Tools and Vidgets illustrations (ENABLE_REFINED_HOME_TOOL_TILES /
// ENABLE_REFINED_HOME_VIDGET_TILES). Same family as the Chat, Project and Dashboard drawings:
// 140 × 104, a soft halo, layered rounded surfaces in Luxia purples with a cool blue accent, no
// numbers, no decorative marks. Decorative (aria-hidden).
// =============================================================================================

/** The Luxia star (src/assets/brand/Star.svg), as vector geometry: 26 × 32, centred at (12.67, 15.93). */
const LUXIA_STAR_PATH =
  "M12.6678 15.9346V3.73185L16.4181 0V11.1425L12.6785 15.9134L17.4728 12.2027H25.3356L21.596 15.924H12.6678V15.9346ZM12.6678 15.9346V28.1373L8.92818 31.8586V20.716L12.6571 15.9452L7.86277 19.6664H0L3.73961 15.9452H12.6678V15.9346Z";

/**
 * The Vidget: Luxia's AI Assistant character — a floating sphere (white to lavender, purple shading to
 * the lower right) with a dark rounded face display (two eyes, a small smile), a short antenna, an
 * orbital ring that passes behind and in front of the sphere with the Luxia star on its front, and a
 * soft floating shadow. Transparent background. Decorative only: it never signals a Vidget's status.
 * Per-instance gradient ids (several Vidgets share a page). Appearance via CSS variables:
 * --home-vidget-art-shadow, --home-vidget-ring (set on the Featured surface).
 */
export function VidgetArt({ className = "" }: { className?: string; empty?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `vidget-${name}-${uid}`;
  const url = (name: string) => `url(#${id(name)})`;
  // Geometry (viewBox 140 × 104): sphere centre (70, 56), radius 33; ring tilted −16° around (70, 58).
  const ring = { cx: 70, cy: 58, rx: 50, ry: 13.5, tilt: -16 };
  const star = { x: 96, y: 66, s: 0.92 };
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-home-vidget-art="assistant">
      <defs>
        <radialGradient id={id("body")} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.42" stopColor="#F1EBFD" />
          <stop offset="0.78" stopColor="var(--luxia-purple-10)" />
          <stop offset="1" stopColor="var(--luxia-purple-30)" />
        </radialGradient>
        <radialGradient id={id("shade")} cx="0.78" cy="0.84" r="0.62">
          <stop offset="0" stopColor="var(--luxia-purple-50)" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="var(--luxia-purple-40)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--luxia-purple-40)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("face")} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#4A2F86" />
          <stop offset="1" stopColor="var(--luxia-purple-70)" />
        </linearGradient>
        <radialGradient id={id("tip")} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="var(--luxia-purple-30)" />
          <stop offset="1" stopColor="var(--luxia-purple-60)" />
        </radialGradient>
        <linearGradient id={id("stem")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--luxia-purple-50)" />
          <stop offset="1" stopColor="var(--luxia-purple-60)" />
        </linearGradient>
        <linearGradient id={id("ring-front")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--home-vidget-ring, var(--luxia-purple-40))" />
          <stop offset="0.45" stopColor="#EDE5FC" />
          <stop offset="0.8" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="var(--home-vidget-ring, var(--luxia-purple-40))" />
        </linearGradient>
        <radialGradient id={id("shadow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="var(--home-vidget-art-shadow, var(--luxia-purple-40))" stopOpacity="0.42" />
          <stop offset="1" stopColor="var(--home-vidget-art-shadow, var(--luxia-purple-40))" stopOpacity="0" />
        </radialGradient>
        <filter id={id("star-glow")} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0.4" dy="0.8" stdDeviation="1" floodColor="#5A3AA8" floodOpacity="0.45" />
        </filter>
        {/* The ring's front half (below its long axis, in the ring's own tilted frame). */}
        <clipPath id={id("front")}>
          <rect x={ring.cx - ring.rx - 4} y={ring.cy} width={ring.rx * 2 + 8} height={ring.ry + 6} transform={`rotate(${ring.tilt} ${ring.cx} ${ring.cy})`} />
        </clipPath>
        <clipPath id={id("sphere")}>
          <circle cx="70" cy="56" r="33" />
        </clipPath>
      </defs>
      {/* Floating shadow. */}
      <ellipse cx="70" cy="98" rx="27" ry="3.6" fill={url("shadow")} />
      {/* Ring, back half (behind the sphere). */}
      <ellipse cx={ring.cx} cy={ring.cy} rx={ring.rx} ry={ring.ry} transform={`rotate(${ring.tilt} ${ring.cx} ${ring.cy})`} fill="none" stroke="var(--home-vidget-ring, var(--luxia-purple-40))" strokeWidth="2.6" />
      {/* Antenna. */}
      <rect x="72.2" y="13" width="3.6" height="12" rx="1.8" fill={url("stem")} />
      <circle cx="74" cy="12" r="5.4" fill={url("tip")} />
      <circle cx="72.4" cy="10.3" r="1.6" fill="#FFFFFF" fillOpacity="0.55" />
      {/* Sphere: body, lower-right shading, rim and highlight. */}
      <circle cx="70" cy="56" r="33" fill={url("body")} />
      <circle cx="70" cy="56" r="33" fill={url("shade")} />
      <circle cx="70" cy="56" r="32.4" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" clipPath={url("sphere")} />
      <ellipse cx="57" cy="33" rx="11" ry="5.5" transform="rotate(-28 57 33)" fill="#FFFFFF" fillOpacity="0.7" />
      {/* Face display. */}
      <rect x="44" y="37" width="46" height="31" rx="15.5" fill={url("face")} />
      <rect x="47" y="38.6" width="40" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.07" />
      <ellipse cx="57.5" cy="50" rx="3" ry="4.1" fill="#FFFFFF" fillOpacity="0.96" />
      <ellipse cx="76.5" cy="50" rx="3" ry="4.1" fill="#FFFFFF" fillOpacity="0.96" />
      <path d="M62.2 57.6 Q67 61.6 71.8 57.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.92" strokeWidth="2.3" strokeLinecap="round" />
      {/* Ring, front half (over the sphere). */}
      <ellipse cx={ring.cx} cy={ring.cy} rx={ring.rx} ry={ring.ry} transform={`rotate(${ring.tilt} ${ring.cx} ${ring.cy})`} fill="none" stroke={url("ring-front")} strokeWidth="2.8" clipPath={url("front")} />
      {/* The Luxia star on the front of the ring (a soft purple shadow keeps it legible on the sphere). */}
      <path d={LUXIA_STAR_PATH} transform={`translate(${star.x - 12.67 * star.s} ${star.y - 15.93 * star.s}) scale(${star.s})`} fill="#FFFFFF" filter={url("star-glow")} />
    </svg>
  );
}


// =============================================================================================
// Shared pieces for the refined Tool and Vidget tiles (same anatomy as Chat / Project / Dashboard).
// =============================================================================================

/** Featured surface: the family's softer shadow and lighter illustration halo. */
const ENTITY_TILE_CLASS = [
  "data-[home-tile-surface=featured]:[--home-tile-shadow:0_2px_10px_rgba(16,5,32,0.16)]!",
  "data-[home-tile-surface=featured]:[--home-tile-hover-shadow:0_4px_16px_rgba(16,5,32,0.22),0_0_0_1px_rgba(198,177,245,0.24)]!",
  "data-[home-tile-surface=featured]:[--home-project-art-halo:rgba(198,177,245,0.14)]",
  // Vidget character on the dark surface: a lighter ring, a darker floating shadow.
  "data-[home-tile-surface=featured]:[--home-vidget-ring:var(--luxia-purple-30)]",
  "data-[home-tile-surface=featured]:[--home-vidget-art-shadow:#05010D]",
].join(" ");
/** Card / row whose stretched name link is its one destination; focus shows on the whole card. */
const STRETCH = "relative has-[[data-home-entity-link]:focus-visible]:ring-2 has-[[data-home-entity-link]:focus-visible]:ring-[var(--luxia-border-focus)]";
const STRETCH_LINK = "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";
const PANEL = "group/entity relative flex h-full w-full min-w-0 rounded-[14px] bg-[var(--home-tile-panel)] transition-colors hover:bg-[var(--home-tile-panel-hover)]";
const META = { fontSize: 12, lineHeight: "16px" } as const;
const TITLE = {
  hero: { fontSize: 28, lineHeight: "34px", letterSpacing: "-0.02em" },
  lg: { fontSize: 20, lineHeight: "26px", letterSpacing: "-0.005em" },
  md: { fontSize: 17, lineHeight: "22px", letterSpacing: "-0.005em" },
  sm: { fontSize: 14, lineHeight: "19px", letterSpacing: "-0.005em" },
  xs: { fontSize: 13, lineHeight: "18px", letterSpacing: "0" },
} as const;
type TitleSize = keyof typeof TITLE;

function tooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

function Overline({ children, after }: { children: string; after?: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="uppercase" style={{ fontSize: 11, lineHeight: "14px", letterSpacing: "0.08em", fontWeight: 600, color: HT.secondary }}>{children}</span>
      {after}
    </span>
  );
}

/** The entity's name as its card's one link (stretched over the card / row). */
function NameLink({ name, onOpen, ariaLabel, size, lines = 1 }: { name: string; onOpen: () => void; ariaLabel: string; size: TitleSize; lines?: 1 | 2 }) {
  return (
    <button type="button" onClick={onOpen} aria-label={ariaLabel} className={`block max-w-full min-w-0 text-left font-bold ${STRETCH_LINK}`} style={{ ...TITLE[size], color: HT.text, overflowWrap: "anywhere" }} data-home-entity-link="">
      <span className={lines === 2 ? "line-clamp-2" : "block truncate"} onPointerEnter={tooltipIfCut(name)}>{name}</span>
    </button>
  );
}

function Chevron({ size = 14 }: { size?: number }) {
  return (
    <span aria-hidden className="pointer-events-none inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2.2} className="transition-transform duration-150 group-hover/entity:translate-x-0.5" />
    </span>
  );
}

function Description({ text, lines }: { text?: string; lines: 1 | 2 | 3 }) {
  if (!text?.trim()) return null;
  return (
    <p className={`${lines === 1 ? "line-clamp-1" : lines === 2 ? "line-clamp-2" : "line-clamp-3"} min-w-0`} style={{ fontSize: 13, lineHeight: "19px", color: HT.secondary, overflowWrap: "anywhere" }} onPointerEnter={tooltipIfCut(text)}>
      {text}
    </p>
  );
}

function useBoxWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, w };
}

/** Refined empty state for the Tools and Vidgets collections (each size). */
function EntityEmptyTile({ density, label, empty, art, corner }: { density: "small" | "medium" | "large" | "two-thirds" | "wide"; label: string; empty: HomeCollectionEmptyState; art: (className: string) => ReactNode; corner: { icon: (size: number) => ReactNode } }) {
  const surfaceDensity: HomeTileDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} corner={corner} className={`@container ${ENTITY_TILE_CLASS}`}>
        <div className={`flex min-h-0 min-w-0 flex-1 items-center gap-3 ${HOME_TILE_CORNER_CLEARANCE.small}`} data-home-entity-empty="">
          <span className="hidden @min-[13.5rem]:block">{art("w-[52px]")}</span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-bold" style={{ fontSize: 14, lineHeight: "19px", color: HT.text }}>{empty.title}</p>
            <p className="line-clamp-2" style={{ ...META, color: HT.secondary }}>{empty.body}</p>
          </div>
        </div>
      </HomeTileSurface>
    );
  }
  const wide = density === "wide" || density === "two-thirds";
  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={corner} className={ENTITY_TILE_CLASS}>
      <div className={`flex min-h-0 min-w-0 flex-1 items-center justify-center ${wide ? "gap-8" : "flex-col gap-3 text-center"}`} data-home-entity-empty="">
        {art(wide ? "w-[156px]" : "w-[124px]")}
        <div className={`flex min-w-0 flex-col ${wide ? "items-start" : "items-center"} gap-1.5`}>
          <p className="font-bold" style={{ fontSize: 18, lineHeight: "24px", color: HT.text }}>{empty.title}</p>
          <p className="max-w-[22rem]" style={{ fontSize: 13, lineHeight: "19px", color: HT.secondary }}>{empty.body}</p>
          {empty.action ? (
            <button type="button" onClick={empty.action.onClick} className={`relative z-[1] mt-1.5 inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold leading-[18px] transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`} style={{ borderColor: HT.chipBorder, color: HT.link }}>
              {empty.action.label}<ChevronRight size={14} strokeWidth={2.2} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
    </HomeTileSurface>
  );
}

// =============================================================================================
// Refined Tool tiles
// =============================================================================================

/**
 * One tool, in the original Tools-page identity (the source of truth): the tool's own approved scene
 * (ToolIllustration, the same drawing as on the Tools page) on its tinted stage, the description,
 * the tool's real capabilities as informational chips (ToolHighlights) and Open <tool>. The tile's
 * heading carries the name, so the card doesn't repeat it.
 * Small — a launcher: the scene thumbnail, the description, Open. The whole card opens the tool.
 * Medium — the stage across the top, then description, chips and Open (the Tools page's narrow card).
 * Large — description, chips and Open beside a full-height stage (the Tools page's wide card).
 */
function RefinedToolHomeTile({ tool, density, onOpen, unavailableReason }: { tool: LuxiaToolDefinition; density: "small" | "medium" | "large"; onOpen: () => void; unavailableReason?: string }) {
  const label = `Tool ${tool.name}`;
  const status = tool.status ? STATUS_LABEL[tool.status] : undefined;
  const statusChip = status ? <HomeTileStatus>{status}</HomeTileStatus> : null;
  const unavailable = ENABLE_HOME_TOOL_AVAILABILITY ? unavailableReason : undefined;
  if (density === "small" && unavailable) {
    // Visible but not runnable yet: the reason instead of Open, and no link.
    return (
      <HomeTileSurface density="small" label={label} className={ENTITY_TILE_CLASS}>
        <div className="lx-home-tool lx-home-tool--small" data-tool={tool.id} data-home-tool-layout="small" data-home-tool-variant="original" data-home-tool-state="unavailable">
          <span className="lx-home-tool__thumb" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></span>
          <span className="flex min-w-0 flex-1 flex-col justify-center self-stretch">
            <ToolUnavailableNote reason={unavailable} />
          </span>
        </div>
      </HomeTileSurface>
    );
  }
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} className={ENTITY_TILE_CLASS}>
        <div className={`lx-home-tool lx-home-tool--small group/entity ${STRETCH}`} data-tool={tool.id} data-home-tool-layout="small" data-home-tool-variant="original">
          <span className="lx-home-tool__thumb" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></span>
          <span className="flex min-w-0 flex-1 flex-col justify-between self-stretch">
            <span className="min-w-0">
              {statusChip ? <span className="mb-1 block">{statusChip}</span> : null}
              <span className="line-clamp-2" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}>{tool.description}</span>
            </span>
            <button type="button" onClick={onOpen} aria-label={`Open ${tool.name}`} className={`${STRETCH_LINK} flex min-w-0 items-center justify-between gap-2 text-left font-semibold`} style={{ fontSize: 13, lineHeight: "18px", color: HT.link }} data-home-entity-link="">
              <span className="truncate">Open</span>
              <Chevron size={16} />
            </button>
          </span>
        </div>
      </HomeTileSurface>
    );
  }
  const cta = unavailable
    ? <ToolUnavailableNote reason={unavailable} />
    : <HomeTilePrimaryAction label={`Open ${tool.name}`} onClick={onOpen} ariaLabel={`Open ${tool.name}`} data="data-home-tool-open" />;
  const body = (
    <div className="lx-home-tool__body">
      <div className="flex min-w-0 flex-col items-start gap-3">
        {statusChip}
        <p className="lx-home-tool__description">{tool.description}</p>
        <ToolHighlights tool={tool} />
      </div>
      <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>{cta}</div>
    </div>
  );
  return (
    <HomeTileSurface density={density} label={label} className={ENTITY_TILE_CLASS}>
      <div className={`lx-home-tool lx-home-tool--${density}`} data-tool={tool.id} data-home-tool-layout={density} data-home-tool-variant="original" data-home-tool-state={unavailable ? "unavailable" : "available"}>
        <div className="lx-home-tool__stage" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></div>
        {body}
      </div>
    </HomeTileSurface>
  );
}

export interface ToolsCollectionHomeTileProps {
  density: "small" | "medium" | "large" | "wide";
  twoThirds?: boolean;
  /** The tools this user can open (never invented). */
  tools: readonly LuxiaToolDefinition[];
  onOpen: (toolId: string) => void;
  label: string;
  /** The Tools page (the collection's own destination). */
  viewAll?: HomeTileViewAll;
  /** Why the user can't run a tool yet (undefined → it can be opened). */
  unavailable?: (toolId: string) => string | undefined;
}

/**
 * A tool as the Tools page shows it, for the rich Tools collection: its stage and scene, its mark and
 * name, the description and Open <tool>. The whole card opens the tool; both tools get equal weight.
 */
function ToolProductCard({ tool, onOpen, unavailable }: { tool: LuxiaToolDefinition; onOpen: () => void; unavailable?: string }) {
  if (unavailable) {
    return (
      <div className="lx-home-tool-card" data-tool={tool.id} data-home-tool-card="original" data-home-tool-state="unavailable">
        <div className="lx-home-tool-card__stage" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></div>
        <div className="lx-home-tool-card__body">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="lx-tool-card__glyph" aria-hidden><LuxiaToolIcon toolId={tool.id} size={16} /></span>
            <span className="min-w-0 flex-1"><ToolName name={tool.name} size="lg" /></span>
          </span>
          <p className="lx-home-tool__description">{tool.description}</p>
          {/* Same height as the Open action, so both cards' names and stages stay aligned. */}
          <div className={`mt-auto flex min-h-[58px] min-w-0 items-center pt-1 ${HOME_TILE_CTA_FOOTER}`}><ToolUnavailableNote reason={unavailable} /></div>
        </div>
      </div>
    );
  }
  return (
    <div className={`lx-home-tool-card group/entity ${STRETCH}`} data-tool={tool.id} data-home-tool-card="original">
      <div className="lx-home-tool-card__stage" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></div>
      <div className="lx-home-tool-card__body">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="lx-tool-card__glyph" aria-hidden><LuxiaToolIcon toolId={tool.id} size={16} /></span>
          <span className="min-w-0 flex-1"><NameLink name={tool.name} onOpen={onOpen} ariaLabel={`Open ${tool.name}`} size="lg" /></span>
        </span>
        <p className="lx-home-tool__description">{tool.description}</p>
        <div className={`mt-auto flex min-w-0 pt-1 ${HOME_TILE_CTA_FOOTER}`}><HomeTilePrimaryAction label={`Open ${tool.name}`} ariaLabel={`Open ${tool.name}`} proxy data="data-home-tool-open" /></div>
      </div>
    </div>
  );
}

/**
 * The Tools collection: the tools this user opens directly, with equal weight (not the catalog: that is
 * the Tools page, its View all). Composition by size and count: toolsCollectionComposition.
 * Small — compact rows (mark, name). Medium — stacked rows, each with its scene, name and description.
 * Two-thirds — the Tools page cards side by side (up to two tools), a two-column list beyond that.
 * (Large and Full width are not offered: two tool cards don't fill them without stretching. A saved
 * Large tile is shown at the nearest offered size and keeps its saved size; see saved-layout recovery.)
 */
function RefinedToolsCollectionHomeTile({ density: base, twoThirds = false, tools, onOpen, label, viewAll, unavailable }: ToolsCollectionHomeTileProps) {
  const density = (base === "large" || base === "wide") && twoThirds ? "two-thirds" : base === "large" || base === "wide" ? "two-thirds" : base;
  const corner = { icon: (size: number) => <LuxiaToolsGalleryIcon size={size} color="currentColor" /> };
  const box = useBoxWidth();
  if (tools.length === 0) {
    return (
      <EntityEmptyTile
        density={density}
        label={label}
        corner={corner}
        art={(c) => (
          <span className={`${c} flex items-center justify-center`} aria-hidden>
            <span className="flex size-14 items-center justify-center rounded-[16px]" style={{ background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}><LuxiaToolsGalleryIcon size={28} color="currentColor" /></span>
          </span>
        )}
        empty={{ title: "No tools available", body: "Luxia tools you can use appear here." }}
      />
    );
  }
  const surfaceDensity: HomeTileDensity = density === "two-thirds" ? "large" : density;
  const composition = toolsCollectionComposition(density, tools.length, box.w);
  const shown = tools.slice(0, composition.shown);
  const reasonFor = (toolId: string) => (ENABLE_HOME_TOOL_AVAILABILITY ? unavailable?.(toolId) : undefined);
  // The count and the collection's own action (the Tools page), at every size.
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[surfaceDensity]}`}>
      <p className="min-w-0 truncate" style={{ ...META, color: HT.secondary }}>{plural(tools.length, "Tool")}</p>
      {viewAll ? <OpenCue label={density === "small" ? viewAll.shortLabel ?? "View all" : viewAll.label} ariaLabel={viewAll.ariaLabel ?? viewAll.label} onClick={viewAll.onClick} className="-my-1 min-h-8 shrink-0 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]" /> : null}
    </div>
  );
  // One tool as a row (Medium stack and the Two-thirds list): scene thumbnail, name, description or
  // the reason it can't be opened yet. Rows share the height; more rows → one-line descriptions.
  const toolRow = (tool: LuxiaToolDefinition, lines: 1 | 2) => {
    const reason = reasonFor(tool.id);
    return (
      <div className={`${PANEL} ${reason ? "" : STRETCH} items-center gap-3.5 py-2.5 pl-2.5 pr-3.5`} data-tool={tool.id} data-home-tool-card="stack" data-home-tool-state={reason ? "unavailable" : "available"}>
        <span className="lx-home-tool__thumb lx-home-tool__thumb--row" aria-hidden><ToolIllustration toolId={tool.id} className="lx-home-tool__art" /></span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {reason ? <ToolName name={tool.name} size="md" /> : <NameLink name={tool.name} onOpen={() => onOpen(tool.id)} ariaLabel={`Open ${tool.name}`} size="md" />}
          {reason ? <ToolUnavailableNote reason={reason} /> : <Description text={tool.description} lines={lines} />}
        </span>
        {reason ? null : <Chevron size={16} />}
      </div>
    );
  };
  let content: ReactNode;
  if (composition.layout === "rows") {
    content = (
      <ul className="-mx-1.5 flex min-w-0 flex-col gap-px" aria-label={label}>
        {shown.map((tool) => {
          const reason = reasonFor(tool.id);
          return (
            <li key={tool.id} className="min-w-0" data-home-tool-state={reason ? "unavailable" : "available"}>
              <div className={`${reason ? "" : `group/entity ${STRETCH} hover:bg-[var(--home-tile-row-hover)]`} flex w-full min-w-0 items-center gap-2 rounded-[8px] px-1.5 py-1 transition-colors`} title={reason}>
                <GlyphChip size={22}><LuxiaToolIcon toolId={tool.id} size={12} /></GlyphChip>
                <span className="min-w-0 flex-1">{reason ? <ToolName name={tool.name} size="xs" /> : <NameLink name={tool.name} onOpen={() => onOpen(tool.id)} ariaLabel={`Open ${tool.name}`} size="xs" />}</span>
                {reason ? <span className="sr-only">{reason}</span> : <Chevron size={12} />}
              </div>
            </li>
          );
        })}
      </ul>
    );
  } else if (composition.layout === "stack") {
    content = (
      <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={label}>
        {shown.map((tool) => (
          <li key={tool.id} className="flex min-h-0 min-w-0 flex-1">{toolRow(tool, shown.length > 2 ? 1 : 2)}</li>
        ))}
      </ul>
    );
  } else if (composition.layout === "grid") {
    content = (
      <ul className="grid min-h-0 flex-1 grid-cols-2 gap-2.5" style={{ gridAutoRows: "minmax(0, 1fr)" }} aria-label={label}>
        {shown.map((tool) => (
          <li key={tool.id} className="flex min-h-0 min-w-0">{toolRow(tool, 2)}</li>
        ))}
      </ul>
    );
  } else {
    content = (
      <ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }} aria-label={label}>
        {shown.map((tool) => (
          <li key={tool.id} className="flex min-h-0 min-w-0"><ToolProductCard tool={tool} onOpen={() => onOpen(tool.id)} unavailable={reasonFor(tool.id)} /></li>
        ))}
      </ul>
    );
  }
  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={corner} className={`@container ${ENTITY_TILE_CLASS}`}>
      {header}
      <div ref={box.ref} className={`${density === "small" ? "mt-1" : "mt-3"} flex min-h-0 min-w-0 flex-1 flex-col`} data-home-tools-layout={density} data-home-tools-composition={composition.layout} data-home-tools-shown={shown.length} data-home-tools-total={tools.length}>
        {content}
      </div>
    </HomeTileSurface>
  );
}

/** Refined Tools collection (HomePage shows a plain list instead while ENABLE_REFINED_HOME_TOOL_TILES is off). */
export function ToolsCollectionHomeTile(props: ToolsCollectionHomeTileProps) {
  return <RefinedToolsCollectionHomeTile {...props} />;
}

// =============================================================================================
// Refined Vidget tiles
// =============================================================================================

/** One Vidget as Home tiles show it — only real, existing data. */
export interface HomeVidgetTileItem {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  /** "Web", "WhatsApp", "VoIP". */
  channel: string;
  /** "Draft", "Published", "Paused" (the Vidget's real status). */
  status: string;
  /** "Galaxy · 3 Constellations" or "Constellation · <name>" (the real source model). */
  source: string;
  /** "Galaxy" or "Constellation". */
  sourceKind: string;
  /** Short relative time, e.g. "2h ago". */
  updatedAt: string;
  /** What the primary action does for this user: the Vidget's settings, or the Project's Vidgets. */
  actionLabel: string;
  openLabel: string;
  onOpen: () => void;
  onOpenProject?: () => void;
}

const vidgetIcon = (size: number) => <LuxiaVirtualAssistantIcon size={size} color="currentColor" />;
const VIDGET_CORNER = { icon: vidgetIcon };

function VidgetMark({ size, strong = false }: { size: number; strong?: boolean }) {
  return <GlyphChip size={size} tone={strong ? "strong" : "default"}><LuxiaVirtualAssistantIcon size={Math.round(size * 0.52)} color="currentColor" /></GlyphChip>;
}

/** The Vidget's Project: a separate labelled link to Project Overview, or plain context. */
function VidgetProject({ item, link = true }: { item: HomeVidgetTileItem; link?: boolean }) {
  const inner = (<><LuxiaProjectsIcon size={13} color="currentColor" aria-hidden className="shrink-0" /><span className="min-w-0 truncate" onPointerEnter={tooltipIfCut(item.projectName)}>{item.projectName}</span></>);
  if (link && item.onOpenProject) {
    return (
      <button type="button" onClick={item.onOpenProject} aria-label={`Open Project ${item.projectName}`} className={`relative z-[1] -mx-1 inline-flex max-w-[calc(100%+0.5rem)] min-w-0 items-center gap-1.5 rounded-[8px] px-1 py-0.5 font-semibold transition-colors hover:bg-[var(--home-tile-row-hover)] hover:underline ${HOME_TILE_FOCUS_RING}`} style={{ ...META, color: HT.link }} data-home-vidget-project="">
        {inner}<ChevronRight size={12} strokeWidth={2.2} aria-hidden className="shrink-0" />
      </button>
    );
  }
  return <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...META, color: HT.secondary }}>{inner}</span>;
}

function VidgetUpdated({ item }: { item: HomeVidgetTileItem }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...META, color: HT.secondary }}>
      <Clock3 size={12} strokeWidth={2} aria-hidden className="shrink-0" style={{ color: HT.muted }} />
      {/* "Just now" / "Yesterday" read as part of the sentence; dates keep their own casing. */}
      <span className="truncate">{`Updated ${/^(Just now|Yesterday)$/.test(item.updatedAt) ? item.updatedAt.toLowerCase() : item.updatedAt}`}</span>
    </span>
  );
}

/** The Vidget's real facts as labelled rows (information only). */
function VidgetFacts({ item, columns = 1, withStatus = true }: { item: HomeVidgetTileItem; columns?: 1 | 2; withStatus?: boolean }) {
  // withStatus false where the status is already shown as a badge next to the update time.
  const facts = [
    { label: "Channel", value: item.channel },
    { label: "Source", value: item.source },
    ...(withStatus ? [{ label: "Status", value: item.status }] : []),
  ];
  return (
    <dl className={`grid min-w-0 gap-y-2 ${columns === 2 ? "grid-cols-2 gap-x-6" : "grid-cols-1"}`} data-home-vidget-facts="">
      {facts.map((fact) => (
        <div key={fact.label} className="flex min-w-0 items-baseline justify-between gap-3" style={{ fontSize: 13, lineHeight: "18px" }}>
          <dt className="shrink-0" style={{ color: HT.secondary }}>{fact.label}</dt>
          <dd className="min-w-0 truncate text-right font-semibold" style={{ color: HT.text }} onPointerEnter={tooltipIfCut(fact.value)}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * One Vidget. Small — VIDGET, the name, Project · channel, the illustration, the action.
 * Medium — the name large with the illustration, the Project link, status and update, its channel
 * and source, the action. Large — the illustration beside the header, the facts in two columns, the
 * action. Two-thirds — the Vidget on the left, its facts on the right.
 */
function RefinedVidgetHomeTile({ item, density, twoThirds = false }: { item: HomeVidgetTileItem; density: "small" | "medium" | "large"; twoThirds?: boolean }) {
  const label = `Vidget ${item.name}`;
  const status = <HomeTileStatus>{item.status}</HomeTileStatus>;
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} className={ENTITY_TILE_CLASS}>
        <div className={`group/entity ${STRETCH} -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1`} data-home-vidget-layout="small" data-home-vidget-variant="refined">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1">
              <Overline>Vidget</Overline>
              <div className="mt-0.5"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="md" lines={2} /></div>
              <p className="mt-0.5 flex min-w-0" style={{ ...META, color: HT.secondary }}>
                <span className="min-w-0 truncate">{item.projectName}</span>
                <span className="shrink-0 whitespace-pre">{` · ${item.channel}`}</span>
              </p>
            </div>
            <VidgetArt className="-mr-1 -mt-0.5 w-[58px]" />
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="font-semibold" style={{ fontSize: 13, lineHeight: "18px", color: HT.link }}>{item.actionLabel}</span>
            <Chevron size={16} />
          </div>
        </div>
      </HomeTileSurface>
    );
  }
  const cta = <HomeTilePrimaryAction label={item.actionLabel} onClick={item.onOpen} ariaLabel={item.openLabel} data="data-home-vidget-open" />;
  const meta = (<span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><VidgetUpdated item={item} />{status}</span>);
  if (density === "medium") {
    return (
      <HomeTileSurface density="medium" label={label} className={`@container group/entity ${STRETCH} ${ENTITY_TILE_CLASS}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3" data-home-vidget-layout="medium" data-home-vidget-variant="refined">
          <div className="min-w-0">
            <div className="flex min-w-0 items-start gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Overline>Vidget</Overline>
                <NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="hero" lines={2} />
              </div>
              <VidgetArt className="-mr-1 mt-1 w-[84px] @max-[19rem]:w-[68px]" />
            </div>
            <div className="mt-1.5"><VidgetProject item={item} /></div>
            <div className="mt-1.5">{meta}</div>
          </div>
          <div className="border-t pt-2.5" style={{ borderColor: HT.divider }}>
            <dl className="grid min-w-0 grid-cols-1 gap-y-1.5" style={{ fontSize: 13, lineHeight: "18px" }}>
              <div className="flex min-w-0 items-baseline justify-between gap-3"><dt style={{ color: HT.secondary }}>Channel</dt><dd className="truncate font-semibold" style={{ color: HT.text }}>{item.channel}</dd></div>
              <div className="flex min-w-0 items-baseline justify-between gap-3"><dt style={{ color: HT.secondary }}>Source</dt><dd className="min-w-0 truncate text-right font-semibold" style={{ color: HT.text }} onPointerEnter={tooltipIfCut(item.source)}>{item.source}</dd></div>
            </dl>
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>{cta}</div>
        </div>
      </HomeTileSurface>
    );
  }
  if (!twoThirds) {
    return (
      <HomeTileSurface density="large" label={label} className={`@container group/entity ${STRETCH} ${ENTITY_TILE_CLASS}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3" data-home-vidget-layout="large" data-home-vidget-variant="refined">
          <div className="flex min-w-0 items-start gap-4">
            <VidgetArt className="-ml-1 w-[96px] @min-[30rem]:w-[120px]" />
            <div className="min-w-0 flex-1">
              <Overline>Vidget</Overline>
              <div className="mt-0.5"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="hero" lines={2} /></div>
              <div className="mt-1"><VidgetProject item={item} /></div>
              <div className="mt-1">{meta}</div>
            </div>
          </div>
          <div className="border-t pt-3" style={{ borderColor: HT.divider }}><VidgetFacts item={item} withStatus={false} /></div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>{cta}</div>
        </div>
      </HomeTileSurface>
    );
  }
  return (
    <HomeTileSurface density="large" label={label} className={`@container group/entity ${STRETCH} ${ENTITY_TILE_CLASS}`}>
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @min-[33rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[33rem]:gap-6" data-home-vidget-layout="two-thirds" data-home-vidget-variant="refined">
        <div className="flex min-w-0 flex-col justify-between gap-3">
          {/* Two columns: the identity group (character, label, name, Project, updated) sits as one block
              toward the centre of the left column; its contents stay left-aligned. */}
          <div className="min-w-0 @min-[33rem]:mx-auto @min-[33rem]:w-fit @min-[33rem]:max-w-full" data-home-vidget-identity="">
            <VidgetArt className="-ml-1 w-[112px]" />
            <div className="mt-2"><Overline>Vidget</Overline></div>
            <div className="mt-0.5"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="hero" lines={2} /></div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><VidgetProject item={item} /><VidgetUpdated item={item} /></div>
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>{cta}</div>
        </div>
        <div className="flex min-w-0 flex-col justify-center rounded-[14px] px-4 py-3.5" style={{ background: HT.panel }}>
          <p className="mb-2.5 uppercase" style={{ fontSize: 11, lineHeight: "14px", letterSpacing: "0.06em", fontWeight: 600, color: HT.secondary }}>About this Vidget</p>
          <VidgetFacts item={item} />
        </div>
      </div>
    </HomeTileSurface>
  );
}

export function VidgetHomeTile(props: { item: HomeVidgetTileItem; density: "small" | "medium" | "large"; twoThirds?: boolean }) {
  return <RefinedVidgetHomeTile {...props} />;
}

// Vidgets collection ---------------------------------------------------------------------------

type VidgetsDensity = "small" | "medium" | "large" | "two-thirds" | "wide";
type VidgetsComposition = "single" | "featured" | "spotlight" | "stack" | "row" | "featured-stack" | "featured-list" | "grid" | "list";

/** The same composition rules as the Projects and Dashboards collections. */
function vidgetsComposition(density: VidgetsDensity, n: number): VidgetsComposition {
  switch (density) {
    case "small": return n === 1 ? "single" : "list";
    case "medium": return n === 1 ? "featured" : n <= 3 ? "stack" : "list";
    case "large": return n === 1 ? "spotlight" : n === 2 ? "row" : n <= 4 ? "featured-stack" : "featured-list";
    case "two-thirds": return n === 1 ? "spotlight" : n <= 3 ? "row" : n === 4 ? "featured-stack" : "featured-list";
    case "wide": return n === 1 ? "spotlight" : "grid";
  }
}
const VIDGET_OFFER: Record<VidgetsDensity, number> = { small: 3, medium: 5, large: 5, "two-thirds": 5, wide: 8 };
const CARD_MIN = 220;
const GAP = 12;
function wideRows(n: number, width: number): number[] {
  const columns = Math.max(1, Math.min(4, Math.floor((width + GAP) / (CARD_MIN + GAP)) || 4));
  if (n <= columns) return [n];
  const total = Math.min(n, columns * 2);
  const top = Math.min(columns, Math.ceil(total / 2));
  return [top, total - top];
}
const HIGHLIGHT_RING = { boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-24)" };

function VidgetRow({ item, variant, highlight = false }: { item: HomeVidgetTileItem; variant: "compact" | "regular" | "narrow"; highlight?: boolean }) {
  const compact = variant === "compact";
  const narrow = variant === "narrow";
  const context = `${item.projectName} · ${item.channel}`;
  return (
    <div className={`group/entity ${STRETCH} flex w-full min-w-0 items-center transition-colors ${compact ? "gap-2 rounded-[8px] px-1.5 py-px" : narrow ? "gap-2.5 rounded-[12px] px-2 py-1.5" : "gap-3 rounded-[12px] px-2.5 py-2"} ${highlight ? "bg-[var(--home-tile-panel)] hover:bg-[var(--home-tile-panel-hover)]" : "hover:bg-[var(--home-tile-row-hover)]"}`} data-home-vidget-row="">
      <VidgetMark size={compact ? 20 : narrow ? 30 : 34} strong={highlight} />
      <span className="min-w-0 flex-1">
        <NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size={compact ? "xs" : "sm"} />
        {!compact ? <span className="mt-0.5 block truncate" style={{ ...META, color: HT.secondary }} onPointerEnter={tooltipIfCut(context)}>{narrow ? `${item.projectName} · ${item.updatedAt}` : context}</span> : null}
      </span>
      {!narrow && !compact ? <span className="w-[58px] shrink-0 text-right tabular-nums" style={{ ...META, color: HT.secondary }}>{item.updatedAt}</span> : null}
      <Chevron size={compact ? 12 : 14} />
    </div>
  );
}

function VidgetStackCard({ item, rich, highlight }: { item: HomeVidgetTileItem; rich: boolean; highlight: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-center gap-3 px-3.5 py-2.5`} style={highlight ? HIGHLIGHT_RING : undefined} data-home-vidget-card="stack">
      <VidgetMark size={rich ? 40 : 34} strong={highlight} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size={rich ? "md" : "sm"} />
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5" style={{ ...META, color: HT.secondary }}>
          <VidgetProject item={item} link={false} />
          <span>{item.channel}</span>
          {rich ? <span>{item.status}</span> : null}
        </span>
      </span>
      <Chevron size={16} />
    </div>
  );
}

function VidgetCardFooter({ item }: { item: HomeVidgetTileItem }) {
  return (
    <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
      <VidgetUpdated item={item} />
      <Chevron size={16} />
    </span>
  );
}

function VidgetTallCard({ item, highlight }: { item: HomeVidgetTileItem; highlight: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} flex-col gap-2.5 px-4 py-3.5`} style={highlight ? HIGHLIGHT_RING : undefined} data-home-vidget-card="tall">
      <span className="flex min-w-0 items-start gap-2.5">
        <VidgetMark size={38} strong={highlight} />
        <span className="min-w-0 flex-1 pt-0.5"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="md" lines={2} /></span>
      </span>
      <VidgetProject item={item} link={false} />
      <span className="min-h-0 flex-1"><VidgetFacts item={item} /></span>
      <VidgetCardFooter item={item} />
    </div>
  );
}

function VidgetCompactCard({ item, highlight }: { item: HomeVidgetTileItem; highlight: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} flex-col justify-between gap-1.5 px-3.5 py-2.5`} style={highlight ? HIGHLIGHT_RING : undefined} data-home-vidget-card="compact">
      <span className="flex min-w-0 items-start gap-2.5">
        <VidgetMark size={28} strong={highlight} />
        <span className="min-w-0 flex-1 pt-0.5"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="md" /></span>
      </span>
      <span className="truncate" style={{ ...META, color: HT.secondary }}>{`${item.projectName} · ${item.channel} · ${item.status}`}</span>
      <VidgetCardFooter item={item} />
    </div>
  );
}

function FeaturedVidget({ item, roomy }: { item: HomeVidgetTileItem; roomy: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} @container/featured flex-col gap-2.5 px-3.5 pt-3.5 ${HOME_TILE_CTA_FOOTER}`} data-home-vidget-lead="">
      <span className="flex min-w-0 items-start gap-2">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Overline after={<HomeTileStatus>{item.status}</HomeTileStatus>}>Vidget</Overline>
          <NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size="lg" lines={2} />
          <VidgetUpdated item={item} />
        </span>
        <VidgetArt className={`-mr-1 shrink-0 ${roomy ? "w-[70px] @min-[17.5rem]/featured:w-[96px]" : "w-[60px] @min-[17.5rem]/featured:w-[78px]"}`} />
      </span>
      <span className="flex min-w-0 flex-col gap-1.5 border-t pt-2" style={{ borderColor: HT.divider }}>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><VidgetProject item={item} /><span style={{ ...META, color: HT.secondary }}>{item.channel}</span></span>
        {roomy ? <span className="truncate" style={{ ...META, color: HT.secondary }}>{item.source}</span> : null}
      </span>
      <span className="mt-auto flex shrink-0"><HomeTilePrimaryAction label={item.actionLabel} ariaLabel={item.openLabel} proxy data="data-home-vidget-open" /></span>
    </div>
  );
}

function VidgetSpotlight({ item, wide }: { item: HomeVidgetTileItem; wide: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-stretch justify-center px-6 pt-5 ${HOME_TILE_CTA_FOOTER}`} data-home-vidget-lead="" data-home-vidget-card="spotlight">
      <div className={`flex w-full min-w-0 items-stretch ${wide ? "max-w-[60rem] gap-10" : "gap-6"}`}>
        <VidgetArt className={`shrink-0 self-center ${wide ? "w-[200px]" : "w-[136px]"}`} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span aria-hidden className="mt-auto" />
          <Overline after={<HomeTileStatus>{item.status}</HomeTileStatus>}>Vidget</Overline>
          <span className="mt-1 block"><NameLink name={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} size={wide ? "hero" : "lg"} lines={2} /></span>
          <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><VidgetProject item={item} /><VidgetUpdated item={item} /></span>
          <span className={`mt-2.5 block border-t pt-2.5 ${wide ? "max-w-[34rem]" : ""}`} style={{ borderColor: HT.divider }}><VidgetFacts item={item} columns={wide ? 2 : 1} /></span>
          <span className={`mt-auto flex pt-3 ${wide ? "max-w-[22rem]" : ""}`}><HomeTilePrimaryAction label={item.actionLabel} ariaLabel={item.openLabel} proxy data="data-home-vidget-open" /></span>
        </div>
      </div>
    </div>
  );
}

export interface VidgetsCollectionHomeTileProps {
  density: "small" | "medium" | "large" | "wide";
  twoThirds?: boolean;
  items: readonly HomeVidgetTileItem[];
  label: string;
  empty: HomeCollectionEmptyState;
  /** The collection's own action (View all Vidgets, or Browse Projects across Projects), shown whenever it has Vidgets. */
  viewAll?: HomeTileViewAll;
}

/** Vidgets collection: adaptive compositions by size and count (as Projects and Dashboards). */
export function VidgetsCollectionHomeTile({ density: base, twoThirds = false, items, label, empty, viewAll }: VidgetsCollectionHomeTileProps) {
  const box = useBoxWidth();
  const sizeDensity: VidgetsDensity = base === "large" && twoThirds ? "two-thirds" : base;
  // Narrower than a Medium tile's content (the stacked Home on a phone): use the Medium composition,
  // designed for that space, instead of squeezing a Large / Two-thirds / Full width one.
  const density: VidgetsDensity = isNarrowCollection(sizeDensity, box.w) ? "medium" : sizeDensity;
  const n = items.length;
  const composition = vidgetsComposition(density, Math.max(1, n));
  const listItems = composition === "featured-list" ? items.slice(1) : composition === "list" ? items : [];
  const candidate = Math.min(listItems.length, VIDGET_OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `vidgets-refined|${density}|${composition}|${items.map((item) => item.id).join(",")}`);
  if (n === 0) return <EntityEmptyTile density={density} label={label} corner={VIDGET_CORNER} art={(c) => <VidgetArt empty className={c} />} empty={empty} />;
  const rows = composition === "grid" ? wideRows(n, box.w || 1200) : [];
  const shown = composition === "list" ? fitting : composition === "featured-list" ? 1 + fitting : composition === "grid" ? rows.reduce((a, r) => a + r, 0) : composition === "single" || composition === "featured" || composition === "spotlight" ? 1 : n;
  const projects = new Set(items.map((item) => item.projectId)).size;
  const surfaceDensity: HomeTileDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[surfaceDensity]}`}>
      <p className="min-w-0 truncate" style={{ ...META, color: HT.secondary }}>
        {density === "small" ? plural(n, "Vidget") : density === "medium" ? `${plural(n, "Vidget")} · ${plural(projects, "Project")}` : `${plural(n, "Vidget")} · ${plural(projects, "Project")} · recently updated first`}
      </p>
      {viewAll && n > 0 ? <OpenCue label={density === "small" ? viewAll.shortLabel ?? "View all" : viewAll.label} ariaLabel={viewAll.ariaLabel ?? viewAll.label} onClick={viewAll.onClick} className="-my-1 min-h-8 shrink-0 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]" /> : null}
    </div>
  );
  const listLabel = composition === "featured-list" ? `More ${label.toLowerCase()}` : label;
  const list = (variant: "compact" | "regular" | "narrow", highlightFirst: boolean) => (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className={`flex min-w-0 flex-col ${variant === "compact" ? "-mx-1.5 gap-px" : variant === "regular" ? "-mx-1 gap-1.5" : "-mx-1 gap-1"}`} aria-label={listLabel}>
        {listItems.slice(0, fitting).map((item, index) => (<li key={item.id} className="min-w-0"><VidgetRow item={item} variant={variant} highlight={highlightFirst && index === 0} /></li>))}
      </ul>
    </div>
  );
  let content: ReactNode;
  switch (composition) {
    case "single":
      content = (
        <div className={`group/entity ${STRETCH} flex min-w-0 flex-1 items-center gap-3 rounded-[10px] bg-[var(--home-tile-panel)] px-3 transition-colors hover:bg-[var(--home-tile-panel-hover)]`} data-home-vidget-lead="">
          <VidgetMark size={34} strong />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><NameLink name={items[0].name} onOpen={items[0].onOpen} ariaLabel={items[0].openLabel} size="sm" /><span className="truncate" style={{ ...META, color: HT.secondary }}>{`${items[0].projectName} · ${items[0].channel}`}</span></span>
          <Chevron size={16} />
        </div>
      );
      break;
    case "featured": content = <FeaturedVidget item={items[0]} roomy />; break;
    case "spotlight": content = <VidgetSpotlight item={items[0]} wide={density === "wide"} />; break;
    case "stack":
      content = (<ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>{items.map((item, index) => (<li key={item.id} className="flex min-h-0 min-w-0 flex-1"><VidgetStackCard item={item} rich={n === 2} highlight={index === 0} /></li>))}</ul>);
      break;
    case "row":
      content = (<ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label={listLabel}>{items.map((item, index) => (<li key={item.id} className="flex min-h-0 min-w-0"><VidgetTallCard item={item} highlight={index === 0} /></li>))}</ul>);
      break;
    case "featured-stack":
    case "featured-list":
      content = (
        <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 ${density === "two-thirds" ? "@md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @md:grid-rows-[minmax(0,1fr)] @md:gap-4" : "@sm:grid-cols-2 @sm:grid-rows-[minmax(0,1fr)]"}`}>
          <div className="flex min-h-0 min-w-0"><FeaturedVidget item={items[0]} roomy={density === "two-thirds"} /></div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {composition === "featured-stack"
              ? (<ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>{items.slice(1).map((item) => (<li key={item.id} className="flex min-h-0 min-w-0 flex-1"><VidgetStackCard item={item} rich={false} highlight={false} /></li>))}</ul>)
              : list(density === "large" ? "narrow" : "regular", false)}
          </div>
        </div>
      );
      break;
    case "grid": {
      let start = 0;
      const single = rows.length === 1;
      content = (
        <div className="flex min-h-0 flex-1 flex-col gap-3" role="list" aria-label={listLabel}>
          {rows.map((size, rowIndex) => {
            const rowItems = items.slice(start, start + size); start += size;
            return (
              <div key={rowIndex} className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {rowItems.map((item) => (<div key={item.id} role="listitem" className="flex min-h-0 min-w-0">{single ? <VidgetTallCard item={item} highlight={item.id === items[0].id} /> : <VidgetCompactCard item={item} highlight={item.id === items[0].id} />}</div>))}
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "list": content = list(density === "small" ? "compact" : density === "medium" ? "narrow" : "regular", true); break;
  }
  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={VIDGET_CORNER} className={`@container ${ENTITY_TILE_CLASS}`}>
      {header}
      <div ref={box.ref} className={`${density === "small" ? "mt-1" : "mt-3"} flex min-h-0 min-w-0 flex-1 flex-col`} data-home-vidgets-layout={density} data-home-vidgets-composition={composition} data-home-vidgets-shown={shown} data-home-vidgets-total={n}>
        {content}
      </div>
    </HomeTileSurface>
  );
}

export const REFINED_VIDGET_TILES = ENABLE_REFINED_HOME_VIDGET_TILES;
