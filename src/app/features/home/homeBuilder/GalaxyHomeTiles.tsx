import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Clock3 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { LuxiaConstellationIcon, LuxiaGalaxyIcon, LuxiaProjectsIcon, LuxiaSettingsIcon } from "@/assets/icons";
import { GalaxyArt, GalaxyMarkArt } from "./GalaxyArt";
import type { HomeChatActivity } from "./chatActivity";
import {
  CollectionHomeTile,
  useFittingCount,
  type HomeCollectionDensity,
  type HomeCollectionEmptyState,
} from "./CollectionHomeTile";
import {
  HT,
  HomeTileSurface,
  useHomeTileSurface,
  type HomeTileDensity,
} from "./HomeTileSurface";
import {
  GlyphChip,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_LEAD_STAGE_ART,
  HOME_TILE_STAGE_ART,
  HOME_TILE_START_STAGE_ART,
  HomeTilePrimaryAction,
  HomeTileSmallAction,
  HomeTileStage,
  KnowledgeStack,
  OpenCue,
  homeTileTitleStyle,
  isNarrowCollection,
  knowledgeKindOf,
  type HomeTileTitleStep,
  type HomeTileViewAll,
} from "./homeTileVisuals";
import { adaptiveGridColumns, balancedGridRows } from "./ProjectListHomeTile";

/**
 * Galaxy Home Tiles: one specific Galaxy (Small / Medium) and the Galaxies collection (Small /
 * Medium / Large / Full width), in the same anatomy as the other tile families: the Galaxy
 * illustration (GalaxyArt) on the card's stage, the name in the shared title scale, its
 * Constellations, then Open Galaxy as the primary action with Galaxy settings beside it. The family
 * label ("Galaxy" / "Galaxies") already says what it is, so a Galaxy is named by its Project. A Galaxy belongs to one Project, so everything shown is that
 * Project's real data — its name, counts, the Constellations the user can access and the
 * Project's last update — plus, when the user's recent work has it, when they last opened the
 * Galaxy itself. Project activity is always labelled as Project activity. Every route stays
 * Project-scoped (the Galaxy and the Project Overview of that Project).
 */
export interface HomeGalaxyTileItem {
  /** The Project id (one Galaxy per Project). */
  id: string;
  /** "<Project> Galaxy" (accessible names). */
  title: string;
  /** The Galaxy's own name (the primary title on every Galaxy tile). */
  galaxyName: string;
  /** Its Project (secondary context). */
  projectName: string;
  constellationCount: number;
  sourceCount: number;
  /** The Project's last update ("2h ago"). */
  projectUpdatedAt: string;
  /** Constellations of this Project the user can access (never invented). */
  constellations: ReadonlyArray<{ id: string; label: string; typeLabel?: string }>;
  /** When the user last opened this Galaxy, from their recent work; absent when unknown. */
  lastOpened?: HomeChatActivity;
  openLabel: string;
  onOpen: () => void;
  /**
   * Galaxy settings of this Project. Every Project member may open them: Project Owner and Project
   * Manager can edit ("edit"); Analyst and Member see them read-only ("view").
   */
  settings?: { mode: "edit" | "view"; onOpen: () => void };
}

const galaxyIcon = (size: number) => <LuxiaGalaxyIcon size={size} color="currentColor" />;

function plural(count: number, singular: string) {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

/**
 * The Galaxy's size in one phrase. A Galaxy with no Constellations says so in words instead of
 * "0 Constellations · 0 Data sources"; Data sources show only when there are some.
 */
export function galaxyCountsLabel(galaxy: Pick<HomeGalaxyTileItem, "constellationCount" | "sourceCount">): string {
  const sources = galaxy.sourceCount > 0 ? plural(galaxy.sourceCount, "Data source") : null;
  if (galaxy.constellationCount === 0) return ["No Constellations yet", sources].filter(Boolean).join(" · ");
  return [plural(galaxy.constellationCount, "Constellation"), sources].filter(Boolean).join(" · ");
}

/** Constellations only (the Data sources stay in the full label), for compact lines. */
function constellationsText(galaxy: HomeGalaxyTileItem) {
  return galaxy.constellationCount === 0 ? "No Constellations yet" : plural(galaxy.constellationCount, "Constellation");
}

/** When the user last opened the Galaxy, else the Project's last update (labelled as such). */
function activityOf(galaxy: HomeGalaxyTileItem): { text: string; title?: string } {
  return galaxy.lastOpened
    ? { text: galaxy.lastOpened.long, title: galaxy.lastOpened.exact }
    : { text: `Project updated ${galaxy.projectUpdatedAt}` };
}

/** Full text as a tooltip only when it is actually cut off. */
function tooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

/** Card / row whose stretched Galaxy name is its one link; focus shows on the whole card. */
const STRETCH = "relative has-[[data-galaxy-link]:focus-visible]:ring-2 has-[[data-galaxy-link]:focus-visible]:ring-[var(--luxia-border-focus)]";
const STRETCH_LINK = "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";
const PANEL = "group/galaxy relative flex h-full w-full min-w-0 rounded-[14px] bg-[var(--home-tile-panel)] transition-colors hover:bg-[var(--home-tile-panel-hover)]";
/** In a tile narrower than 400px, names and context wrap to two lines instead of an ellipsis. */
const NARROW_WRAP = "@max-[25rem]:line-clamp-2 @max-[25rem]:whitespace-normal";

/** Featured surface: the family's softer shadow (as Chat, Project and Dashboard tiles). */
const GALAXY_TILE_CLASS = [
  "data-[home-tile-surface=featured]:[--home-galaxy-art-halo:rgba(198,177,245,0.1)]",
  "data-[home-tile-surface=featured]:[--home-tile-shadow:0_2px_10px_rgba(16,5,32,0.16)]!",
  "data-[home-tile-surface=featured]:[--home-tile-hover-shadow:0_4px_16px_rgba(16,5,32,0.22),0_0_0_1px_rgba(198,177,245,0.24)]!",
].join(" ");

/** The Galaxy name as the card's one Galaxy link, stretched over the card / row. */
function GalaxyTitleLink({ galaxy, size, lines = 1, textClass = "" }: { galaxy: HomeGalaxyTileItem; size: HomeTileTitleStep; lines?: 1 | 2; textClass?: string }) {
  return (
    <button
      type="button"
      onClick={galaxy.onOpen}
      aria-label={galaxy.openLabel}
      className={`block max-w-full min-w-0 text-left font-bold ${STRETCH_LINK}`}
      style={homeTileTitleStyle(size)}
      data-galaxy-link=""
    >
      {lines === 2 ? (
        // Two lines of room: the Galaxy name, then its Project with the Project icon.
        <span className="block min-w-0">
          <span className={`block truncate ${textClass}`} onPointerEnter={tooltipIfCut(`${galaxy.galaxyName} · ${galaxy.projectName}`)}>{galaxy.galaxyName}</span>
          <GalaxyProjectLine galaxy={galaxy} />
        </span>
      ) : (
        // One line: the Galaxy name, then its Project after it on the same line (no extra height).
        <span className={`flex min-w-0 items-baseline gap-1.5 ${textClass}`} onPointerEnter={tooltipIfCut(`${galaxy.galaxyName} · ${galaxy.projectName}`)}>
          <span className="min-w-0 shrink truncate">{galaxy.galaxyName}</span>
          <span className="min-w-0 max-w-[50%] shrink-[2] truncate luxia-type-meta font-normal" style={{ color: HT.secondary }}>{galaxy.projectName}</span>
        </span>
      )}
    </button>
  );
}

/** A Galaxy's Project as secondary context: the Project icon and name. */
function GalaxyProjectLine({ galaxy }: { galaxy: HomeGalaxyTileItem }) {
  return (
    <span className="mt-0.5 flex min-w-0 items-center gap-1.5 luxia-type-meta font-normal" style={{ color: HT.secondary }} data-galaxy-project-name="">
      <LuxiaProjectsIcon size={13} color="currentColor" aria-hidden className="shrink-0" />
      <span className="truncate">{galaxy.projectName}</span>
    </span>
  );
}

/** Presentation name for a Galaxy without one of its own: "Galaxy name NN" from its id. */
export function fallbackGalaxyName(galaxyId: string | undefined, projectName: string): string {
  const n = galaxyId?.match(/(\d+)$/)?.[1];
  return n ? `Galaxy name ${n.padStart(2, "0")}` : `${projectName} Galaxy`;
}

/** The Galaxy identity chip: the compact Galaxy mark (empty when there is nothing to answer from). */
function GalaxyMark({ size, strong = false, empty = false }: { size: number; strong?: boolean; empty?: boolean }) {
  return (
    <GlyphChip size={size} tone={strong ? "strong" : "default"}>
      <GalaxyMarkArt size={Math.round(size * 0.66)} empty={empty} />
    </GlyphChip>
  );
}

/**
 * Galaxy settings beside Open Galaxy: one icon button with a tooltip. Editable for Project Owner and
 * Manager, read-only for Analyst and Member (the page itself enforces the same rule).
 */
function GalaxySettingsAction({ galaxy, showLabel = false }: { galaxy: HomeGalaxyTileItem; showLabel?: boolean }) {
  const onDark = useHomeTileSurface() === "featured";
  if (!galaxy.settings) return null;
  const label = galaxy.settings.mode === "edit" ? "Galaxy settings" : "View Galaxy settings (read-only)";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          onClick={galaxy.settings.onOpen}
          aria-label={`${label}: ${galaxy.title}`}
          className={`luxia-home-primary-cta relative z-[2] shrink-0${showLabel ? " gap-2" : " w-10 min-w-10"}${onDark ? " luxia-button--on-dark" : ""}`}
          data-home-galaxy-settings={galaxy.settings.mode}
        >
          <LuxiaSettingsIcon size={16} color="currentColor" />
          {showLabel ? "Settings" : null}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Open Galaxy (the card's primary action) with Galaxy settings beside it, on the footer line. */
function GalaxyActions({ galaxy, proxy = false, unavailableReason, settingsLabel = false }: { galaxy: HomeGalaxyTileItem; proxy?: boolean; unavailableReason?: string; settingsLabel?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2" data-home-galaxy-actions="">
      <span className="flex min-w-0 flex-1">
        {unavailableReason ? (
          <span className="min-w-0 luxia-type-body-dense" style={{ color: HT.secondary }} data-home-galaxy-unavailable="">{unavailableReason}</span>
        ) : (
          <HomeTilePrimaryAction label="Open Galaxy" onClick={proxy ? undefined : galaxy.onOpen} ariaLabel={galaxy.openLabel} proxy={proxy} emphasis="primary" data="data-home-galaxy-open" />
        )}
      </span>
      <GalaxySettingsAction galaxy={galaxy} showLabel={settingsLabel} />
    </span>
  );
}

/**
 * The Constellations a Galaxy answers from, by name: up to `max` accessible names on one wrapping
 * line, then "+N more". Says so in words when there are none, or none the user can access.
 */
function GalaxyConstellationNames({ galaxy, max = 2 }: { galaxy: HomeGalaxyTileItem; max?: number }) {
  const shown = galaxy.constellations.slice(0, max);
  const more = Math.max(0, galaxy.constellationCount - shown.length);
  return (
    <div className="min-w-0" data-home-galaxy-context="">
      <p className="flex min-w-0 items-center gap-1.5 luxia-type-metadata" style={{ color: galaxy.constellationCount === 0 ? HT.secondary : HT.text }}>
        <LuxiaConstellationIcon size={13} color="currentColor" aria-hidden className="shrink-0" />
        <span className="truncate" title={galaxyCountsLabel(galaxy)}>{constellationsText(galaxy)}</span>
      </p>
      {shown.length > 0 ? (
        <p className="mt-1 line-clamp-2 luxia-type-body-dense" style={{ color: HT.secondary }}>
          <span className="sr-only">Constellations: </span>
          {shown.map((constellation) => constellation.label).join(" · ")}
          {more > 0 ? <span className="whitespace-nowrap luxia-type-meta">{` · +${more} more`}</span> : null}
        </p>
      ) : galaxy.constellationCount > 0 ? (
        <p className="mt-1 luxia-type-meta" style={{ color: HT.secondary }}>You don't have access to these Constellations yet.</p>
      ) : null}
    </div>
  );
}

/** Decorative chevron ("opens the Galaxy"); the stretched name is the control. */
function GalaxyChevron({ size = 14 }: { size?: number }) {
  return (
    <span aria-hidden className="pointer-events-none inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2} className="transition-transform duration-150 group-hover/galaxy:translate-x-0.5" />
    </span>
  );
}

/** Clock + last opened (or Project updated). Not interactive. */
function GalaxyActivity({ galaxy }: { galaxy: HomeGalaxyTileItem }) {
  const activity = activityOf(galaxy);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 luxia-type-meta" style={{ color: HT.secondary }} title={activity.title}>
      <Clock3 size={12} strokeWidth={1.75} aria-hidden className="shrink-0" style={{ color: HT.muted }} />
      <span className="truncate">{activity.text}</span>
    </span>
  );
}

/** The Galaxy's Project Overview as a quiet link (the card already names the Project). */
function GalaxyProjectLink({ openProject }: { openProject: { ariaLabel: string; onClick: () => void } }) {
  return (
    <button
      type="button"
      onClick={openProject.onClick}
      aria-label={openProject.ariaLabel}
      className={`relative z-[1] -mx-1 inline-flex min-w-0 items-center gap-1.5 rounded-[8px] px-1 py-0.5 font-semibold transition-colors hover:bg-[var(--home-tile-row-hover)] hover:underline ${HOME_TILE_FOCUS_RING} luxia-type-meta`}
      style={{ color: HT.link }}
      data-home-galaxy-project=""
    >
      <LuxiaProjectsIcon size={13} color="currentColor" aria-hidden className="shrink-0" />
      <span className="truncate">Project overview</span>
      <ChevronRight size={12} strokeWidth={2} aria-hidden className="shrink-0" />
    </button>
  );
}

/**
 * What the Galaxy answers from, as glyphs: one per accessible Constellation (by type). When the
 * Constellations exist but none is known to this user yet, one Constellation glyph with the count;
 * nothing for an empty Galaxy.
 */
function GalaxyConstellationMarks({ galaxy, size = 20, max = 3, showMore = true }: { galaxy: HomeGalaxyTileItem; size?: number; max?: number; showMore?: boolean }) {
  const label = galaxyCountsLabel(galaxy);
  if (galaxy.constellationCount === 0) return null;
  if (galaxy.constellations.length === 0) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5" role="img" aria-label={label} title={label}>
        <GlyphChip size={size}><LuxiaConstellationIcon size={Math.round(size * 0.55)} color="currentColor" /></GlyphChip>
      </span>
    );
  }
  return (
    <KnowledgeStack
      kinds={galaxy.constellations.map((constellation) => knowledgeKindOf(constellation.typeLabel))}
      total={galaxy.constellationCount}
      max={max}
      size={size}
      label={label}
      showMore={showMore}
    />
  );
}

/** Constellation glyphs and the Constellation count on one quiet line. */
function GalaxyCounts({ galaxy, size = 22 }: { galaxy: HomeGalaxyTileItem; size?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2" data-home-galaxy-counts="">
      <GalaxyConstellationMarks galaxy={galaxy} size={size} showMore={false} />
      <span className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }} title={galaxyCountsLabel(galaxy)}>{constellationsText(galaxy)}</span>
    </span>
  );
}

// Specific Galaxy

export interface GalaxyHomeTileProps {
  density: "small" | "medium";
  galaxy: HomeGalaxyTileItem;
  /** The Galaxy's Project Overview link; omitted where the tile already sits on that Overview. */
  openProject?: { ariaLabel: string; onClick: () => void };
  /**
   * Optional (a Project Overview): `details` (Medium; real configuration, e.g. facts and a related
   * action) sits under the Constellations; `unavailableReason` (Small and Medium) replaces Open Galaxy
   * while the Galaxy has nothing to answer from, saying what it needs; `settingsLabel` (Medium) shows
   * the settings button's name next to its icon. Home leaves them unset.
   */
  details?: ReactNode;
  unavailableReason?: string;
  settingsLabel?: boolean;
}

/**
 * Small — the Galaxy's name (its Project, two lines when needed) and its last activity beside the
 *   Galaxy mark, then the shared small action. The whole card opens the Galaxy.
 * Medium — the Galaxy illustration on the stage (it takes the card's free height, so there is no
 *   dead band), the name and activity, the Constellations it answers from by name, then Open Galaxy
 *   with Galaxy settings beside it on the shared footer line.
 */
export function GalaxyHomeTile({ density, galaxy, openProject, details, unavailableReason, settingsLabel = false }: GalaxyHomeTileProps) {
  const label = `Galaxy ${galaxy.title}`;
  const empty = galaxy.constellationCount === 0;

  if (density === "small" && unavailableReason) {
    // Nothing to answer from yet: the name as text, what the Galaxy needs, and its settings.
    return (
      <HomeTileSurface density="small" label={label} className={GALAXY_TILE_CLASS}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-2" data-home-galaxy-layout="small" data-home-galaxy-unavailable="">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <h3 className="min-w-0 font-bold" style={homeTileTitleStyle("md")}><span className="block truncate">{galaxy.galaxyName}</span><GalaxyProjectLine galaxy={galaxy} /></h3>
              <p className="line-clamp-2 luxia-type-meta" style={{ color: HT.secondary }}>{unavailableReason}</p>
            </div>
            <GalaxyMark size={44} strong empty />
          </div>
          {galaxy.settings ? (
            <OpenCue
              label={galaxy.settings.mode === "edit" ? "Galaxy settings" : "View Galaxy settings"}
              ariaLabel={`${galaxy.settings.mode === "edit" ? "Galaxy settings" : "View Galaxy settings (read-only)"}: ${galaxy.title}`}
              onClick={galaxy.settings.onOpen}
              className="self-start"
            />
          ) : null}
        </div>
      </HomeTileSurface>
    );
  }

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} className={GALAXY_TILE_CLASS}>
        <div className={`group/galaxy ${STRETCH} -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1`} data-home-galaxy-layout="small">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <GalaxyTitleLink galaxy={galaxy} size="md" lines={2} />
              <GalaxyActivity galaxy={galaxy} />
            </div>
            <GalaxyMark size={44} strong empty={empty} />
          </div>
          <HomeTileSmallAction label="Open Galaxy" />
        </div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label={label} className={GALAXY_TILE_CLASS}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3" data-home-galaxy-layout="medium">
        <HomeTileStage min={72}><GalaxyArt className={HOME_TILE_STAGE_ART} empty={empty} /></HomeTileStage>
        <div className="min-w-0 space-y-1 pt-0.5">
          {unavailableReason ? (
            <h3 className="min-w-0 font-bold" style={homeTileTitleStyle("lg")}><span className="block truncate">{galaxy.galaxyName}</span><GalaxyProjectLine galaxy={galaxy} /></h3>
          ) : (
            <GalaxyTitleLink galaxy={galaxy} size="lg" lines={2} />
          )}
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
            <GalaxyActivity galaxy={galaxy} />
            {openProject ? <GalaxyProjectLink openProject={openProject} /> : null}
          </span>
        </div>
        <div className="border-t pt-2" style={{ borderColor: HT.divider }}>
          <GalaxyConstellationNames galaxy={galaxy} />
        </div>
        {details ? <div className="border-t pt-2" style={{ borderColor: HT.divider }} data-home-galaxy-details="">{details}</div> : null}
        <div className={`mt-auto ${HOME_TILE_CTA_FOOTER}`}>
          <GalaxyActions galaxy={galaxy} unavailableReason={unavailableReason} settingsLabel={settingsLabel} />
        </div>
      </div>
    </HomeTileSurface>
  );
}

// Galaxies collection

type GalaxiesComposition = "single" | "featured" | "spotlight" | "stack" | "row" | "featured-list" | "grid" | "list";

/**
 * Composition by size and count, as the other collections:
 * single (Small, 1) · featured (Medium, 1) · spotlight (Large / Full width, 1) · stack (Medium,
 * 2–3) · row (Large, 2) · featured-list (Large, 3+: the latest Galaxy beside rows that fit) ·
 * grid (Full width, 2+: one or two balanced rows, no empty cells) · list (Small, Medium 4+).
 */
function galaxiesComposition(density: HomeCollectionDensity, n: number): GalaxiesComposition {
  switch (density) {
    case "small": return n === 1 ? "single" : "list";
    case "medium": return n === 1 ? "featured" : n <= 3 ? "stack" : "list";
    case "large": return n === 1 ? "spotlight" : n === 2 ? "row" : "featured-list";
    case "wide": return n === 1 ? "spotlight" : "grid";
  }
}

const OFFER: Record<HomeCollectionDensity, number> = { small: 3, medium: 5, large: 5, wide: 8 };
const GRID_CARD_MIN_PX = 220;
const GRID_GAP_PX = 12;

/** One row: Galaxy chip, name, Constellations, the Project's update time, chevron. */
function GalaxyRow({ galaxy, variant }: { galaxy: HomeGalaxyTileItem; variant: "compact" | "regular" | "narrow" }) {
  const compact = variant === "compact";
  const narrow = variant === "narrow";
  const empty = galaxy.constellationCount === 0;
  return (
    <div
      className={`group/galaxy ${STRETCH} flex w-full min-w-0 items-center transition-colors hover:bg-[var(--home-tile-row-hover)] ${
        compact ? "gap-2 rounded-[8px] px-1.5 py-px" : narrow ? "gap-2.5 rounded-[12px] px-2 py-1.5" : "gap-3 rounded-[12px] px-2.5 py-2 @max-[25rem]:py-1.5"
      }`}
      data-home-galaxy-row=""
      data-home-galaxy-empty={empty ? "" : undefined}
    >
      <GalaxyMark size={compact ? 20 : narrow ? 30 : 34} empty={empty} />
      <span className="min-w-0 flex-1">
        <GalaxyTitleLink galaxy={galaxy} size="sm" textClass={compact ? "" : NARROW_WRAP} />
        {!compact ? (
          <span className={`mt-0.5 block truncate ${NARROW_WRAP} luxia-type-meta`} style={{ color: HT.secondary }} title={galaxyCountsLabel(galaxy)}>
            {narrow ? `${constellationsText(galaxy)} · ${galaxy.projectUpdatedAt}` : constellationsText(galaxy)}
            {narrow ? null : <span className="hidden @max-[25rem]:inline">{` · ${galaxy.projectUpdatedAt}`}</span>}
          </span>
        ) : null}
      </span>
      {compact ? (
        <span className="inline-flex shrink-0 items-center gap-1 tabular-nums luxia-type-meta" style={{ color: HT.secondary }} title={galaxyCountsLabel(galaxy)}>
          <LuxiaConstellationIcon size={12} color="currentColor" aria-hidden />
          {galaxy.constellationCount}
          <span className="sr-only"> Constellations</span>
        </span>
      ) : !narrow ? (
        <span className="w-[58px] shrink-0 text-right tabular-nums @max-[25rem]:hidden luxia-type-meta" style={{ color: HT.secondary }} title={`Project updated ${galaxy.projectUpdatedAt}`}>
          <span className="sr-only">Project updated </span>{galaxy.projectUpdatedAt}
        </span>
      ) : null}
      <GalaxyChevron size={compact ? 12 : 14} />
    </div>
  );
}

/** Stacked card (2–3 Galaxies sharing the height): mark, name, Constellations and activity, chevron. */
function GalaxyStackCard({ galaxy }: { galaxy: HomeGalaxyTileItem }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-center gap-3 px-3.5 py-2.5`} data-home-galaxy-card="stack">
      <GalaxyMark size={36} empty={galaxy.constellationCount === 0} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <GalaxyTitleLink galaxy={galaxy} size="md" />
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <GalaxyCounts galaxy={galaxy} size={18} />
          <GalaxyActivity galaxy={galaxy} />
        </span>
      </span>
      <GalaxyChevron size={16} />
    </div>
  );
}

/**
 * Grid / row card. Tall cards (one row of 2–3) put the Galaxy illustration on a stage that takes the
 * card's free height, then the name and activity; compact cards (two rows) lead with the mark. The
 * Constellations and the chevron sit at the foot.
 */
function GalaxyCard({ galaxy, tall = false }: { galaxy: HomeGalaxyTileItem; tall?: boolean }) {
  const empty = galaxy.constellationCount === 0;
  return (
    <div className={`${PANEL} ${STRETCH} flex-col justify-between ${tall ? "gap-2.5 px-3.5 pb-3 pt-3.5" : "gap-1.5 px-3.5 py-2.5"}`} data-home-galaxy-card={tall ? "tall" : "compact"}>
      {tall ? <HomeTileStage inset="card" min={48} max={150}><GalaxyArt className={HOME_TILE_LEAD_STAGE_ART} empty={empty} /></HomeTileStage> : null}
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 items-start gap-2.5">
          {tall ? null : <GalaxyMark size={28} empty={empty} />}
          <span className="min-w-0 flex-1 pt-0.5"><GalaxyTitleLink galaxy={galaxy} size="md" lines={tall ? 2 : 1} /></span>
        </span>
        <GalaxyActivity galaxy={galaxy} />
      </span>
      <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
        <GalaxyCounts galaxy={galaxy} size={20} />
        <GalaxyChevron size={16} />
      </span>
    </div>
  );
}

/**
 * The latest Galaxy, vertical (Medium alone, or beside the rows in Large): the Galaxy illustration on
 * the lead stage, the name and activity, its Constellations, then Open Galaxy and Galaxy settings —
 * the same actions as the Individual tile.
 */
function FeaturedGalaxy({ galaxy }: { galaxy: HomeGalaxyTileItem }) {
  return (
    <div className={`${PANEL} ${STRETCH} flex-col gap-2.5 px-3.5 pt-3.5 ${HOME_TILE_CTA_FOOTER}`} data-home-galaxy-lead="">
      <HomeTileStage inset="card" min={48} max={140}><GalaxyArt className={HOME_TILE_LEAD_STAGE_ART} empty={galaxy.constellationCount === 0} /></HomeTileStage>
      <span className="flex min-w-0 flex-col gap-1">
        <GalaxyTitleLink galaxy={galaxy} size="lg" lines={2} />
        <GalaxyActivity galaxy={galaxy} />
      </span>
      <span className="block border-t pt-2" style={{ borderColor: HT.divider }}><GalaxyConstellationNames galaxy={galaxy} /></span>
      <span className="mt-auto flex shrink-0"><span className="min-w-0 flex-1"><GalaxyActions galaxy={galaxy} proxy /></span></span>
    </div>
  );
}

/**
 * The only Galaxy in a Large / Full width collection: the Galaxy illustration on a start stage beside
 * the name, activity and Constellations, with Open Galaxy and Galaxy settings on the footer line.
 */
function GalaxySpotlight({ galaxy, wide }: { galaxy: HomeGalaxyTileItem; wide: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-stretch gap-6 p-3 ${HOME_TILE_CTA_FOOTER}`} data-home-galaxy-lead="" data-home-galaxy-card="spotlight">
      <div className="hidden w-[36%] shrink-0 @min-[20rem]:flex">
        <HomeTileStage placement="start" className="w-full"><GalaxyArt className={HOME_TILE_START_STAGE_ART} empty={galaxy.constellationCount === 0} /></HomeTileStage>
      </div>
      <div className={`flex min-w-0 flex-1 flex-col justify-center gap-2 py-2 pr-3 ${wide ? "max-w-[40rem]" : ""}`}>
        <GalaxyTitleLink galaxy={galaxy} size={wide ? "hero" : "lg"} lines={2} />
        <GalaxyActivity galaxy={galaxy} />
        <span className="block border-t pt-2.5" style={{ borderColor: HT.divider }}><GalaxyConstellationNames galaxy={galaxy} max={3} /></span>
        <span className={`flex pt-2 ${wide ? "max-w-[22rem]" : ""}`}><span className="min-w-0 flex-1"><GalaxyActions galaxy={galaxy} proxy /></span></span>
      </div>
    </div>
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

export interface GalaxiesCollectionHomeTileProps {
  density: HomeCollectionDensity;
  /** Accessible Galaxies, already ordered (latest Project activity first). */
  galaxies: readonly HomeGalaxyTileItem[];
  label: string;
  /** Full count line (e.g. "48 Galaxies · latest Project activity first"). */
  summary: string;
  /** Count only (e.g. "48 Galaxies"). */
  count: string;
  empty: HomeCollectionEmptyState;
  /** The collection's own action ("Browse Projects": each Project has one Galaxy, so there is no all-Galaxies page). */
  viewAll?: HomeTileViewAll;
}

/**
 * The Galaxies collection, composed by size and count (galaxiesComposition). Full width shows the
 * Galaxies that have Constellations first (the ones there is something to ask), in balanced rows.
 */
export function GalaxiesCollectionHomeTile({ density: sizeDensity, galaxies, label, summary, count, empty, viewAll }: GalaxiesCollectionHomeTileProps) {
  const box = useBoxWidth();
  const density: HomeCollectionDensity = isNarrowCollection(sizeDensity, box.w) ? "medium" : sizeDensity;
  const withConstellations = galaxies.filter((galaxy) => galaxy.constellationCount > 0);
  const n = galaxies.length;
  const composition = galaxiesComposition(density, Math.max(1, n));
  const listItems = composition === "featured-list" ? galaxies.slice(1) : composition === "list" ? galaxies : [];
  const candidate = Math.min(listItems.length, OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `galaxies-refined|${density}|${composition}|${galaxies.map((galaxy) => galaxy.id).join(",")}`);

  if (n === 0) {
    return (
      <CollectionHomeTile
        density={density}
        label={label}
        icon={galaxyIcon}
        items={[]}
        summary={summary}
        empty={empty}
        emptyArt={(className) => <GalaxyArt className={className} empty />}
      />
    );
  }

  const surfaceDensity: HomeTileDensity = density === "wide" ? "large" : density;
  const readyLine = `${withConstellations.length} with Constellations`;
  // Small: the count and the collection's action only, so nothing collides.
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3`}>
      <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }} title={`${summary} · ${readyLine}`}>
        {density === "small" || density === "medium" ? count : `${count} · ${readyLine}`}
      </p>
      {viewAll ? (
        <OpenCue
          label={density === "small" ? viewAll.shortLabel ?? viewAll.label : viewAll.label}
          ariaLabel={viewAll.ariaLabel ?? viewAll.label}
          onClick={viewAll.onClick}
          className="-my-1 min-h-8 shrink-0 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]"
        />
      ) : null}
    </div>
  );
  const listLabel = composition === "featured-list" ? `More ${label.toLowerCase()}` : label;
  const list = (variant: "compact" | "regular" | "narrow") => (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className={`flex min-w-0 flex-col ${variant === "compact" ? "-mx-1.5 gap-px" : variant === "regular" ? "-mx-1 gap-1.5" : "-mx-1 gap-1"}`} aria-label={listLabel}>
        {listItems.slice(0, fitting).map((galaxy) => (
          <li key={galaxy.id} className="min-w-0"><GalaxyRow galaxy={galaxy} variant={variant} /></li>
        ))}
      </ul>
    </div>
  );

  let content: ReactNode;
  let shown = 1;
  switch (composition) {
    case "single":
      content = (
        <div className={`group/galaxy ${STRETCH} flex min-w-0 flex-1 items-center gap-3 rounded-[10px] bg-[var(--home-tile-panel)] px-3 transition-colors hover:bg-[var(--home-tile-panel-hover)]`} data-home-galaxy-lead="">
          <GalaxyMark size={40} strong empty={galaxies[0].constellationCount === 0} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><GalaxyTitleLink galaxy={galaxies[0]} size="md" lines={2} /><span className="truncate luxia-type-meta" style={{ color: HT.secondary }}>{constellationsText(galaxies[0])}</span></span>
          <GalaxyChevron size={16} />
        </div>
      );
      break;
    case "featured":
      content = <FeaturedGalaxy galaxy={galaxies[0]} />;
      break;
    case "spotlight":
      content = <GalaxySpotlight galaxy={galaxies[0]} wide={density === "wide"} />;
      break;
    case "stack":
      shown = n;
      content = (
        <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
          {galaxies.map((galaxy) => <li key={galaxy.id} className="flex min-h-0 min-w-0 flex-1"><GalaxyStackCard galaxy={galaxy} /></li>)}
        </ul>
      );
      break;
    case "row":
      shown = n;
      content = (
        <ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label={listLabel}>
          {galaxies.map((galaxy) => <li key={galaxy.id} className="flex min-h-0 min-w-0"><GalaxyCard galaxy={galaxy} tall /></li>)}
        </ul>
      );
      break;
    case "featured-list":
      shown = 1 + fitting;
      content = (
        <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 @sm:grid-cols-2 @sm:grid-rows-[minmax(0,1fr)]">
          <div className="flex min-h-0 min-w-0"><FeaturedGalaxy galaxy={galaxies[0]} /></div>
          <div className="flex min-h-0 min-w-0 flex-col">{list("narrow")}</div>
        </div>
      );
      break;
    case "grid": {
      const pool = withConstellations.length > 0 ? withConstellations : galaxies;
      const columns = adaptiveGridColumns(box.w, GRID_CARD_MIN_PX, GRID_GAP_PX);
      const rows = balancedGridRows(Math.min(pool.length, columns * 2), columns);
      const tall = rows.length === 1;
      shown = rows.reduce((sum, r) => sum + r, 0);
      let start = 0;
      content = (
        <div className="flex min-h-0 flex-1 flex-col gap-3" role="list" aria-label={withConstellations.length > 0 ? `${label} with Constellations` : label}>
          {rows.map((size, rowIndex) => {
            const rowItems = pool.slice(start, start + size);
            start += size;
            return (
              <div key={rowIndex} className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {rowItems.map((galaxy) => <div key={galaxy.id} role="listitem" className="flex min-h-0 min-w-0"><GalaxyCard galaxy={galaxy} tall={tall} /></div>)}
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "list":
      shown = fitting;
      content = list(density === "small" ? "compact" : "regular");
      break;
  }

  return (
    <HomeTileSurface density={surfaceDensity} label={label} className={`@container ${GALAXY_TILE_CLASS}`}>
      {header}
      <div
        ref={box.ref}
        className={`${density === "small" ? "mt-1" : "mt-3"} flex min-h-0 min-w-0 flex-1 flex-col`}
        data-home-galaxies-layout={density}
        data-home-galaxies-composition={composition}
        data-home-galaxies-shown={shown}
        data-home-galaxies-total={n}
      >
        {content}
      </div>
    </HomeTileSurface>
  );
}
