import { ENABLE_REFINED_HOME_PROJECT_TILES, ENABLE_SIMPLIFIED_TILE_CONTROLS, ENABLE_TILE_CONTROLS_IN_HEADER } from "../homeAskLuxiaFlags";
import { useExpertLayout } from "@/app/features/core-ux/previewMode";

/** Edit controls in the tile heading (simplified toolbar + swatches together). */
const CONTROLS_IN_HEADER = ENABLE_SIMPLIFIED_TILE_CONTROLS && ENABLE_TILE_CONTROLS_IN_HEADER;
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, CircleMinus, GripVertical, Maximize2, MoreHorizontal, SlidersHorizontal, X } from "lucide-react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { Button } from "@/app/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/app/components/ui/dropdown-menu";
import {
  homeTileColumnPitch,
  homeTilePointerColumn,
  measureHomeTileFluidSize,
  snapHomeTileDrop,
  suggestHomeTileBesideFullWidth,
  type HomeTileRowBand,
} from "./dragGeometry";
import {
  HOME_TILE_GRID,
  HOME_TILE_SECTION_HEADER,
  HOME_TILE_SIZE_PRESETS,
  findHomeTileSizeByDimensions,
  homeTileBodyHeightPx,
} from "./grid";
import {
  analyzeHomeRowFit,
  homeTileMoveBlockedReason,
  moveHomeTileByKeyboard,
  placeHomeTileAt,
  resizeHomeTile,
  settleHomeTilesAfterMove,
  snapHomeTileSize,
  suggestHomeRowFill,
  type HomeRowFit,
  type HomeTileMoveDirection,
} from "./layoutOps";
import { HomeTileSectionHeader, type HomeTileSection } from "./HomeTileSectionHeader";
import { HomeTileSurfaceProvider } from "./HomeTileSurface";
import { placeHomeTiles } from "./placement";
import {
  getHomeTileBesideSizes,
  getHomeTileDefinition,
  homeTileHasQuickAppearance,
  homeTileIsLayeredCollection,
  getHomeTileFitSizes,
  getHomeTileSizeId,
  getHomeTileSurfaceStyle,
  homeTileHasOwnBottomSpacing,
  homeTileHidesSectionHeading,
  homeTileUsesCompactHeight,
  homeTileUsesContentHeight,
} from "./registry";
import type { HomeLayout, HomeTile, HomeTileSize, HomeTileSurfaceStyle } from "./types";
import { HOME_TILE_ADDED_EVENT, type HomeTileAddedDetail } from "./useHomeLayout";

/** Shown with an Undo action when a change did more than the user directly asked for. */
export interface HomeLayoutUndoNotice {
  title: string;
  description: string;
  /** Changes with the same key in quick succession share one Undo (e.g. arrow-key moves of one tile). */
  mergeKey?: string;
  /** Confirmation shown once undone, e.g. "Undone: Dashboards is back where it was." */
  undone?: string;
}

interface HomeTileGridProps {
  layout: HomeLayout;
  /** Renders one tile's content. Returning null hides the tile (outside editing). */
  renderTile: (tile: HomeTile) => ReactNode;
  editing?: boolean;
  /** Accessible, user-facing name for a tile (e.g. "Project · Project name 02"). */
  getTileLabel?: (tile: HomeTile) => string;
  onRemoveTile?: (tile: HomeTile) => void;
  /** Called with the new layout after a drag, resize, keyboard move or size change. */
  onLayoutChange?: (layout: HomeLayout, undo?: HomeLayoutUndoNotice) => void;
  /** Outer section heading for a tile; null when the tile renders its own Home section heading. */
  getTileSection?: (tile: HomeTile) => HomeTileSection | null;
  /** Configure Tile: choose a different item for a tile that shows one. */
  onConfigureTile?: (tile: HomeTile) => void;
  /** Quick appearance switcher (Customize Home): set one tile's appearance at once. */
  onSetTileSurface?: (tile: HomeTile, surface: HomeTileSurfaceStyle) => void;
}

/**
 * Customize-mode frame: a quiet outline drawn just outside the tile
 * (.luxia-home-tile-edit-frame), strengthening on hover and focus, so the
 * frame matches the visible tile and adds no inner padding. One control group
 * (style / item, size, remove) sits in the tile's heading row — or just above
 * a Full-width section — never over the card; resize grips sit on the edges.
 */
const EDIT_FRAME_STYLE: CSSProperties = {
  borderRadius: "var(--luxia-radius-12)",
};

const ACTIVE_FRAME_STYLE: CSSProperties = {
  ...EDIT_FRAME_STYLE,
  outline: "2px solid var(--luxia-purple-60)",
  outlineOffset: 3,
};

/** The lifted tile over a spot where it can't be dropped (releasing cancels the move). */
const INVALID_FRAME_STYLE: CSSProperties = {
  outline: "2px solid var(--luxia-error)",
  cursor: "not-allowed",
};

/** The dragged tile while it follows the pointer: lifted above the page on an opaque surface. */
const LIFTED_FRAME_STYLE: CSSProperties = {
  ...ACTIVE_FRAME_STYLE,
  background: "var(--luxia-surface-background)",
  boxShadow: "var(--luxia-shadow-xl)",
  cursor: "grabbing",
  willChange: "transform",
};

/** Size names in the Size menu, with how much of a row each takes. */
const SIZE_HINTS: Partial<Record<HomeTileSize, string>> = {
  small: "Quarter row",
  medium: "Third of a row",
  large: "Half row",
  "two-thirds": "Two-thirds of a row",
  wide: "Whole row",
  "wide-tall": ENABLE_REFINED_HOME_PROJECT_TILES ? "Whole row, taller section" : "Whole row",
};

/**
 * Releasing this far outside the tile area cancels the move (shown before
 * release) instead of clamping the tile to the nearest edge. Below the grid
 * is allowed further, so tiles can still be dropped into a new last row.
 */
const OUTSIDE_GRID_PX = { side: 48, top: 48, bottom: 200 } as const;

const KEY_DIRECTIONS: Record<string, HomeTileMoveDirection> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/** Mouse / pen movement (px) before a press on a tile body becomes a drag (a plain click never moves it). */
const DRAG_THRESHOLD_PX = 6;

/** Touch: hold a tile this long (moving less than the slop) to pick it up; moving sooner scrolls the page. */
const TOUCH_HOLD_MS = 300;
const TOUCH_HOLD_SLOP_PX = 8;

/**
 * While customizing, every tile's control group sits just above its frame, at
 * the right — never in the heading row, so headings keep their full width,
 * and never over the card, its corner icon or a section's own actions. Rows
 * get a little extra space above them in Customize mode only, so the group
 * clears the frame outline (offset 3px) and the tile above. Touch screens use
 * larger buttons, so they get more room.
 * - offset: how far above the frame the group's top sits (group height + 4px).
 * - extraTop: added to the row gap above each lower row.
 * - firstRowTop: grid padding above the first row.
 */
const EDIT_CONTROLS_SPACE = {
  pointer: { offset: 36, extraTop: 16, firstRowTop: 44 },
  touch: { offset: 50, extraTop: 24, firstRowTop: 56 },
} as const;
/** Inset from the frame's right edge, clear of the corner resize grip. */
const TILE_CONTROLS_INSET_PX = 12;
/** Full-width sections: further in, clear of the resize grips of a tile in the row above. */
const SECTION_CONTROLS_INSET_PX = 24;

/** True on coarse pointers (touch), where controls are larger. */
function useCoarsePointer(): boolean {
  const query = "(pointer: coarse)";
  const [coarse, setCoarse] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.(query).matches === true,
  );
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const update = () => setCoarse(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return coarse;
}

/** A resized tile glides from the size the user drew into its snapped size. */
const RESIZE_SETTLE_MS = 200;
const RESIZE_SETTLE_TRANSITION = [
  `transform ${RESIZE_SETTLE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
  `width ${RESIZE_SETTLE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
  `height ${RESIZE_SETTLE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
].join(", ");

type HomeTileResizeEdge = "left" | "right" | "bottom-left" | "bottom-right";
const RESIZE_EDGES: HomeTileResizeEdge[] = ["left", "right", "bottom-left", "bottom-right"];

/** Hit areas sit on the card's edges; the visible grip is small and brightens on hover. */
const RESIZE_HANDLE_CLASS: Record<HomeTileResizeEdge, string> = {
  left: "absolute -left-2 top-1/2 z-[3] flex h-14 w-4 -translate-y-1/2 cursor-ew-resize items-center justify-center",
  right: "absolute -right-2 top-1/2 z-[3] flex h-14 w-4 -translate-y-1/2 cursor-ew-resize items-center justify-center",
  "bottom-left": "absolute -bottom-2 -left-2 z-[3] flex size-5 cursor-nesw-resize items-center justify-center",
  "bottom-right": "absolute -bottom-2 -right-2 z-[3] flex size-5 cursor-nwse-resize items-center justify-center",
};
const RESIZE_GRIP_CLASS: Record<HomeTileResizeEdge, string> = {
  left: "h-8 w-1 rounded-full",
  right: "h-8 w-1 rounded-full",
  "bottom-left": "size-2.5 rounded-bl-[5px] border-b-2 border-l-2",
  "bottom-right": "size-2.5 rounded-br-[5px] border-b-2 border-r-2",
};
const TILE_ACTION_CLASS =
  "inline-flex size-7 items-center justify-center rounded-[8px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Resting a dragged tile over a Full-width tile's row for this long (moving
 * less than the slop) offers to shrink that tile so both fit side by side.
 * Passing over the row never resizes anything.
 */
const BESIDE_DWELL_MS = 400;
const BESIDE_DWELL_SLOP_PX = 24;

/** Neighbouring tiles glide to their new slots; the dragged tile settles into its slot on release. */
const REFLOW_TRANSITION = "transform 180ms cubic-bezier(0.2, 0, 0, 1)";

/**
 * While a fluid resize draws the tile at a free size, its card body must follow
 * the frame instead of holding its slot height; afterwards the held height comes
 * back unless React has already set a new one (the size changed).
 */
function releaseBodyHeight(body: HTMLElement) {
  if (body.dataset.homeTileHeldHeight === undefined) {
    body.dataset.homeTileHeldHeight = JSON.stringify([body.style.minHeight, body.style.height, body.style.flex]);
  }
  body.style.minHeight = "0px";
  body.style.height = "auto";
  body.style.flex = "1 1 0%";
}

function restoreBodyHeight(body: HTMLElement) {
  const saved = body.dataset.homeTileHeldHeight;
  if (saved === undefined) return;
  delete body.dataset.homeTileHeldHeight;
  const [minHeight, height, flex] = JSON.parse(saved) as [string, string, string];
  if (body.style.minHeight === "0px") body.style.minHeight = minHeight;
  if (body.style.height === "auto") body.style.height = height;
  if (body.style.flex === "1 1 0%") body.style.flex = flex;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/** Plain-words status of a row: complete, or how much room is left. */
function rowFitText(fit: HomeRowFit): string {
  if (fit.complete) return "Row complete";
  if (fit.free.length > 0) return `${fit.free.length} ${fit.free.length === 1 ? "column" : "columns"} free in this row`;
  return "Room left below a tile in this row";
}

/** Stable key for a preview's tile positions; renders happen only when it changes. */
function layoutPositionsKey(layout: HomeLayout): string {
  return layout.tiles.map((tile) => `${tile.id}:${tile.x},${tile.y},${tile.w},${tile.h}`).join("|");
}

/** Fill-row suggestions dismissed this session, by arrangement (sessionStorage). */
const FILL_DISMISSED_KEY = "luxia-home-fill-row-dismissed:v1";

function readDismissedFills(): string[] {
  try {
    const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(FILL_DISMISSED_KEY) : null;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

function writeDismissedFills(keys: string[]) {
  try {
    window.sessionStorage.setItem(FILL_DISMISSED_KEY, JSON.stringify(keys.slice(-20)));
  } catch {
    // Storage unavailable: the dismissal still holds for this page.
  }
}

/** How long a live-region message stays in the page after it is announced. */
const ANNOUNCEMENT_CLEAR_MS = 8000;
/** How long a newly added tile keeps its highlight. */
const ADDED_HIGHLIGHT_MS = 1600;
/**
 * Below this grid width (phones), a tile's edit controls sit on their own row above its heading: beside
 * the title they would leave it only a few characters.
 */
const CONTROLS_ROW_BELOW_PX = 560;
/**
 * Tiles narrower than this (px) get the slimmer Small-tile edit cluster (appearance in More options):
 * a Medium tile on a narrower grid (about 300px at 1280) otherwise leaves its title a few characters.
 */
const COMPACT_CLUSTER_BELOW_PX = 320;
/** Line height of a collection's title at the top of the heading band (edit controls centre on it). */
const COLLECTION_TITLE_LINE_PX = 28;
/** How long a note on a tile (blocked or cancelled move) stays visible. */
const TILE_NOTE_MS = 4000;

const MOVE_DIRECTIONS: HomeTileMoveDirection[] = ["left", "right", "up", "down"];
const MOVE_ICONS = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown } as const;

interface DragSession {
  tileId: string;
  mode: "move" | "resize";
  pointerType: string;
  /** Touch: press-and-hold timer before dragging a tile by its body starts. */
  holdTimer: number | null;
  /** Fluid resize from an edge or corner (resize mode only). Sizes are client px. */
  resize: {
    edge: HomeTileResizeEdge;
    startLeft: number;
    startWidth: number;
    startHeight: number;
    /** Height of the outer section heading above the card (0 when none). */
    headerPx: number;
    width: number;
    height: number;
    /** Preset the drawn size would snap to on release. */
    hint: HomeTileSize | null;
    moved: boolean;
  } | null;
  base: HomeLayout;
  pointerId: number;
  startX: number;
  startY: number;
  started: boolean;
  gridLeft: number;
  gridTop: number;
  gridWidth: number;
  grabOffsetX: number;
  grabOffsetY: number;
  /** Latest pointer position (client px), so the lifted tile can be re-positioned after a render. */
  pointerX: number;
  pointerY: number;
  /** Current translate of the lifted tile's frame, relative to its slot. */
  liftX: number;
  liftY: number;
  previewKey: string;
  /** Smaller sizes the dragged tile may take to fit beside a row, largest first. */
  fitSizes: Array<{ id: HomeTileSize; w: number; h: number }>;
  /** Size changes last announced ("" when none). */
  announcedFit: string;
  /** Resting over a Full-width tile's row; ready once the pointer has stayed for BESIDE_DWELL_MS. */
  dwell: { tileId: string; anchorX: number; anchorY: number; ready: boolean; timer: number } | null;
  bodyLeft: number;
  bodyTop: number;
  bands: HomeTileRowBand[];
  /** Latest preview; kept here so a fast release never commits a stale render. */
  preview: HomeLayout;
  /** Pointer is too far outside the tile area: releasing cancels the move. */
  invalid: boolean;
  /** Tile ids in DOM order when the drag began; kept fixed so no node moves mid-drag. */
  domOrder: string[];
  /** Removes the window listeners that follow this gesture. */
  detach: () => void;
}

/**
 * Home Tile Grid: 12-column CSS grid that places tiles at their stored x / w
 * and compacted rows. Below `stackBelowPx` of its own width it stacks every
 * tile full width in reading order (stored positions are never changed by
 * that). Tiles whose content renders nothing are left out of placement, so
 * they never leave gaps (outside editing). In editing, a tile is dragged by
 * its body (press and hold on touch), resized fluidly from its side edges and
 * bottom corners (snapping to an allowed size on release), sized from its Size
 * menu, moved with arrow keys, and — for tiles that show one item — pointed at
 * a different item with Configure.
 */
export function HomeTileGrid({
  layout,
  renderTile,
  editing = false,
  getTileLabel,
  onRemoveTile,
  onLayoutChange,
  getTileSection,
  onConfigureTile,
  onSetTileSurface,
}: HomeTileGridProps) {
  // Simplified Core UX expert layout: the collection backing only behind two or more items.
  const countAwareLip = useExpertLayout();
  const gridRef = useRef<HTMLDivElement>(null);
  const contentRefs = useRef(new Map<string, HTMLDivElement>());
  const sessionRef = useRef<DragSession | null>(null);
  const pendingFocusRef = useRef<{ tileId: string; control: "move" | "remove" | "size" | "more" | "configure" | "change" } | null>(null);
  /** A resized tile settling from its drawn size into its snapped size (next render). */
  const pendingResizeRef = useRef<{ tileId: string; rect: DOMRect } | null>(null);
  const [stacked, setStacked] = useState(false);
  /** Phone-width grid: each tile's edit controls take their own row instead of sharing the title's. */
  const [controlsRow, setControlsRow] = useState(false);
  /** Width of one grid column (px), for the per-tile edit cluster choice. */
  const [columnPx, setColumnPx] = useState(0);
  const coarsePointer = useCoarsePointer();
  // With the controls inside the heading, rows need no extra room above them for a floating toolbar
  // (a small top margin keeps the first row's edit outline clear of the grid edge).
  const controlsSpace = CONTROLS_IN_HEADER
    ? { offset: 0, extraTop: 0, firstRowTop: 8 }
    : EDIT_CONTROLS_SPACE[coarsePointer ? "touch" : "pointer"];
  const [emptyKey, setEmptyKey] = useState("");
  const [drag, setDrag] = useState<{
    tileId: string;
    mode: "move" | "resize";
    preview: HomeLayout;
    /** Releasing now would cancel (pointer outside the tile area). */
    invalid?: boolean;
  } | null>(null);
  /** Full-width tile the pointer is resting beside; it makes room once the rest completes. */
  const [dwellTileId, setDwellTileId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // Clear the live region once read, so no outdated move message stays in the page for screen readers.
  useEffect(() => {
    if (!announcement) return;
    const timer = window.setTimeout(() => setAnnouncement(""), ANNOUNCEMENT_CLEAR_MS);
    return () => window.clearTimeout(timer);
  }, [announcement]);
  /**
   * A short note on one tile's frame for feedback that has no Undo (a blocked or cancelled move, a
   * size that stays): shown where the user is working, for a few seconds. Changes that can be undone
   * are confirmed by their Undo toast instead, so each event has one visible message.
   */
  const [tileNote, setTileNote] = useState<{ tileId: string; text: string; key: number } | null>(null);
  useEffect(() => {
    if (!tileNote) return;
    const timer = window.setTimeout(() => setTileNote(null), TILE_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [tileNote]);
  /** Size a fluid resize would snap to, shown on the tile while resizing. */
  const [resizeHint, setResizeHint] = useState<{ tileId: string; label: string; size: HomeTileSize } | null>(null);
  /** Fill row: the suggestion is being previewed on the grid / was dismissed for this arrangement. */
  const [fillPreview, setFillPreview] = useState(false);
  const [dismissedFills, setDismissedFills] = useState<string[]>(readDismissedFills);
  /** A tile just added from the Tile Library: brought into view, focused and briefly highlighted. */
  const pendingRevealRef = useRef<string | null>(null);
  const [addedTileId, setAddedTileId] = useState<string | null>(null);

  const canArrange = editing && !stacked && Boolean(onLayoutChange);
  // Fill row: offered only while customizing and never while a tile is moving. Applying is explicit.
  const fillSuggestion = useMemo(
    () => (canArrange && !drag ? suggestHomeRowFill(layout) : null),
    [canArrange, drag, layout],
  );
  const fillKey = fillSuggestion ? `${fillSuggestion.tileId}|${fillSuggestion.size}|${layoutPositionsKey(layout)}` : "";
  const showFill = Boolean(fillSuggestion) && !dismissedFills.includes(fillKey);
  const previewingFill = showFill && fillPreview;
  useEffect(() => setFillPreview(false), [fillKey]);
  const shownLayout = drag?.preview ?? (previewingFill && fillSuggestion ? fillSuggestion.next : layout);

  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      setStacked(el.clientWidth < HOME_TILE_GRID.stackBelowPx);
      setControlsRow(el.clientWidth < CONTROLS_ROW_BELOW_PX);
      const { columns, gapPx } = HOME_TILE_GRID;
      setColumnPx((el.clientWidth - (columns - 1) * gapPx) / columns);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // After every render, note which tiles rendered no content, and restore keyboard focus.
  useLayoutEffect(() => {
    const next = shownLayout.tiles
      .filter((tile) => contentRefs.current.get(tile.id)?.childNodes.length === 0)
      .map((tile) => tile.id)
      .join("|");
    if (next !== emptyKey) setEmptyKey(next);

    const pending = pendingFocusRef.current;
    if (pending && gridRef.current) {
      pendingFocusRef.current = null;
      const selector = `[data-home-tile-control="${pending.control}"]`;
      const target = gridRef.current.querySelector<HTMLElement>(`[data-home-tile-id="${pending.tileId}"] ${selector}`);
      target?.focus({ preventScroll: true });
      // Keep the moved tile's top in view (clear of the sticky Customize toolbar), not just any part of it.
      target?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  });

  // Add Tile: name the new tile in its Undo, then reveal it once it renders.
  const labelOfRef = useRef<(tile: HomeTile) => string>(() => "");
  useEffect(() => {
    const onAdded = (event: Event) => {
      const detail = (event as CustomEvent<HomeTileAddedDetail>).detail;
      if (!detail?.tile) return;
      detail.offerUndo(labelOfRef.current(detail.tile));
      pendingRevealRef.current = detail.tile.id;
    };
    window.addEventListener(HOME_TILE_ADDED_EVENT, onAdded);
    return () => window.removeEventListener(HOME_TILE_ADDED_EVENT, onAdded);
  }, []);
  useEffect(() => {
    const tileId = pendingRevealRef.current;
    if (!tileId || !frameOf(tileId)) return;
    pendingRevealRef.current = null;
    let frameId = 0;
    const startedAt = performance.now();
    // Wait for the Tile Library to close (focus can't leave an open dialog), then reveal.
    const reveal = () => {
      const open = document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
      if (open && performance.now() - startedAt < 1500) {
        frameId = requestAnimationFrame(reveal);
        return;
      }
      const frame = frameOf(tileId);
      if (!frame) return;
      frame.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      frame.focus({ preventScroll: true });
      setAddedTileId(tileId);
    };
    frameId = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(frameId);
  });
  useEffect(() => {
    if (!addedTileId) return;
    const timer = window.setTimeout(() => setAddedTileId(null), ADDED_HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [addedTileId]);

  /**
   * Announces through the live region. With `noteOn`, the same words also show briefly on that tile
   * (feedback without an Undo toast); otherwise the message is spoken only.
   */
  function announce(text: string, noteOn?: string) {
    setAnnouncement(text);
    if (noteOn) setTileNote((prev) => ({ tileId: noteOn, text, key: (prev?.key ?? 0) + 1 }));
  }

  function cancelSession() {
    const session = sessionRef.current;
    session?.detach();
    if (session) clearDwell(session);
    sessionRef.current = null;
    if (session?.mode === "resize") {
      finishResize(session, true);
      return;
    }
    if (session) settleDraggedTile(session);
    setDrag(null);
  }

  // Leaving edit mode or switching to the stacked layout cancels any drag in progress.
  useEffect(() => {
    if (!canArrange && sessionRef.current) cancelSession();
  }, [canArrange]);

  // Never leave window listeners behind.
  useEffect(() => () => sessionRef.current?.detach(), []);

  // FLIP reflow: when tiles change slots while customizing (drag preview, drop,
  // keyboard move, size change), each tile starts at where it was drawn and
  // glides to its new slot. Grid placement itself can't be transitioned.
  const slotRectsRef = useRef(new Map<string, { left: number; top: number }>());
  const reflowModeRef = useRef({ editing, stacked });
  const draggedTileId = drag?.mode === "move" ? drag.tileId : null;
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const origin = grid.getBoundingClientRect();
    const modeChanged = reflowModeRef.current.editing !== editing || reflowModeRef.current.stacked !== stacked;
    reflowModeRef.current = { editing, stacked };
    const animate = editing && !stacked && !modeChanged && !prefersReducedMotion();
    const next = new Map<string, { left: number; top: number }>();

    grid.querySelectorAll<HTMLElement>(":scope > [data-home-tile-id]:not([hidden])").forEach((el) => {
      const id = el.dataset.homeTileId ?? "";
      // Where the tile is drawn right now: its old slot plus any reflow still in flight.
      const drawn = getComputedStyle(el).transform;
      const inFlight = drawn && drawn !== "none" ? new DOMMatrixReadOnly(drawn) : null;
      el.style.transition = "none";
      el.style.transform = "";
      const rect = el.getBoundingClientRect();
      const slot = { left: rect.left - origin.left, top: rect.top - origin.top };
      next.set(id, slot);

      const prev = slotRectsRef.current.get(id);
      // The lifted tile follows the pointer instead.
      // The lifted tile follows the pointer; a resized tile settles on its own (below).
      if (!animate || !prev || id === draggedTileId || id === pendingResizeRef.current?.tileId) return;
      const dx = prev.left + (inFlight?.m41 ?? 0) - slot.left;
      const dy = prev.top + (inFlight?.m42 ?? 0) - slot.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      void el.offsetWidth; // commit the start position before transitioning
      el.style.transition = REFLOW_TRANSITION;
      el.style.transform = "";
    });
    slotRectsRef.current = next;

    // The dragged tile's slot may have moved in this render; keep it under the pointer.
    const session = sessionRef.current;
    if (session?.mode === "move" && session.started) liftDraggedTile(session);
  }, [shownLayout, editing, stacked, emptyKey, draggedTileId]);

  // After a fluid resize: the tile glides from the size the user drew into its
  // snapped size (or back, when cancelled), then hands sizing back to the grid.
  useLayoutEffect(() => {
    const pending = pendingResizeRef.current;
    if (!pending) return;
    pendingResizeRef.current = null;
    const frame = frameOf(pending.tileId);
    if (!frame) return;
    const body = frame.querySelector<HTMLElement>("[data-home-tile-body]");
    const content = body?.firstElementChild instanceof HTMLElement ? body.firstElementChild : null;
    const release = () => {
      frame.style.transition = "";
      frame.style.transform = "";
      frame.style.width = "";
      frame.style.height = "";
      frame.style.flex = "";
      if (content) content.style.overflow = "";
      // Only restores the card's held height if React didn't already set a new one.
      if (body) restoreBodyHeight(body);
    };
    release();
    if (prefersReducedMotion()) return;

    const natural = frame.getBoundingClientRect();
    const from = pending.rect;
    const moved = Math.max(
      Math.abs(from.left - natural.left),
      Math.abs(from.top - natural.top),
      Math.abs(from.width - natural.width),
      Math.abs(from.height - natural.height),
    );
    if (moved < 1) return;
    frame.style.transition = "none";
    frame.style.flex = "none";
    if (content) content.style.overflow = "hidden";
    if (body) releaseBodyHeight(body);
    frame.style.transform = `translate3d(${from.left - natural.left}px, ${from.top - natural.top}px, 0)`;
    frame.style.width = `${from.width}px`;
    frame.style.height = `${from.height}px`;
    void frame.offsetWidth; // commit the drawn size before transitioning
    frame.style.transition = RESIZE_SETTLE_TRANSITION;
    frame.style.transform = "translate3d(0, 0, 0)";
    frame.style.width = `${natural.width}px`;
    frame.style.height = `${natural.height}px`;
    window.setTimeout(release, RESIZE_SETTLE_MS + 40);
  });

  useEffect(() => {
    if (!drag) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const tileId = sessionRef.current?.tileId;
      cancelSession();
      announce("Move cancelled. The tile stayed where it was.", tileId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drag]);

  const emptyIds = useMemo(() => new Set(emptyKey ? emptyKey.split("|") : []), [emptyKey]);
  const shownTiles = useMemo(
    () => (editing ? shownLayout.tiles : shownLayout.tiles.filter((tile) => !emptyIds.has(tile.id))),
    [editing, emptyIds, shownLayout],
  );
  const placements = useMemo(() => {
    const ordered = placeHomeTiles(shownTiles);
    // While dragging, keep the DOM order from the start of the drag: CSS grid
    // positions are explicit, and moving the dragged node in the DOM would make
    // the browser drop the gesture.
    const domOrder = drag ? sessionRef.current?.domOrder : undefined;
    if (!domOrder) return ordered;
    const rank = new Map(domOrder.map((id, index) => [id, index]));
    return [...ordered].sort((a, b) => (rank.get(a.tile.id) ?? 0) - (rank.get(b.tile.id) ?? 0));
  }, [drag, shownTiles]);
  const shownIds = new Set(shownTiles.map((tile) => tile.id));
  const hiddenTiles = shownLayout.tiles.filter((tile) => !shownIds.has(tile.id));

  function labelOf(tile: HomeTile) {
    return getTileLabel?.(tile) ?? getHomeTileDefinition(tile.type).label;
  }
  labelOfRef.current = labelOf;

  function sizeLabelOf(tile: Pick<HomeTile, "w" | "h">) {
    return findHomeTileSizeByDimensions(tile.w, tile.h)?.label ?? "a custom size";
  }

  function describePosition(next: HomeLayout, tileId: string, verb: string) {
    const order = placeHomeTiles(next.tiles);
    const index = order.findIndex((entry) => entry.tile.id === tileId);
    const tile = next.tiles.find((entry) => entry.id === tileId);
    if (!tile || index < 0) return;
    const size = findHomeTileSizeByDimensions(tile.w, tile.h)?.label ?? "";
    announce(`${labelOf(tile)} ${verb}. Position ${index + 1} of ${order.length}${size ? `, ${size}` : ""}. ${rowFitText(analyzeHomeRowFit(next, tile))}.`);
  }

  function commit(next: HomeLayout, tileId: string, verb: string, undo?: HomeLayoutUndoNotice) {
    if (JSON.stringify(next) === JSON.stringify(layout)) return;
    onLayoutChange?.(next, undo);
    describePosition(next, tileId, verb);
  }
  // Window listeners outlive the render that created them; always commit through the latest props.
  const commitRef = useRef(commit);
  commitRef.current = commit;

  // Pointer drag (move) and corner resize

  /** Tile body pressed in Customize mode: drag it, unless the press is on an edit control. */
  function startBodyDrag(event: ReactPointerEvent<HTMLElement>, tile: HomeTile) {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, [role='menuitem'], [data-home-tile-resize]")) return;
    startSession(event, tile, "move");
  }

  function startSession(
    event: ReactPointerEvent<HTMLElement>,
    tile: HomeTile,
    mode: "move" | "resize",
    edge?: HomeTileResizeEdge,
  ) {
    if (!canArrange || event.button !== 0 || !gridRef.current) return;
    // Mouse and pen: no text selection or focus change. Touch keeps its default
    // until a press-and-hold starts the drag, so the page can still scroll.
    if (event.pointerType !== "touch" || mode === "resize") event.preventDefault();
    if (mode === "resize") event.stopPropagation();
    sessionRef.current?.detach();
    const grid = gridRef.current.getBoundingClientRect();
    const wrapper = event.currentTarget.closest<HTMLElement>("[data-home-tile-id]");
    const frame = wrapper?.querySelector<HTMLElement>("[data-home-tile-frame]")?.getBoundingClientRect();
    const body = wrapper?.querySelector<HTMLElement>("[data-home-tile-body]")?.getBoundingClientRect();

    // Rows of the other tiles as currently rendered, keyed by stored row.
    const bandMap = new Map<number, HomeTileRowBand>();
    for (const other of layout.tiles) {
      if (other.id === tile.id) continue;
      const rect = gridRef.current
        .querySelector<HTMLElement>(`[data-home-tile-id="${other.id}"] [data-home-tile-frame]`)
        ?.getBoundingClientRect();
      if (!rect) continue;
      const band = bandMap.get(other.y);
      const top = rect.top - grid.top;
      const bottom = rect.bottom - grid.top;
      bandMap.set(other.y, {
        y: other.y,
        end: Math.max(band?.end ?? 0, other.y + other.h),
        top: Math.min(band?.top ?? top, top),
        bottom: Math.max(band?.bottom ?? bottom, bottom),
      });
    }

    sessionRef.current = {
      tileId: tile.id,
      mode,
      pointerType: event.pointerType,
      holdTimer: null,
      resize: mode === "resize" && edge && frame && body
        ? {
          edge,
          startLeft: frame.left,
          startWidth: frame.width,
          startHeight: frame.height,
          // A visually hidden heading still counts, so resizing snaps exactly as for a headed tile.
          headerPx: homeTileHidesSectionHeading(tile) && getTileSection?.(tile)
            ? HOME_TILE_SECTION_HEADER.heightPx + HOME_TILE_SECTION_HEADER.gapPx
            : body.top - frame.top,
          width: frame.width,
          height: frame.height,
          hint: null,
          moved: false,
        }
        : null,
      base: layout,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      started: mode === "resize",
      gridLeft: grid.left,
      gridTop: grid.top,
      gridWidth: grid.width,
      grabOffsetX: frame ? event.clientX - frame.left : 0,
      grabOffsetY: frame ? event.clientY - frame.top : 0,
      pointerX: event.clientX,
      pointerY: event.clientY,
      liftX: 0,
      liftY: 0,
      // Empty so the first move always renders the lifted state.
      previewKey: "",
      fitSizes: mode === "move" ? getHomeTileFitSizes(tile) : [],
      announcedFit: "",
      dwell: null,
      bodyLeft: (body?.left ?? grid.left) - grid.left,
      bodyTop: (body?.top ?? grid.top) - grid.top,
      bands: [...bandMap.values()].sort((a, b) => a.top - b.top),
      preview: layout,
      invalid: false,
      domOrder: placements.map((entry) => entry.tile.id),
      detach: () => undefined,
    };

    // Follow the gesture on the window, not the handle: the release must be
    // seen even if the pointer leaves the handle or the browser drops capture.
    const onMove = (pointer: PointerEvent) => moveSession(pointer);
    const onUp = (pointer: PointerEvent) => endSession(pointer, false);
    const onCancel = (pointer: PointerEvent) => endSession(pointer, true);
    const session = sessionRef.current;
    // Once a touch drag has started, the page must not scroll under the finger.
    const blockScroll = (touch: TouchEvent) => {
      if (sessionRef.current === session && session.started) touch.preventDefault();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("touchmove", blockScroll, { passive: false });
    session.detach = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("touchmove", blockScroll);
      if (session.holdTimer !== null) window.clearTimeout(session.holdTimer);
      session.holdTimer = null;
    };
    if (mode === "move" && event.pointerType === "touch") {
      // Press and hold picks the tile up, like rearranging on a phone.
      session.holdTimer = window.setTimeout(() => {
        session.holdTimer = null;
        if (sessionRef.current !== session) return;
        session.started = true;
        navigator.vibrate?.(10);
        moveSession({ pointerId: session.pointerId, clientX: session.pointerX, clientY: session.pointerY });
      }, TOUCH_HOLD_MS);
    }
    if (mode === "resize") setDrag({ tileId: tile.id, mode, preview: layout });
  }

  function moveSession(event: Pick<PointerEvent, "pointerId" | "clientX" | "clientY">) {
    const session = sessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    const tile = session.base.tiles.find((entry) => entry.id === session.tileId);
    if (!tile) return;
    if (!session.started) {
      const distance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
      if (session.pointerType === "touch") {
        // Moving before the hold completes is a scroll, not a drag.
        if (distance > TOUCH_HOLD_SLOP_PX) cancelSession();
        return;
      }
      if (distance < DRAG_THRESHOLD_PX) return;
      session.started = true;
    }
    session.pointerX = event.clientX;
    session.pointerY = event.clientY;
    if (session.mode === "move") liftDraggedTile(session);
    const pointerX = event.clientX - session.gridLeft;
    const pointerY = event.clientY - session.gridTop;
    if (session.mode === "resize") {
      resizeFluidly(session);
      return;
    }
    let preview: HomeLayout;
    const gridRect = gridRef.current?.getBoundingClientRect();
    const invalid = session.mode === "move" && Boolean(gridRect) && (
      event.clientX < gridRect!.left - OUTSIDE_GRID_PX.side
      || event.clientX > gridRect!.right + OUTSIDE_GRID_PX.side
      || event.clientY < gridRect!.top - OUTSIDE_GRID_PX.top
      || event.clientY > gridRect!.bottom + OUTSIDE_GRID_PX.bottom
    );
    session.invalid = invalid;
    const neighbour = session.mode === "move" && !invalid ? besideDwellTarget(session, tile, pointerY) : null;
    if (invalid) clearDwell(session);
    const suggestion = neighbour
      ? suggestHomeTileBesideFullWidth({
        tileSizes: [{ w: tile.w, h: tile.h }, ...session.fitSizes],
        neighbour,
        neighbourSizes: getHomeTileBesideSizes(neighbour),
        pointerColumn: homeTilePointerColumn(session.gridWidth, pointerX, session.grabOffsetX),
      })
      : null;
    if (invalid) {
      // Nothing moves while the tile is outside: it would return to where it was.
      preview = session.base;
    } else if (neighbour && suggestion) {
      // Preview only: the Full-width tile shrinks in its row and the dragged tile goes beside it.
      const shrunk = placeHomeTileAt(session.base, neighbour.id, suggestion.neighbour);
      preview = settleHomeTilesAfterMove(
        session.base,
        placeHomeTileAt(shrunk, tile.id, suggestion.tile),
        tile.id,
      );
    } else if (session.mode === "move") {
      const target = snapHomeTileDrop({
        tile,
        others: session.base.tiles.filter((entry) => entry.id !== tile.id),
        bands: session.bands,
        gridWidth: session.gridWidth,
        pointerX,
        pointerY,
        grabOffsetX: session.grabOffsetX,
        fitSizes: session.fitSizes,
      });
      // Close only the gaps this move creates; the preview is exactly what a drop commits.
      preview = settleHomeTilesAfterMove(
        session.base,
        placeHomeTileAt(session.base, tile.id, target),
        tile.id,
      );
    } else {
      return;
    }
    session.preview = preview;
    // Re-render only when the snapped slot (or validity) changes; between snaps only the lifted tile moves.
    const key = `${layoutPositionsKey(preview)}${invalid ? "|invalid" : ""}`;
    if (key === session.previewKey) return;
    if (invalid && !session.previewKey.endsWith("|invalid")) announce("Outside your Home tiles. Release to cancel the move.");
    session.previewKey = key;
    setDrag({ tileId: tile.id, mode: session.mode, preview, invalid });
    if (session.mode === "move") {
      const summary = resizeSummary(session);
      const changeKey = summary?.key ?? "";
      if (changeKey !== session.announcedFit) {
        if (summary) announce(summary.announcement);
        else if (session.announcedFit) announce(`Release to place ${labelOf(tile)} here at its current size.`);
        session.announcedFit = changeKey;
      }
    }
  }

  /**
   * Full-width tile whose row the pointer is resting over, once it has rested
   * there for BESIDE_DWELL_MS; null while passing over or elsewhere. Starts,
   * restarts or clears the dwell timer as the pointer moves.
   */
  function besideDwellTarget(session: DragSession, tile: HomeTile, pointerY: number): HomeTile | null {
    const band = session.bands.filter((entry) => pointerY >= entry.top && pointerY <= entry.bottom).pop();
    const neighbour = band
      ? session.base.tiles.find(
        (entry) => entry.id !== tile.id && entry.y === band.y && getHomeTileBesideSizes(entry).length > 0,
      )
      : undefined;
    const dwell = session.dwell;
    if (neighbour && dwell?.tileId === neighbour.id) {
      if (dwell.ready) return neighbour;
      const drift = Math.hypot(session.pointerX - dwell.anchorX, session.pointerY - dwell.anchorY);
      if (drift <= BESIDE_DWELL_SLOP_PX) return null;
    }
    clearDwell(session);
    if (!neighbour) return null;
    const pointerId = session.pointerId;
    setDwellTileId(neighbour.id);
    session.dwell = {
      tileId: neighbour.id,
      anchorX: session.pointerX,
      anchorY: session.pointerY,
      ready: false,
      timer: window.setTimeout(() => {
        if (sessionRef.current !== session || session.dwell?.tileId !== neighbour.id) return;
        session.dwell.ready = true;
        setDwellTileId(null);
        moveSession({ pointerId, clientX: session.pointerX, clientY: session.pointerY });
      }, BESIDE_DWELL_MS),
    };
    return null;
  }

  function clearDwell(session: DragSession) {
    if (session.dwell) window.clearTimeout(session.dwell.timer);
    session.dwell = null;
    setDwellTileId(null);
  }

  /**
   * Tiles whose size the current move preview changes: the dragged tile shrunk
   * to fit, and/or a Full-width tile shrunk so the dragged tile fits beside it.
   */
  function resizeSummary(session: DragSession): {
    key: string;
    announcement: string;
    verb: string;
    undo: HomeLayoutUndoNotice;
  } | null {
    const sizeLabel = (entry: HomeTile) => findHomeTileSizeByDimensions(entry.w, entry.h)?.label ?? "a different size";
    const changes = session.preview.tiles.flatMap((after) => {
      const before = session.base.tiles.find((entry) => entry.id === after.id);
      if (!before || (before.w === after.w && before.h === after.h)) return [];
      return [{ after, from: sizeLabel(before), to: sizeLabel(after) }];
    });
    const movedTile = session.preview.tiles.find((entry) => entry.id === session.tileId);
    if (changes.length === 0 || !movedTile) return null;
    const moved = labelOf(movedTile);
    const dragged = changes.find((change) => change.after.id === session.tileId);
    const other = changes.find((change) => change.after.id !== session.tileId);
    const key = changes.map((change) => `${change.after.id}:${change.to}`).join("|");
    if (other) {
      const name = labelOf(other.after);
      return {
        key,
        announcement: `${name} will become ${other.to} so ${moved} fits beside it${dragged ? `, as ${dragged.to}` : ""}.`,
        verb: `${dragged ? `moved and resized to ${dragged.to}` : "moved"}; ${name} resized to ${other.to}`,
        undo: {
          title: `${name} resized to ${other.to}`,
          description: `It was made smaller so ${moved} fits beside it. Undo restores ${other.from} and the previous layout.`,
          undone: `Undone: ${name} is ${other.from} again and ${moved} is back where it was.`,
        },
      };
    }
    if (!dragged) return null;
    return {
      key,
      announcement: `${moved} will become ${dragged.to} to fit here.`,
      verb: `moved and resized to ${dragged.to}`,
      undo: {
        title: `${moved} resized to ${dragged.to}`,
        description: `It was made smaller to fit beside other tiles. Undo restores ${dragged.from} and where it was.`,
        undone: `Undone: ${moved} is ${dragged.from} again, back where it was.`,
      },
    };
  }

  /** Preset the size currently drawn would snap to on release. */
  function resizeTargetSize(session: DragSession, tile: HomeTile): HomeTileSize {
    const resize = session.resize;
    if (!resize) return getHomeTileSizeId(tile) ?? getHomeTileDefinition(tile.type).defaultSize;
    const desired = measureHomeTileFluidSize({
      gridWidth: session.gridWidth,
      widthPx: resize.width,
      bodyHeightPx: resize.height - resize.headerPx,
      withSectionHeader: resize.headerPx > 0,
    });
    // Side edges change width only, and tiles whose height follows their content snap by width.
    const byHeight = resize.edge.startsWith("bottom") && !homeTileUsesContentHeight(tile);
    return snapHomeTileSize(tile.type, desired.w, desired.h, byHeight ? 1 : 0);
  }

  /**
   * Draws the tile at exactly the size the pointer asks for (no preset jumps);
   * neighbours stay put. Only the label naming the size it will snap to changes.
   */
  function resizeFluidly(session: DragSession) {
    const resize = session.resize;
    const frame = frameOf(session.tileId);
    const tile = session.base.tiles.find((entry) => entry.id === session.tileId);
    if (!resize || !frame || !tile) return;
    const dx = session.pointerX - session.startX;
    const dy = session.pointerY - session.startY;
    const fromLeft = resize.edge === "left" || resize.edge === "bottom-left";
    const minWidth = homeTileColumnPitch(session.gridWidth) * 2 - HOME_TILE_GRID.gapPx;
    const maxWidth = fromLeft
      ? resize.startLeft + resize.startWidth - session.gridLeft
      : session.gridLeft + session.gridWidth - resize.startLeft;
    const width = clamp(resize.startWidth + (fromLeft ? -dx : dx), minWidth, maxWidth);
    const tall = resize.edge.startsWith("bottom");
    const withHeader = resize.headerPx > 0;
    const height = tall
      ? clamp(
        resize.startHeight + dy,
        resize.headerPx + 96,
        resize.headerPx + homeTileBodyHeightPx(8, withHeader) * 1.1,
      )
      : resize.startHeight;
    resize.width = width;
    resize.height = height;
    resize.moved = true;

    frame.style.transition = "none";
    frame.style.flex = "none";
    frame.style.width = `${width}px`;
    frame.style.transform = `translate3d(${fromLeft ? resize.startWidth - width : 0}px, 0, 0)`;
    if (tall) {
      frame.style.height = `${height}px`;
      const body = frame.querySelector<HTMLElement>("[data-home-tile-body]");
      if (body) releaseBodyHeight(body);
      const content = body?.firstElementChild;
      if (content instanceof HTMLElement) content.style.overflow = "hidden";
    }

    const sizeId = resizeTargetSize(session, tile);
    if (sizeId !== resize.hint) {
      resize.hint = sizeId;
      setResizeHint({ tileId: tile.id, label: HOME_TILE_SIZE_PRESETS[sizeId].label, size: sizeId });
    }
  }

  /**
   * Release (or cancel) of a fluid resize: snap to the nearest allowed preset,
   * save only that, and let the tile glide from its drawn size into it.
   */
  function finishResize(session: DragSession, cancelled: boolean) {
    const frame = frameOf(session.tileId);
    const tile = session.base.tiles.find((entry) => entry.id === session.tileId);
    setResizeHint(null);
    setDrag(null);
    if (!frame || !tile || !session.resize) return;
    pendingResizeRef.current = {
      tileId: tile.id,
      rect: frame.getBoundingClientRect(),
    };
    if (cancelled) {
      announce("Resize cancelled. The tile kept its size.", tile.id);
      return;
    }
    if (!session.resize.moved) return;
    const sizeId = resizeTargetSize(session, tile);
    const preset = HOME_TILE_SIZE_PRESETS[sizeId];
    const fromLeft = session.resize.edge === "left" || session.resize.edge === "bottom-left";
    // A left-edge resize keeps the right edge where it was.
    const x = clamp(fromLeft ? tile.x + tile.w - preset.w : tile.x, 0, HOME_TILE_GRID.columns - preset.w);
    if (preset.w === tile.w && preset.h === tile.h && x === tile.x) {
      announce(`${labelOf(tile)} stays ${preset.label}.`, tile.id);
      return;
    }
    const next = settleHomeTilesAfterMove(
      session.base,
      placeHomeTileAt(session.base, tile.id, { x, y: tile.y, w: preset.w, h: preset.h }),
      tile.id,
    );
    commitRef.current(next, tile.id, `resized to ${preset.label}`, {
      title: `Tile resized to ${preset.label}`,
      description: `${labelOf(tile)} was ${sizeLabelOf(tile)}. Undo restores its size and place.`,
      undone: `Undone: ${labelOf(tile)} is ${sizeLabelOf(tile)} again.`,
    });
  }

  function frameOf(tileId: string) {
    return gridRef.current?.querySelector<HTMLElement>(`[data-home-tile-id="${tileId}"] [data-home-tile-frame]`) ?? null;
  }

  /** Moves the dragged tile's frame under the pointer, relative to wherever its slot is now. */
  function liftDraggedTile(session: DragSession) {
    const frame = frameOf(session.tileId);
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const slotLeft = rect.left - session.liftX;
    const slotTop = rect.top - session.liftY;
    // The lifted preview stays within the tile area (and the window) horizontally; the pointer itself
    // may go further, which still shows "Release to cancel".
    const minLeft = Math.max(session.gridLeft - 8, 8);
    const maxLeft = Math.min(session.gridLeft + session.gridWidth + 8, window.innerWidth - 8) - rect.width;
    const left = clamp(session.pointerX - session.grabOffsetX, minLeft, maxLeft);
    session.liftX = left - slotLeft;
    session.liftY = session.pointerY - session.grabOffsetY - slotTop;
    frame.style.transition = "none";
    frame.style.transform = `translate3d(${session.liftX}px, ${session.liftY}px, 0)`;
  }

  /** Releases the lifted frame; it glides from the pointer into its (possibly new) slot. */
  function settleDraggedTile(session: DragSession) {
    const frame = frameOf(session.tileId);
    if (!frame || !frame.style.transform) return;
    if (prefersReducedMotion()) {
      frame.style.transition = "";
      frame.style.transform = "";
      return;
    }
    frame.style.transition = REFLOW_TRANSITION;
    frame.style.transform = "";
    // Hand the frame's transition back to its stylesheet (outline colour).
    frame.addEventListener("transitionend", () => { frame.style.transition = ""; }, { once: true });
  }

  function endSession(event: Pick<PointerEvent, "pointerId">, cancelled: boolean) {
    const session = sessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    session.detach();
    clearDwell(session);
    sessionRef.current = null;
    if (session.mode === "resize") {
      finishResize(session, cancelled);
      return;
    }
    settleDraggedTile(session);
    setDrag(null);
    if (session.invalid && session.started && !cancelled) {
      announce("Move cancelled. The tile stayed where it was.", session.tileId);
      return;
    }
    if (!cancelled && session.started) {
      const summary = session.mode === "move" ? resizeSummary(session) : null;
      const movedTile = session.base.tiles.find((entry) => entry.id === session.tileId);
      commitRef.current(
        session.preview,
        session.tileId,
        summary ? summary.verb : session.mode === "move" ? "moved" : "resized",
        summary?.undo ?? (movedTile ? movedUndo(movedTile) : undefined),
      );
    }
  }

  // Keyboard and button alternatives

  /** Undo offer for a plain move. */
  function movedUndo(tile: HomeTile, mergeKey?: string): HomeLayoutUndoNotice {
    return {
      title: "Tile moved",
      description: `${labelOf(tile)} moved. Undo puts it back where it was.`,
      mergeKey,
      undone: `Undone: ${labelOf(tile)} is back where it was.`,
    };
  }

  /**
   * Arrow keys on a focused tile, and More › Move: one step in a direction. Quick successive moves
   * of the same tile share one Undo, which returns it to where the first move started.
   */
  function moveStep(tile: HomeTile, direction: HomeTileMoveDirection, focus: "move" | "more") {
    const next = moveHomeTileByKeyboard(layout, tile.id, direction);
    if (!next) {
      const reason = homeTileMoveBlockedReason(layout, tile.id, direction);
      announce(`${labelOf(tile)} cannot move ${direction}${reason ? `: ${reason.toLowerCase()}` : ""}.`, tile.id);
      return;
    }
    pendingFocusRef.current = { tileId: tile.id, control: focus };
    commit(next, tile.id, `moved ${direction}`, movedUndo(tile, `move:${tile.id}`));
  }

  function handleMoveKey(event: ReactKeyboardEvent<HTMLElement>, tile: HomeTile) {
    if (event.target !== event.currentTarget) return;
    const direction = KEY_DIRECTIONS[event.key];
    if (!direction || !onLayoutChange) return;
    event.preventDefault();
    moveStep(tile, direction, "move");
  }

  function handleSize(tile: HomeTile, sizeId: HomeTileSize) {
    pendingFocusRef.current = { tileId: tile.id, control: ENABLE_SIMPLIFIED_TILE_CONTROLS ? "more" : "size" };
    const label = HOME_TILE_SIZE_PRESETS[sizeId].label;
    commit(resizeHomeTile(layout, tile.id, sizeId), tile.id, `resized to ${label}`, {
      title: `Tile resized to ${label}`,
      description: `${labelOf(tile)} was ${sizeLabelOf(tile)}. Undo restores its size and place.`,
      undone: `Undone: ${labelOf(tile)} is ${sizeLabelOf(tile)} again.`,
    });
  }

  function handleRemove(tile: HomeTile) {
    // Move keyboard focus to the next tile (or the previous one) on a non-destructive control, so a
    // repeated Enter can't remove a second tile.
    const index = placements.findIndex((entry) => entry.tile.id === tile.id);
    const neighbour = placements[index + 1] ?? placements[index - 1];
    if (neighbour) pendingFocusRef.current = { tileId: neighbour.tile.id, control: "more" };
    onRemoveTile?.(tile);
  }

  function renderContent(tile: HomeTile) {
    // Grid-height tiles stretch their card to fill the reserved height; content-height tiles stay natural.
    const fillsSlot = !homeTileUsesContentHeight(tile);
    // While customizing, drop a section's own trailing margin so the frame hugs the visible content.
    const layered = homeTileIsLayeredCollection(tile);
    const trimSectionMargin = editing && homeTileHasOwnBottomSpacing(tile)
      ? " [&>section]:[margin-bottom:0!important]"
      : "";
    return (
      <div
        ref={(el) => {
          if (el) {
            contentRefs.current.set(tile.id, el);
            // Content is visible but not interactive while editing.
            el.inert = editing;
          } else {
            contentRefs.current.delete(tile.id);
          }
        }}
        // min-h-0 lets the card take exactly the body's height instead of its content's.
        className={(fillsSlot ? "flex min-h-0 min-w-0 flex-1 flex-col [&>*]:min-h-0 [&>*]:flex-1" : "min-w-0") + trimSectionMargin}
        // Collection tiles: the shared layered surface (decorative backing card, homeTileSurfaces.css),
        // inside this tile's own grid footprint; set from the tile's registration only.
        data-home-tile-layered={layered ? "" : undefined}
        data-home-layer-surface={layered ? getHomeTileSurfaceStyle(tile) : undefined}
        data-home-layer-size={layered ? getHomeTileSizeId(tile) ?? "large" : undefined}
      >
        {/* The tile's chosen style travels with it: moves and resizes never change it. */}
        <HomeTileSurfaceProvider value={getHomeTileSurfaceStyle(tile)}>{renderTile(tile)}</HomeTileSurfaceProvider>
      </div>
    );
  }

  const editTopPadding = editing ? controlsSpace.firstRowTop : undefined;
  /** Columns the dragged (or resized) tile will occupy, for the guides. */
  const guideTarget = (() => {
    if (!drag) return null;
    const tile = (drag.mode === "move" ? drag.preview : layout).tiles.find((entry) => entry.id === drag.tileId);
    if (!tile || drag.mode === "move" || resizeHint?.tileId !== tile.id) return tile ?? null;
    // Resizing: the size it will snap to, where it starts (the neighbours' final places come on release).
    const preset = HOME_TILE_SIZE_PRESETS[resizeHint.size];
    return { ...tile, x: Math.min(tile.x, HOME_TILE_GRID.columns - preset.w), w: preset.w, h: preset.h };
  })();
  /** Free cells in the rows the dragged / resized tile will span, and whether those rows are complete. */
  const rowFit = guideTarget && drag && !drag.invalid
    ? analyzeHomeRowFit(drag.mode === "move" ? drag.preview : layout, guideTarget)
    : null;
  const fitText = rowFit ? rowFitText(rowFit) : "";
  const fillTile = fillSuggestion ? layout.tiles.find((entry) => entry.id === fillSuggestion.tileId) : undefined;
  const fillSizeLabel = fillSuggestion ? HOME_TILE_SIZE_PRESETS[fillSuggestion.size].label : "";

  function dismissFill() {
    const next = [...dismissedFills.filter((key) => key !== fillKey), fillKey];
    setDismissedFills(next);
    writeDismissedFills(next);
  }

  // Fill row sits directly below the row it would complete (its own grid track), unless a taller
  // tile spans past that row; then it sits above the grid.
  const fillTrack = (() => {
    if (!showFill || !fillSuggestion || stacked) return null;
    const own = placements.find((entry) => entry.tile.id === fillSuggestion.tileId);
    if (!own) return null;
    const track = own.rowEnd;
    return placements.some((entry) => entry.rowStart < track && entry.rowEnd > track) ? null : track;
  })();
  /** Grid lines after the Fill row track move down by one (a tile ending at it still ends there). */
  const shiftTrack = (line: number, end = false) => (fillTrack !== null && (end ? line > fillTrack : line >= fillTrack) ? line + 1 : line);

  const fillBanner = showFill && fillSuggestion && fillTile ? (
    // Fill row: a suggestion only. Preview shows it on the grid; nothing changes until Apply (with Undo).
    <div
      role="group"
      aria-label="Fill row suggestion"
      data-home-fill-row=""
      data-placement={fillTrack !== null ? "below-row" : "above-grid"}
      className={`${fillTrack !== null ? "mt-4" : "mb-4"} flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] border px-3.5 py-2.5`}
      style={{
        borderColor: "var(--luxia-opacity-brand-secondary-24)",
        background: "var(--luxia-opacity-brand-secondary-04)",
        ...(fillTrack !== null ? { gridColumn: "1 / -1", gridRow: `${fillTrack} / span 1`, alignSelf: "start" } : {}),
      }}
    >
      <p className="min-w-0 flex-1 luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>
        <span className="font-semibold">Fill row</span>
        {` — ${fillSuggestion.columns === 1 ? "1 empty column" : `${fillSuggestion.columns} empty columns`} beside ${labelOf(fillTile)}. Resize it to ${fillSizeLabel} to complete the row.`}
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="compact"
          aria-pressed={previewingFill}
          onClick={() => setFillPreview((value) => !value)}
        >
          {previewingFill ? "Hide preview" : "Preview"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="compact"
          onClick={applyFill}
          aria-label={`Fill row: resize ${labelOf(fillTile)} to ${fillSizeLabel}`}
        >
          {`Resize to ${fillSizeLabel}`}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="iconCompact"
          aria-label="Dismiss Fill row suggestion"
          onClick={dismissFill}
        >
          <X size={16} strokeWidth={2} aria-hidden />
        </Button>
      </div>
    </div>
  ) : null;

  function applyFill() {
    if (!fillSuggestion || !fillTile) return;
    pendingFocusRef.current = { tileId: fillTile.id, control: "size" };
    setFillPreview(false);
    commit(fillSuggestion.next, fillTile.id, `resized to ${fillSizeLabel}`, {
      title: "Row filled",
      description: `${labelOf(fillTile)} is now ${fillSizeLabel}.`,
    });
  }

  return (
    <div className={drag ? "select-none" : undefined}>
      {editing && stacked ? (
        <p className="mb-3 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
          Tiles are stacked to fit this screen. Widen the window to move or resize tiles; sizes you set still apply on larger screens.
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {fillBanner && fillTrack === null ? fillBanner : null}
      <div
        ref={gridRef}
        // isolate: the drag guides sit behind the tiles (z -1) without leaving the grid.
        className="luxia-home-tile-grid relative isolate grid min-w-0"
        // Stacked (tablet / phone): tiles can adapt their inner composition to a full-width, content-height card.
        data-stacked={stacked ? "" : undefined}
        data-home-tile-lip={countAwareLip ? "count" : undefined}
        style={{
          gridTemplateColumns: `repeat(${HOME_TILE_GRID.columns}, minmax(0, 1fr))`,
          columnGap: HOME_TILE_GRID.gapPx,
          // Room for the frame outline, and for Full-width sections' controls above them.
          paddingTop: editTopPadding,
        }}
      >
        {drag && !stacked ? (
          // Column guides only while dragging or resizing; the columns the tile will cover are stronger.
          <div
            aria-hidden
            data-home-grid-guides=""
            className="luxia-home-grid-guides pointer-events-none absolute inset-x-0 bottom-0 z-[-1] grid"
            style={{
              top: editTopPadding ?? 0,
              gridTemplateColumns: `repeat(${HOME_TILE_GRID.columns}, minmax(0, 1fr))`,
              columnGap: HOME_TILE_GRID.gapPx,
            }}
          >
            {Array.from({ length: HOME_TILE_GRID.columns }, (_, column) => (
              <span
                key={column}
                data-target={guideTarget && !drag.invalid && column >= guideTarget.x && column < guideTarget.x + guideTarget.w ? "" : undefined}
                data-free={rowFit?.free.includes(column) ? "" : rowFit?.partial.includes(column) ? "partial" : undefined}
              />
            ))}
          </div>
        ) : null}
        {placements.map(({ tile, rowStart, rowEnd }, index) => {
          const definition = getHomeTileDefinition(tile.type);
          const startsLowerRow = stacked ? index > 0 : rowStart > 1;
          const label = labelOf(tile);
          const size = findHomeTileSizeByDimensions(tile.w, tile.h);
          const isActive = drag?.tileId === tile.id;
          const isLifted = isActive && drag?.mode === "move";
          // While moving a tile, label every tile the drop would resize (the dragged one, or a Full-width neighbour).
          const sizedFrom = drag?.mode === "move" ? sessionRef.current?.base.tiles.find((entry) => entry.id === tile.id) : undefined;
          const fitLabel = sizedFrom && (sizedFrom.w !== tile.w || sizedFrom.h !== tile.h) ? size?.label : undefined;
          const sizeOptions = definition.allowedSizes;
          const canSize = sizeOptions.length > 1 && Boolean(onLayoutChange);
          // Every tile can change its style; tiles that show one item can also change the item.
          const configurable = Boolean(onConfigureTile);
          // More › Move (a pointer alternative to dragging): each direction, with why it can't go there.
          const moves = canArrange
            ? MOVE_DIRECTIONS.map((direction) => ({ direction, blocked: homeTileMoveBlockedReason(layout, tile.id, direction) }))
            : [];
          const hintLabel = resizeHint?.tileId === tile.id ? resizeHint.label : undefined;
          const fillPreviewLabel = previewingFill && fillSuggestion?.tileId === tile.id ? fillSizeLabel : undefined;
          const editExtraTop = editing && startsLowerRow ? controlsSpace.extraTop : 0;
          const slotTop = startsLowerRow ? HOME_TILE_GRID.rowGapPx + editExtraTop : 0;
          const style: CSSProperties = {
            gridColumn: stacked ? "1 / -1" : `${tile.x + 1} / span ${tile.w}`,
            gridRow: stacked ? undefined : `${shiftTrack(rowStart)} / ${shiftTrack(rowEnd, true)}`,
            // The lifted or resized tile draws above its neighbours.
            position: isActive ? "relative" : undefined,
            zIndex: isActive ? 30 : undefined,
            paddingTop: startsLowerRow ? HOME_TILE_GRID.rowGapPx + editExtraTop : undefined,
            marginBottom:
              homeTileHasOwnBottomSpacing(tile) && !editing ? -HOME_TILE_GRID.rowGapPx : undefined,
          };
          // Tiles that already render their own Home section heading (Full-width Focus,
          // Pinned, Recent) get no outer heading; every other tile gets one above its card.
          const section = getTileSection?.(tile) ?? null;
          const headingId = section ? `home-tile-heading-${tile.id}` : undefined;
          const sectionTile = homeTileUsesContentHeight(tile);
          // Arranged on the grid, a card is exactly its slot height: content fits the slot
          // (collections show as many rows as fit) instead of growing the tile and stretching
          // its row. Stacked (tablet / phone): cards follow their content, never shorter than
          // a Small tile. Only the rendering changes; saved sizes and positions are untouched.
          // Compact cards (a Large tool card) follow their content like stacked cards do, so a row of
          // them is only as tall as its content; beside a taller tile they still stretch to match.
          const compact = !sectionTile && homeTileUsesCompactHeight(tile);
          // A compact card that shares every one of its rows with fixed-height tiles is stretched to their
          // height, so it can use its taller composition (layout only; the saved size is unchanged).
          const stretchedByNeighbours = compact && !stacked && (() => {
            const covered = new Set<number>();
            for (const other of placements) {
              if (other.tile.id === tile.id) continue;
              if (homeTileUsesCompactHeight(other.tile) || homeTileUsesContentHeight(other.tile)) continue;
              for (let row = Math.max(rowStart, other.rowStart); row < Math.min(rowEnd, other.rowEnd); row += 1) covered.add(row);
            }
            return covered.size >= rowEnd - rowStart;
          })();
          // A tile whose card carries its own title keeps its heading for screen readers only; on the grid
          // its card takes the heading's height, so its top and bottom line up with headed neighbours.
          const headingHidden = Boolean(section) && homeTileHidesSectionHeading(tile);
          const headingSpace = headingHidden && !stacked && !compact
            ? HOME_TILE_SECTION_HEADER.heightPx + HOME_TILE_SECTION_HEADER.gapPx
            : 0;
          // Stacked (one column): each tile keeps its own height (a Medium / Large / Two-thirds / Full width
          // collection was squeezed to two rows and clipped); compact tiles keep their short height.
          const slotHeight = sectionTile ? undefined : homeTileBodyHeightPx(compact ? 2 : tile.h, Boolean(section)) + headingSpace;
          const fixedBody = !sectionTile && !stacked && !compact;
          const bodyStyle: CSSProperties = fixedBody
            ? { height: slotHeight, minHeight: slotHeight }
            : { minHeight: slotHeight };
          const bodyFlex = fixedBody ? "flex-none" : "flex-1";
          const sectionHeader = !section
            ? null
            : headingHidden
              ? <h2 id={headingId} className="sr-only">{section.title}</h2>
              : <HomeTileSectionHeader section={section} id={headingId} compact={!stacked && tile.w <= 3} />;
          const hasQuickAppearance = Boolean(onSetTileSurface) && homeTileHasQuickAppearance(tile) && !emptyIds.has(tile.id);
          // Small tiles, and any tile narrower than COMPACT_CLUSTER_BELOW_PX, keep their family icon, grip
          // and full title: the three swatches move into More options › Appearance there (same radio
          // choices), as they don't fit beside the title.
          const tilePx = columnPx * tile.w + (tile.w - 1) * HOME_TILE_GRID.gapPx;
          const compactCluster = !stacked && (tile.w <= 3 || (columnPx > 0 && tilePx < COMPACT_CLUSTER_BELOW_PX));
          const appearanceInMenu = hasQuickAppearance && compactCluster;
          const appearance = hasQuickAppearance && onSetTileSurface
            ? { value: getHomeTileSurfaceStyle(tile), onChange: (surface: HomeTileSurfaceStyle) => onSetTileSurface(tile, surface) }
            : undefined;
          const editCluster = editing && CONTROLS_IN_HEADER ? (
            <HomeTileEditCluster compact={compactCluster} ownRow={controlsRow}>
              {appearance && !appearanceInMenu ? (
                <HomeTileAppearanceSwitcher label={label} value={appearance.value} onChange={appearance.onChange} inCluster />
              ) : null}
              {onRemoveTile || configurable || canSize || appearanceInMenu ? (
                <TileControls
                  tile={tile}
                  label={label}
                  sectionTile={sectionTile}
                  offset={0}
                  inline
                  requiresTarget={definition.requiresTarget}
                  configurable={configurable}
                  sizeOptions={canSize ? sizeOptions : []}
                  currentSize={size?.id}
                  canMove={canArrange}
                  moves={moves}
                  appearance={appearanceInMenu ? appearance : undefined}
                  onMove={(direction) => moveStep(tile, direction, "more")}
                  onConfigure={() => {
                    // Focus returns to the control that opened it: Change, or More options (its menu item).
                    const fromChange = document.activeElement?.getAttribute("data-home-tile-control") === "change";
                    pendingFocusRef.current = { tileId: tile.id, control: fromChange ? "change" : "more" };
                    onConfigureTile?.(tile);
                  }}
                  onSize={(sizeId) => handleSize(tile, sizeId)}
                  onRemove={onRemoveTile ? () => handleRemove(tile) : undefined}
                />
              ) : null}
            </HomeTileEditCluster>
          ) : null;
          return (
            <div
              key={tile.id}
              className="luxia-home-tile flex min-w-0 flex-col"
              data-home-tile-id={tile.id}
              data-home-tile-type={tile.type}
              data-home-tile-stretched={stretchedByNeighbours ? "" : undefined}
              style={style}
            >
              {isLifted ? (
                // Where the tile will land (or return to); the tile itself follows the pointer.
                <div
                  aria-hidden
                  data-home-tile-placeholder=""
                  data-invalid={drag?.invalid ? "" : undefined}
                  className="luxia-home-drop-placeholder pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center p-3"
                  style={{ top: slotTop }}
                >
                  <span
                    className="max-w-full truncate rounded-full px-3 py-1 luxia-type-caption font-semibold shadow-[var(--luxia-shadow-sm)]"
                    style={{ background: "var(--luxia-surface)", color: "var(--luxia-purple-70)" }}
                  >
                    {drag?.invalid ? "Returns here" : `${fitLabel ? `Lands here · ${fitLabel}` : "Lands here"}${fitText ? ` · ${fitText}` : ""}`}
                  </span>
                </div>
              ) : null}
              {editing ? (
                // The whole tile (heading + card) is the drag surface; arrow keys move it when focused.
                <section
                  aria-label={canArrange ? `${label}. Drag to move, or use the arrow keys.` : `${label} tile`}
                  aria-roledescription="Home Tile"
                  data-home-tile-frame=""
                  data-home-tile-control="move"
                  tabIndex={canArrange ? 0 : undefined}
                  className="luxia-home-tile-edit-frame group/tile relative flex min-w-0 flex-1 select-none flex-col focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] focus-visible:ring-offset-4"
                  data-home-tile-lifted={isLifted ? "" : undefined}
                  data-home-tile-added={addedTileId === tile.id ? "" : undefined}
                  data-home-quick-appearance={onSetTileSurface && homeTileHasQuickAppearance(tile) ? "" : undefined}
                  data-home-simplified-controls={ENABLE_SIMPLIFIED_TILE_CONTROLS ? "" : undefined}
                  data-home-edit-in-header={CONTROLS_IN_HEADER ? "" : undefined}
                  // Small tiles: a slimmer cluster (appearance in More options); the family icon stays.
                  data-home-edit-small={CONTROLS_IN_HEADER && compactCluster ? "" : undefined}
                  data-home-edit-row={CONTROLS_IN_HEADER && controlsRow ? "" : undefined}
                  style={{
                    ...(isLifted ? LIFTED_FRAME_STYLE : isActive ? ACTIVE_FRAME_STYLE : EDIT_FRAME_STYLE),
                    ...(isLifted && drag?.invalid ? INVALID_FRAME_STYLE : {}),
                    cursor: isLifted ? (drag?.invalid ? "not-allowed" : "grabbing") : canArrange ? "grab" : undefined,
                    // Vertical swipes still scroll the page until a press-and-hold picks the tile up.
                    touchAction: canArrange ? "pan-y" : undefined,
                    WebkitTouchCallout: "none",
                  }}
                  onPointerDown={canArrange ? (event) => startBodyDrag(event, tile) : undefined}
                  onKeyDown={canArrange ? (event) => handleMoveKey(event, tile) : undefined}
                  onContextMenu={(event) => {
                    // A long press that picked the tile up shouldn't also open the context menu.
                    if (sessionRef.current) event.preventDefault();
                  }}
                >
                  {/* Phone widths: the controls get their own row above the heading, so the title keeps
                      the full width instead of shortening beside them. */}
                  {controlsRow ? editCluster : null}
                  {sectionHeader}
                  {!controlsRow ? editCluster : null}
                  {!CONTROLS_IN_HEADER && onSetTileSurface && homeTileHasQuickAppearance(tile) && !emptyIds.has(tile.id) ? (
                    <HomeTileAppearanceSwitcher
                      label={label}
                      value={getHomeTileSurfaceStyle(tile)}
                      onChange={(surface) => onSetTileSurface(tile, surface)}
                    />
                  ) : null}
                  {!CONTROLS_IN_HEADER && (onRemoveTile || configurable || canSize) ? (
                    <TileControls
                      tile={tile}
                      label={label}
                      sectionTile={sectionTile}
                      offset={controlsSpace.offset}
                      requiresTarget={definition.requiresTarget}
                      configurable={configurable}
                      sizeOptions={canSize ? sizeOptions : []}
                      currentSize={size?.id}
                      canMove={canArrange}
                      moves={moves}
                      onMove={(direction) => moveStep(tile, direction, "more")}
                      onConfigure={() => {
                        pendingFocusRef.current = { tileId: tile.id, control: ENABLE_SIMPLIFIED_TILE_CONTROLS ? "more" : "configure" };
                        onConfigureTile?.(tile);
                      }}
                      onSize={(sizeId) => handleSize(tile, sizeId)}
                      onRemove={onRemoveTile ? () => handleRemove(tile) : undefined}
                    />
                  ) : null}
                  <div className={`relative flex min-w-0 ${bodyFlex} flex-col`} data-home-tile-body="" style={bodyStyle}>
                    {renderContent(tile)}
                    {tileNote?.tileId === tile.id ? (
                      // Spoken by the live region; shown here, on the tile it is about.
                      <p key={tileNote.key} aria-hidden data-home-tile-note="" className="luxia-home-tile-note luxia-type-caption">
                        {tileNote.text}
                      </p>
                    ) : null}

                    {emptyIds.has(tile.id) ? (
                      <p
                        className="rounded-[var(--luxia-radius-12)] border border-dashed px-4 py-3 luxia-type-body-dense"
                        style={{
                          borderColor: "var(--luxia-border-default)",
                          color: "var(--luxia-text-secondary)",
                          background: "var(--luxia-surface)",
                        }}
                      >
                        Nothing to show here right now. This tile appears on Home when it has content.
                      </p>
                    ) : null}
                    {isLifted && drag?.invalid ? (
                      <span
                        data-home-tile-invalid=""
                        className="pointer-events-none absolute left-1/2 top-3 z-[3] -translate-x-1/2 rounded-full px-2.5 py-1 luxia-type-caption font-semibold whitespace-nowrap shadow-[var(--luxia-shadow-sm)]"
                        style={{ background: "var(--luxia-error-70)", color: "var(--luxia-text-inverse)" }}
                      >
                        Release to cancel
                      </span>
                    ) : fitLabel || hintLabel || fillPreviewLabel ? (
                      // Size this drop or resize will give the tile — shown before the user lets go.
                      <span
                        {...(fitLabel ? { "data-home-tile-fit": "" } : fillPreviewLabel ? { "data-home-tile-fill-preview": "" } : { "data-home-tile-resize-hint": "" })}
                        className="pointer-events-none absolute left-1/2 top-3 z-[3] -translate-x-1/2 rounded-full px-2.5 py-1 luxia-type-caption font-semibold whitespace-nowrap shadow-[var(--luxia-shadow-sm)]"
                        style={{ background: "var(--luxia-purple-70)", color: "var(--luxia-text-inverse)" }}
                      >
                        {fitLabel
                          ? `Will become ${fitLabel}`
                          : fillPreviewLabel
                            ? `Preview · ${fillPreviewLabel}`
                            : `Resize to ${hintLabel}${fitText ? ` · ${fitText}` : ""}`}
                      </span>
                    ) : dwellTileId === tile.id ? (
                      // Resting beside a Full-width tile: it makes room once the bar fills.
                      <span
                        data-home-tile-dwell=""
                        className="pointer-events-none absolute left-1/2 top-3 z-[3] -translate-x-1/2 overflow-hidden rounded-full px-3 py-1 luxia-type-caption font-semibold whitespace-nowrap shadow-[var(--luxia-shadow-sm)]"
                        style={{ background: "var(--luxia-surface)", color: "var(--luxia-purple-70)", border: "1px solid var(--luxia-opacity-brand-secondary-32)" }}
                      >
                        Hold here to fit beside
                        <span
                          aria-hidden
                          className="luxia-home-dwell-progress absolute inset-x-0 bottom-0 h-[3px]"
                          style={{ background: "var(--luxia-purple-50)" }}
                        />
                      </span>
                    ) : null}
                    {canArrange && sizeOptions.length > 1
                      ? RESIZE_EDGES.map((edge) => (
                        <span
                          key={edge}
                          aria-hidden
                          data-home-tile-resize={edge}
                          title="Drag to resize"
                          className={RESIZE_HANDLE_CLASS[edge]}
                          style={{ touchAction: "none" }}
                          onPointerDown={(event) => startSession(event, tile, "resize", edge)}
                        >
                          <span
                            className={`${RESIZE_GRIP_CLASS[edge]} opacity-40 transition-opacity group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100`}
                            style={edge === "left" || edge === "right"
                              ? { background: "var(--luxia-purple-60)" }
                              : { borderColor: "var(--luxia-purple-60)" }}
                          />
                        </span>
                      ))
                      : null}
                  </div>
                </section>
              ) : (
                <section aria-labelledby={headingId} className="flex min-w-0 flex-1 flex-col">
                  {sectionHeader}
                  <div className={`flex min-w-0 ${bodyFlex} flex-col`} data-home-tile-body="" style={bodyStyle}>
                    {renderContent(tile)}
                  </div>
                </section>
              )}
            </div>
          );
        })}
        {fillTrack !== null ? fillBanner : null}
        {hiddenTiles.map((tile) => (
          // Still rendered so the grid notices when the tile gains content.
          <div key={tile.id} data-home-tile-id={tile.id} data-home-tile-type={tile.type} hidden>
            {renderContent(tile)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The one control group of a tile while customizing: a drag grip (pointer
 * users; keyboard users focus the tile and use the arrow keys), Style & item,
 * Size, and — set apart — Remove. Sits just above the tile's frame at the
 * right, so headings keep their full width and it never covers card content,
 * the category corner, or a section's own View all / pin / Grid–List controls.
 */
function TileControls({
  tile,
  label,
  sectionTile,
  requiresTarget,
  configurable,
  sizeOptions,
  currentSize,
  canMove,
  moves,
  onMove,
  onConfigure,
  onSize,
  onRemove,
  offset,
  inline = false,
  appearance,
}: {
  tile: HomeTile;
  label: string;
  sectionTile: boolean;
  requiresTarget: boolean;
  configurable: boolean;
  sizeOptions: readonly HomeTileSize[];
  currentSize?: HomeTileSize;
  canMove: boolean;
  /** More › Move: each direction and, when it can't go there, why. */
  moves?: { direction: HomeTileMoveDirection; blocked: string | null }[];
  onMove?: (direction: HomeTileMoveDirection) => void;
  onConfigure: () => void;
  onSize: (size: HomeTileSize) => void;
  onRemove?: () => void;
  /** Distance from the group's top to the frame's top (see EDIT_CONTROLS_SPACE). */
  offset: number;
  /** Laid out inside the heading's edit cluster (ENABLE_TILE_CONTROLS_IN_HEADER), not floating. */
  inline?: boolean;
  /** Appearance offered in More options (Small tiles, where the swatches don't fit beside the title). */
  appearance?: { value: HomeTileSurfaceStyle; onChange: (surface: HomeTileSurfaceStyle) => void };
}) {
  if (ENABLE_SIMPLIFIED_TILE_CONTROLS) {
    return (
      <SimplifiedTileControls
        tile={tile}
        label={label}
        sectionTile={sectionTile}
        requiresTarget={requiresTarget}
        configurable={configurable}
        sizeOptions={sizeOptions}
        currentSize={currentSize}
        canMove={canMove}
        moves={moves}
        onMove={onMove}
        onConfigure={onConfigure}
        onSize={onSize}
        onRemove={onRemove}
        offset={offset}
        inline={inline}
        appearance={appearance}
      />
    );
  }
  const configureHint = requiresTarget ? "Change style or item" : tile.type.endsWith("-collection") ? "Change style or what it shows" : "Change style";
  return (
    <div
      data-home-tile-controls=""
      data-section={sectionTile ? "" : undefined}
      className="luxia-home-tile-controls absolute z-[4] flex items-center gap-0.5 rounded-[10px] p-px"
      style={{ top: -offset, right: sectionTile ? SECTION_CONTROLS_INSET_PX : TILE_CONTROLS_INSET_PX }}
    >
      {canMove ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              aria-hidden
              data-home-tile-grip=""
              className="flex h-7 w-5 cursor-grab items-center justify-center"
              style={{ color: "var(--luxia-text-muted)" }}
            >
              <GripVertical size={14} strokeWidth={2} />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">Drag to move</TooltipContent>
        </Tooltip>
      ) : null}
      {configurable ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              data-home-tile-control="configure"
              aria-label={`Edit ${label}: ${configureHint.toLowerCase()}`}
              onClick={onConfigure}
              className={TILE_ACTION_CLASS}
            >
              <SlidersHorizontal size={15} strokeWidth={2} aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">{configureHint}</TooltipContent>
        </Tooltip>
      ) : null}
      {sizeOptions.length > 1 ? (
        <DropdownMenu>
          <Tooltip>
            {/* Radix triggers forward refs, so one button can open the menu and show the tooltip. */}
            <TooltipPrimitive.Trigger asChild>
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  data-home-tile-control="size"
                  aria-label={`Size of ${label}: ${currentSize ? HOME_TILE_SIZE_PRESETS[currentSize].label : "custom"}`}
                  className={TILE_ACTION_CLASS}
                >
                  <Maximize2 size={15} strokeWidth={2} aria-hidden />
                </button>
              </DropdownMenuPrimitive.Trigger>
            </TooltipPrimitive.Trigger>
            <TooltipContent side="top">Change size</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="min-w-[12rem]">
            <DropdownMenuLabel>Tile size</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={currentSize ?? ""} onValueChange={(value) => onSize(value as HomeTileSize)}>
              {sizeOptions.map((sizeId) => (
                <DropdownMenuRadioItem key={sizeId} value={sizeId} className="justify-between gap-4">
                  <span>{HOME_TILE_SIZE_PRESETS[sizeId].label}</span>
                  {SIZE_HINTS[sizeId] ? (
                    <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{SIZE_HINTS[sizeId]}</span>
                  ) : null}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {onRemove ? (
        <>
          <span aria-hidden className="mx-0.5 h-4 w-px" style={{ background: "var(--luxia-border-default)" }} />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                data-home-tile-control="remove"
                aria-label={`Remove ${label} from Home`}
                onClick={onRemove}
                className={TILE_ACTION_CLASS}
              >
                <CircleMinus size={15} strokeWidth={2} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">Remove from Home</TooltipContent>
          </Tooltip>
        </>
      ) : null}
    </div>
  );
}

const QUICK_APPEARANCES: { value: HomeTileSurfaceStyle; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "soft", label: "Soft" },
  { value: "featured", label: "Featured" },
];

/**
 * Quick appearance switcher (Customize Home, ENABLE_HOME_QUICK_APPEARANCE_SWITCHER): three
 * swatches — Default, Soft, Featured — outside the card, at the right end of the tile's outer
 * heading, centred on the title line (below the Customize toolbar). In Customize Home the heading
 * reserves their width, so a long title shortens instead of running under them; the card is
 * untouched. A section that draws its own heading (Full-tall) gets them just after its title. A radio
 * group: one tab stop, arrow keys move and select, Space / Enter select; tooltips name each choice;
 * the active swatch has a ring (not colour alone). Pointer and key events stop here, so choosing an
 * appearance never drags, moves or resizes the tile. Purely positioned: no layout space, no shift.
 */
function HomeTileAppearanceSwitcher({ label, value, onChange, inCluster = false }: { label: string; value: HomeTileSurfaceStyle; onChange: (surface: HomeTileSurfaceStyle) => void; inCluster?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  useLayoutEffect(() => {
    if (inCluster) return;
    const el = ref.current;
    const frame = el?.closest<HTMLElement>("[data-home-tile-frame]");
    if (!el || !frame) return;
    const measure = () => {
      const f = frame.getBoundingClientRect();
      const heading = frame.querySelector<HTMLElement>(".luxia-home-tile-heading");
      const h = el.offsetHeight || 24;
      let next: { top: number; left?: number; right?: number } | null = null;
      if (heading) {
        // Right end of the tile's outer heading row, centred on the title line.
        const title = heading.querySelector<HTMLElement>("h2") ?? heading;
        const r = heading.getBoundingClientRect();
        const t = title.getBoundingClientRect();
        next = { top: Math.round(t.top - f.top + (t.height - h) / 2), right: Math.round(f.right - r.right) };
      } else {
        // A section that draws its own heading (Full-tall): just after its title text.
        const title = frame.querySelector<HTMLElement>("[data-home-tile-body] h2");
        if (title) {
          const range = document.createRange();
          range.selectNodeContents(title);
          const t = range.getBoundingClientRect();
          next = { top: Math.round(t.top - f.top + (t.height - h) / 2), left: Math.round(t.right - f.left + 12) };
        }
      }
      setPos((prev) => (prev && next && prev.top === next.top && prev.left === next.left && prev.right === next.right ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  const index = QUICK_APPEARANCES.findIndex((option) => option.value === value);
  const choose = (next: number) => {
    const option = QUICK_APPEARANCES[(next + QUICK_APPEARANCES.length) % QUICK_APPEARANCES.length];
    if (option.value !== value) onChange(option.value);
    buttons.current[QUICK_APPEARANCES.indexOf(option)]?.focus();
  };
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={`Appearance of ${label}`}
      className="luxia-home-appearance-switcher"
      data-home-appearance-switcher=""
      style={inCluster ? { position: "static" } : { visibility: pos ? "visible" : "hidden", top: pos?.top ?? 0, left: pos?.left, right: pos?.right }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        // Arrow keys belong to this group here, not to the tile's keyboard move.
        if (["ArrowLeft", "ArrowUp"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); choose(index - 1); }
        else if (["ArrowRight", "ArrowDown"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); choose(index + 1); }
        else if ([" ", "Enter", "Home", "End"].includes(event.key)) event.stopPropagation();
      }}
    >
      {QUICK_APPEARANCES.map((option, i) => {
        const selected = option.value === value;
        return (
          <Tooltip key={option.value}>
            <TooltipTrigger asChild>
              <button
                ref={(el) => { buttons.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={option.label}
                tabIndex={selected ? 0 : -1}
                className="luxia-home-appearance-swatch"
                data-appearance={option.value}
                onClick={() => { if (!selected) onChange(option.value); }}
              >
                <span aria-hidden className="luxia-home-appearance-dot" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{option.label}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

/**
 * Simplified tile toolbar (ENABLE_SIMPLIFIED_TILE_CONTROLS): Move (grip) · More options (…) ·
 * Remove from Home (×). More options holds only what applies to this tile: Configure tile — where
 * an item or a Projects view can be chosen (appearance has its own swatches on tiles that have
 * them; other tiles still choose their style there) — and the tile sizes, the current one checked.
 * The menu button is hidden when neither applies. Removing only takes the tile off Home (Undo).
 */
function SimplifiedTileControls({
  tile,
  label,
  sectionTile,
  requiresTarget,
  configurable,
  sizeOptions,
  currentSize,
  canMove,
  moves = [],
  onMove,
  onConfigure,
  onSize,
  onRemove,
  offset,
  inline = false,
  appearance,
}: Parameters<typeof TileControls>[0]) {
  const hasOptions = requiresTarget || tile.type === "projects-collection" || !homeTileHasQuickAppearance(tile);
  const showConfigure = configurable && hasOptions;
  const showSize = sizeOptions.length > 1;
  const showMove = moves.length > 0 && Boolean(onMove);
  const showAppearance = Boolean(appearance);
  const configureLabel = requiresTarget
    ? homeTileHasQuickAppearance(tile) ? "Change item…" : "Change style or item…"
    : tile.type === "projects-collection"
      ? homeTileHasQuickAppearance(tile) ? "Choose Projects to show…" : "Change style or Projects shown…"
      : "Change style…";
  return (
    <div
      data-home-tile-controls=""
      data-variant="simplified"
      data-section={sectionTile ? "" : undefined}
      className={`luxia-home-tile-controls ${inline ? "relative" : "absolute z-[4]"} flex items-center gap-0.5 rounded-[10px] p-0.5`}
      style={inline ? undefined : { top: -offset, right: sectionTile ? SECTION_CONTROLS_INSET_PX : TILE_CONTROLS_INSET_PX }}
      data-inline={inline ? "" : undefined}
    >
      {canMove ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              aria-hidden
              data-home-tile-grip=""
              className="flex h-7 w-6 cursor-grab items-center justify-center rounded-[7px]"
            >
              <GripVertical size={15} strokeWidth={2} />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">Move tile</TooltipContent>
        </Tooltip>
      ) : null}
      {/* Change: tiles that show one item get a visible way to pick another (same picker as More ›
          Change item…). Customize mode only; labelled where it fits, icon-only on Small tiles. */}
      {showConfigure && requiresTarget ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              data-home-tile-control="change"
              aria-label={`Change the item shown on ${label}`}
              onClick={onConfigure}
              className={`${TILE_ACTION_CLASS} ${tile.w >= 4 ? "w-auto! gap-1 px-2 luxia-type-body-dense-strong" : ""}`}
            >
              <ArrowLeftRight size={14} strokeWidth={2} aria-hidden />
              {tile.w >= 4 ? <span>Change</span> : null}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">Change item</TooltipContent>
        </Tooltip>
      ) : null}
      {showConfigure || showSize || showMove || showAppearance ? (
        <DropdownMenu>
          <Tooltip>
            <TooltipPrimitive.Trigger asChild>
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  data-home-tile-control="more"
                  aria-label={`More options for ${label}`}
                  className={TILE_ACTION_CLASS}
                >
                  <MoreHorizontal size={16} strokeWidth={2} aria-hidden />
                </button>
              </DropdownMenuPrimitive.Trigger>
            </TooltipPrimitive.Trigger>
            <TooltipContent side="top">More options</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" collisionPadding={12} className="min-w-[16rem]" data-home-tile-more-menu="">
            {showConfigure ? (
              <DropdownMenuItem onSelect={onConfigure} data-home-tile-control="configure">
                <SlidersHorizontal size={15} strokeWidth={2} aria-hidden />
                {configureLabel}
              </DropdownMenuItem>
            ) : null}
            {showAppearance && appearance ? (
              <>
                <DropdownMenuLabel>Appearance</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={appearance.value}
                  onValueChange={(value) => appearance.onChange(value as HomeTileSurfaceStyle)}
                >
                  {QUICK_APPEARANCES.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                      className="justify-between gap-4"
                      data-home-tile-appearance-option={option.value}
                    >
                      <span>{option.label}</span>
                      <span aria-hidden className="luxia-home-appearance-swatch" data-appearance={option.value} data-in-menu="">
                        <span className="luxia-home-appearance-dot" />
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </>
            ) : null}
            {showAppearance && (showConfigure || showMove || showSize) ? <DropdownMenuSeparator /> : null}
            {showConfigure && (showMove || showSize) ? <DropdownMenuSeparator /> : null}
            {showMove ? (
              <>
                <DropdownMenuLabel>Move</DropdownMenuLabel>
                {moves.map(({ direction, blocked }) => {
                  const Icon = MOVE_ICONS[direction];
                  const name = `Move ${direction}`;
                  return (
                    <DropdownMenuItem
                      key={direction}
                      disabled={Boolean(blocked)}
                      onSelect={() => onMove?.(direction)}
                      aria-label={blocked ? `${name}, unavailable: ${blocked}` : name}
                      className="justify-between gap-4"
                      data-home-tile-move={direction}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon size={15} strokeWidth={2} aria-hidden />
                        {name}
                      </span>
                      {blocked ? (
                        <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{blocked}</span>
                      ) : null}
                    </DropdownMenuItem>
                  );
                })}
              </>
            ) : null}
            {showMove && showSize ? <DropdownMenuSeparator /> : null}
            {showSize ? (
              <>
                <DropdownMenuLabel>Tile size</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={currentSize ?? ""} onValueChange={(value) => onSize(value as HomeTileSize)}>
                  {sizeOptions.map((sizeId) => (
                    <DropdownMenuRadioItem key={sizeId} value={sizeId} className="justify-between gap-4" data-home-tile-size-option={sizeId}>
                      <span>{HOME_TILE_SIZE_PRESETS[sizeId].label}</span>
                      {SIZE_HINTS[sizeId] ? (
                        <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{SIZE_HINTS[sizeId]}</span>
                      ) : null}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {onRemove ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              data-home-tile-control="remove"
              aria-label={`Remove ${label} from Home`}
              onClick={onRemove}
              className={TILE_ACTION_CLASS}
            >
              <X size={16} strokeWidth={2} aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">Remove from Home</TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  );
}

/**
 * The tile's edit controls inside its heading row (ENABLE_TILE_CONTROLS_IN_HEADER): the appearance
 * swatches, then the compact white control box, together at the right end of the heading and
 * centred on the title (a section that draws its own heading — Full-tall — gets them right after its
 * title). Publishes its width as --home-edit-cluster-w on the frame, so the heading title reserves
 * exactly that much room. Positioned: no layout space, nothing shifts.
 */
function HomeTileEditCluster({ compact, ownRow = false, children }: { compact: boolean; ownRow?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const frame = el?.closest<HTMLElement>("[data-home-tile-frame]");
    if (!el || !frame) return;
    if (ownRow) {
      // Its own row in the flow: nothing to position, and the title needs no room reserved. Set to 0
      // rather than removed, so the stylesheet's fallback width is never reserved instead.
      frame.style.setProperty("--home-edit-cluster-w", "0px");
      return;
    }
    const measure = () => {
      frame.style.setProperty("--home-edit-cluster-w", `${Math.ceil(el.offsetWidth)}px`);
      const f = frame.getBoundingClientRect();
      const h = el.offsetHeight || 32;
      const heading = frame.querySelector<HTMLElement>(".luxia-home-tile-heading");
      let next: { top: number; left?: number; right?: number } | null = null;
      if (heading) {
        const title = heading.querySelector<HTMLElement>("h2") ?? heading;
        const r = heading.getBoundingClientRect();
        const t = title.getBoundingClientRect();
        // Centred on the title line, never above the tile's own top edge. An Individual tile's quiet
        // caption sits at the bottom of the band, so its controls use the collection title line at the
        // band's top instead: every cluster in a row lines up.
        const individual = heading.dataset.homeHeadingKind === "individual";
        const lineTop = individual ? r.top : t.top;
        const lineHeight = individual ? COLLECTION_TITLE_LINE_PX : t.height;
        next = { top: Math.max(0, Math.round(lineTop - f.top + (lineHeight - h) / 2)), right: Math.round(f.right - r.right) + 4 };
      } else {
        const title = frame.querySelector<HTMLElement>("[data-home-tile-body] h2");
        if (title) {
          const range = document.createRange();
          range.selectNodeContents(title);
          const t = range.getBoundingClientRect();
          // After the title, but always ending inside the tile (narrow screens).
          const left = Math.min(Math.round(t.right - f.left + 14), Math.round(f.width - el.offsetWidth - 4));
          next = { top: Math.max(0, Math.round(t.top - f.top + (t.height - h) / 2)), left };
        }
      }
      // No heading to align with (a card that shows its own title): top-right of the tile, so the
      // controls are always reachable.
      if (!next) next = { top: 6, right: 6 };
      setPos((prev) => (prev && next && prev.top === next.top && prev.left === next.left && prev.right === next.right ? prev : next));
    };
    measure();
    // Re-measure when the heading or the grid settles (fonts, short titles, row spacing).
    let frameId = requestAnimationFrame(() => { measure(); frameId = requestAnimationFrame(measure); });
    const timer = window.setTimeout(measure, 400);
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(el);
    const heading = frame.querySelector<HTMLElement>(".luxia-home-tile-heading");
    if (heading) observer.observe(heading);
    const grid = frame.closest<HTMLElement>(".luxia-home-tile-grid");
    if (grid) observer.observe(grid);
    return () => { observer.disconnect(); cancelAnimationFrame(frameId); window.clearTimeout(timer); };
  }, [ownRow]);
  return (
    <div
      ref={ref}
      className="luxia-home-edit-cluster"
      data-home-edit-cluster=""
      data-compact={compact ? "" : undefined}
      data-own-row={ownRow ? "" : undefined}
      style={ownRow ? undefined : { visibility: pos ? "visible" : "hidden", top: pos?.top ?? 0, left: pos?.left, right: pos?.right }}
    >
      {children}
    </div>
  );
}
