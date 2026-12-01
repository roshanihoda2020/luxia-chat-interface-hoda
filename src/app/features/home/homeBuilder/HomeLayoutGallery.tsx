/**
 * Recommended layouts gallery (ENABLE_HOME_RECOMMENDED_LAYOUTS), opened from Customize Home › Layout.
 * Five starting layouts (the Luxia Default and four specialist layouts), each previewed exactly as it would be applied for this user
 * (resolved from their accessible data). Select a card to preview it larger, then Apply. Applying
 * replaces the current Home only: My Default is unchanged, Undo is offered and the layout from
 * before presets stays available in Layout › Return to previous layout.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, LayoutTemplate } from "lucide-react";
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
  LuxiaDashboardIcon,
  LuxiaProjectsIcon,
  LuxiaToolsGalleryIcon,
  LuxiaVirtualAssistantIcon,
} from "@/assets/icons";
import type { HomeLayoutPreset, HomeLayoutPresetId } from "./layoutPresets";
import { homeTileIsLayeredCollection, getHomeTileDefinition } from "./registry";
import type { HomeLayout, HomeTile } from "./types";

export interface HomeLayoutGalleryEntry {
  preset: HomeLayoutPreset;
  /** The preset resolved for this user. */
  layout: HomeLayout;
  /** Why it can't be applied for this user, or null. */
  unavailable: string | null;
}


function familyOf(tile: HomeTile): "chats" | "projects" | "dashboards" | "tools" | "vidgets" | "other" {
  if (tile.type === "chat" || tile.type === "chats-collection") return "chats";
  if (tile.type === "project" || tile.type === "projects-collection") return "projects";
  if (tile.type === "dashboard" || tile.type === "dashboards-collection") return "dashboards";
  if (tile.type === "tool" || tile.type === "tools-collection") return "tools";
  if (tile.type === "vidget" || tile.type === "vidgets-collection") return "vidgets";
  return "other";
}

function FamilyIcon({ tile, size }: { tile: HomeTile; size: number }) {
  switch (familyOf(tile)) {
    case "chats": return <LuxiaChatIcon size={size} color="currentColor" />;
    case "projects": return <LuxiaProjectsIcon size={size} color="currentColor" />;
    case "dashboards": return <LuxiaDashboardIcon size={size} color="currentColor" />;
    case "vidgets": return <LuxiaVirtualAssistantIcon size={size} color="currentColor" />;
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

const SURFACE_STYLE: Record<string, { background: string; border: string; ink: string; bar: string }> = {
  default: { background: "#FFFFFF", border: "rgba(48,33,78,0.12)", ink: "var(--luxia-purple-60)", bar: "rgba(48,33,78,0.14)" },
  soft: { background: "#F1EBFD", border: "rgba(118,82,196,0.22)", ink: "var(--luxia-purple-60)", bar: "rgba(118,82,196,0.22)" },
  featured: { background: "#241640", border: "#241640", ink: "#C6B1F5", bar: "rgba(198,177,245,0.32)" },
};

/**
 * Schematic of a Home layout: the Ask Luxia hero, Discover when shown, then every tile at its grid
 * position, in its appearance; collections carry their layered back card. Decorative for screen
 * readers (the card text and the tile list describe it).
 */
export function HomeLayoutPreview({ layout, detail = false }: { layout: HomeLayout; detail?: boolean }) {
  const rows = layout.tiles.reduce((max, tile) => Math.max(max, tile.y + tile.h), 0);
  const unit = detail ? 20 : 6.5;
  const gap = detail ? 6 : 2.5;
  const discover = layout.sections?.discover !== "hidden";
  const heroH = detail ? 40 : 12;
  const discoverH = detail ? 26 : 8;
  const height = rows * unit;
  return (
    <div aria-hidden className="flex w-full flex-col" style={{ gap: detail ? 8 : 3 }} data-home-layout-preview="">
      <div className="flex w-full" style={{ gap: detail ? 8 : 3, height: heroH }}>
        <div className="flex flex-[2.2] items-center rounded-[6px] px-2" style={{ background: "linear-gradient(120deg, #EEE7FD, #F8F5FF)", border: "1px solid rgba(118,82,196,0.18)" }}>
          {detail ? <span className="truncate text-[11px] font-semibold" style={{ color: "var(--luxia-purple-70)" }}>Ask Luxia</span> : null}
        </div>
        <div className="flex-1 rounded-[6px]" style={{ background: "#FFFFFF", border: "1px solid rgba(48,33,78,0.1)" }} />
      </div>
      {discover ? (
        <div className="flex w-full items-center rounded-[6px] px-2" style={{ height: discoverH, background: "linear-gradient(90deg, #2B1B4B, #4B2F86)" }}>
          {detail ? <span className="truncate text-[10px] font-semibold text-white/85">Discover what Luxia can do</span> : null}
        </div>
      ) : null}
      <div className="relative w-full" style={{ height }}>
        {layout.tiles.map((tile) => {
          const surface = SURFACE_STYLE[String(tile.config.surface ?? "default")] ?? SURFACE_STYLE.default;
          const layered = homeTileIsLayeredCollection(tile);
          const style = {
            left: `calc(${(tile.x / 12) * 100}% + ${gap / 2}px)`,
            width: `calc(${(tile.w / 12) * 100}% - ${gap}px)`,
            top: tile.y * unit + gap / 2,
            height: tile.h * unit - gap,
          };
          const big = tile.w >= 6 && tile.h >= 4;
          return (
            <div key={tile.id} className="absolute" style={style}>
              {layered ? (
                <div
                  className="absolute inset-0 rounded-[6px]"
                  style={{ background: "color-mix(in srgb, var(--luxia-purple-30) 75%, var(--luxia-purple-60))", transform: `translate(${detail ? 3 : 1.5}px, ${detail ? -3 : -1.5}px) rotate(${detail ? 1.6 : 2}deg)` }}
                />
              ) : null}
              <div
                className="relative flex h-full w-full flex-col overflow-hidden rounded-[6px]"
                style={{ background: surface.background, border: `1px solid ${surface.border}`, padding: detail ? 8 : 3, gap: detail ? 5 : 2 }}
              >
                <span className="flex min-w-0 items-center" style={{ gap: detail ? 5 : 2, color: surface.ink }}>
                  <FamilyIcon tile={tile} size={detail ? 13 : 7} />
                  {detail && tile.w >= 3 ? (
                    <span className="min-w-0 truncate text-[10px] font-semibold" style={{ color: tile.config.surface === "featured" ? "#FFFFFF" : "var(--luxia-purple-70)" }}>
                      {homePresetTileName(tile)}
                    </span>
                  ) : (
                    <span className="h-[3px] flex-1 rounded-full" style={{ background: surface.bar }} />
                  )}
                </span>
                {tile.h >= 4 ? (
                  <>
                    <span className="block rounded-full" style={{ height: detail ? 4 : 2, width: big ? "55%" : "70%", background: surface.bar }} />
                    <span className="block rounded-full" style={{ height: detail ? 4 : 2, width: big ? "38%" : "50%", background: surface.bar }} />
                    <span className="mt-auto block rounded-[4px]" style={{ height: detail ? 12 : 4, width: big ? "40%" : "100%", background: tile.config.surface === "featured" ? "linear-gradient(90deg,#4B2F86,#8E63EB)" : "linear-gradient(90deg,#30214E,#7652C4)" }} />
                  </>
                ) : null}
              </div>
            </div>
          );
        })}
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
  const [selectedId, setSelectedId] = useState<HomeLayoutPresetId>(currentPresetId ?? entries[0]?.preset.id ?? "essential");
  const returnFocusRef = useRef<HTMLElement | null>(null);
  // Each time the gallery opens, start from the current layout's preset.
  useEffect(() => {
    if (open) setSelectedId(currentPresetId ?? customizedFromPresetId ?? entries[0]?.preset.id ?? "essential");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const selected = entries.find((entry) => entry.preset.id === selectedId) ?? entries[0];
  if (!selected) return null;
  const isCurrent = selected.preset.id === currentPresetId;

  const status = (id: HomeLayoutPresetId, unavailable: string | null): ReactNode => {
    if (unavailable) return <span className="luxia-home-gallery-badge" data-tone="muted">Not available</span>;
    if (id === currentPresetId) return <span className="luxia-home-gallery-badge" data-tone="current"><Check size={11} strokeWidth={3} aria-hidden />Current</span>;
    if (id === customizedFromPresetId) return <span className="luxia-home-gallery-badge" data-tone="muted">Customized</span>;
    return null;
  };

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
            {entries.map((entry) => {
              const active = entry.preset.id === selected.preset.id;
              return (
                <button
                  key={entry.preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`${entry.preset.name}. ${entry.preset.summary}${entry.unavailable ? ` Not available: ${entry.unavailable}` : ""}`}
                  onClick={() => setSelectedId(entry.preset.id)}
                  onDoubleClick={() => { if (!entry.unavailable) onApply(entry.preset.id); }}
                  className="luxia-home-gallery-card flex min-w-0 flex-col gap-1.5 rounded-[14px] border p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] focus-visible:ring-offset-2"
                  data-active={active ? "" : undefined}
                  data-unavailable={entry.unavailable ? "" : undefined}
                  data-home-layout-preset={entry.preset.id}
                >
                  <span className="block h-[112px] overflow-hidden rounded-[10px] px-2 py-1.5" style={{ background: "#F6F4FB" }}>
                    <HomeLayoutPreview layout={entry.layout} />
                  </span>
                  <span className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{entry.preset.name}</span>
                    {status(entry.preset.id, entry.unavailable) ?? (entry.preset.official ? <span className="luxia-home-gallery-badge" data-tone="muted">Official</span> : null)}
                  </span>
                  <span className="line-clamp-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{entry.unavailable ?? entry.preset.summary}</span>
                </button>
              );
            })}
          </div>
          <div className="flex min-w-0 flex-col gap-3 rounded-[16px] border p-4" style={{ borderColor: "rgba(48,33,78,0.1)", background: "#FBFAFE" }} data-home-layout-detail={selected.preset.id}>
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="uppercase" style={{ fontSize: 11, letterSpacing: "0.06em", fontWeight: 600, color: "var(--luxia-text-secondary)" }}>Preview</p>
                <h3 className="mt-0.5 luxia-type-title-component" style={{ color: "var(--luxia-purple-70)" }}>{selected.preset.name}</h3>
              </div>
              {status(selected.preset.id, selected.unavailable)}
            </div>
            <div className="rounded-[12px] border bg-white p-3" style={{ borderColor: "rgba(48,33,78,0.08)" }}>
              <HomeLayoutPreview layout={selected.layout} detail />
            </div>
            <ul className="flex min-w-0 flex-col gap-1.5" aria-label={`What ${selected.preset.name} helps you do`}>
              {selected.preset.benefits.map((benefit) => (
                <li key={benefit} className="flex min-w-0 items-start gap-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                  <Check size={15} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
                  <span className="min-w-0">{benefit}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "rgba(48,33,78,0.08)" }}>
              <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                {selected.unavailable
                  ? selected.unavailable
                  : selected.preset.official
                    ? "The official Luxia Home, with Discover. Replaces your current Home; you can undo."
                    : "Keeps your Home sections as they are. Replaces your current Home; you can undo."}
              </p>
              <Button
                type="button"
                variant="primary"
                size="compact"
                disabled={Boolean(selected.unavailable) || isCurrent}
                onClick={() => onApply(selected.preset.id)}
                data-home-layout-apply=""
              >
                {isCurrent ? "Current layout" : "Apply layout"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
