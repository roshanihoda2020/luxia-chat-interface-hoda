import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Lock } from "lucide-react";
import { LuxiaArrowRightIcon, LuxiaConstellationIcon, LuxiaDatasourceIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { allocateGroupRows } from "./collections";
import {
  CollectionHomeTile,
  useFittingCount,
  type HomeCollectionDensity,
  type HomeCollectionEmptyState,
} from "./CollectionHomeTile";
import {
  HT,
  HomeTileStatus,
  HomeTileSurface,
} from "./HomeTileSurface";
import {
  GlyphChip,
  GroupLabel,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_ROW,
  HomeTilePrimaryAction,
  HomeTileSmallAction,
  homeTileTitleStyle,
  KnowledgeGlyph,
  KnowledgeIcon,
  Monogram,
  OpenCue,
  TypeMixBar,
  TileSummaryRow,
  plural,
  type HomeKnowledgeKind,
  type HomeTileTitleStep,
  type MixSegment,
  MoreRow,
  type HomeTileViewAll,
  HomeTileActions,
  HomeTileCreateAction,
  type HomeTileCreate,
} from "./homeTileVisuals";

/**
 * Knowledge Home Tiles: Constellations (the knowledge Chats answer from) and
 * Data Sources (the information Luxia can access). Both lead with the kind of
 * knowledge — its type glyph — but compose differently: Constellations are
 * grouped by the Project they belong to, Data Sources form an inventory by
 * type and connector. Every value comes from the caller's real records.
 */

const constellationIcon = (size: number) => <LuxiaConstellationIcon size={size} color="currentColor" />;
const dataSourceIcon = (size: number) => <LuxiaDatasourceIcon size={size} color="currentColor" />;

/** Group headers can't end a fitted list: drop any that lost all their rows. */
function trimTrailingGroups<T extends { kind: "group" | "item" }>(entries: readonly T[]): T[] {
  const out = [...entries];
  while (out.length > 0 && out[out.length - 1].kind === "group") out.pop();
  return out;
}

const KIND_LABEL: Record<HomeKnowledgeKind, { one: string; many: string }> = {
  database: { one: "Database", many: "Databases" },
  pdf: { one: "PDF", many: "PDFs" },
  csv: { one: "CSV", many: "CSVs" },
  sheet: { one: "Sheet", many: "Sheets" },
  file: { one: "File", many: "Files" },
};

function mixOf<T>(items: readonly T[], kindOf: (item: T) => HomeKnowledgeKind): MixSegment[] {
  const counts = new Map<HomeKnowledgeKind, number>();
  for (const item of items) counts.set(kindOf(item), (counts.get(kindOf(item)) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([kind, count]) => ({ key: kind, label: KIND_LABEL[kind].one, count }));
}

// Constellations collection

/**
 * The Constellations illustration (empty states): the three kinds of knowledge a Constellation is
 * built from, on the soft halo of the other family illustrations. Decorative.
 */
export function ConstellationsArt({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`relative flex aspect-[140/104] shrink-0 items-center justify-center ${className}`} data-home-constellations-art="">
      <span className="absolute inset-[6%] rounded-full" style={{ background: "var(--luxia-opacity-brand-secondary-08)" }} />
      <span className="relative flex items-center gap-2">
        <span className="-rotate-6 opacity-80"><KnowledgeGlyph kind="pdf" size={34} /></span>
        <span className="-translate-y-2"><KnowledgeGlyph kind="database" size={42} tone="strong" /></span>
        <span className="rotate-6 opacity-80"><KnowledgeGlyph kind="csv" size={34} /></span>
      </span>
    </span>
  );
}

export interface HomeConstellationTileItem {
  id: string;
  title: string;
  kind: HomeKnowledgeKind;
  /** "Database" | "PDF" | "CSV". */
  typeLabel: string;
  projectId: string;
  projectName?: string;
  openLabel: string;
  onOpen: () => void;
}

const CONSTELLATION_OFFER: Record<HomeCollectionDensity, number> = { small: 2, medium: 8, large: 10, wide: 6 };

function ConstellationRow({ item, showProject, dense = false }: { item: HomeConstellationTileItem; showProject: boolean; dense?: boolean }) {
  return (
    <button type="button" onClick={item.onOpen} aria-label={item.openLabel} className={`${HOME_TILE_ROW} ${dense ? "py-1" : ""}`}>
      <KnowledgeGlyph kind={item.kind} size={dense ? 20 : 24} />
      <span className="line-clamp-2 min-w-0 flex-1 font-bold" style={{ ...homeTileTitleStyle("sm"), overflowWrap: "normal" }} title={item.title}>{item.title}</span>
      <span className="shrink-0 truncate luxia-type-meta" style={{ color: HT.secondary, maxWidth: "45%" }} title={showProject ? item.projectName : item.typeLabel}>
        {showProject ? item.projectName : item.typeLabel}
      </span>
    </button>
  );
}

type ConstellationEntry =
  | { kind: "group"; key: string; projectName: string; count: number }
  | { kind: "item"; key: string; item: HomeConstellationTileItem };

/** Items already grouped by Project (the caller sorts by Project, then name). */
function groupByProject(items: readonly HomeConstellationTileItem[]): ConstellationEntry[] {
  const entries: ConstellationEntry[] = [];
  let current: string | undefined;
  for (const item of items) {
    if (item.projectId !== current) {
      current = item.projectId;
      entries.push({
        kind: "group",
        key: `group-${item.projectId}`,
        projectName: item.projectName ?? "Project",
        count: items.filter((entry) => entry.projectId === item.projectId).length,
      });
    }
    entries.push({ kind: "item", key: item.id, item });
  }
  return entries;
}

export interface ConstellationsCollectionHomeTileProps {
  density: HomeCollectionDensity;
  items: readonly HomeConstellationTileItem[];
  label: string;
  empty: HomeCollectionEmptyState;
  /** Where the Constellations not shown live; offered only when some are trimmed. */
  viewAll?: HomeTileViewAll;
  /**
   * Optional, for one-Project contexts (a Project Overview): `grouped` false lists the
   * Constellations without Project group labels; `emptyArt` and `emptyActionData` pass to the shared
   * empty state. Home leaves them unset.
   */
  grouped?: boolean;
  emptyArt?: (className: string) => ReactNode;
  emptyActionData?: string;
  /** Optional internal creation action, e.g. Add Constellation (HomeTileCreate). */
  create?: HomeTileCreate;
  /** Optional preview capacity: at most this many list entries (the count line keeps the total). */
  maxItems?: number;
  /** Optional content under the empty state's action, inside the tile (e.g. a guidance slot). */
  emptyAfter?: ReactNode;
}

/**
 * Small — how many, how they split by type, and the first ones by name.
 * Medium / Large — the type split, then the Constellations grouped under their Project.
 * Full width — one column per Project: its monogram, name and the Constellations that fit; in
 *   containers too narrow for four columns, the grouped list of Large.
 */
export function ConstellationsCollectionHomeTile({ density, items, label, empty, viewAll, grouped: byProject = true, emptyArt, emptyActionData, create, maxItems, emptyAfter }: ConstellationsCollectionHomeTileProps) {
  const wide = density === "wide";
  const grouped = groupByProject(items);
  const listEntries = density === "small" || !byProject ? items.map((item) => ({ kind: "item" as const, key: item.id, item })) : grouped;
  const fitKey = `constellations|${density}|${items.map((item) => item.id).join(",")}`;
  // Full width falls back to the grouped list in narrow containers, so it fits that list too.
  const candidate = Math.min(listEntries.length, CONSTELLATION_OFFER[wide ? "large" : density] + (density === "small" ? 0 : 4), maxItems ?? Infinity);
  const { areaRef, listRef, count } = useFittingCount(candidate, fitKey);
  // Small: whole rows only, and none when the type split leaves no room for one.
  const small = useFittingCapacity(density === "small" ? Math.min(items.length, CONSTELLATION_OFFER.small) : 0, 0, fitKey);

  if (items.length === 0) {
    return <CollectionHomeTile density={density} label={label} icon={constellationIcon} items={[]} summary="" empty={empty} emptyArt={emptyArt} emptyActionData={emptyActionData} create={create} emptyAfter={emptyAfter} />;
  }

  const mix = mixOf(items, (item) => item.kind);
  const projectCount = new Set(items.map((item) => item.projectId)).size;
  const summary = `${plural(items.length, "Constellation")} · ${plural(projectCount, "Project")}`;
  // Medium has no room for both counts; the Project groups below already show the Projects.
  const shortSummary = plural(items.length, "Constellation");

  if (density === "small") {
    const shown = items.slice(0, small.capacity);
    return (
      <HomeTileSurface density="small" label={label}>
        <div className={`flex min-w-0 items-center justify-between gap-2`}>
          <p className="truncate luxia-type-meta" style={{ color: HT.secondary }} title={summary}>
            {plural(items.length, "Constellation")}
          </p>
          <HomeTileActions create={create}>
            {viewAll ? <OpenCue label={viewAll.shortLabel ?? viewAll.label} ariaLabel={viewAll.ariaLabel ?? viewAll.label} onClick={viewAll.onClick} /> : null}
          </HomeTileActions>
        </div>
        <div className="mt-1.5"><TypeMixBar segments={mix} label="Constellations by type" /></div>
        {/* The list's row inset sits inside the clipping box, so row hover and focus are never cut. */}
        <div ref={small.areaRef} className="-mx-1.5 mt-1 min-h-0 flex-1 overflow-hidden px-1.5">
          <ul className="-mx-1.5 min-w-0" aria-label={label} data-home-collection-count={items.length}>
            {shown.map((item) => <li key={item.id} className="min-w-0"><ConstellationRow item={item} showProject={false} dense /></li>)}
          </ul>
        </div>
        <MoreRow hidden={items.length - shown.length} className="pt-1" />
      </HomeTileSurface>
    );
  }

  const shown = trimTrailingGroups(listEntries.slice(0, count));
  const shownItems = shown.filter((entry) => entry.kind === "item").length;
  const hidden = items.length - shownItems;
  const twoColumnRows = density !== "medium";
  // Medium / Large, and Full width in containers too narrow for one column per Project.
  const groupedList = (
    <>
      <div ref={areaRef} className="-mx-1.5 mt-2 min-h-0 flex-1 overflow-hidden px-1.5" data-home-constellations-layout={density}>
        <ul ref={listRef} className={`-mx-1.5 min-w-0 ${twoColumnRows ? "grid grid-cols-1 gap-x-4 @md:grid-cols-2" : "flex flex-col"}`} aria-label={label} data-home-collection-count={items.length}>
          {shown.map((entry) => (entry.kind === "group" ? (
            <li key={entry.key} className={`min-w-0 px-1.5 pt-1.5 ${twoColumnRows ? "@md:col-span-2" : ""}`}>
              <GroupLabel aside={entry.count}>{entry.projectName}</GroupLabel>
            </li>
          ) : (
            <li key={entry.key} className="min-w-0"><ConstellationRow item={entry.item} showProject={false} dense={!twoColumnRows} /></li>
          )))}
        </ul>
      </div>
      <MoreRow hidden={hidden} />
    </>
  );

  if (wide) {
    const projects = [...new Map(items.map((item) => [item.projectId, item.projectName ?? "Project"])).entries()];
    const columns = projects.slice(0, 4);
    const moreProjects = projects.length - columns.length;
    return (
      <HomeTileSurface density="large" label={label} className="@container">
        {/* The type split wraps under the summary in narrow containers, keeping View all inside the card. */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
          <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }} title={summary}>{summary}</p>
          <div className="order-last min-w-[12rem] max-w-[420px] flex-1 @3xl:order-none"><TypeMixBar segments={mix} label="Constellations by type" /></div>
          {create ? (
            <span className="ml-auto flex shrink-0 items-center gap-2">
              <HomeTileActions create={create}>
                {viewAll ? <OpenCue label={viewAll.label} ariaLabel={viewAll.ariaLabel} onClick={viewAll.onClick} /> : null}
              </HomeTileActions>
            </span>
          ) : viewAll ? <OpenCue label={viewAll.label} ariaLabel={viewAll.ariaLabel} onClick={viewAll.onClick} className="ml-auto" /> : null}
        </div>
        <div className="hidden min-h-0 min-w-0 flex-1 flex-col @3xl:flex">
          <ul className="mt-3 grid min-h-0 min-w-0 flex-1 grid-cols-4 gap-3" aria-label={label} data-home-constellations-layout="wide">
            {columns.map(([projectId, projectName]) => (
              <ConstellationColumn key={projectId} projectName={projectName} items={items.filter((item) => item.projectId === projectId)} />
            ))}
          </ul>
          <MoreRow
            hidden={moreProjects}
            text={`+${plural(items.filter((item) => !columns.some(([id]) => id === item.projectId)).length, "Constellation")} in ${plural(moreProjects, "more Project")}`}
            className="pt-2"
          />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col @3xl:hidden">{groupedList}</div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density={density} label={label} className="@container">
      <TileSummaryRow summary={density === "medium" ? shortSummary : summary} clearance="" action={viewAll} create={create} />
      <div className="mt-2.5 rounded-[10px] px-3 py-2.5" style={{ background: HT.panel }}>
        <TypeMixBar segments={mix} label="Constellations by type" />
      </div>
      {groupedList}
    </HomeTileSurface>
  );
}

/** One Project's column in the Full width tile: its Constellations as whole rows that fit, then "+N more". */
function ConstellationColumn({ projectName, items }: { projectName: string; items: readonly HomeConstellationTileItem[] }) {
  const { areaRef, capacity } = useFittingCapacity(Math.min(items.length, CONSTELLATION_OFFER.wide), 0, items.map((item) => item.id).join(","));
  const shown = items.slice(0, capacity);
  return (
    <li className="flex min-h-0 min-w-0 flex-col rounded-[10px] p-3" style={{ background: HT.panel }}>
      <p className="flex min-w-0 items-center gap-2">
        <Monogram name={projectName} size={24} />
        <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.text }} title={projectName}>{projectName}</span>
        <span className="shrink-0 luxia-type-meta tabular-nums" style={{ color: HT.secondary }}>{items.length}</span>
      </p>
      <div ref={areaRef} className="-mx-1.5 mt-1.5 min-h-0 min-w-0 flex-1 overflow-hidden">
        <ul className="min-w-0" aria-label={`Constellations in ${projectName}`}>
          {shown.map((item) => <li key={item.id} className="min-w-0"><ConstellationRow item={item} showProject={false} dense /></li>)}
        </ul>
      </div>
      {items.length > shown.length ? (
        <p className="pt-1 luxia-type-meta" style={{ color: HT.secondary }}>{`+${items.length - shown.length} more`}</p>
      ) : null}
    </li>
  );
}

// Specific Constellation

export interface ConstellationHomeTileProps {
  density: "small" | "medium";
  item: HomeConstellationTileItem;
  description?: string;
  /** How many of the user's recent Chats use it. */
  recentChatCount: number;
  /** Data Sources the Constellation draws on, when known. */
  sourceCount?: number;
  continueChat?: { label: string; ariaLabel: string; onClick: () => void };
  /** Optional: the Constellation's settings, as a quiet text link beside Continue chat. */
  settings?: { label: string; ariaLabel: string; onClick: () => void };
  /**
   * Optional internal creation action (HomeTileCreate) where this tile stands for a context's
   * Constellations (e.g. Add Constellation on a Project Overview): a compact action beside the
   * links, secondary to Open Constellation. Pinned Home tiles leave it unset.
   */
  create?: HomeTileCreate;
  /** The user's recent Chats that answer from it, newest first. */
  recentChats?: ReadonlyArray<{ id: string; title: string; when?: string; openLabel: string; onOpen: () => void }>;
}

/** A knowledge item's name as its card's one link, stretched over the card (Small tiles). */
function KnowledgeTitleLink({ title, onOpen, ariaLabel, step, lines = 2, stretched = false }: { title: string; onOpen: () => void; ariaLabel: string; step: HomeTileTitleStep; lines?: 1 | 2; stretched?: boolean }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={ariaLabel}
      title={title}
      className={`block max-w-full min-w-0 text-left font-bold ${lines === 2 ? "line-clamp-2" : "truncate"} ${stretched ? "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']" : HOME_TILE_FOCUS_RING}`}
      style={homeTileTitleStyle(step)}
    >
      {title}
    </button>
  );
}

/**
 * One Constellation, in the same pattern as the other Individual tiles (no corner badge: the tile
 * header names the family).
 * Small — the name and its type · Project beside the knowledge type glyph, then the shared small action.
 * Medium — the name, Project and glyph; its own description; the user's recent Chats with it (whole
 *   rows that fit); its facts directly above the action; Open Constellation as the one primary action,
 *   with Continue chat as a quiet text link.
 */
export function ConstellationHomeTile({ density, item, description, recentChatCount, sourceCount, continueChat, settings, create, recentChats = [] }: ConstellationHomeTileProps) {
  const label = `Constellation ${item.title}`;
  const chats = recentChats.slice(0, 3);
  // Whole rows only; the list gives way entirely when not even one row fits.
  const { areaRef, capacity } = useFittingCapacity(chats.length, 0, `${item.id}|${chats.map((chat) => chat.id).join(",")}`);
  const shownChats = chats.slice(0, capacity);
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label}>
        <div className="relative -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1" data-home-constellation-layout="small">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <KnowledgeTitleLink title={item.title} onOpen={item.onOpen} ariaLabel={item.openLabel} step="md" stretched />
              <p className="truncate luxia-type-meta" style={{ color: HT.secondary }} title={item.projectName}>{[item.typeLabel, item.projectName].filter(Boolean).join(" · ")}</p>
            </div>
            <KnowledgeGlyph kind={item.kind} size={36} tone="strong" />
          </div>
          <HomeTileSmallAction label="Open Constellation" />
        </div>
      </HomeTileSurface>
    );
  }
  const facts = [
    { label: "Type", value: item.typeLabel },
    ...(typeof sourceCount === "number" ? [{ label: sourceCount === 1 ? "Data source" : "Data sources", value: String(sourceCount) }] : []),
    // The list above already shows the recent Chats; the count stands in when there is no list.
    ...(shownChats.length === 0 ? [{ label: "Recent Chats", value: String(recentChatCount) }] : []),
  ];
  return (
    <HomeTileSurface density="medium" label={label}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3" data-home-constellation-layout="medium">
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1 pt-0.5">
            <h3 className="line-clamp-2 min-w-0 font-bold" style={homeTileTitleStyle("lg")} title={item.title}>{item.title}</h3>
            {item.projectName ? (
              <p className="flex min-w-0 items-center gap-1.5 luxia-type-meta" style={{ color: HT.secondary }}>
                <LuxiaProjectsIcon size={12} color="currentColor" aria-hidden className="shrink-0" />
                <span className="sr-only">Project: </span>
                <span className="truncate" title={item.projectName}>{item.projectName}</span>
              </p>
            ) : null}
          </div>
          <KnowledgeGlyph kind={item.kind} size={48} tone="strong" />
        </div>
        {description ? (
          <p className={`${shownChats.length > 0 ? "line-clamp-2" : "line-clamp-3"} luxia-type-body-dense`} style={{ color: HT.secondary, overflowWrap: "anywhere" }} title={description}>{description}</p>
        ) : null}
        <div ref={areaRef} className="-mx-1.5 min-h-0 min-w-0 flex-1 overflow-hidden px-1.5">
          {shownChats.length > 0 ? (
            <div className="border-t pt-2.5" style={{ borderColor: HT.divider }} data-home-constellation-chats="">
              <p className="truncate luxia-type-body-dense-strong" style={{ color: HT.text }}>Your recent Chats</p>
              <ul className="-mx-1.5 mt-1 min-w-0" aria-label={`Recent Chats with ${item.title}`}>
                {shownChats.map((chat) => (
                  <li key={chat.id} className="min-w-0">
                    <button type="button" onClick={chat.onOpen} aria-label={chat.openLabel} className={`${HOME_TILE_ROW} py-1`}>
                      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: HT.accent }} />
                      <span className="min-w-0 flex-1 truncate luxia-type-body-dense" style={{ color: HT.text }} title={chat.title}>{chat.title}</span>
                      {chat.when ? <span className="shrink-0 luxia-type-meta" style={{ color: HT.secondary }}>{chat.when}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <FactRows facts={facts} />
          {settings || create ? (
            <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
              {continueChat ? <OpenCue label={continueChat.label} ariaLabel={continueChat.ariaLabel} onClick={continueChat.onClick} /> : null}
              {settings ? <OpenCue label={settings.label} ariaLabel={settings.ariaLabel} onClick={settings.onClick} /> : null}
              {create ? <HomeTileCreateAction create={create} className="ml-auto" /> : null}
            </span>
          ) : continueChat ? (
            <OpenCue label={continueChat.label} ariaLabel={continueChat.ariaLabel} onClick={continueChat.onClick} className="self-start" />
          ) : null}
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>
            <HomeTilePrimaryAction label="Open Constellation" onClick={item.onOpen} ariaLabel={item.openLabel} emphasis="primary" />
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

/** Labelled facts as rows (regular label, semibold value), the same rows as the Vidget facts. */
function FactRows({ facts }: { facts: ReadonlyArray<{ label: string; value: string }> }) {
  return (
    <dl className="grid min-w-0 grid-cols-1 gap-y-1.5 border-t pt-2.5" style={{ borderColor: HT.divider }} data-home-knowledge-facts="">
      {facts.map((fact) => (
        <div key={fact.label} className="flex min-w-0 items-baseline justify-between gap-3 luxia-type-body-dense">
          <dt className="shrink-0" style={{ color: HT.secondary }}>{fact.label}</dt>
          <dd className="min-w-0 truncate text-right font-semibold tabular-nums" style={{ color: HT.text }} title={fact.value}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Data Sources

/** The Data Sources library's categories, in its order (Google Sheets count as CSV, PDFs as Files). */
export type HomeDataSourceCategory = "database" | "csv" | "file";

const SOURCE_CATEGORIES: ReadonlyArray<{ key: HomeDataSourceCategory; one: string; many: string; kind: HomeKnowledgeKind }> = [
  { key: "database", one: "Database", many: "Databases", kind: "database" },
  { key: "csv", one: "CSV", many: "CSV", kind: "csv" },
  { key: "file", one: "File", many: "Files", kind: "file" },
];

export interface HomeDataSourceTileItem {
  id: string;
  name: string;
  /** Its own glyph (database, CSV, Google Sheet, document). */
  kind: HomeKnowledgeKind;
  /** The library category it is listed under. */
  category: HomeDataSourceCategory;
  /** Connector or file type ("PostgreSQL", "CSV", "PDF"). */
  typeDetail: string;
  isPrivate: boolean;
  /** The user's access, in the library's words ("Owner", "Manage", "Use", "View"). */
  myAccess?: string;
  /** The library's status ("Connected", "Ready", "Needs attention", "Failed", "Archived"). */
  statusLabel: string;
  /** Constellations the user can access that use it. */
  usedBy?: number;
  /** One real content fact ("analytics database", "3 files", "1,240 rows"). */
  contentDetail?: string;
  /** What it contains (files, tables, database and host), for the Medium tile. */
  contents?: ReadonlyArray<{ label: string; value: string }>;
  openLabel: string;
  onOpen: () => void;
}

/** Most rows a collection offers per size, before fitting to the space. */
const SOURCE_OFFER = { medium: 9, large: 10, wide: 8 } as const;

function categoryInfo(key: HomeDataSourceCategory) {
  return SOURCE_CATEGORIES.find((category) => category.key === key) ?? SOURCE_CATEGORIES[0];
}

function categoryCount(count: number, key: HomeDataSourceCategory): string {
  const info = categoryInfo(key);
  return `${count} ${count === 1 ? info.one : info.many}`;
}

/** Connected / Ready is the normal state; only other states are worth a badge. */
function notableStatus(item: HomeDataSourceTileItem): string | undefined {
  return item.statusLabel === "Connected" || item.statusLabel === "Ready" ? undefined : item.statusLabel;
}

function sourceSummary(item: HomeDataSourceTileItem): string {
  return [
    item.name,
    item.typeDetail,
    item.isPrivate ? "Private" : null,
    item.myAccess ? `Your access: ${item.myAccess}` : null,
    notableStatus(item),
    item.usedBy ? `Used by ${plural(item.usedBy, "Constellation")} you can access` : null,
  ].filter(Boolean).join(" · ");
}

function sourceAriaLabel(item: HomeDataSourceTileItem): string {
  return [item.openLabel, item.isPrivate ? "Private" : null, notableStatus(item)].filter(Boolean).join(", ");
}

function PrivateMark() {
  return (
    <span className="inline-flex shrink-0" style={{ color: HT.muted }} title="Private">
      <Lock size={12} strokeWidth={2} aria-hidden />
    </span>
  );
}

/** "usage": two lines plus "Used by N" on the right (Full width only, where there is room). */
function SourceRow({ item, detail }: { item: HomeDataSourceTileItem; detail: "dense" | "full" | "usage" }) {
  const status = notableStatus(item);
  const meta = [item.typeDetail, item.contentDetail].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={item.onOpen}
      aria-label={sourceAriaLabel(item)}
      title={sourceSummary(item)}
      className={`${HOME_TILE_ROW} ${detail === "dense" ? "py-1" : ""}`}
    >
      <KnowledgeGlyph kind={item.kind} size={detail === "dense" ? 20 : 26} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate font-bold" style={homeTileTitleStyle("sm")}>{item.name}</span>
          {item.isPrivate ? <PrivateMark /> : null}
          {status ? <HomeTileStatus>{status}</HomeTileStatus> : null}
        </span>
        {detail !== "dense" && meta ? (
          <span className="block truncate luxia-type-meta" style={{ color: HT.secondary }}>{meta}</span>
        ) : null}
      </span>
      {detail === "dense" ? (
        <span className="shrink-0 truncate luxia-type-meta" style={{ color: HT.secondary, maxWidth: "42%" }}>{item.typeDetail}</span>
      ) : detail === "usage" && item.usedBy ? (
        <span className="shrink-0 luxia-type-meta tabular-nums" style={{ color: HT.secondary }}>{`Used by ${item.usedBy}`}</span>
      ) : null}
    </button>
  );
}

/**
 * Most rows that fit `areaRef` (never below `min`), re-measured when the
 * observed bounds change size. Rows are dropped until the content fits.
 */
function useFittingCapacity(max: number, min: number, resetKey: string, boundsRef?: RefObject<HTMLElement | null>) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(max);

  useLayoutEffect(() => {
    setCapacity(max);
  }, [max, resetKey]);

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area || capacity <= min) return;
    if (area.scrollHeight > area.clientHeight + 1) setCapacity(capacity - 1);
  });

  useEffect(() => {
    const target = boundsRef?.current ?? areaRef.current;
    if (!target || typeof ResizeObserver === "undefined") return;
    let width = target.clientWidth;
    let height = target.clientHeight;
    const observer = new ResizeObserver(() => {
      if (Math.abs(target.clientWidth - width) < 1 && Math.abs(target.clientHeight - height) < 1) return;
      width = target.clientWidth;
      height = target.clientHeight;
      setCapacity(max);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [max, boundsRef]);

  return { areaRef, capacity: Math.min(capacity, max) };
}

type SourceGroup = { key: HomeDataSourceCategory; items: readonly HomeDataSourceTileItem[] };

function groupsOf(items: readonly HomeDataSourceTileItem[]): SourceGroup[] {
  return SOURCE_CATEGORIES
    .map((category) => ({ key: category.key, items: items.filter((item) => item.category === category.key) }))
    .filter((group) => group.items.length > 0);
}

/** "+N more": opens the Data Sources library (which lists every category). */
function MoreSources({ count, category, onOpenAll }: { count: number; category: HomeDataSourceCategory; onOpenAll?: () => void }) {
  const text = `+${count} more`;
  if (!onOpenAll) {
    return <p className="px-1.5 pt-0.5 luxia-type-meta" style={{ color: HT.secondary }}>{text}</p>;
  }
  return (
    <button
      type="button"
      onClick={onOpenAll}
      aria-label={`${count} more ${categoryInfo(category).many} — open the Data Sources library`}
      className={`group/more mt-0.5 inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 luxia-type-label-small hover:underline ${HOME_TILE_FOCUS_RING}`}
      style={{ color: HT.link }}
      data-home-sources-more={category}
    >
      {text}
      <LuxiaArrowRightIcon size={11} color="currentColor" aria-hidden className="transition-transform duration-150 group-hover/more:translate-x-0.5" />
    </button>
  );
}

function PanelHeading({ group }: { group: SourceGroup }) {
  const info = categoryInfo(group.key);
  return (
    <p className="flex min-w-0 items-center gap-2 px-0.5">
      <GlyphChip size={24}><KnowledgeIcon kind={info.kind} size={12} /></GlyphChip>
      <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.text }}>{info.many}</span>
      <span className="shrink-0 luxia-type-meta tabular-nums" style={{ color: HT.secondary }}>{group.items.length}</span>
    </p>
  );
}

/**
 * Categories stacked in library order. Every category keeps a heading and at
 * least one row; the rows that fit are shared between them, and each trimmed
 * category ends with "+N more". Whole rows only, no inner scrolling.
 */
function SourceGroupStack({
  groups,
  max,
  detail,
  heading,
  onOpenAll,
  boundsRef,
  className = "",
}: {
  groups: readonly SourceGroup[];
  max: number;
  detail: "dense" | "full" | "usage";
  heading: "label" | "panel";
  onOpenAll?: () => void;
  boundsRef?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const sizes = groups.map((group) => group.items.length);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const resetKey = groups.map((group) => `${group.key}:${group.items.map((item) => item.id).join(",")}`).join("|");
  const { areaRef, capacity } = useFittingCapacity(Math.min(total, max), Math.min(groups.length, total), resetKey, boundsRef);
  const rows = allocateGroupRows(sizes, capacity);

  return (
    <div ref={areaRef} className={`min-h-0 min-w-0 overflow-hidden ${className}`}>
      {groups.map((group, index) => (
        <section key={group.key} aria-label={categoryCount(group.items.length, group.key)} className={index > 0 ? "mt-2" : ""}>
          {heading === "panel" ? (
            <PanelHeading group={group} />
          ) : (
            <div className="px-1.5"><GroupLabel aside={group.items.length}>{categoryInfo(group.key).many}</GroupLabel></div>
          )}
          {rows[index] > 0 ? (
            <ul className="mt-0.5 min-w-0" aria-label={categoryInfo(group.key).many}>
              {group.items.slice(0, rows[index]).map((item) => (
                <li key={item.id} className="min-w-0"><SourceRow item={item} detail={detail} /></li>
              ))}
            </ul>
          ) : null}
          {group.items.length > rows[index] ? (
            <MoreSources count={group.items.length - rows[index]} category={group.key} onOpenAll={onOpenAll} />
          ) : null}
        </section>
      ))}
    </div>
  );
}

export interface DataSourcesCollectionHomeTileProps {
  density: HomeCollectionDensity;
  /** Accessible Data Sources, already ordered (A–Z). */
  items: readonly HomeDataSourceTileItem[];
  label: string;
  empty: HomeCollectionEmptyState;
  /** Opens the Data Sources library (View all and "+N more"). */
  onOpenAll?: () => void;
}

/**
 * Grouped as the Data Sources library groups them: Databases, CSV, Files.
 * Small — the total and a labelled count per category, with View all.
 * Medium — every category with its fitted rows.
 * Large — Databases on the left, CSV and Files on the right.
 * Full width — one panel per category in equal columns, each sized to its content.
 */
export function DataSourcesCollectionHomeTile({ density, items, label, empty, onOpenAll }: DataSourcesCollectionHomeTileProps) {
  const boundsRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) {
    return <CollectionHomeTile density={density} label={label} icon={dataSourceIcon} items={[]} summary="" empty={empty} />;
  }

  const groups = groupsOf(items);
  const total = plural(items.length, "Data Source");
  const viewAll = onOpenAll ? { label: "View all", ariaLabel: "View all Data Sources", onClick: onOpenAll } : undefined;

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label}>
        <div className={`flex min-w-0 items-center justify-between gap-2`}>
          <p className="truncate luxia-type-meta" style={{ color: HT.secondary }}>{total}</p>
          {viewAll ? <OpenCue label={viewAll.label} ariaLabel={viewAll.ariaLabel} onClick={viewAll.onClick} /> : null}
        </div>
        <ul
          className="mt-2 grid min-w-0 gap-1"
          style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` }}
          aria-label="Data Sources by category"
          data-home-sources-tally=""
        >
          {groups.map((group) => {
            const info = categoryInfo(group.key);
            return (
              <li key={group.key} className="flex min-w-0 flex-col rounded-[8px] px-1.5 py-1.5" style={{ background: HT.panel }} title={categoryCount(group.items.length, group.key)}>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="inline-flex shrink-0" style={{ color: HT.icon }}><KnowledgeIcon kind={info.kind} size={13} /></span>
                  <span className="luxia-type-body-dense-strong tabular-nums" style={{ color: HT.text }}>{group.items.length}</span>
                </span>
                <span className="truncate luxia-type-meta" style={{ color: HT.secondary }}>{group.items.length === 1 ? info.one : info.many}</span>
              </li>
            );
          })}
        </ul>
      </HomeTileSurface>
    );
  }

  const summary = `${total} · A–Z by type`;

  if (density === "medium") {
    return (
      <HomeTileSurface density="medium" label={label}>
        <TileSummaryRow summary={summary} clearance="" action={viewAll} />
        <SourceGroupStack
          groups={groups}
          max={SOURCE_OFFER.medium}
          detail="dense"
          heading="label"
          onOpenAll={onOpenAll}
          className="mt-2 flex-1"
        />
      </HomeTileSurface>
    );
  }

  const wide = density === "wide";
  const database = groups.filter((group) => group.key === "database");
  const others = groups.filter((group) => group.key !== "database");
  const panel = "luxia-home-source-panel flex max-h-full min-h-0 min-w-0 flex-col self-start";

  return (
    <HomeTileSurface density="large" label={label} className="@container">
      <TileSummaryRow summary={summary} clearance="" action={viewAll} />
      {wide ? (
        <>
          {/* Equal columns, one per category; each panel fits its content. */}
          <div
            ref={boundsRef}
            className="mt-3 hidden min-h-0 flex-1 gap-3 @2xl:grid"
            style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))`, gridTemplateRows: "minmax(0, 1fr)" }}
            data-home-sources-layout="wide"
          >
            {groups.map((group) => (
              <div key={group.key} className={panel}>
                <SourceGroupStack groups={[group]} max={SOURCE_OFFER.wide} detail="usage" heading="panel" onOpenAll={onOpenAll} boundsRef={boundsRef} />
              </div>
            ))}
          </div>
          {/* Narrow containers: the categories stacked, as at Medium. */}
          <SourceGroupStack
            groups={groups}
            max={SOURCE_OFFER.wide}
            detail="usage"
            heading="label"
            onOpenAll={onOpenAll}
            className="mt-2 flex-1 @2xl:hidden"
          />
        </>
      ) : database.length > 0 && others.length > 0 ? (
        <div ref={boundsRef} className="mt-2.5 grid min-h-0 flex-1 grid-cols-2 gap-2.5" style={{ gridTemplateRows: "minmax(0, 1fr)" }} data-home-sources-layout="large">
          <div className={panel}>
            <SourceGroupStack groups={database} max={SOURCE_OFFER.large} detail="full" heading="panel" onOpenAll={onOpenAll} boundsRef={boundsRef} />
          </div>
          <div className={panel}>
            <SourceGroupStack groups={others} max={SOURCE_OFFER.large} detail="full" heading="panel" onOpenAll={onOpenAll} boundsRef={boundsRef} />
          </div>
        </div>
      ) : (
        <SourceGroupStack
          groups={groups}
          max={SOURCE_OFFER.large}
          detail="full"
          heading="label"
          onOpenAll={onOpenAll}
          className="mt-2 flex-1"
        />
      )}
    </HomeTileSurface>
  );
}

// Specific Data Source

/**
 * One Data Source, in the same pattern as the other Individual tiles (no corner badge: the tile
 * header names the family).
 * Small — the name and its category, connector or file type beside its glyph, then the shared small action.
 * Medium — the name, category · connector and glyph; what it contains (whole rows that fit); the
 *   library facts (your access, status, Constellations you can access using it) directly above the
 *   action; Open Data Source as the one primary action.
 */
export function DataSourceHomeTile({ density, item }: { density: "small" | "medium"; item: HomeDataSourceTileItem }) {
  const label = `Data Source ${item.name}`;
  const category = categoryInfo(item.category);
  const identity = [category.one, item.typeDetail !== category.one ? item.typeDetail : null, item.isPrivate ? "Private" : null]
    .filter(Boolean).join(" · ");
  const contents = item.contents?.slice(0, 4) ?? [];
  const { areaRef, capacity } = useFittingCapacity(contents.length, 0, `${item.id}|${contents.length}`);
  if (density === "small") {
    const status = [notableStatus(item), item.contentDetail].filter(Boolean).join(" · ");
    return (
      <HomeTileSurface density="small" label={label}>
        <div className="relative -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1" data-home-source-layout="small">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <KnowledgeTitleLink title={item.name} onOpen={item.onOpen} ariaLabel={item.openLabel} step="md" stretched />
              <p className="truncate luxia-type-meta" style={{ color: HT.secondary }} title={sourceSummary(item)}>{status ? `${identity} · ${status}` : identity}</p>
            </div>
            <KnowledgeGlyph kind={item.kind} size={36} tone="strong" />
          </div>
          <HomeTileSmallAction label="Open Data Source" />
        </div>
      </HomeTileSurface>
    );
  }
  // Type and connector are already in the identity line.
  const facts: Array<{ label: string; value: string }> = [
    ...(item.myAccess ? [{ label: "Your access", value: item.myAccess }] : []),
    { label: "Status", value: item.statusLabel },
    ...(item.usedBy ? [{ label: "Used by", value: plural(item.usedBy, "Constellation") }] : []),
  ];
  return (
    <HomeTileSurface density="medium" label={label}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3" data-home-source-layout="medium">
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1 pt-0.5">
            <h3 className="line-clamp-2 min-w-0 font-bold" style={homeTileTitleStyle("lg")} title={item.name}>{item.name}</h3>
            <p className="truncate luxia-type-meta" style={{ color: HT.secondary }}>{identity}</p>
          </div>
          <KnowledgeGlyph kind={item.kind} size={48} tone="strong" />
        </div>
        <div ref={areaRef} className="min-h-0 min-w-0 flex-1 overflow-hidden">
          {contents.length > 0 && capacity > 0 ? (
            <div className="border-t pt-2.5" style={{ borderColor: HT.divider }} data-home-source-contents="">
              <p className="flex min-w-0 items-baseline justify-between gap-3">
                <span className="shrink-0 luxia-type-body-dense-strong" style={{ color: HT.text }}>Contains</span>
                {item.contentDetail ? <span className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>{item.contentDetail}</span> : null}
              </p>
              <ul className="mt-1 min-w-0" aria-label={`What ${item.name} contains`}>
                {contents.slice(0, capacity).map((entry) => (
                  <li key={`${entry.label}-${entry.value}`} className="flex min-w-0 items-baseline justify-between gap-3 py-1 luxia-type-body-dense">
                    <span className="shrink-0" style={{ color: HT.secondary }}>{entry.label}</span>
                    <span className="min-w-0 truncate text-right font-semibold" style={{ color: HT.text }} title={entry.value}>{entry.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : item.contentDetail ? (
            <ContentNote>{item.contentDetail}</ContentNote>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <FactRows facts={facts} />
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`}>
            <HomeTilePrimaryAction label="Open Data Source" onClick={item.onOpen} ariaLabel={item.openLabel} emphasis="primary" />
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

function ContentNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-center gap-2 luxia-type-body-dense" style={{ color: HT.text }}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: HT.accent }} aria-hidden />
      <span className="min-w-0 truncate">{children}</span>
    </p>
  );
}

