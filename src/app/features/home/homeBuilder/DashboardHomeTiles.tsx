import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Clock3, Layers3 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaArrowRightIcon, LuxiaDashboardIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { ENABLE_REFINED_HOME_DASHBOARD_TILES } from "../homeAskLuxiaFlags";
import { outputTypeLabel } from "@/app/features/project-overview/DashboardOutputPreviews";
import type { ProjectDashboardOutputType } from "@/app/features/project-overview/types";
import {
  CollectionHomeTile,
  useFittingCount,
  type HomeCollectionDensity,
  type HomeCollectionEmptyState,
} from "./CollectionHomeTile";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileSurface,
  HomeTileTitleAction,
} from "./HomeTileSurface";
import {
  isNarrowCollection,
  CardArrow,
  GlyphChip,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_PANEL_BUTTON,
  HOME_TILE_ROW,
  HOME_TILE_CTA_FOOTER,
  HomeTilePrimaryAction,
  Monogram,
  OpenCue,
  OutputThumb,
  TileStat,
  TileSummaryRow,
  plural,
  MoreRow,
  type HomeTileViewAll,
} from "./homeTileVisuals";

/**
 * Dashboard Home Tiles. A Project can have several named Dashboards, each an
 * ordered selection of the Project's saved outputs (All Outputs is separate
 * and never shown here). Outputs carry a name, type and where they came from,
 * but no values. Thumbnails are the Dashboard page's own symbolic pictures of
 * each output's type — they say "a chart", "a table", never what the data shows.
 * Dashboard names repeat across Projects, so the parent Project is always shown.
 */

export interface HomeDashboardOutput {
  id: string;
  name: string;
  type: ProjectDashboardOutputType;
  /** "2h ago". */
  updatedAt: string;
  source: "galaxy" | "constellation-chat";
}

export interface HomeDashboardTileItem {
  /** The Dashboard's stable id. */
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  /** In the Dashboard's own order. */
  outputs: readonly HomeDashboardOutput[];
  /** When the Dashboard last changed, e.g. "2h ago". */
  updatedAt: string;
  openLabel: string;
  onOpen: () => void;
  /** Opens the Dashboard's Project Overview (the user is a member: the Dashboard is accessible). */
  onOpenProject?: () => void;
}

/** "Project name 01 · 3 outputs" — the line that tells same-named Dashboards apart. */
function contextLine(item: HomeDashboardTileItem): string {
  return `${item.projectName} · ${item.outputs.length > 0 ? plural(item.outputs.length, "output") : "No outputs yet"}`;
}

/** Accessible name for a Dashboard link: openLabel already names the Project, so add only the output count. */
function openAria(item: HomeDashboardTileItem): string {
  return `${item.openLabel}, ${item.outputs.length > 0 ? plural(item.outputs.length, "output") : "no outputs yet"}`;
}

/** Stands in for a thumbnail when a Dashboard has no outputs yet. */
function EmptyThumb({ height, className = "" }: { height: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex items-center justify-center rounded-[8px] ${className}`}
      style={{ height, background: HT.panel, color: HT.muted }}
    >
      <LuxiaDashboardIcon size={Math.min(28, Math.round(height / 2.5))} color="currentColor" />
    </span>
  );
}

const dashboardIcon = (size: number) => <LuxiaDashboardIcon size={size} color="currentColor" />;
const CORNER = { icon: dashboardIcon };

/** The newest outputs, one per type, so a thumbnail strip shows what kinds of work the Dashboard holds. */
function distinctTypes(outputs: readonly HomeDashboardOutput[], max: number): HomeDashboardOutput[] {
  const seen = new Set<string>();
  const out: HomeDashboardOutput[] = [];
  for (const output of outputs) {
    if (seen.has(output.type)) continue;
    seen.add(output.type);
    out.push(output);
    if (out.length === max) break;
  }
  return out;
}

function ThumbStrip({ outputs, height, max }: { outputs: readonly HomeDashboardOutput[]; height: number; max: number }) {
  const shown = distinctTypes(outputs, max);
  if (shown.length === 0) return <EmptyThumb height={height} />;
  return (
    <span
      className="grid min-w-0 gap-1.5"
      style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}
      role="img"
      aria-label={`Output types: ${shown.map((output) => outputTypeLabel(output.type)).join(", ")}`}
    >
      {shown.map((output) => <OutputThumb key={output.id} type={output.type} height={height} />)}
    </span>
  );
}

function OutputMeta({ output }: { output: HomeDashboardOutput }) {
  return (
    <span className="block truncate luxia-type-caption" style={{ color: HT.muted }}>
      {`${outputTypeLabel(output.type)} · ${output.source === "galaxy" ? "from Galaxy" : "from a Chat"} · ${output.updatedAt}`}
    </span>
  );
}

// Dashboards collection

const OFFER: Record<HomeCollectionDensity, number> = { small: 3, medium: 6, large: 6, wide: 6 };

function DashboardRow({ item }: { item: HomeDashboardTileItem }) {
  return (
    <button type="button" onClick={item.onOpen} aria-label={openAria(item)} className={HOME_TILE_ROW}>
      <Monogram name={item.projectName} size={28} />
      <span className="min-w-0 flex-1">
        <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={item.title}>{item.title}</span>
        <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextLine(item)}>
          {contextLine(item)}
        </span>
      </span>
    </button>
  );
}

/** The most recently updated Dashboard, as the collection's lead: its first output, name and Project. */
function LeadDashboard({ item, thumbHeight, layout }: { item: HomeDashboardTileItem; thumbHeight: number; layout: "row" | "stack" }) {
  const output = item.outputs[0];
  const thumbClass = layout === "row" ? "w-[38%] shrink-0" : "w-full";
  return (
    <button
      type="button"
      onClick={item.onOpen}
      aria-label={openAria(item)}
      className={`group/dash ${HOME_TILE_PANEL_BUTTON} h-full ${layout === "row" ? "items-center gap-3 p-2.5" : "flex-col gap-2.5 p-3"}`}
      data-home-dashboard-lead=""
    >
      {output
        ? <OutputThumb type={output.type} height={thumbHeight} className={thumbClass} />
        : <EmptyThumb height={thumbHeight} className={thumbClass} />}
      <span className="block min-w-0 flex-1">
        <span className="block truncate luxia-type-overline-data" style={{ color: HT.muted }}>{`Updated ${item.updatedAt}`}</span>
        <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={item.title}>{item.title}</span>
        <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={item.projectName}>{item.projectName}</span>
        <span className="mt-1 inline-flex max-w-full items-center gap-1 luxia-type-label-small" style={{ color: HT.link }}>
          <span className="truncate">{item.outputs.length > 0 ? plural(item.outputs.length, "output") : "No outputs yet"}</span>
          <LuxiaArrowRightIcon size={12} color="currentColor" aria-hidden className="shrink-0 transition-transform duration-150 group-hover/dash:translate-x-0.5" />
        </span>
      </span>
    </button>
  );
}

/** Full width: a Dashboard as a preview card — its kinds of output, name and Project. */
function DashboardCard({ item }: { item: HomeDashboardTileItem }) {
  return (
    <button type="button" onClick={item.onOpen} aria-label={openAria(item)} className={`group/dash ${HOME_TILE_PANEL_BUTTON} h-full flex-col gap-2.5 p-3`}>
      <ThumbStrip outputs={item.outputs} height={58} max={3} />
      <span className="block min-w-0">
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={item.title}>{item.title}</span>
          <LuxiaArrowRightIcon size={12} color={HT.link} aria-hidden className="shrink-0 transition-transform duration-150 group-hover/dash:translate-x-0.5" />
        </span>
        <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextLine(item)}>
          {contextLine(item)}
        </span>
      </span>
    </button>
  );
}

export interface DashboardsCollectionHomeTileProps {
  density: HomeCollectionDensity;
  /** Named Dashboards in Projects the user can access, most recently updated first. */
  items: readonly HomeDashboardTileItem[];
  label: string;
  empty: HomeCollectionEmptyState;
  /** Where the Dashboards not shown live; offered only when some are trimmed. */
  viewAll?: HomeTileViewAll;
  /** Two-thirds (8 × 4) layout of the Large composition (density is "large"). */
  twoThirds?: boolean;
  /** How many Dashboards the user can access in all (refined design: shown in the header). */
  total?: number;
}

/**
 * Small — the count, then the latest Dashboards by name with their Project's monogram.
 *   An entry point only: no output thumbnails (they are type symbols, not real charts).
 * Medium — that Dashboard as a lead, then the other Dashboards with their Projects.
 * Large — the lead large on the left, other Dashboards on the right.
 * Full width — one preview card per Dashboard: the kinds of output it holds.
 */
/** The previous design (flag off); exported for side-by-side review only. */
export function LegacyDashboardsCollectionHomeTile({ density, items, label, empty, viewAll, twoThirds = false }: DashboardsCollectionHomeTileProps) {
  const wide = density === "wide";
  // Small and Full width list every Dashboard; Medium and Large lead with the first one.
  const rest = wide || density === "small" ? items : items.slice(1);
  const candidate = Math.min(rest.length, OFFER[density]);
  const { areaRef, listRef, count } = useFittingCount(candidate, `dashboards|${density}|${items.map((item) => item.id).join(",")}`);

  if (items.length === 0) {
    return <CollectionHomeTile density={density} label={label} icon={dashboardIcon} items={[]} summary="" empty={empty} />;
  }

  const lead = items[0];
  const projectCount = new Set(items.map((item) => item.projectId)).size;
  const summary = `${plural(items.length, "Dashboard")} · ${plural(projectCount, "Project")}`;
  const shown = rest.slice(0, count);
  const hidden = rest.length - shown.length;

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} corner={CORNER}>
        <div className={`flex min-w-0 items-center justify-between gap-2 ${HOME_TILE_CORNER_CLEARANCE.small}`} title={`${summary} · recently updated first`}>
          <TileStat value={items.length} label={items.length === 1 ? "Dashboard" : "Dashboards"} size="sm" />
          {viewAll ? <OpenCue label={viewAll.label} ariaLabel={viewAll.ariaLabel} onClick={viewAll.onClick} /> : null}
        </div>
        <div ref={areaRef} className="mt-1 min-h-0 flex-1 overflow-hidden" data-home-dashboards-layout="small">
          <ul ref={listRef} className="-mx-1.5 min-w-0" aria-label={label}>
            {shown.map((item) => (
              <li key={item.id} className="min-w-0">
                <button type="button" onClick={item.onOpen} aria-label={openAria(item)} className={`${HOME_TILE_ROW} py-1`}>
                  <Monogram name={item.projectName} size={24} />
                  {/* The Project monogram names the Project; its full name is in the title and accessible name. */}
                  <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={`${item.title} · ${item.projectName}`}>{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <MoreRow hidden={hidden} className="pt-1" />
      </HomeTileSurface>
    );
  }

  if (wide) {
    return (
      <HomeTileSurface density="large" label={label} corner={CORNER} className="@container">
        <TileSummaryRow summary={`${summary} · recently updated first`} clearance={HOME_TILE_CORNER_CLEARANCE.large} action={viewAll} />
        <div ref={areaRef} className="mt-3 min-h-0 flex-1 overflow-hidden" data-home-dashboards-layout="wide">
          <ul ref={listRef} className="grid min-w-0 grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-3" aria-label={label}>
            {shown.map((item) => <li key={item.id} className="min-w-0"><DashboardCard item={item} /></li>)}
          </ul>
        </div>
        <MoreRow hidden={hidden} className="pt-2" />
      </HomeTileSurface>
    );
  }

  const list = (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className="-mx-1.5 flex min-w-0 flex-col" aria-label={`More ${label.toLowerCase()}`}>
        {shown.map((item) => <li key={item.id} className="min-w-0"><DashboardRow item={item} /></li>)}
      </ul>
    </div>
  );
  const more = <MoreRow hidden={hidden} className="pt-1" />;

  if (density === "large") {
    // Two-thirds (8 × 4): the same lead + list, with a larger preview of the lead Dashboard and a
    // wider list beside it.
    return (
      <HomeTileSurface density="large" label={label} corner={CORNER} className="@container">
        <TileSummaryRow summary={`${summary} · recently updated first`} clearance={HOME_TILE_CORNER_CLEARANCE.large} action={viewAll} />
        <div
          className={`mt-3 grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 ${twoThirds ? "@md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] @md:gap-6" : "@sm:grid-cols-2"}`}
          data-home-dashboards-layout={twoThirds ? "two-thirds" : "large"}
        >
          <div className="min-h-0 min-w-0"><LeadDashboard item={lead} thumbHeight={twoThirds ? 156 : 140} layout="stack" /></div>
          <div className="flex min-h-0 min-w-0 flex-col">{list}{more}</div>
        </div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label={label} corner={CORNER}>
      <TileSummaryRow summary={summary} clearance={HOME_TILE_CORNER_CLEARANCE.medium} action={viewAll} />
      <div className="mt-3 flex min-h-0 min-w-0 flex-1 flex-col gap-2" data-home-dashboards-layout="medium">
        <div className="shrink-0"><LeadDashboard item={lead} thumbHeight={76} layout="row" /></div>
        {list}
        {more}
      </div>
    </HomeTileSurface>
  );
}

// Specific Dashboard

export interface DashboardHomeTileProps {
  density: "small" | "medium" | "large";
  /** Two-thirds (8 × 4) composition (density is "large"); refined design only. */
  twoThirds?: boolean;
  item: HomeDashboardTileItem;
  openProject: { ariaLabel: string; onClick: () => void };
}

/**
 * One named Dashboard.
 * Small — the kinds of output it holds (thumbnail strip), then its name and Project.
 * Medium — its outputs in Dashboard order, each with thumbnail, name and type; actions.
 * Large — the Dashboard's facts (outputs, where they came from) beside a 2 × 2
 *   grid of its first outputs.
 */
/** The previous design (flag off); exported for side-by-side review only. */
export function LegacyDashboardHomeTile({ density, item, openProject }: DashboardHomeTileProps) {
  const label = `Dashboard ${item.title}`;
  const fit = useFittingCount(density === "medium" ? Math.min(item.outputs.length, 5) : 0, `dashboard|${item.id}|${density}`);

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} corner={CORNER}>
        <div className={HOME_TILE_CORNER_CLEARANCE.small}>
          {item.outputs.length > 0 ? <ThumbStrip outputs={item.outputs} height={44} max={3} /> : null}
        </div>
        <div className="mt-auto flex min-w-0 items-end gap-2">
          <div className="min-w-0 flex-1">
            <HomeTileTitleAction title={item.title} onOpen={item.onOpen} ariaLabel={item.openLabel} stretched size="dense" />
            <p className="truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextLine(item)}>
              {contextLine(item)}
            </p>
          </div>
          <CardArrow />
        </div>
      </HomeTileSurface>
    );
  }

  const actions = (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button type="button" variant="primary" size="compact" onClick={item.onOpen} aria-label={item.openLabel}>Open Dashboard</Button>
      <Button type="button" variant="secondary" size="compact" onClick={openProject.onClick} aria-label={openProject.ariaLabel}>Open Project</Button>
    </div>
  );
  const titleBlock = (
    <div className={`flex min-w-0 items-center gap-3 ${density === "medium" ? HOME_TILE_CORNER_CLEARANCE.medium : ""}`}>
      <Monogram name={item.projectName} size={40} />
      <div className="min-w-0">
        <HomeTileTitleAction title={item.title} onOpen={item.onOpen} ariaLabel={item.openLabel} lines={2} />
        <p className="truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextLine(item)}>{contextLine(item)}</p>
      </div>
    </div>
  );
  const empty = (
    <p className="rounded-[10px] px-3.5 py-3 luxia-type-body-dense" style={{ background: HT.panel, color: HT.secondary }}>
      No outputs on this Dashboard yet. Choose them from the Dashboard.
    </p>
  );

  if (density === "medium") {
    const latest = item.outputs.slice(0, fit.count);
    return (
      <HomeTileSurface density="medium" label={label} corner={CORNER}>
        <div className="flex min-h-0 flex-1 flex-col gap-3" data-home-dashboard-layout="medium">
          {titleBlock}
          {latest.length === 0 ? empty : (
            <div ref={fit.areaRef} className="min-h-0 min-w-0 flex-1 overflow-hidden">
            <ul ref={fit.listRef} className="flex min-w-0 flex-col gap-1.5" aria-label={`Outputs on ${item.title}`}>
              {latest.map((output) => (
                <li key={output.id} className="flex min-w-0 items-center gap-3 rounded-[10px] p-1.5" style={{ background: HT.panel }}>
                  <OutputThumb type={output.type} height={42} className="w-[72px] shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.text }} title={output.name}>{output.name}</span>
                    <OutputMeta output={output} />
                  </span>
                </li>
              ))}
            </ul>
            </div>
          )}
          {actions}
        </div>
      </HomeTileSurface>
    );
  }

  const fromGalaxy = item.outputs.filter((output) => output.source === "galaxy").length;
  const facts = [
    { label: "Outputs", value: String(item.outputs.length) },
    { label: "From Galaxy", value: String(fromGalaxy) },
    { label: "From Chats", value: String(item.outputs.length - fromGalaxy) },
    { label: "Updated", value: item.updatedAt },
  ];
  const grid = item.outputs.slice(0, 4);
  return (
    <HomeTileSurface density="large" label={label} corner={CORNER} className="@container">
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" data-home-dashboard-layout="large">
        <div className="flex min-h-0 min-w-0 flex-col gap-3">
          {titleBlock}
          <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-2.5 rounded-[10px] px-3.5 py-3" style={{ background: HT.panel }}>
            {facts.map((fact) => (
              <div key={fact.label} className="flex min-w-0 flex-col-reverse">
                <dt className="truncate luxia-type-caption" style={{ color: HT.muted }}>{fact.label}</dt>
                <dd className="truncate luxia-type-body-dense-strong tabular-nums" style={{ color: HT.text, fontSize: 15 }}>{fact.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <Button type="button" variant="primary" size="compact" onClick={item.onOpen} aria-label={item.openLabel}>Open Dashboard</Button>
            <OpenCue label="Open Project" ariaLabel={openProject.ariaLabel} onClick={openProject.onClick} />
          </div>
        </div>
        {grid.length === 0 ? empty : (
          <ul className="grid min-h-0 min-w-0 grid-cols-2 content-end gap-x-2 gap-y-2.5 overflow-hidden @sm:pt-11" aria-label={`Outputs on ${item.title}`}>
            {grid.map((output) => (
              <li key={output.id} className="min-w-0">
                <OutputThumb type={output.type} height={74} />
                <p className="mt-1 truncate luxia-type-body-dense-strong" style={{ color: HT.text, fontSize: 12, lineHeight: "16px" }} title={output.name}>{output.name}</p>
                <p className="truncate luxia-type-caption" style={{ color: HT.muted }}>{outputTypeLabel(output.type)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </HomeTileSurface>
  );
}

// =============================================================================================
// Refined Dashboard Home Tiles (ENABLE_REFINED_HOME_DASHBOARD_TILES)
// One family with the approved Chat and Project tiles: a dedicated Dashboard illustration, the
// saved Dashboard name as the strongest element, a quiet DASHBOARD label on stand-alone and
// featured cards, the Project as context (a separate Project Overview link on stand-alone and
// featured cards), the real number of saved outputs and their real types, Open dashboard as the
// primary action. Collections adapt to how many Dashboards there are (same rules as Projects).
// Decorative graphics never show values; output type pictures say "a chart", "a table" only.
// =============================================================================================

/**
 * The Dashboard illustration: one dashboard window holding the kinds of saved output a Dashboard
 * collects — a chart with a comparison line, a metric, an insight, a table and a report — on a
 * soft halo, in the same rounded, layered family as the Chat and Project illustrations. Shapes
 * only (no numbers). `empty` shows the panels without content. Decorative.
 */
export function DashboardBoardArt({ className = "", empty = false }: { className?: string; empty?: boolean }) {
  const line = "var(--luxia-neutral-200)";
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-home-dashboard-art="">
      <circle cx="72" cy="54" r="46" fill="var(--home-project-art-halo, var(--luxia-opacity-brand-secondary-12))" />
      {/* A second board behind: Dashboards hold more than one view. */}
      <rect x="34" y="8" width="96" height="70" rx="12" fill="var(--luxia-purple-30)" transform="rotate(6 82 43)" />
      {/* The dashboard window. */}
      <rect x="12" y="16" width="112" height="80" rx="13" fill="#FFFFFF" stroke="var(--luxia-purple-20)" strokeWidth="1.2" />
      <path d="M12 29 a13 13 0 0 1 13 -13 H111 a13 13 0 0 1 13 13 V32 H12 Z" fill="var(--luxia-purple-60)" />
      <circle cx="22" cy="24" r="2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="29" cy="24" r="2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="36" cy="24" r="2" fill="#FFFFFF" opacity="0.85" />
      <rect x="44" y="22" width="26" height="4" rx="2" fill="var(--luxia-purple-30)" />
      {/* Chart panel (with a comparison line). */}
      <rect x="19" y="38" width="58" height="30" rx="7" fill="var(--luxia-purple-10)" />
      {empty ? null : (
        <>
          <rect x="25" y="53" width="7" height="11" rx="2" fill="var(--luxia-purple-30)" />
          <rect x="35" y="47" width="7" height="17" rx="2" fill="var(--luxia-blue-30)" />
          <rect x="45" y="51" width="7" height="13" rx="2" fill="var(--luxia-purple-30)" />
          <rect x="55" y="44" width="7" height="20" rx="2" fill="var(--luxia-blue-30)" />
          <rect x="65" y="48" width="7" height="16" rx="2" fill="var(--luxia-purple-30)" />
          <polyline points="27,50 38,43 48,47 58,40 69,43" fill="none" stroke="var(--luxia-purple-60)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {/* Metric panel: a large value block and its trend (no number). */}
      <rect x="81" y="38" width="37" height="14" rx="6" fill="var(--luxia-purple-20)" />
      {empty ? null : (
        <>
          <rect x="86" y="42.5" width="13" height="5" rx="2.5" fill="var(--luxia-purple-60)" />
          <polyline points="102,48 106,45 109,46.5 114,41.5" fill="none" stroke="var(--luxia-purple-60)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {/* Insight panel. */}
      <rect x="81" y="55" width="37" height="13" rx="6" fill="var(--luxia-blue-10)" />
      {empty ? null : (
        <>
          <circle cx="87" cy="61.5" r="2.4" fill="var(--luxia-blue-40)" />
          <rect x="92" y="60" width="21" height="3" rx="1.5" fill="var(--luxia-blue-20)" />
        </>
      )}
      {/* Table panel. */}
      <rect x="19" y="72" width="44" height="17" rx="6" fill="var(--luxia-purple-10)" />
      {empty ? null : (
        <g stroke="var(--luxia-purple-30)" strokeWidth="1.3" strokeLinecap="round">
          <line x1="24" y1="77" x2="58" y2="77" />
          <line x1="24" y1="81" x2="58" y2="81" />
          <line x1="24" y1="85" x2="58" y2="85" />
          <line x1="36" y1="75" x2="36" y2="87" />
          <line x1="47" y1="75" x2="47" y2="87" />
        </g>
      )}
      {/* Report panel. */}
      <rect x="67" y="72" width="51" height="17" rx="6" fill="var(--luxia-neutral-50, #F8F7FB)" />
      <rect x="72" y="76" width={empty ? 18 : 24} height="3" rx="1.5" fill={empty ? line : "var(--luxia-purple-40)"} />
      <rect x="72" y="82" width="40" height="2.5" rx="1.25" fill={line} />
      {empty ? null : <rect x="72" y="86" width="30" height="2" rx="1" fill={line} />}
    </svg>
  );
}

/** Card / row whose stretched Dashboard link opens the Dashboard; focus shows on the whole card. */
const DASH_STRETCH_CONTAINER = "relative has-[[data-dashboard-link]:focus-visible]:ring-2 has-[[data-dashboard-link]:focus-visible]:ring-[var(--luxia-border-focus)]";
const DASH_STRETCH_LINK = "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";
const DASH_PANEL_CARD = "group/dash relative flex h-full w-full min-w-0 rounded-[14px] bg-[var(--home-tile-panel)] transition-colors hover:bg-[var(--home-tile-panel-hover)]";

const DASH_TITLE_SIZE = {
  hero: { fontSize: 28, lineHeight: "34px" },
  lg: { fontSize: 20, lineHeight: "26px" },
  md: { fontSize: 17, lineHeight: "22px" },
  sm: { fontSize: 14, lineHeight: "19px" },
  xs: { fontSize: 13, lineHeight: "18px" },
} as const;
type DashTitleSize = keyof typeof DASH_TITLE_SIZE;
const META = { fontSize: 12, lineHeight: "16px" } as const;

/** Full text as a tooltip only when it is actually cut off. */
function tooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

/** Subtle entity label above a stand-alone or featured Dashboard name. */
function DashOverline() {
  return (
    <span className="block uppercase" style={{ fontSize: 11, lineHeight: "14px", letterSpacing: "0.08em", fontWeight: 600, color: HT.secondary }}>Dashboard</span>
  );
}

/** The saved Dashboard name as the card's one Dashboard link, stretched over the card / row. */
function DashTitleLink({ item, size, lines = 1, className = "" }: { item: HomeDashboardTileItem; size: DashTitleSize; lines?: 1 | 2; className?: string }) {
  return (
    <button
      type="button"
      onClick={item.onOpen}
      aria-label={openAria(item)}
      className={`block max-w-full min-w-0 text-left font-bold ${DASH_STRETCH_LINK} ${className}`}
      style={{ ...DASH_TITLE_SIZE[size], color: HT.text, letterSpacing: size === "hero" ? "-0.02em" : "-0.005em", overflowWrap: "anywhere" }}
      data-dashboard-link=""
    >
      <span className={lines === 2 ? "line-clamp-2" : "block truncate"} onPointerEnter={tooltipIfCut(item.title)}>{item.title}</span>
    </button>
  );
}

/** The Dashboard identity chip on rows and compact cards (Luxia Dashboard icon, quiet). */
function DashMark({ size, strong = false }: { size: number; strong?: boolean }) {
  return (
    <GlyphChip size={size} tone={strong ? "strong" : "default"}>
      <LuxiaDashboardIcon size={Math.round(size * 0.5)} color="currentColor" />
    </GlyphChip>
  );
}

/** Clock + "Updated …". Not interactive. */
function DashUpdated({ item, form = "long" }: { item: HomeDashboardTileItem; form?: "long" | "short" }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...META, color: HT.secondary }}>
      <Clock3 size={12} strokeWidth={2} aria-hidden className="shrink-0" style={{ color: HT.muted }} />
      <span className="truncate">{form === "long" ? `Updated ${item.updatedAt}` : item.updatedAt}</span>
    </span>
  );
}

/** Saved output count with its icon. Not interactive. */
function DashOutputCount({ item, size = "sm" }: { item: HomeDashboardTileItem; size?: "sm" | "md" }) {
  const n = item.outputs.length;
  const text = size === "md" ? { fontSize: 14, lineHeight: "20px" } : META;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...text, color: HT.secondary }} data-home-dashboard-outputs={n}>
      <Layers3 size={size === "md" ? 14 : 12} strokeWidth={2} aria-hidden className="shrink-0" style={{ color: HT.muted }} />
      <span className="truncate">{n > 0 ? <><span className="font-semibold" style={{ color: HT.text }}>{n}</span>{` saved ${n === 1 ? "output" : "outputs"}`}</> : "No saved outputs yet"}</span>
    </span>
  );
}

/**
 * The Dashboard's Project: a separate, labelled link to Project Overview (stand-alone and featured
 * cards), or plain context when there is no Project action. Layered above the Dashboard link.
 */
function DashProject({ item, link = true }: { item: HomeDashboardTileItem; link?: boolean }) {
  const inner = (
    <>
      <LuxiaProjectsIcon size={13} color="currentColor" aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate" onPointerEnter={tooltipIfCut(item.projectName)}>{item.projectName}</span>
    </>
  );
  if (link && item.onOpenProject) {
    return (
      <button
        type="button"
        onClick={item.onOpenProject}
        aria-label={`Open Project ${item.projectName}`}
        className={`relative z-[1] -mx-1 inline-flex max-w-[calc(100%+0.5rem)] min-w-0 items-center gap-1.5 rounded-[8px] px-1 py-0.5 font-semibold transition-colors hover:bg-[var(--home-tile-row-hover)] hover:underline ${HOME_TILE_FOCUS_RING}`}
        style={{ ...META, color: HT.link }}
        data-home-dashboard-project=""
      >
        {inner}
        <ChevronRight size={12} strokeWidth={2.2} aria-hidden className="shrink-0" />
      </button>
    );
  }
  return <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...META, color: HT.secondary }}>{inner}</span>;
}

/** Chevron: "opens the Dashboard" (decorative and click-through). */
function DashChevron({ size = 14 }: { size?: number }) {
  return (
    <span aria-hidden className="pointer-events-none inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2.2} className="transition-transform duration-150 group-hover/dash:translate-x-0.5" />
    </span>
  );
}

/**
 * Open dashboard: the primary action. `asButton` false: the card's stretched name is the
 * Dashboard control and this is its visible label (one Dashboard destination per card).
 */
function OpenDashboardAction({ item, asButton = false }: { item: HomeDashboardTileItem; size?: "md" | "sm"; asButton?: boolean }) {
  // The shared Home primary action (same button, size and states on every tile family).
  return (
    <HomeTilePrimaryAction
      label="Open dashboard"
      onClick={asButton ? item.onOpen : undefined}
      ariaLabel={item.openLabel}
      proxy={!asButton}
      data="data-home-dashboard-open"
    />
  );
}

/**
 * A saved output type as a small glyph in the Dashboard illustration's language (chart bars and a
 * line, a table grid, report lines, a metric block, analysis points, an insight, two compared
 * columns, a mixed board). Readable at 22–32 px, unlike the 96 px output previews. Decorative:
 * the type is always written beside it.
 */
function OutputTypeGlyph({ type, size = 28 }: { type: ProjectDashboardOutputType; size?: number }) {
  const p60 = "var(--luxia-purple-60)";
  const p30 = "var(--luxia-purple-30)";
  const b30 = "var(--luxia-blue-30)";
  const b40 = "var(--luxia-blue-40)";
  const n2 = "var(--luxia-neutral-200)";
  const shapes: Record<ProjectDashboardOutputType, ReactNode> = {
    chart: (
      <>
        <rect x="6" y="15" width="3" height="5" rx="1" fill={p30} />
        <rect x="10.5" y="11" width="3" height="9" rx="1" fill={b30} />
        <rect x="15" y="13" width="3" height="7" rx="1" fill={p30} />
        <polyline points="6.5,12 11,8 15.5,10 19,6" fill="none" stroke={p60} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    table: (
      <g stroke={p30} strokeWidth="1.4" strokeLinecap="round">
        <rect x="5" y="6" width="14" height="3.4" rx="1" fill={b30} stroke="none" />
        <line x1="5.5" y1="12.5" x2="18.5" y2="12.5" />
        <line x1="5.5" y1="16.5" x2="18.5" y2="16.5" />
        <line x1="10" y1="10" x2="10" y2="19" />
        <line x1="14.5" y1="10" x2="14.5" y2="19" />
      </g>
    ),
    report: (
      <>
        <rect x="6" y="6" width="9" height="2.6" rx="1.3" fill={p60} />
        <rect x="6" y="10.5" width="12" height="2" rx="1" fill={n2} />
        <rect x="6" y="14" width="12" height="2" rx="1" fill={n2} />
        <rect x="6" y="17.5" width="8" height="2" rx="1" fill={n2} />
      </>
    ),
    metric: (
      <>
        <rect x="5.5" y="8" width="8" height="5" rx="2" fill={p60} />
        <rect x="5.5" y="15.5" width="6" height="2" rx="1" fill={n2} />
        <polyline points="14,16 16,13 17.5,14 19,10" fill="none" stroke={p60} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    analysis: (
      <>
        <line x1="6" y1="18.5" x2="19" y2="18.5" stroke={n2} strokeWidth="1.4" strokeLinecap="round" />
        <line x1="6" y1="6" x2="6" y2="18.5" stroke={n2} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="9.5" cy="14.5" r="1.6" fill={b40} />
        <circle cx="13" cy="11.5" r="1.6" fill={p60} />
        <circle cx="16.5" cy="8.5" r="1.6" fill={b40} />
        <line x1="8.5" y1="16" x2="18" y2="7" stroke={p30} strokeWidth="1.1" strokeDasharray="1.6 1.6" />
      </>
    ),
    insight: (
      <>
        <circle cx="12" cy="10" r="4" fill="none" stroke={p60} strokeWidth="1.5" />
        <rect x="10" y="15" width="4" height="2" rx="1" fill={p60} />
        <rect x="10.5" y="18" width="3" height="1.6" rx="0.8" fill={p30} />
        <circle cx="12" cy="10" r="1.3" fill={b40} />
      </>
    ),
    comparison: (
      <>
        <rect x="5.5" y="6" width="6" height="13" rx="2" fill="var(--luxia-purple-20)" />
        <rect x="12.5" y="6" width="6" height="13" rx="2" fill="var(--luxia-blue-20)" />
        <rect x="7" y="12" width="3" height="5.5" rx="1" fill={p60} />
        <rect x="14" y="9" width="3" height="8.5" rx="1" fill={b40} />
      </>
    ),
    mixed: (
      <>
        <rect x="5.5" y="5.5" width="6" height="6" rx="1.6" fill={p30} />
        <rect x="12.5" y="5.5" width="6" height="6" rx="1.6" fill={b30} />
        <rect x="5.5" y="12.5" width="6" height="6" rx="1.6" fill={b30} />
        <rect x="12.5" y="12.5" width="6" height="6" rx="1.6" fill={p60} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden focusable="false" className="block shrink-0" data-home-output-glyph={type}>
      <rect x="0.5" y="0.5" width="23" height="23" rx="6.5" fill="var(--home-output-glyph-bg, var(--luxia-purple-10))" stroke="var(--luxia-purple-20)" strokeWidth="0.8" />
      {shapes[type]}
    </svg>
  );
}

/** Real output types on a Dashboard with how many of each, most common first (ties: Dashboard order). */
function outputTypeCounts(outputs: readonly HomeDashboardOutput[]) {
  const counts = new Map<ProjectDashboardOutputType, number>();
  for (const output of outputs) counts.set(output.type, (counts.get(output.type) ?? 0) + 1);
  return [...counts.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}

/**
 * What the Dashboard holds: its real output types, each as the Dashboard page's own symbolic
 * picture with the type and how many (never values). Information only. `max` types, then
 * "+N more types". Empty Dashboards say so plainly.
 */
function OutputTypeBreakdown({ item, max, columns = 1, glyph = 26 }: { item: HomeDashboardTileItem; max: number; columns?: 1 | 2 | 3; glyph?: number }) {
  const types = outputTypeCounts(item.outputs);
  if (types.length === 0) {
    return (
      <p className="rounded-[12px] px-3 py-2.5" style={{ ...META, fontSize: 13, lineHeight: "18px", background: HT.panel, color: HT.secondary }} data-home-dashboard-empty-outputs="">
        No saved outputs yet. Add them from the Dashboard.
      </p>
    );
  }
  const shown = types.slice(0, max);
  const more = types.length - shown.length;
  return (
    <div className="min-w-0" data-home-dashboard-types={types.length}>
      <ul className={`grid min-w-0 gap-y-2 ${columns === 3 ? "grid-cols-3 gap-x-6" : columns === 2 ? "grid-cols-2 gap-x-5" : "grid-cols-1"}`} aria-label={`Saved outputs on ${item.title} by type`}>
        {shown.map(({ type, count }) => (
          <li key={type} className="flex min-w-0 items-center gap-2.5">
            <OutputTypeGlyph type={type} size={glyph} />
            <span className="min-w-0 flex-1 truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.text, fontWeight: 600 }}>{outputTypeLabel(type)}</span>
            <span className="shrink-0 tabular-nums" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}>{count}</span>
          </li>
        ))}
      </ul>
      {more > 0 ? <p className="mt-1" style={{ ...META, color: HT.muted }}>{`+${more} more ${more === 1 ? "type" : "types"}`}</p> : null}
    </div>
  );
}

/** Up to `max` distinct real output type pictures in a row (compact cards); nothing when empty. */
function OutputTypeStrip({ item, max, size = 26 }: { item: HomeDashboardTileItem; max: number; size?: number }) {
  const all = outputTypeCounts(item.outputs);
  const types = all.slice(0, max);
  if (types.length === 0) return null;
  const more = all.length - types.length;
  return (
    <span className="flex min-w-0 items-center gap-1.5" role="img" aria-label={`Output types: ${all.map((t) => outputTypeLabel(t.type)).join(", ")}`} data-home-dashboard-strip="">
      {types.map(({ type }) => <OutputTypeGlyph key={type} type={type} size={size} />)}
      {more > 0 ? <span className="pl-0.5" style={{ ...META, color: HT.muted }}>{`+${more}`}</span> : null}
    </span>
  );
}

/** Featured surface: the Project tile family's softer shadow and lighter illustration halo. */
const DASH_TILE_CLASS = [
  "data-[home-tile-surface=featured]:[--home-tile-shadow:0_2px_10px_rgba(16,5,32,0.16)]!",
  "data-[home-tile-surface=featured]:[--home-tile-hover-shadow:0_4px_16px_rgba(16,5,32,0.22),0_0_0_1px_rgba(198,177,245,0.24)]!",
  "data-[home-tile-surface=featured]:[--home-project-art-halo:rgba(198,177,245,0.14)]",
].join(" ");

// ---------------------------------------------------------------------------------------------
// Individual Dashboard
// ---------------------------------------------------------------------------------------------

function RefinedDashboardHomeTile({ density, item, twoThirds = false }: DashboardHomeTileProps) {
  const label = `Dashboard ${item.title}`;
  const n = item.outputs.length;

  if (density === "small") {
    // A shortcut: DASHBOARD, the name (two lines when needed), Project · outputs, a compact
    // illustration, then "Open dashboard ›". The whole card opens the Dashboard.
    return (
      <HomeTileSurface density="small" label={label} className={DASH_TILE_CLASS}>
        <div className={`group/dash ${DASH_STRETCH_CONTAINER} -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1`} data-home-dashboard-layout="small" data-home-dashboard-variant="refined">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1">
              <DashOverline />
              <div className="mt-0.5"><DashTitleLink item={item} size="md" lines={2} /></div>
              {/* The Project name gives way first; the output count always stays readable. */}
              <p className="mt-0.5 flex min-w-0 items-baseline" style={{ ...META, color: HT.secondary }}>
                <span className="min-w-0 truncate" onPointerEnter={tooltipIfCut(item.projectName)}>{item.projectName}</span>
                <span className="shrink-0 whitespace-pre">{` · ${n > 0 ? plural(n, "output") : "No outputs"}`}</span>
              </p>
            </div>
            <DashboardBoardArt empty={n === 0} className="-mr-1 -mt-0.5 w-[58px]" />
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="font-semibold" style={{ fontSize: 13, lineHeight: "18px", color: HT.link }}>Open dashboard</span>
            <DashChevron size={16} />
          </div>
        </div>
      </HomeTileSurface>
    );
  }

  const meta = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <DashUpdated item={item} />
      <DashOutputCount item={item} />
    </span>
  );

  if (density === "medium") {
    // Header (DASHBOARD, large name, illustration), the Project link, update and outputs, the
    // kinds of output it holds, then Open dashboard.
    return (
      <HomeTileSurface density="medium" label={label} className={`@container group/dash ${DASH_STRETCH_CONTAINER} ${DASH_TILE_CLASS}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3" data-home-dashboard-layout="medium" data-home-dashboard-variant="refined">
          <div className="min-w-0">
            <div className="flex min-w-0 items-start gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <DashOverline />
                <DashTitleLink item={item} size="hero" lines={2} className="@max-[19rem]:text-[22px]! @max-[19rem]:leading-[28px]!" />
              </div>
              <DashboardBoardArt empty={n === 0} className="-mr-1 mt-1 w-[78px] @min-[19rem]:w-[96px]" />
            </div>
            <div className="mt-1.5"><DashProject item={item} /></div>
            <div className="mt-1.5">{meta}</div>
          </div>
          <div className="border-t pt-2.5" style={{ borderColor: HT.divider }}>
            <OutputTypeBreakdown item={item} max={4} columns={2} glyph={24} />
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-dashboard-actions=""><OpenDashboardAction item={item} asButton /></div>
        </div>
      </HomeTileSurface>
    );
  }

  if (!twoThirds) {
    // Large: illustration beside the name, Project, update and outputs; then what the Dashboard
    // holds by type (two columns); then Open dashboard.
    return (
      <HomeTileSurface density="large" label={label} className={`@container group/dash ${DASH_STRETCH_CONTAINER} ${DASH_TILE_CLASS}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3" data-home-dashboard-layout="large" data-home-dashboard-variant="refined">
          <div className="flex min-w-0 items-start gap-4">
            <DashboardBoardArt empty={n === 0} className="-ml-1 w-[92px] @min-[30rem]:w-[118px]" />
            <div className="min-w-0 flex-1">
              <DashOverline />
              <div className="mt-0.5"><DashTitleLink item={item} size="hero" lines={2} /></div>
              <div className="mt-1"><DashProject item={item} /></div>
              <div className="mt-1">{meta}</div>
            </div>
          </div>
          <div className="border-t pt-2.5" style={{ borderColor: HT.divider }}>
            <OutputTypeBreakdown item={item} max={6} columns={2} glyph={26} />
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-dashboard-actions=""><OpenDashboardAction item={item} asButton /></div>
        </div>
      </HomeTileSurface>
    );
  }

  // Two-thirds: left — the Dashboard (illustration, name, Project, update, Open dashboard);
  // right — its saved outputs: the real count and the real kinds of output.
  return (
    <HomeTileSurface density="large" label={label} className={`@container group/dash ${DASH_STRETCH_CONTAINER} ${DASH_TILE_CLASS}`}>
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @min-[33rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[33rem]:gap-6" data-home-dashboard-layout="two-thirds" data-home-dashboard-variant="refined">
        <div className="flex min-w-0 flex-col justify-between gap-5">
          <div className="min-w-0">
            <DashboardBoardArt empty={n === 0} className="-ml-1 w-[112px]" />
            <div className="mt-2"><DashOverline /></div>
            <div className="mt-0.5"><DashTitleLink item={item} size="hero" lines={2} /></div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><DashProject item={item} /><DashUpdated item={item} /></div>
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-dashboard-actions=""><OpenDashboardAction item={item} asButton /></div>
        </div>
        <div className="flex min-w-0 flex-col justify-center rounded-[14px] px-4 py-3.5" style={{ background: HT.panel }}>
          <p className="flex min-w-0 items-baseline gap-2" data-home-dashboard-outputs={n}>
            <span className="font-bold tabular-nums" style={{ fontSize: 28, lineHeight: "34px", color: HT.text }}>{n}</span>
            <span style={{ fontSize: 14, lineHeight: "20px", color: HT.secondary }}>{n === 1 ? "saved output" : "saved outputs"}</span>
          </p>
          <div className="mt-2.5">
            {n > 0 ? <OutputTypeBreakdown item={item} max={4} glyph={26} /> : <p style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}>Add saved outputs from the Dashboard.</p>}
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

// ---------------------------------------------------------------------------------------------
// Dashboards collection
// ---------------------------------------------------------------------------------------------

type DashboardsDensity = "small" | "medium" | "large" | "two-thirds" | "wide";

/**
 * Same composition rules as the Projects collection:
 * single (Small, 1) · featured (Medium, 1) · spotlight (Large+, 1) · stack (Medium, 2–3) ·
 * row (2–3 tall cards side by side) · featured-stack (lead + 2–3 stacked) · featured-list
 * (lead + rows that fit) · grid (Full width, one or two balanced rows) · list (rows that fit).
 */
type DashboardsComposition = "single" | "featured" | "spotlight" | "stack" | "row" | "featured-stack" | "featured-list" | "grid" | "list";

function dashboardsComposition(density: DashboardsDensity, n: number): DashboardsComposition {
  switch (density) {
    case "small":
      return n === 1 ? "single" : "list";
    case "medium":
      return n === 1 ? "featured" : n <= 3 ? "stack" : "list";
    case "large":
      return n === 1 ? "spotlight" : n === 2 ? "row" : n <= 4 ? "featured-stack" : "featured-list";
    case "two-thirds":
      return n === 1 ? "spotlight" : n <= 3 ? "row" : n === 4 ? "featured-stack" : "featured-list";
    case "wide":
      return n === 1 ? "spotlight" : "grid";
  }
}

const REFINED_DASH_OFFER: Record<DashboardsDensity, number> = { small: 3, medium: 5, large: 5, "two-thirds": 5, wide: 8 };
const DASH_CARD_MIN_PX = 220;
const DASH_GAP_PX = 12;
function dashboardWideRows(n: number, width: number): number[] {
  const columns = Math.max(1, Math.min(4, Math.floor((width + DASH_GAP_PX) / (DASH_CARD_MIN_PX + DASH_GAP_PX)) || 4));
  if (n <= columns) return [n];
  const total = Math.min(n, columns * 2);
  const top = Math.min(columns, Math.ceil(total / 2));
  return [top, total - top];
}

const DASH_HIGHLIGHT_RING = { boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-24)" };

/**
 * One row anatomy: Dashboard chip, bold name, "Project · N outputs", aligned time, chevron. One
 * destination: the Dashboard. compact (Small): name and time only. narrow (beside the lead):
 * time under the name.
 */
function RefinedDashboardRow({ item, variant, highlight = false }: { item: HomeDashboardTileItem; variant: "compact" | "regular" | "narrow"; highlight?: boolean }) {
  const compact = variant === "compact";
  const narrow = variant === "narrow";
  const context = `${item.projectName} · ${item.outputs.length > 0 ? plural(item.outputs.length, "output") : "No outputs yet"}`;
  return (
    <div
      className={`group/dash ${DASH_STRETCH_CONTAINER} flex w-full min-w-0 items-center transition-colors ${
        compact ? "gap-2 rounded-[8px] px-1.5 py-px" : narrow ? "gap-2.5 rounded-[12px] px-2 py-1.5" : "gap-3 rounded-[12px] px-2.5 py-2"
      } ${highlight ? "bg-[var(--home-tile-panel)] hover:bg-[var(--home-tile-panel-hover)]" : "hover:bg-[var(--home-tile-row-hover)]"}`}
      data-home-dashboard-row=""
    >
      <DashMark size={compact ? 20 : narrow ? 30 : 34} strong={highlight} />
      <span className="min-w-0 flex-1">
        <DashTitleLink item={item} size={compact ? "xs" : "sm"} />
        {!compact ? (
          <span className="mt-0.5 block truncate" style={{ ...META, color: HT.secondary }} onPointerEnter={tooltipIfCut(context)}>
            {narrow ? `${item.projectName} · ${item.updatedAt}` : context}
          </span>
        ) : null}
      </span>
      {/* Small rows keep the width for the name (the time is in the accessible tile list order). */}
      {!narrow && !compact ? (
        <span className="w-[58px] shrink-0 text-right tabular-nums" style={{ ...META, color: HT.secondary }}>{item.updatedAt}</span>
      ) : null}
      <DashChevron size={compact ? 12 : 14} />
    </div>
  );
}

/** Stacked card (2–3 Dashboards sharing the height): chip, name, Project · outputs, update, chevron. */
function DashboardStackCard({ item, rich, highlight }: { item: HomeDashboardTileItem; rich: boolean; highlight: boolean }) {
  return (
    <div className={`${DASH_PANEL_CARD} ${DASH_STRETCH_CONTAINER} items-center gap-3 px-3.5 py-2.5`} style={highlight ? DASH_HIGHLIGHT_RING : undefined} data-home-dashboard-card="stack">
      <DashMark size={rich ? 40 : 34} strong={highlight} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <DashTitleLink item={item} size={rich ? "md" : "sm"} />
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <DashProject item={item} link={false} />
          <DashOutputCount item={item} />
          {rich ? <DashUpdated item={item} /> : null}
        </span>
      </span>
      <DashChevron size={16} />
    </div>
  );
}

/** Card header shared by collection cards: the Dashboard chip and the name (the card's link). */
function DashCardHeader({ item, highlight, chip, lines }: { item: HomeDashboardTileItem; highlight: boolean; chip: number; lines: 1 | 2 }) {
  return (
    <span className="flex min-w-0 items-start gap-2.5">
      <DashMark size={chip} strong={highlight} />
      <span className="min-w-0 flex-1 pt-0.5"><DashTitleLink item={item} size="md" lines={lines} /></span>
    </span>
  );
}

/** Footer shared by collection cards: Updated time and the chevron. */
function DashCardFooter({ item }: { item: HomeDashboardTileItem }) {
  return (
    <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
      <DashUpdated item={item} />
      <DashChevron size={16} />
    </span>
  );
}

/**
 * Tall card (one row of 2–4 Dashboards): chip and name, the Project, the real kinds of output
 * (pictures) with the count, then the update and the chevron. One anatomy for every card.
 */
function DashboardTallCard({ item, width, highlight }: { item: HomeDashboardTileItem; width: number; highlight: boolean }) {
  const roomy = width >= 300;
  return (
    <div className={`${DASH_PANEL_CARD} ${DASH_STRETCH_CONTAINER} flex-col gap-2.5 px-4 py-3.5`} style={highlight ? DASH_HIGHLIGHT_RING : undefined} data-home-dashboard-card="tall">
      <DashCardHeader item={item} highlight={highlight} chip={roomy ? 40 : 36} lines={2} />
      <DashProject item={item} link={false} />
      <span className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden">
        <DashOutputCount item={item} />
        {item.outputs.length > 0 ? <OutputTypeBreakdown item={item} max={3} glyph={22} /> : null}
      </span>
      <DashCardFooter item={item} />
    </div>
  );
}

/** Compact card (two rows of Full width): chip and name, Project · outputs, update. */
function DashboardCompactCard({ item, highlight }: { item: HomeDashboardTileItem; highlight: boolean }) {
  return (
    <div className={`${DASH_PANEL_CARD} ${DASH_STRETCH_CONTAINER} flex-col justify-between gap-1.5 px-3.5 py-2.5`} style={highlight ? DASH_HIGHLIGHT_RING : undefined} data-home-dashboard-card="compact">
      <DashCardHeader item={item} highlight={highlight} chip={28} lines={1} />
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
        <DashProject item={item} link={false} />
        <DashOutputCount item={item} />
      </span>
      <DashCardFooter item={item} />
    </div>
  );
}

/**
 * The lead Dashboard, vertical (Medium alone, or beside the list in Large / Two-thirds):
 * DASHBOARD, name and update beside the illustration, the Project link, the kinds of output,
 * Open dashboard.
 */
function FeaturedDashboard({ item, roomy }: { item: HomeDashboardTileItem; roomy: boolean }) {
  const n = item.outputs.length;
  return (
    <div className={`${DASH_PANEL_CARD} ${DASH_STRETCH_CONTAINER} @container/featured flex-col gap-2.5 px-3.5 py-3.5`} data-home-dashboard-lead="">
      <span className="flex min-w-0 items-start gap-2">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <DashOverline />
          <DashTitleLink item={item} size="lg" lines={2} />
          <DashUpdated item={item} />
        </span>
        <DashboardBoardArt empty={n === 0} className={`-mr-1 shrink-0 ${roomy ? "w-[70px] @min-[17.5rem]/featured:w-[96px]" : "w-[60px] @min-[17.5rem]/featured:w-[78px]"}`} />
      </span>
      <span className="flex min-w-0 flex-col gap-1.5 border-t pt-2" style={{ borderColor: HT.divider }}>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><DashProject item={item} /><DashOutputCount item={item} /></span>
        {n > 0 ? <OutputTypeStrip item={item} max={roomy ? 5 : 4} size={roomy ? 26 : 22} /> : null}
      </span>
      <span className="mt-auto flex shrink-0"><OpenDashboardAction item={item} size={roomy ? "md" : "sm"} /></span>
    </div>
  );
}

/** One Dashboard in a wide tile: the illustration beside a featured composition, centred. */
function DashboardSpotlight({ item, wide }: { item: HomeDashboardTileItem; wide: boolean }) {
  const n = item.outputs.length;
  return (
    <div className={`${DASH_PANEL_CARD} ${DASH_STRETCH_CONTAINER} items-stretch justify-center px-6 pt-5 ${HOME_TILE_CTA_FOOTER}`} data-home-dashboard-lead="" data-home-dashboard-card="spotlight">
      <div className={`flex w-full min-w-0 items-stretch ${wide ? "max-w-[60rem] gap-10" : "gap-6"}`}>
        <DashboardBoardArt empty={n === 0} className={`shrink-0 self-center ${wide ? "w-[200px]" : "w-[136px]"}`} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span aria-hidden className="mt-auto" />
          <DashOverline />
          <span className="mt-1 block"><DashTitleLink item={item} size={wide ? "hero" : "lg"} lines={2} /></span>
          <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><DashProject item={item} /><DashUpdated item={item} /></span>
          <span className={`mt-2.5 block border-t pt-2.5 ${wide ? "max-w-[34rem]" : ""}`} style={{ borderColor: HT.divider }}>
            {n > 0 ? (
              <span className="flex min-w-0 flex-col gap-2">
                <DashOutputCount item={item} size="md" />
                {/* Narrow spotlight: one row of types, so the action keeps its footer line. */}
                <OutputTypeBreakdown item={item} max={wide ? 6 : 2} columns={wide ? 3 : 2} glyph={26} />
              </span>
            ) : <DashOutputCount item={item} size="md" />}
          </span>
          <span className={`mt-auto flex pt-3 ${wide ? "max-w-[22rem]" : ""}`}><OpenDashboardAction item={item} /></span>
        </div>
      </div>
    </div>
  );
}

/**
 * Refined empty state for every Dashboards collection size: the empty Dashboard illustration, a
 * title and body from the real context, and an existing action when there is one.
 */
function DashboardsEmptyTile({ density, label, empty }: { density: DashboardsDensity; label: string; empty: HomeCollectionEmptyState }) {
  const surfaceDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  const action = empty.action ? (
    <button
      type="button"
      onClick={empty.action.onClick}
      className={`relative z-[1] inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold leading-[18px] transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      style={{ borderColor: HT.chipBorder, color: HT.link }}
      data-home-dashboards-empty-action=""
    >
      {empty.action.label}
      <ChevronRight size={14} strokeWidth={2.2} aria-hidden />
    </button>
  ) : null;
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} corner={CORNER} className={`@container ${DASH_TILE_CLASS}`}>
        <div className={`flex min-h-0 min-w-0 flex-1 items-center gap-3 ${HOME_TILE_CORNER_CLEARANCE.small}`} data-home-dashboards-empty="">
          <DashboardBoardArt empty className="hidden w-[52px] @min-[13.5rem]:block" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-bold" style={{ fontSize: 14, lineHeight: "19px", color: HT.text }}>{empty.title}</p>
            {empty.action ? (
              <button type="button" onClick={empty.action.onClick} className={`relative z-[1] mt-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] text-[12px] font-semibold leading-4 ${HOME_TILE_FOCUS_RING}`} style={{ color: HT.link }}>
                {empty.action.label}<ChevronRight size={12} strokeWidth={2.2} aria-hidden />
              </button>
            ) : (
              <p className="line-clamp-2" style={{ ...META, color: HT.secondary }}>{empty.body}</p>
            )}
          </div>
        </div>
      </HomeTileSurface>
    );
  }
  const wide = density === "wide" || density === "two-thirds";
  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={CORNER} className={DASH_TILE_CLASS}>
      <div className={`flex min-h-0 min-w-0 flex-1 items-center justify-center ${wide ? "gap-8" : "flex-col gap-3 text-center"}`} data-home-dashboards-empty="">
        <DashboardBoardArt empty className={wide ? "w-[156px]" : "w-[124px]"} />
        <div className={`flex min-w-0 flex-col ${wide ? "items-start" : "items-center"} gap-1.5`}>
          <p className="font-bold" style={{ fontSize: 18, lineHeight: "24px", color: HT.text }}>{empty.title}</p>
          <p className="max-w-[22rem]" style={{ fontSize: 13, lineHeight: "19px", color: HT.secondary }}>{empty.body}</p>
          {action ? <div className="mt-1.5">{action}</div> : null}
        </div>
      </div>
    </HomeTileSurface>
  );
}

function RefinedDashboardsCollectionHomeTile({ density: baseDensity, items, label, empty, viewAll, twoThirds = false, total }: DashboardsCollectionHomeTileProps) {
  const box = useBoxWidth();
  const sizeDensity: DashboardsDensity = baseDensity === "large" && twoThirds ? "two-thirds" : baseDensity;
  // Narrower than a Medium tile's content (the stacked Home on a phone): use the Medium composition,
  // designed for that space, instead of squeezing a Large / Two-thirds / Full width one.
  const density: DashboardsDensity = isNarrowCollection(sizeDensity, box.w) ? "medium" : sizeDensity;
  const n = items.length;
  const composition = dashboardsComposition(density, Math.max(1, n));
  const listItems = composition === "featured-list" ? items.slice(1) : composition === "list" ? items : [];
  const candidate = Math.min(listItems.length, REFINED_DASH_OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `dashboards-refined|${density}|${composition}|${items.map((item) => item.id).join(",")}`);

  if (n === 0) return <DashboardsEmptyTile density={density} label={label} empty={empty} />;

  const rows = composition === "grid" ? dashboardWideRows(n, box.w || 1200) : [];
  const shown =
    composition === "list" ? fitting
    : composition === "featured-list" ? 1 + fitting
    : composition === "grid" ? rows.reduce((sum, r) => sum + r, 0)
    : composition === "single" || composition === "featured" || composition === "spotlight" ? 1
    : n;
  const all = total ?? n;
  const projectCount = new Set(items.map((item) => item.projectId)).size;
  const countText = plural(all, "Dashboard");
  const surfaceDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  // The real total; View all whenever more Dashboards exist than are shown here.
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[surfaceDensity]}`}>
      <p className="min-w-0 truncate" style={{ ...META, color: HT.secondary }}>
        {density === "small" ? countText : density === "medium" ? `${countText} · ${plural(projectCount, "Project")}` : `${countText} · ${plural(projectCount, "Project")} · recently updated first`}
      </p>
      {viewAll && all > 0 ? (
        <OpenCue label={density === "small" ? viewAll.shortLabel ?? "View all" : viewAll.label} ariaLabel={viewAll.ariaLabel ?? viewAll.label} onClick={viewAll.onClick} className="-my-1 min-h-8 shrink-0 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]" />
      ) : null}
    </div>
  );
  const listLabel = composition === "featured-list" ? `More ${label.toLowerCase()}` : label;
  const list = (variant: "compact" | "regular" | "narrow", highlightFirst: boolean) => (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className={`flex min-w-0 flex-col ${variant === "compact" ? "-mx-1.5 gap-px" : variant === "regular" ? "-mx-1 gap-1.5" : "-mx-1 gap-1"}`} aria-label={listLabel}>
        {listItems.slice(0, fitting).map((item, index) => (
          <li key={item.id} className="min-w-0"><RefinedDashboardRow item={item} variant={variant} highlight={highlightFirst && index === 0} /></li>
        ))}
      </ul>
    </div>
  );

  let content: ReactNode;
  switch (composition) {
    case "single":
      content = (
        <div className={`group/dash ${DASH_STRETCH_CONTAINER} flex min-w-0 flex-1 items-center gap-3 rounded-[10px] bg-[var(--home-tile-panel)] px-3 transition-colors hover:bg-[var(--home-tile-panel-hover)]`} data-home-dashboard-lead="">
          <DashMark size={34} strong />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><DashTitleLink item={items[0]} size="sm" /><span className="truncate" style={{ ...META, color: HT.secondary }}>{`${items[0].projectName} · ${items[0].updatedAt}`}</span></span>
          <DashChevron size={16} />
        </div>
      );
      break;
    case "featured":
      content = <FeaturedDashboard item={items[0]} roomy />;
      break;
    case "spotlight":
      content = <DashboardSpotlight item={items[0]} wide={density === "wide"} />;
      break;
    case "stack":
      content = (
        <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
          {items.map((item, index) => (
            <li key={item.id} className="flex min-h-0 min-w-0 flex-1"><DashboardStackCard item={item} rich={n === 2} highlight={index === 0} /></li>
          ))}
        </ul>
      );
      break;
    case "row": {
      const cardW = box.w ? (box.w - (n - 1) * DASH_GAP_PX) / n : 0;
      content = (
        <ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label={listLabel}>
          {items.map((item, index) => (
            <li key={item.id} className="flex min-h-0 min-w-0"><DashboardTallCard item={item} width={cardW} highlight={index === 0} /></li>
          ))}
        </ul>
      );
      break;
    }
    case "featured-stack":
    case "featured-list":
      content = (
        <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 ${density === "two-thirds" ? "@md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @md:grid-rows-[minmax(0,1fr)] @md:gap-4" : "@sm:grid-cols-2 @sm:grid-rows-[minmax(0,1fr)]"}`}>
          <div className="flex min-h-0 min-w-0"><FeaturedDashboard item={items[0]} roomy={density === "two-thirds"} /></div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {composition === "featured-stack" ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
                {items.slice(1).map((item) => (
                  <li key={item.id} className="flex min-h-0 min-w-0 flex-1"><DashboardStackCard item={item} rich={false} highlight={false} /></li>
                ))}
              </ul>
            ) : list(density === "large" ? "narrow" : "regular", false)}
          </div>
        </div>
      );
      break;
    case "grid": {
      const single = rows.length === 1;
      let start = 0;
      content = (
        <div className="flex min-h-0 flex-1 flex-col gap-3" role="list" aria-label={listLabel}>
          {rows.map((size, rowIndex) => {
            const rowItems = items.slice(start, start + size);
            start += size;
            const cardW = box.w ? (box.w - (size - 1) * DASH_GAP_PX) / size : 0;
            return (
              <div key={rowIndex} className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {rowItems.map((item) => (
                  <div key={item.id} role="listitem" className="flex min-h-0 min-w-0">
                    {single
                      ? <DashboardTallCard item={item} width={cardW} highlight={item.id === items[0].id} />
                      : <DashboardCompactCard item={item} highlight={item.id === items[0].id} />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "list":
      content = list(density === "small" ? "compact" : density === "medium" ? "narrow" : "regular", true);
      break;
  }

  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={CORNER} className={`@container ${DASH_TILE_CLASS}`}>
      {header}
      <div
        ref={box.ref}
        className={`${density === "small" ? "mt-1" : "mt-3"} flex min-h-0 min-w-0 flex-1 flex-col`}
        data-home-dashboards-layout={density}
        data-home-dashboards-composition={composition}
        data-home-dashboards-shown={shown}
        data-home-dashboards-total={all}
        data-home-dashboard-variant="refined"
      >
        {content}
      </div>
    </HomeTileSurface>
  );
}

/** Live width of an element (ResizeObserver), for compositions that depend on the card's width. */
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

// Public tiles: the refined design, or the previous one when the flag is off.
export function DashboardHomeTile(props: DashboardHomeTileProps) {
  return ENABLE_REFINED_HOME_DASHBOARD_TILES ? <RefinedDashboardHomeTile {...props} /> : <LegacyDashboardHomeTile {...props} />;
}

export function DashboardsCollectionHomeTile(props: DashboardsCollectionHomeTileProps) {
  return ENABLE_REFINED_HOME_DASHBOARD_TILES ? <RefinedDashboardsCollectionHomeTile {...props} /> : <LegacyDashboardsCollectionHomeTile {...props} />;
}
