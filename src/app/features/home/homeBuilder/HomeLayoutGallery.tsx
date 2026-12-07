/**
 * Choose a layout (ENABLE_HOME_RECOMMENDED_LAYOUTS), opened from Customize Home › Layout. Five
 * starting layouts (the Luxia Default and four specialist layouts), each previewed exactly as it would
 * be applied for this user (resolved from their accessible data). Pick one in the list, check the
 * preview, then Apply. Applying replaces the current Home only: the saved layout is unchanged, Undo is
 * offered and the Home from before recommended layouts stays available in Layout › More recovery options.
 */import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Check, LayoutTemplate, Lock } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaGalaxyIcon,
  LuxiaDashboardIcon,
  LuxiaProjectsIcon,
  LuxiaToolsGalleryIcon,
  LuxiaVirtualAssistantIcon,
} from "@/assets/icons";
import { getHomeTileSizePreset } from "./grid";
import type { HomeLayoutPreset, HomeLayoutPresetId } from "./layoutPresets";
import { homeTileIsLayeredCollection, getHomeTileDefinition } from "./registry";
import type { HomeLayout, HomeTile } from "./types";

export interface HomeLayoutGalleryEntry {
  preset: HomeLayoutPreset;
  /** The preset resolved for this user. */
  layout: HomeLayout;
  /** Why it can't be applied for this user, or null. */
  unavailable: string | null;
  /** Home shows Discover after the tiles (returning users); previews follow the same order. */
  discoverAfterTiles?: boolean;
  /** The layout's Home shows the Get started section (above the tiles). */
  getStartedShown?: boolean;
}

/** What a tile shows in the preview: an Individual tile's entity name, or a collection's first items. */
export interface HomeLayoutPreviewContent {
  title?: string;
  items?: readonly string[];
  /** Full-tall Projects: Grid (cards) or List (rows), as the tile shows them. */
  display?: "grid" | "list";
}

type Family = "chats" | "projects" | "dashboards" | "tools" | "vidgets" | "constellations" | "galaxies" | "other";

function familyOf(tile: Pick<HomeTile, "type">): Family {
  if (tile.type === "chat" || tile.type === "chats-collection") return "chats";
  if (tile.type === "project" || tile.type === "projects-collection") return "projects";
  if (tile.type === "dashboard" || tile.type === "dashboards-collection") return "dashboards";
  if (tile.type === "tool" || tile.type === "tools-collection") return "tools";
  if (tile.type === "vidget" || tile.type === "vidgets-collection") return "vidgets";
  if (tile.type === "constellation" || tile.type === "constellations-collection") return "constellations";
  if (tile.type === "galaxy" || tile.type === "galaxies-collection") return "galaxies";
  return "other";
}

function FamilyIcon({ tile, size }: { tile: Pick<HomeTile, "type">; size: number }) {
  switch (familyOf(tile)) {
    case "chats": return <LuxiaChatIcon size={size} color="currentColor" />;
    case "projects": return <LuxiaProjectsIcon size={size} color="currentColor" />;
    case "dashboards": return <LuxiaDashboardIcon size={size} color="currentColor" />;
    case "vidgets": return <LuxiaVirtualAssistantIcon size={size} color="currentColor" />;
    case "constellations": return <LuxiaConstellationIcon size={size} color="currentColor" />;
    case "galaxies": return <LuxiaGalaxyIcon size={size} color="currentColor" />;
    default: return <LuxiaToolsGalleryIcon size={size} color="currentColor" />;
  }
}

/** A tile's name in the preview list, e.g. "Recent chats", "Chat", "Writing Assistant". */
export function homePresetTileName(tile: HomeTile): string {
  if (tile.type === "tool") return tile.target?.entityId === "verifai" ? "VerifAI" : "Writing Assistant";
  if (tile.type === "projects-collection") {
    const view = tile.config.view;
    return view === "pinned" ? "Pinned projects" : view === "name" ? "All projects" : "Recently updated projects";
  }
  if (tile.type === "chats-collection") return "Recent chats";
  return getHomeTileDefinition(tile.type).label;
}

/**
 * The preset's intended shape, with no entity: what a locked card shows instead of a preview built
 * from data the user doesn't have. The first alternative of each row, first candidate of each slot.
 */
function presetShape(preset: HomeLayoutPreset): HomeTile[] {
  const tiles: HomeTile[] = [];
  let y = 0;
  preset.rows.forEach((alternatives, rowIndex) => {
    let x = 0;
    (alternatives[0] ?? []).forEach((slot, index) => {
      const choice = slot.choices[0];
      if (!choice) return;
      const { w, h } = getHomeTileSizePreset(slot.size);
      tiles.push({ id: `shape-${rowIndex}-${index}`, type: choice.type, x, y, w, h, config: { ...choice.config, surface: choice.surface } });
      x += w;
    });
    y += 4;
  });
  return tiles;
}

const PANEL_BORDER = "var(--luxia-opacity-brand-primary-08)";
const SKETCH = "var(--luxia-opacity-brand-primary-12)";
/**
 * Height of one grid row unit in the preview: it grows with the window so the preview fills the
 * dialog without scrolling on common screens. GAP is the space between tiles.
 */
const UNIT = "var(--lx-layout-preview-unit)";
const UNIT_SIZE = "clamp(24px, calc((100dvh - 470px) / 12), 38px)";
const GAP = 12;

/** A placeholder text line. */
function Line({ width, height, tone = "var(--home-tile-chip-border)" }: { width: string | number; height: number; tone?: string }) {
  return <span className="block shrink-0 rounded-full" style={{ width, height, background: tone }} />;
}

/** A page section's heading above its band (Get started, Discover), as on Home. */
function SectionHeading({ label }: { label: string }) {
  return <span className="block truncate text-[11px] font-bold leading-[14px]" style={{ color: "var(--luxia-purple-70)" }}>{label}</span>;
}

/** A full-width Home section band (Get started, Discover) with its four cards. */
function SectionBand({ label, height, background, border, card }: { label: string; height: number; background: string; border?: string; card: string }) {
  return (
    <div className="flex w-full flex-col gap-1">
      <SectionHeading label={label} />
      <div className="flex w-full gap-[5px] rounded-[8px] p-[5px]" style={{ height, background, border }}>
        {[0, 1, 2, 3].map((index) => <span key={index} className="flex-1 rounded-[3px]" style={{ background: card }} />)}
      </div>
    </div>
  );
}

/**
 * Full-tall Projects takes its content's height on Home (as many card rows or list rows as it shows).
 * In the preview it gets the matching number of row units (a card row is two units, a list row one,
 * plus one for its frame), and every tile below it moves up by what it gave back. Full-tall spans the
 * whole width, so the shift never breaks a row.
 */
function fitContentHeight(
  tiles: readonly HomeTile[],
  contentOf: (tile: HomeTile) => HomeLayoutPreviewContent | undefined,
): { tile: HomeTile; tileContent?: HomeLayoutPreviewContent }[] {
  const entries = tiles.map((tile) => ({ tile, tileContent: contentOf(tile) }));
  const shrinks = entries
    .filter(({ tile, tileContent }) => tile.w === 12 && tile.h >= 8 && tileContent?.display)
    .map(({ tile, tileContent }) => {
      const count = Math.max(1, Math.min(tileContent?.items?.length ?? 0, tileContent?.display === "grid" ? 9 : 8));
      const units = tileContent?.display === "grid" ? 1 + Math.ceil(count / 3) * 2 : 1 + count;
      return { id: tile.id, end: tile.y + tile.h, by: Math.max(0, tile.h - units) };
    });
  if (shrinks.length === 0) return entries;
  return entries.map(({ tile, tileContent }) => {
    const own = shrinks.find((shrink) => shrink.id === tile.id);
    const shift = shrinks.filter((shrink) => tile.y >= shrink.end).reduce((sum, shrink) => sum + shrink.by, 0);
    return { tile: { ...tile, y: tile.y - shift, h: tile.h - (own?.by ?? 0) }, tileContent };
  });
}

/**
 * Preview of a Home layout in the Home's own order: the full-width Ask Luxia hero (History stays
 * hidden until used), Search, then Get started, Discover and the tiles in the order this user's Home
 * shows them (returning users see their tiles first and Discover after them). Every tile sits at its
 * grid position under its heading band, reads the real tile tokens for its appearance
 * (`data-home-tile-surface`), names its real entity and sketches its composition; collections carry
 * the inset two-card stack. `locked` mutes everything and shows the shape only. Decorative for screen
 * readers (the list and the footer describe the layout).
 */
export function HomeLayoutPreview({
  layout,
  discoverAfterTiles = false,
  getStarted = false,
  locked = false,
  content,
}: {
  layout: HomeLayout;
  discoverAfterTiles?: boolean;
  getStarted?: boolean;
  locked?: boolean;
  /** What a tile shows for this user: its entity's name, or the first items of a collection. */
  content?: (tile: HomeTile) => HomeLayoutPreviewContent | undefined;
}) {
  const placed = fitContentHeight(layout.tiles, (tile) => (locked ? undefined : content?.(tile)));
  const rows = placed.reduce((max, { tile }) => Math.max(max, tile.y + tile.h), 0);
  const discover = layout.sections?.discover !== "hidden"
    ? <SectionBand label="Discover what Luxia can do" height={40} background="var(--luxia-gradient-galaxy-panel)" card="var(--luxia-opacity-white-08)" />
    : null;
  return (
    <div
      aria-hidden
      className="flex w-full flex-col gap-[7px]"
      style={{ ["--lx-layout-preview-unit" as string]: UNIT_SIZE, ...(locked ? { filter: "grayscale(1)", opacity: 0.5 } : null) }}
      data-home-layout-preview=""
    >
      <div
        className="flex h-[64px] w-full flex-col justify-center gap-1.5 rounded-[10px] px-[12%]"
        style={{ background: "var(--luxia-opacity-brand-secondary-12)", border: "1px solid var(--luxia-opacity-brand-secondary-24)" }}
      >
        <span className="truncate text-[11px] font-bold leading-[14px]" style={{ color: "var(--luxia-purple-70)" }}>Ask Luxia · What would you like to find out?</span>
        <span className="block h-5 w-full rounded-[6px]" style={{ background: "var(--luxia-surface)", border: `1px solid ${PANEL_BORDER}` }} />
      </div>
      <div className="flex h-[18px] w-full items-center rounded-[6px] px-2" style={{ background: "var(--luxia-surface)", border: `1px solid ${PANEL_BORDER}` }}>
        <span className="truncate text-[9px] leading-[12px]" style={{ color: "var(--luxia-text-secondary)" }}>Search Projects, Galaxies, Chats, and Constellations</span>
      </div>
      {getStarted ? (
        <SectionBand label="Get started with Luxia" height={34} background="var(--luxia-opacity-brand-secondary-08)" border="1px solid var(--luxia-opacity-brand-secondary-16)" card="var(--luxia-surface)" />
      ) : null}
      {discoverAfterTiles ? null : discover}
      <div className="relative w-full" style={{ height: `calc(${UNIT} * ${rows})` }}>
        {placed.map(({ tile, tileContent }) => (
          <PreviewTile key={tile.id} tile={tile} named={!locked} content={tileContent} />
        ))}
      </div>
      {discoverAfterTiles ? discover : null}
    </div>
  );
}

/** One tile: its heading band (collection title, or the quiet individual label close to the card), then the card. */
function PreviewTile({ tile, named, content }: { tile: HomeTile; named: boolean; content?: HomeLayoutPreviewContent }) {
  const surface = String(tile.config.surface ?? "default");
  const collection = getHomeTileDefinition(tile.type).model === "collection";
  const layered = homeTileIsLayeredCollection(tile);
  const box: CSSProperties = {
    left: `calc(${(tile.x / 12) * 100}% + ${GAP / 2}px)`,
    width: `calc(${(tile.w / 12) * 100}% - ${GAP}px)`,
    top: `calc(${UNIT} * ${tile.y} + ${GAP / 2}px)`,
    height: `calc(${UNIT} * ${tile.h} - ${GAP}px)`,
  };
  // The layered collection identity: two parallel backing cards, inset and rising above the card.
  const back = (inset: string, rise: number, tone: string): CSSProperties => ({
    left: inset, right: inset, top: -rise, height: rise + 6, background: tone,
  });
  const name = homePresetTileName(tile);
  const heading = !named
    ? <Line width={collection ? "46%" : "26%"} height={4} tone={SKETCH} />
    : collection
      ? <span className="min-w-0 truncate text-[11px] font-bold leading-[14px]" style={{ color: "var(--luxia-purple-70)" }}>{name}</span>
      : (
        <span className="flex min-w-0 items-center gap-1 text-[10px] font-semibold leading-[12px]" style={{ color: "var(--luxia-text-secondary)" }}>
          <FamilyIcon tile={tile} size={10} />
          <span className="min-w-0 truncate">{name}</span>
        </span>
      );
  return (
    <div className="absolute flex flex-col" style={box}>
      {/* Heading band: room for the title plus the stack rising above the card, as on Home. */}
      <div className={`flex h-[22px] min-w-0 shrink-0 ${collection ? "items-start" : "items-end pb-[3px]"}`}>
        {heading}
      </div>
      <div className="relative min-h-0 flex-1" data-home-tile-surface={surface}>
        {layered ? (
          <>
            <span className="absolute rounded-[6px]" style={back("14%", 6, "var(--luxia-purple-10)")} />
            <span className="absolute rounded-[6px]" style={back("6%", 3.5, "var(--luxia-purple-20)")} />
          </>
        ) : null}
        <div
          className="relative flex h-full w-full overflow-hidden rounded-[7px] p-[7px]"
          style={{ background: "var(--home-tile-bg)", border: "1px solid var(--home-tile-border)" }}
        >
          <TileComposition tile={tile} collection={collection} content={content} />
        </div>
      </div>
    </div>
  );
}

/** The tile's single action: primary for an Individual tile, secondary (outline) for a collection's lead card. */
function ActionPill({ primary, width, height }: { primary: boolean; width: string; height: number }) {
  return (
    <span
      className="mt-auto block shrink-0 rounded-[4px]"
      style={{ width, height, background: primary ? "var(--luxia-gradient-button)" : "transparent", border: `1px solid ${primary ? "var(--home-tile-chip-border)" : "var(--home-tile-title)"}`, opacity: primary ? 1 : 0.55 }}
    />
  );
}

function Glyph({ tile, size }: { tile: HomeTile; size: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-[4px]" style={{ width: size, height: size, background: "var(--home-tile-glyph-strong-bg)", color: "var(--home-tile-glyph-strong-fg)" }}>
      <FamilyIcon tile={tile} size={Math.round(size * 0.62)} />
    </span>
  );
}

/** A list row inside a collection: icon square and the item's name (or a line when unknown). */
function Row({ tile, label }: { tile: HomeTile; label?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="inline-flex size-[14px] shrink-0 items-center justify-center rounded-[3px]" style={{ background: "var(--home-tile-glyph-bg)", color: "var(--home-tile-icon)" }}>
        <FamilyIcon tile={tile} size={9} />
      </span>
      {label
        ? <span className="min-w-0 truncate text-[10px] font-semibold leading-[13px]" style={{ color: "var(--home-tile-title)" }}>{label}</span>
        : <Line width="60%" height={3} tone="var(--home-tile-title)" />}
    </span>
  );
}

/** A tile's name in its card: the real name when known, else a placeholder line. */
function Name({ text, size, fallback }: { text?: string; size: number; fallback: string }) {
  return text
    ? <span className="block min-w-0 truncate font-bold" style={{ fontSize: size, lineHeight: `${size + 4}px`, color: "var(--home-tile-title)" }}>{text}</span>
    : <Line width={fallback} height={4} tone="var(--home-tile-title)" />;
}

/** A sketch of the tile's real composition at its size, with its real names where known. */
function TileComposition({ tile, collection, content }: { tile: HomeTile; collection: boolean; content?: HomeLayoutPreviewContent }) {
  const wide = tile.w >= 6;
  const items = content?.items ?? [];
  if (tile.h < 4 && !content?.display) {
    return (
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <Glyph tile={tile} size={16} />
        <Name text={content?.title ?? items[0]} size={11} fallback="55%" />
      </span>
    );
  }
  if (collection) {
    if (tile.type === "tools-collection") {
      // The Tools page cards: stacked in one column, side by side when wider.
      return (
        <span className={`flex min-w-0 flex-1 gap-2 ${wide ? "flex-row" : "flex-col"}`}>
          {[0, 1].map((index) => (
            <span key={index} className="flex min-w-0 flex-1 items-center gap-2 rounded-[5px] px-2" style={{ background: "var(--home-tile-panel)" }}>
              <Glyph tile={tile} size={16} />
              <Name text={items[index]} size={11} fallback="50%" />
            </span>
          ))}
        </span>
      );
    }
    // Full-tall Projects: the Projects section, as a 3-column card grid or as full-width rows.
    if (tile.w === 12 && content?.display) {
      const shown = items.slice(0, content.display === "grid" ? 9 : 8);
      if (content.display === "grid") {
        return (
          <span className="grid min-w-0 flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, shown.length))}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" }} data-home-layout-preview-display="grid">
            {shown.map((item) => (
              <span key={item} className="flex min-w-0 flex-col gap-1 rounded-[5px] p-1.5" style={{ background: "var(--home-tile-panel)" }}>
                <span className="flex min-w-0 items-center gap-1.5">
                  <Glyph tile={tile} size={12} />
                  <Name text={item} size={10} fallback="60%" />
                </span>
                <Line width="80%" height={3} />
                <ActionPill primary={false} width="40%" height={8} />
              </span>
            ))}
          </span>
        );
      }
      return (
        <span className="flex min-w-0 flex-1 flex-col gap-1" data-home-layout-preview-display="list">
          {shown.map((item) => (
            <span key={item} className="flex max-h-12 min-h-0 min-w-0 flex-1 items-center gap-2 rounded-[5px] px-1.5" style={{ background: "var(--home-tile-panel)" }}>
              <Glyph tile={tile} size={12} />
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <Name text={item} size={10} fallback="40%" />
                <Line width="55%" height={2} />
              </span>
              <span className="flex w-[16%] shrink-0 flex-col"><ActionPill primary={false} width="100%" height={8} /></span>
            </span>
          ))}
        </span>
      );
    }
    // One item (e.g. a single pinned Project): Home shows it as one spotlight card.
    if (content?.items && items.length === 1) {
      return (
        <span className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-[6px] p-2" style={{ background: "var(--home-tile-panel)" }}>
          <Glyph tile={tile} size={18} />
          <Name text={items[0]} size={12} fallback="70%" />
          <ActionPill primary={false} width={wide ? "40%" : "100%"} height={10} />
        </span>
      );
    }
    // Full width: Home shows a grid of cards (Chats and Galaxies in 3 columns, the others in 4; Vidgets in one row).
    if (tile.w === 12 && tile.h === 4) {
      const columns = tile.type === "chats-collection" || tile.type === "galaxies-collection" ? 3 : 4;
      const slots = columns * (tile.type === "vidgets-collection" ? 1 : 2);
      const count = content?.items ? Math.min(slots, items.length) : slots;
      return (
        <span className="grid min-w-0 flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" }}>
          {Array.from({ length: count }, (_, index) => (
            <span key={index} className="flex min-w-0 flex-col justify-center gap-1 rounded-[5px] px-2" style={{ background: "var(--home-tile-panel)" }}>
              <span className="flex min-w-0 items-center gap-1.5">
                <Glyph tile={tile} size={12} />
                <Name text={items[index]} size={10} fallback="60%" />
              </span>
              <Line width="45%" height={3} />
            </span>
          ))}
        </span>
      );
    }
    // Real items when known (never padded with placeholders); placeholder rows for a locked shape.
    const rows = (from: number) => {
      const slots = tile.h >= 8 ? 7 : 3;
      const count = content?.items ? Math.max(0, Math.min(slots, items.length - from)) : slots;
      return (
        <span className="flex min-w-0 flex-1 flex-col justify-start gap-[7px] pt-0.5">
          {Array.from({ length: count }, (_, index) => <Row key={index} tile={tile} label={items[from + index]} />)}
        </span>
      );
    };
    if (!wide) return rows(0);
    // Wider collections: the first item as the lead card on the left (secondary action), the rest beside it.
    return (
      <span className="flex min-w-0 flex-1 gap-2.5">
        <span className="flex w-[38%] shrink-0 flex-col gap-1 rounded-[6px] p-2" style={{ background: "var(--home-tile-panel)" }}>
          <Name text={items[0]} size={12} fallback="80%" />
          <ActionPill primary={false} width="100%" height={10} />
        </span>
        {rows(1)}
      </span>
    );
  }
  if (tile.type === "tool") {
    // The Tools page card: the tool's stage above its name and one primary action.
    return (
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-1 items-center justify-center rounded-[5px]" style={{ background: "var(--home-tile-panel)", color: "var(--home-tile-icon)" }}>
          <FamilyIcon tile={tile} size={20} />
        </span>
        <Name text={content?.title} size={12} fallback="60%" />
        <ActionPill primary width="100%" height={10} />
      </span>
    );
  }
  // Individual Project, Dashboard, Vidget or Chat: name and meta, one primary action; wider sizes add
  // the panel beside it (Quick access, saved outputs, the Vidget's details).
  return (
    <span className="flex min-w-0 flex-1 gap-2.5">
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Glyph tile={tile} size={wide ? 22 : 18} />
        <Name text={content?.title} size={wide ? 15 : 12} fallback="70%" />
        <Line width="50%" height={3} />
        <ActionPill primary width={wide ? "60%" : "100%"} height={10} />
      </span>
      {wide ? (
        <span className="flex w-[40%] shrink-0 flex-col justify-center gap-2 rounded-[6px] p-2" style={{ background: "var(--home-tile-panel)" }}>
          {[0, 1, 2, 3].map((index) => <Line key={index} width={index === 0 ? "50%" : "80%"} height={3} />)}
        </span>
      ) : null}
    </span>
  );
}

type LayoutState = "current" | "customized" | "locked" | null;

/** A layout's state chip: Current (applied, unchanged), Customized (applied, then changed) or Locked. */
function StateChip({ state }: { state: LayoutState }) {
  if (state === "locked") return <span className="luxia-home-gallery-badge" data-tone="muted"><Lock size={11} strokeWidth={2.5} aria-hidden />Locked</span>;
  if (state === "current") return <span className="luxia-home-gallery-badge" data-tone="current"><Check size={11} strokeWidth={3} aria-hidden />Current</span>;
  if (state === "customized") return <span className="luxia-home-gallery-badge" data-tone="muted">Customized</span>;
  return null;
}

/**
 * Choose a layout: a compact list of the five layouts on the left (name, one line, state) and one
 * large preview of the selected layout on the right, filled with this user's own work. One Apply
 * button, disabled for the current unchanged layout and for locked layouts.
 */
export function HomeLayoutGallery({
  open,
  onOpenChange,
  entries,
  currentPresetId,
  customizedFromPresetId,
  onApply,
  content,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: readonly HomeLayoutGalleryEntry[];
  currentPresetId: HomeLayoutPresetId | null;
  customizedFromPresetId: HomeLayoutPresetId | null;
  onApply: (presetId: HomeLayoutPresetId) => void;
  /** What each tile shows for this user, for the preview. */
  content?: (tile: HomeTile) => HomeLayoutPreviewContent | undefined;
}) {
  // Available layouts first (in their own order, so the Luxia Default leads), then those that unlock later.
  const ordered = [...entries.filter((entry) => !entry.unavailable), ...entries.filter((entry) => entry.unavailable)];
  const firstId = ordered[0]?.preset.id ?? "essential";
  const [selectedId, setSelectedId] = useState<HomeLayoutPresetId>(currentPresetId ?? firstId);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  // Each time the chooser opens, start from the current layout (or the one it was customized from).
  useEffect(() => {
    if (open) setSelectedId(currentPresetId ?? customizedFromPresetId ?? firstId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const selected = entries.find((entry) => entry.preset.id === selectedId) ?? ordered[0];
  if (!selected) return null;

  const stateOf = (entry: HomeLayoutGalleryEntry): LayoutState =>
    entry.unavailable ? "locked" : entry.preset.id === currentPresetId ? "current" : entry.preset.id === customizedFromPresetId ? "customized" : null;
  const selectedState = stateOf(selected);
  const canApply = selectedState !== "locked" && selectedState !== "current";
  const note = selectedState === "locked"
    ? "Not available yet."
    : selectedState === "current"
      ? "This is your current layout."
      : selectedState === "customized"
        ? "Replaces your changes to this layout. You can undo."
        : "Replaces your current Home. You can undo; your saved layout is kept.";

  // Arrow keys move the selection within the list (one tab stop), as in a radio group.
  const moveSelection = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const list = event.currentTarget;
    const index = ordered.findIndex((entry) => entry.preset.id === selected.preset.id);
    const next = ordered[(index + step + ordered.length) % ordered.length];
    setSelectedId(next.preset.id);
    requestAnimationFrame(() => list.querySelector<HTMLElement>(`[data-home-layout-preset="${next.preset.id}"]`)?.focus());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="luxia-home-gallery flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-[1040px]"
        onOpenAutoFocus={(event) => {
          returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          // Start on the selected layout, so arrow keys work straight away.
          event.preventDefault();
          requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-home-layout-gallery] [role=radio][aria-checked=true]")?.focus());
        }}
        onCloseAutoFocus={(event) => {
          // Back to where the chooser was opened from; when that was a menu item (now gone), the Layout button.
          const target = returnFocusRef.current?.isConnected ? returnFocusRef.current : document.querySelector<HTMLElement>("[data-home-layout-menu]");
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }}
        data-home-layout-gallery=""
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutTemplate size={18} strokeWidth={2} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
            Choose a layout
          </DialogTitle>
          <DialogDescription>Each layout is filled with your own work. Apply one, then make it yours.</DialogDescription>
        </DialogHeader>
        {/* Wide screens: the list and the preview sit side by side; Apply stays in view at every size. */}
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4 lg:max-h-[calc(100dvh-210px)] lg:flex-row lg:overflow-hidden">
          <div
            role="radiogroup"
            aria-label="Layouts"
            onKeyDown={moveSelection}
            className="flex min-w-0 shrink-0 flex-col gap-1.5 lg:-m-1 lg:min-h-0 lg:w-[17.5rem] lg:overflow-y-auto lg:p-1"
          >
            {ordered.map((entry) => {
              const active = entry.preset.id === selected.preset.id;
              const state = stateOf(entry);
              return (
                <button
                  key={entry.preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  aria-label={`${entry.preset.name}${state === "current" ? ", current" : state === "customized" ? ", customized" : ""}. ${entry.unavailable ? `Locked: ${entry.unavailable}` : entry.preset.summary}`}
                  onClick={(event) => {
                    setSelectedId(entry.preset.id);
                    // Focus follows the selection, so the focus ring never sits on another row.
                    event.currentTarget.focus();
                  }}
                  onDoubleClick={() => { if (!entry.unavailable && state !== "current") onApply(entry.preset.id); }}
                  className="luxia-home-gallery-card flex min-w-0 items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] focus-visible:ring-offset-2"
                  data-active={active ? "" : undefined}
                  data-unavailable={entry.unavailable ? "" : undefined}
                  data-home-layout-preset={entry.preset.id}
                >
                  {/* Radio mark: filled for the selected layout. */}
                  <span
                    aria-hidden
                    className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2"
                    style={{ borderColor: active ? "var(--luxia-purple-60)" : "var(--luxia-border-default)" }}
                  >
                    {active ? <span className="size-2 rounded-full" style={{ background: "var(--luxia-purple-60)" }} /> : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{entry.preset.name}</span>
                      <StateChip state={state} />
                    </span>
                    <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{entry.unavailable ?? entry.preset.summary}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-y-auto" data-home-layout-detail={selected.preset.id}>
            <div className="relative flex flex-1 flex-col justify-center rounded-[14px] border p-4" style={{ borderColor: PANEL_BORDER, background: "var(--luxia-opacity-brand-primary-04)" }}>
              <HomeLayoutPreview
                layout={selected.unavailable ? { ...selected.layout, tiles: presetShape(selected.preset) } : selected.layout}
                discoverAfterTiles={selected.discoverAfterTiles}
                getStarted={selected.getStartedShown}
                locked={Boolean(selected.unavailable)}
                content={content}
              />
              {selected.unavailable ? (
                <span className="absolute inset-0 flex items-center justify-center p-6">
                  <span className="flex max-w-[22rem] flex-col gap-1.5 rounded-[12px] border p-4" style={{ background: "var(--luxia-surface)", borderColor: PANEL_BORDER, boxShadow: "var(--luxia-shadow-md)" }} data-home-layout-unlock="">
                    <span className="flex items-center gap-1.5 luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>
                      <Lock size={14} strokeWidth={2.5} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
                      What unlocks {selected.preset.name}
                    </span>
                    <span className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>{selected.unavailable}</span>
                    {selected.preset.unlockHint ? <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{selected.preset.unlockHint}</span> : null}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-6 py-3" style={{ borderColor: PANEL_BORDER }} data-home-layout-footer="">
          <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
            <span className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{selected.preset.name}</span>
            {" · "}
            {note}
          </p>
          <Button
            type="button"
            variant="primary"
            disabled={!canApply}
            onClick={() => onApply(selected.preset.id)}
            data-home-layout-apply=""
          >
            Apply layout
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
