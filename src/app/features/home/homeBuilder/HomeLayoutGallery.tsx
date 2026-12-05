/**
 * Recommended layouts gallery (ENABLE_HOME_RECOMMENDED_LAYOUTS), opened from Customize Home › Layout.
 * Five starting layouts (the Luxia Default and four specialist layouts), each previewed exactly as it would be applied for this user
 * (resolved from their accessible data). Select a card to preview it larger, then Apply. Applying
 * replaces the current Home only: My Default is unchanged, Undo is offered and the layout from
 * before presets stays available in Layout › Return to previous layout.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
  LuxiaDashboardIcon,
  LuxiaProjectsIcon,
  LuxiaToolsGalleryIcon,
  LuxiaVirtualAssistantIcon,
} from "@/assets/icons";
import { getHomeTileSizePreset } from "./grid";
import type { HomeLayoutBenefit, HomeLayoutPreset, HomeLayoutPresetId } from "./layoutPresets";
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
}

type Family = "chats" | "projects" | "dashboards" | "tools" | "vidgets" | "constellations" | "other";

function familyOf(tile: Pick<HomeTile, "type">): Family {
  if (tile.type === "chat" || tile.type === "chats-collection") return "chats";
  if (tile.type === "project" || tile.type === "projects-collection") return "projects";
  if (tile.type === "dashboard" || tile.type === "dashboards-collection") return "dashboards";
  if (tile.type === "tool" || tile.type === "tools-collection") return "tools";
  if (tile.type === "vidget" || tile.type === "vidgets-collection") return "vidgets";
  if (tile.type === "constellation" || tile.type === "constellations-collection") return "constellations";
  return "other";
}

function FamilyIcon({ tile, size }: { tile: Pick<HomeTile, "type">; size: number }) {
  switch (familyOf(tile)) {
    case "chats": return <LuxiaChatIcon size={size} color="currentColor" />;
    case "projects": return <LuxiaProjectsIcon size={size} color="currentColor" />;
    case "dashboards": return <LuxiaDashboardIcon size={size} color="currentColor" />;
    case "vidgets": return <LuxiaVirtualAssistantIcon size={size} color="currentColor" />;
    case "constellations": return <LuxiaConstellationIcon size={size} color="currentColor" />;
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

/** The layout's lead tile: the first one in reading order. */
function leadTileOf(layout: HomeLayout): HomeTile | undefined {
  return layout.tiles.slice().sort((a, b) => a.y - b.y || a.x - b.x)[0];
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

/** The benefits the resolved layout actually delivers (a benefit whose tile isn't there is left out). */
function deliveredBenefits(preset: HomeLayoutPreset, layout: HomeLayout): HomeLayoutBenefit[] {
  return preset.benefits.filter((benefit) =>
    benefit.shows === "discover"
      ? layout.sections?.discover !== "hidden"
      : layout.tiles.some((tile) => tile.type === benefit.shows && (!benefit.view || tile.config.view === benefit.view)),
  );
}

const PANEL_BORDER = "var(--luxia-opacity-brand-primary-08)";

/**
 * Schematic of a Home layout in the Home's own order: the Ask Luxia hero, then Discover and the tiles
 * in the order this user's Home shows them (Discover after the tiles for returning users, as a smaller
 * band). Every tile sits at its grid position and reads the real tile tokens for its appearance
 * (`data-home-tile-surface`); collections carry their layered backing cards. The lead tile shows its
 * family icon and name larger. `locked` mutes everything and shows the shape only. Decorative for
 * screen readers (the card text and the detail list describe it).
 */
export function HomeLayoutPreview({
  layout,
  detail = false,
  discoverAfterTiles = false,
  locked = false,
}: {
  layout: HomeLayout;
  detail?: boolean;
  discoverAfterTiles?: boolean;
  locked?: boolean;
}) {
  const rows = layout.tiles.reduce((max, tile) => Math.max(max, tile.y + tile.h), 0);
  const unit = detail ? 19 : 8;
  const gap = detail ? 10 : 4;
  const discover = layout.sections?.discover !== "hidden";
  const heroH = detail ? 34 : 11;
  const discoverH = discoverAfterTiles ? (detail ? 16 : 6) : detail ? 24 : 9;
  const lead = leadTileOf(layout);
  const band = discover ? (
    <div
      className="flex w-full items-center rounded-[6px] px-2"
      style={{ height: discoverH, background: "var(--luxia-gradient-galaxy-panel)", opacity: discoverAfterTiles ? 0.8 : 1 }}
    >
      {detail ? <span className="truncate text-[10px] font-semibold" style={{ color: "var(--luxia-opacity-white-80)" }}>Discover what Luxia can do</span> : null}
    </div>
  ) : null;
  return (
    <div
      aria-hidden
      className="flex w-full flex-col"
      style={{ gap: detail ? 8 : 3, ...(locked ? { filter: "grayscale(1)", opacity: 0.5 } : null) }}
      data-home-layout-preview=""
    >
      <div className="flex w-full" style={{ gap: detail ? 8 : 3, height: heroH }}>
        <div
          className="flex flex-[2.2] items-center rounded-[6px] px-2"
          style={{ background: "var(--luxia-opacity-brand-secondary-12)", border: "1px solid var(--luxia-opacity-brand-secondary-24)" }}
        >
          {detail ? <span className="truncate text-[11px] font-semibold" style={{ color: "var(--luxia-purple-70)" }}>Ask Luxia</span> : null}
        </div>
        <div className="flex-1 rounded-[6px]" style={{ background: "var(--luxia-surface)", border: `1px solid ${PANEL_BORDER}` }} />
      </div>
      {discoverAfterTiles ? null : band}
      <div className="relative w-full" style={{ height: rows * unit, marginTop: detail ? 4 : 1 }}>
        {layout.tiles.map((tile) => (
          <PreviewTile key={tile.id} tile={tile} unit={unit} gap={gap} detail={detail} isLead={tile === lead} named={!locked} />
        ))}
      </div>
      {discoverAfterTiles ? band : null}
    </div>
  );
}

function PreviewTile({ tile, unit, gap, detail, isLead, named }: { tile: HomeTile; unit: number; gap: number; detail: boolean; isLead: boolean; named: boolean }) {
  const surface = String(tile.config.surface ?? "default");
  const layered = homeTileIsLayeredCollection(tile);
  const box: CSSProperties = {
    left: `calc(${(tile.x / 12) * 100}% + ${gap / 2}px)`,
    width: `calc(${(tile.w / 12) * 100}% - ${gap}px)`,
    top: tile.y * unit + gap / 2,
    height: tile.h * unit - gap,
  };
  // The layered collection identity: two parallel backing cards, inset and rising above the card.
  const back = (inset: string, rise: number, tone: string): CSSProperties => ({
    left: inset, right: inset, top: -rise, height: rise + 6, background: tone,
  });
  const bar = (width: string): ReactNode => (
    <span className="block rounded-full" style={{ height: detail ? 4 : 2, width, background: "var(--home-tile-chip-border)" }} />
  );
  return (
    <div className="absolute" style={box} data-home-tile-surface={surface}>
      {layered ? (
        <>
          <span className="absolute rounded-[6px]" style={back("14%", detail ? 6 : 2.5, "var(--luxia-purple-10)")} />
          <span className="absolute rounded-[6px]" style={back("6%", detail ? 3.5 : 1.5, "var(--luxia-purple-20)")} />
        </>
      ) : null}
      <div
        className="relative flex h-full w-full flex-col overflow-hidden rounded-[6px]"
        style={{ background: "var(--home-tile-bg)", border: "1px solid var(--home-tile-border)", padding: detail ? 8 : 3, gap: detail ? 5 : 2 }}
      >
        {isLead ? (
          <span className="flex min-w-0 items-center" style={{ gap: detail ? 7 : 3 }}>
            <span
              className="inline-flex shrink-0 items-center justify-center rounded-[4px]"
              style={{ width: detail ? 24 : 13, height: detail ? 24 : 13, background: "var(--home-tile-glyph-strong-bg)", color: "var(--home-tile-glyph-strong-fg)" }}
            >
              <FamilyIcon tile={tile} size={detail ? 15 : 9} />
            </span>
            {named ? (
              <span className={`min-w-0 truncate font-bold ${detail ? "text-[13px]" : "text-[9px]"}`} style={{ color: "var(--home-tile-title)" }}>
                {homePresetTileName(tile)}
              </span>
            ) : (
              <span className="h-[4px] flex-1 rounded-full" style={{ background: "var(--home-tile-chip-border)" }} />
            )}
          </span>
        ) : (
          <span className="flex min-w-0 items-center" style={{ gap: detail ? 5 : 2, color: "var(--home-tile-icon)" }}>
            <FamilyIcon tile={tile} size={detail ? 13 : 7} />
            {named && detail && tile.w >= 3 ? (
              <span className="min-w-0 truncate text-[10px] font-semibold" style={{ color: "var(--home-tile-title)" }}>
                {homePresetTileName(tile)}
              </span>
            ) : (
              <span className="h-[3px] flex-1 rounded-full" style={{ background: "var(--home-tile-chip-border)" }} />
            )}
          </span>
        )}
        {tile.h >= 4 ? (
          <>
            {bar(isLead ? "48%" : "70%")}
            {bar(isLead ? "32%" : "50%")}
            <span
              className="mt-auto block rounded-[4px]"
              style={{ height: detail ? 10 : 3.5, width: isLead ? "36%" : "60%", background: isLead ? "var(--home-tile-glyph-strong-bg)" : "var(--home-tile-chip-border)" }}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}

export function HomeLayoutGallery({
  open,
  onOpenChange,
  entries,
  currentPresetId,
  customizedFromPresetId,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: readonly HomeLayoutGalleryEntry[];
  currentPresetId: HomeLayoutPresetId | null;
  customizedFromPresetId: HomeLayoutPresetId | null;
  onApply: (presetId: HomeLayoutPresetId) => void;
}) {
  // Available layouts first (in their own order, so the Luxia Default leads), then those that unlock later.
  const available = entries.filter((entry) => !entry.unavailable);
  const locked = entries.filter((entry) => entry.unavailable);
  const firstId = available[0]?.preset.id ?? entries[0]?.preset.id ?? "essential";
  const [selectedId, setSelectedId] = useState<HomeLayoutPresetId>(currentPresetId ?? firstId);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  // Each time the gallery opens, start from the current layout's preset.
  useEffect(() => {
    if (open) setSelectedId(currentPresetId ?? customizedFromPresetId ?? firstId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const selected = entries.find((entry) => entry.preset.id === selectedId) ?? entries[0];
  if (!selected) return null;
  const isCurrent = selected.preset.id === currentPresetId;

  const status = (id: HomeLayoutPresetId, unavailable: string | null): ReactNode => {
    if (unavailable) return <span className="luxia-home-gallery-badge" data-tone="muted"><Lock size={11} strokeWidth={2.5} aria-hidden />Locked</span>;
    if (id === currentPresetId) return <span className="luxia-home-gallery-badge" data-tone="current"><Check size={11} strokeWidth={3} aria-hidden />Current</span>;
    if (id === customizedFromPresetId) return <span className="luxia-home-gallery-badge" data-tone="muted">Customized</span>;
    return null;
  };

  const card = (entry: HomeLayoutGalleryEntry) => {
    const active = entry.preset.id === selected.preset.id;
    const isLocked = Boolean(entry.unavailable);
    return (
      <button
        key={entry.preset.id}
        type="button"
        role="radio"
        aria-checked={active}
        aria-label={`${entry.preset.name}. ${isLocked ? `Not available yet: ${entry.unavailable}` : `Leads with ${entry.preset.leads.toLowerCase()}. ${entry.preset.summary}`}`}
        onClick={() => setSelectedId(entry.preset.id)}
        onDoubleClick={() => { if (!isLocked) onApply(entry.preset.id); }}
        className="luxia-home-gallery-card flex min-w-0 flex-col gap-1.5 rounded-[14px] border p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] focus-visible:ring-offset-2"
        data-active={active ? "" : undefined}
        data-unavailable={isLocked ? "" : undefined}
        data-home-layout-preset={entry.preset.id}
      >
        <span className="relative block h-[136px] overflow-hidden rounded-[10px] px-2 py-1.5" style={{ background: "var(--luxia-opacity-brand-primary-04)" }}>
          <HomeLayoutPreview
            layout={isLocked ? { ...entry.layout, tiles: presetShape(entry.preset) } : entry.layout}
            discoverAfterTiles={entry.discoverAfterTiles}
            locked={isLocked}
          />
          {isLocked ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="inline-flex size-8 items-center justify-center rounded-full" style={{ background: "var(--luxia-surface)", color: "var(--luxia-text-secondary)", boxShadow: "var(--luxia-shadow-sm)" }}>
                <Lock size={15} strokeWidth={2.25} aria-hidden />
              </span>
            </span>
          ) : null}
        </span>
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{entry.preset.name}</span>
          {status(entry.preset.id, entry.unavailable) ?? (entry.preset.official ? <span className="luxia-home-gallery-badge" data-tone="muted">Official</span> : null)}
        </span>
        <span className="line-clamp-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{entry.unavailable ?? entry.preset.summary}</span>
      </button>
    );
  };

  const selectedLocked = Boolean(selected.unavailable);
  const benefits = selectedLocked ? [] : deliveredBenefits(selected.preset, selected.layout);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="luxia-home-gallery sm:max-w-[1120px]"
        onOpenAutoFocus={() => {
          returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          const target = returnFocusRef.current;
          if (target?.isConnected) {
            event.preventDefault();
            target.focus();
          }
        }}
        data-home-layout-gallery=""
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutTemplate size={18} strokeWidth={2} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
            Recommended layouts
          </DialogTitle>
          <DialogDescription>
            Starting layouts for different ways of working, filled with your own Projects, Chats, Dashboards, tools and Vidgets. Apply one, then make it yours. Your saved layout is not changed.
          </DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[min(78vh,760px)] min-h-0 grid-cols-1 gap-5 overflow-y-auto px-6 py-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div role="radiogroup" aria-label="Recommended layouts" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:content-start">
            {available.map(card)}
            {locked.length > 0 ? (
              <p className="col-span-full mt-2 flex items-center gap-1.5 luxia-type-overline-data uppercase" style={{ color: "var(--luxia-text-secondary)" }} data-home-layout-locked-heading="">
                <Lock size={12} strokeWidth={2.5} aria-hidden />
                Available as you get access ({locked.length})
              </p>
            ) : null}
            {locked.map(card)}
          </div>
          <div className="flex min-w-0 flex-col gap-3 rounded-[16px] border p-4" style={{ borderColor: PANEL_BORDER, background: "var(--luxia-opacity-brand-secondary-04)" }} data-home-layout-detail={selected.preset.id}>
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="luxia-type-overline-data uppercase" style={{ color: "var(--luxia-text-secondary)" }}>
                  {selectedLocked ? "Layout shape · unlocks with access" : `Preview · Leads with ${selected.preset.leads.toLowerCase()}`}
                </p>
                <h3 className="mt-0.5 luxia-type-title-component" style={{ color: "var(--luxia-purple-70)" }}>{selected.preset.name}</h3>
              </div>
              {status(selected.preset.id, selected.unavailable)}
            </div>
            <div className="relative rounded-[12px] border p-3" style={{ borderColor: PANEL_BORDER, background: "var(--luxia-surface)" }}>
              <HomeLayoutPreview
                layout={selectedLocked ? { ...selected.layout, tiles: presetShape(selected.preset) } : selected.layout}
                detail
                discoverAfterTiles={selected.discoverAfterTiles}
                locked={selectedLocked}
              />
            </div>
            {selectedLocked ? (
              <div className="flex min-w-0 flex-col gap-1.5" data-home-layout-unlock="">
                <p className="flex items-center gap-1.5 luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>
                  <Lock size={14} strokeWidth={2.5} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
                  What unlocks this
                </p>
                <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>{selected.unavailable}</p>
                {selected.preset.unlockHint ? (
                  <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{selected.preset.unlockHint}</p>
                ) : null}
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col gap-1.5" aria-label={`What ${selected.preset.name} gives you`}>
                {benefits.map((benefit) => (
                  <li key={benefit.text} className="flex min-w-0 items-start gap-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                    <Check size={15} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
                    <span className="min-w-0">{benefit.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: PANEL_BORDER }}>
              <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                {selectedLocked
                  ? "You can apply this layout once it's unlocked."
                  : selected.preset.official
                    ? "The official Luxia Home, with Discover. Replaces your current Home; you can undo."
                    : "Keeps your Home sections as they are. Replaces your current Home; you can undo."}
              </p>
              <Button
                type="button"
                variant="primary"
                size="compact"
                disabled={selectedLocked || isCurrent}
                onClick={() => onApply(selected.preset.id)}
                data-home-layout-apply=""
              >
                {isCurrent ? "Current layout" : selectedLocked ? "Not available yet" : "Apply layout"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
