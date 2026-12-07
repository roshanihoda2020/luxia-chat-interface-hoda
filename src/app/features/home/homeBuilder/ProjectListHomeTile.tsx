import { ChevronRight, History, Pin, UserRound } from "lucide-react";
import { HOME_PROJECTS_VIEW_COPY } from "./collections";
import { useFittingCount } from "./CollectionHomeTile";
import type { HomeProjectsView } from "./types";
import { LuxiaConstellationIcon, LuxiaDatasourceIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { NO_PROJECT_ROLE_LABEL } from "@/app/features/permissions/currentUser";
import type { HomeProjectCard, ProjectDestination } from "@/app/features/project/types";
import type { ReactNode } from "react";

import { ENABLE_PROJECT_QUICK_ACCESS, ENABLE_REFINED_HOME_PROJECT_TILES } from "../homeAskLuxiaFlags";
import {
  OpenProjectAction,
  PROJECT_PANEL_CARD,
  PROJECT_STRETCH_CONTAINER,
  PROJECT_TILE_CLASS,
  ProjectChevron,
  ProjectDescription,
  ProjectDestinations,
  ProjectQuickAccessGroup,
  type ProjectQuickAccess,
  ProjectArchivedStatus,
  ProjectPinMark,
  ProjectRole,
  ProjectTitleLink,
  ProjectTrayArt,
  ProjectUpdated,
  projectRoleOf,
  useProjectBoxSize,
} from "./ProjectHomeTile";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileSurface,
  type HomeTileDensity,
} from "./HomeTileSurface";
import {
  isNarrowCollection,
  GlyphChip,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_PANEL_BUTTON,
  HOME_TILE_ROW,
  Monogram,
  OpenCue,
  TileStat,
  plural,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_LEAD_STAGE_ART,
  HomeTileStage,
} from "./homeTileVisuals";

/**
 * Most Projects each compact size offers. The tile shows only as many as fit
 * its slot (useFittingCount); these are upper bounds, never a reason to grow.
 */
export const PROJECT_LIST_TILE_ROWS: Record<HomeTileDensity, number> = {
  small: 3,
  medium: 6,
  large: 7,
};

/** With this few Projects, Medium and Large give each one a full preview. */
const PREVIEW_UP_TO = 2;

/** The collection's own action: the Projects page, on its Pinned tab for the Pinned projects view. */
function viewAllCopy(view: HomeProjectsView) {
  return view === "pinned"
    ? { label: "View pinned projects", short: "View pinned" }
    : { label: "View all projects", short: "View all" };
}

function roleOf(project: HomeProjectCard): string | null {
  return project.viewerProjectRole === undefined ? null : project.viewerProjectRole ?? NO_PROJECT_ROLE_LABEL;
}

/** What a row says under the name on Home: the user's role, else the description. Counts live in Project Overview. */
function contextOf(project: HomeProjectCard): string {
  const role = roleOf(project);
  return role ? `Your role: ${role}` : project.description?.trim() || "";
}

function Updated({ project, long = false }: { project: HomeProjectCard; long?: boolean }) {
  return (
    <span className="shrink-0 luxia-type-caption tabular-nums" style={{ color: HT.muted }} title={`Updated ${project.updatedAt}`}>
      <span className={long ? "" : "sr-only"}>Updated </span>
      {project.updatedAt}
    </span>
  );
}

function PinMark({ project }: { project: HomeProjectCard }) {
  if (!project.isPinned) return null;
  return (
    <span className="shrink-0" style={{ color: HT.icon }} title="Pinned">
      <Pin size={12} strokeWidth={2} aria-hidden />
      <span className="sr-only">Pinned</span>
    </span>
  );
}

/** One Project as a row: its monogram, name and when it changed. */
function ProjectRow({ project, onOpen, dense = false }: { project: HomeProjectCard; onOpen: () => void; dense?: boolean }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`Open Project ${project.name}`} className={`${HOME_TILE_ROW} ${dense ? "py-1" : ""}`}>
      <Monogram name={project.name} size={dense ? 24 : 30} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={project.name}>{project.name}</span>
          <PinMark project={project} />
        </span>
        {dense ? null : (
          <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextOf(project)}>{contextOf(project)}</span>
        )}
      </span>
      <Updated project={project} />
    </button>
  );
}

/**
 * The first (or only) Project in full: identity, description and its real
 * facts. `size` sets how much of it fits (Medium lead, Large column, previews).
 */
function LeadProject({
  project,
  onOpen,
  size,
  descriptionLines,
}: {
  project: HomeProjectCard;
  onOpen: () => void;
  size: "compact" | "full";
  descriptionLines: 1 | 2 | 3;
}) {
  const description = project.description?.trim();
  const role = roleOf(project);
  const clamp = descriptionLines === 1 ? "line-clamp-1" : descriptionLines === 2 ? "line-clamp-2" : "line-clamp-3";
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open Project ${project.name}`}
      className={`${HOME_TILE_PANEL_BUTTON} h-full flex-col gap-2.5 ${size === "full" ? "p-4" : "px-3.5 py-3"}`}
      data-home-project-lead=""
    >
      <span className="flex min-w-0 items-center gap-3">
        <Monogram name={project.name} size={size === "full" ? 44 : 36} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 truncate luxia-type-title-card" style={{ color: HT.title, fontSize: 16, lineHeight: "22px" }} title={project.name}>
              {project.name}
            </span>
            <PinMark project={project} />
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <Updated project={project} long />
            {role ? (
              <span className="inline-flex min-w-0 items-center gap-1 luxia-type-caption" style={{ color: HT.muted }} title={`Your role: ${role}`}>
                <UserRound size={11} strokeWidth={2} aria-hidden className="shrink-0" />
                <span className="sr-only">Your role: </span>
                <span className="truncate">{role}</span>
              </span>
            ) : null}
          </span>
        </span>
      </span>
      {description ? (
        <span className={`block ${clamp} luxia-type-body-dense`} style={{ color: HT.secondary, overflowWrap: "anywhere" }} title={description}>
          {description}
        </span>
      ) : null}
      <span className="mt-auto flex min-w-0 items-center justify-between gap-2 border-t pt-2.5 luxia-type-caption" style={{ borderColor: HT.divider, color: HT.muted }}>
        <span className="min-w-0 truncate">Knowledge and members in the Project</span>
        <span className="shrink-0 font-semibold" style={{ color: HT.title }} aria-hidden>Open →</span>
      </span>
    </button>
  );
}

/**
 * The Projects collection at Small, Medium and Large, for any view (Pinned,
 * Recently updated, All A–Z). Full width keeps the Project-card section
 * (ProjectsPreview). The caller renders the empty state when there are none.
 *
 * Small — how many, then the first Projects by monogram and name (each opens).
 *   A single Project gets its identity and counts instead of a one-row list.
 * Medium — the first Project as a lead preview, the next ones as rows.
 * Large — lead preview on the left, the following Projects on the right.
 * One or two Projects: each gets a full preview, never a stretched list.
 */
export interface ProjectListHomeTileProps {
  view: HomeProjectsView;
  /** Every Project in the view, already ordered; the tile shows as many as fit. */
  projects: readonly HomeProjectCard[];
  /** How many Projects the view has. */
  total: number;
  /** "wide" (Full width 12 × 4) exists only in the refined design. */
  density: HomeTileDensity | "wide";
  onOpenProject: (projectId: string) => void;
  onViewAll: () => void;
  /** Two-thirds (8 × 4) layout of the Large composition (density is "large"). */
  twoThirds?: boolean;
  /** Galaxy / Constellations destinations on featured cards (refined design). */
  onNavigate?: (destination: ProjectDestination, projectId: string) => void;
  /**
   * Quick access counts for a Project (ENABLE_PROJECT_QUICK_ACCESS): featured and spotlight cards
   * then list Constellations and Chats instead of Galaxy / Constellations. Compact rows never do.
   */
  quickAccessFor?: (project: HomeProjectCard) => ProjectQuickAccess | undefined;
}

/** The previous design (flag off); exported for side-by-side review only. */
export function LegacyProjectListHomeTile({
  view,
  projects,
  total,
  density,
  onOpenProject,
  onViewAll,
  twoThirds = false,
}: ProjectListHomeTileProps & { density: HomeTileDensity }) {
  const copy = HOME_PROJECTS_VIEW_COPY[view];
  const title = copy.title;
  const preview = projects.length <= PREVIEW_UP_TO;
  const restCandidate = density === "small"
    ? Math.min(projects.length, PROJECT_LIST_TILE_ROWS.small)
    : preview ? 0 : Math.min(projects.length - 1, PROJECT_LIST_TILE_ROWS[density]);
  const rest = density === "small" ? projects : projects.slice(1);
  const { areaRef, listRef, count } = useFittingCount(restCandidate, `projects|${view}|${density}|${projects.map((project) => project.id).join(",")}`);
  const shownRest = rest.slice(0, count);
  const corner = {
    icon: (size: number) => (view === "pinned"
      ? <Pin size={size} strokeWidth={2} />
      : view === "updated"
        ? <History size={size} strokeWidth={2} />
        : <LuxiaProjectsIcon size={size} color="currentColor" />),
  };
  const countLabel = view === "pinned" ? (total === 1 ? "pinned Project" : "pinned Projects") : total === 1 ? "Project" : "Projects";
  const open = (project: HomeProjectCard) => () => onOpenProject(project.id);

  if (density === "small") {
    if (projects.length === 1) {
      const project = projects[0];
      return (
        <HomeTileSurface density="small" label={title} corner={corner}>
          <div className={`flex min-w-0 items-center justify-between gap-1.5 ${HOME_TILE_CORNER_CLEARANCE.small}`}>
            <TileStat value={total} label={countLabel} size="sm" />
            <OpenCue label={viewAllCopy(view).short} ariaLabel={viewAllCopy(view).label} onClick={onViewAll} />
          </div>
          <div className="mt-auto">
            <ProjectRow project={project} onOpen={open(project)} />
          </div>
        </HomeTileSurface>
      );
    }
    return (
      <HomeTileSurface density="small" label={title} corner={corner}>
        <div className={`flex min-w-0 items-center justify-between gap-1.5 ${HOME_TILE_CORNER_CLEARANCE.small}`} title={`${total} ${countLabel} · ${copy.orderInline}`}>
          <TileStat value={total} label={countLabel} size="sm" />
          <OpenCue label={viewAllCopy(view).short} ariaLabel={viewAllCopy(view).label} onClick={onViewAll} />
        </div>
        <div ref={areaRef} className="mt-1 min-h-0 flex-1 overflow-hidden">
          <ul ref={listRef} className="-mx-1.5 min-w-0" aria-label={title}>
            {shownRest.map((project) => (
              <li key={project.id} className="min-w-0"><ProjectRow project={project} onOpen={open(project)} dense /></li>
            ))}
          </ul>
        </div>
      </HomeTileSurface>
    );
  }

  const large = density === "large";
  const summary = `${view === "pinned" ? `${total} pinned` : plural(total, "Project")} · ${copy.orderInline}`;
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[density]}`}>
      <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }} title={summary}>{summary}</p>
      <OpenCue label={viewAllCopy(view).short} ariaLabel={viewAllCopy(view).label} onClick={onViewAll} />
    </div>
  );

  if (preview) {
    // One or two Projects: each gets its full preview. A single pinned Project
    // keeps its natural height and the rest of the card invites more pins.
    const single = projects.length === 1;
    return (
      <HomeTileSurface density={density} label={title} corner={corner} className="@container">
        {header}
        <ul
          className={`mt-3 grid min-w-0 gap-3 ${single ? "" : "min-h-0 flex-1"} ${large && !single ? "grid-cols-1 @sm:grid-cols-2" : "grid-cols-1"} ${!single && !large ? "grid-rows-2" : ""}`}
          aria-label={title}
          data-home-projects-layout="preview"
        >
          {projects.map((project) => (
            <li key={project.id} className="min-h-0 min-w-0">
              <LeadProject
                project={project}
                onOpen={open(project)}
                size={single ? "full" : "compact"}
                descriptionLines={single ? 2 : large ? 2 : 1}
              />
            </li>
          ))}
        </ul>
        {single ? (
          <button
            type="button"
            onClick={onViewAll}
            className={`group/more mt-3 flex min-h-[44px] w-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed px-4 py-3 text-center transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
            style={{ borderColor: HT.chipBorder }}
            data-home-projects-invite=""
          >
            <span className="luxia-type-body-dense-strong" style={{ color: HT.link }}>
              {view === "pinned" ? "Pin more Projects" : "Browse all Projects"}
            </span>
            <span className="luxia-type-caption" style={{ color: HT.muted }}>
              {view === "pinned" ? "Pin from any Project card or the Projects library." : "Every Project you can access."}
            </span>
          </button>
        ) : null}
      </HomeTileSurface>
    );
  }

  const lead = projects[0];
  const list = (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className="-mx-1.5 flex min-w-0 flex-col" aria-label={`More ${title.toLowerCase()}`}>
        {shownRest.map((project) => (
          <li key={project.id} className="min-w-0"><ProjectRow project={project} onOpen={open(project)} dense={!large} /></li>
        ))}
      </ul>
    </div>
  );

  return (
    <HomeTileSurface density={density} label={title} corner={corner} className="@container">
      {header}
      {large ? (
        <div
          className={`mt-3 grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 ${twoThirds ? "@md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] @md:gap-6" : "@sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"}`}
          data-home-projects-layout={twoThirds ? "two-thirds" : "large"}
        >
          <div className="min-h-0 min-w-0">
            <LeadProject project={lead} onOpen={open(lead)} size="full" descriptionLines={3} />
          </div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {list}
          </div>
        </div>
      ) : (
        <div className="mt-3 flex min-h-0 min-w-0 flex-1 flex-col gap-2" data-home-projects-layout="medium">
          <div className="shrink-0">
            <LeadProject project={lead} onOpen={open(lead)} size="compact" descriptionLines={1} />
          </div>
          {list}
        </div>
      )}
    </HomeTileSurface>
  );
}

// =============================================================================================
// Refined Projects collection (ENABLE_REFINED_HOME_PROJECT_TILES). The composition adapts to the
// tile size and to how many Projects the view has (projectComposition), like Recent chats, with
// a Project identity: the Project illustration on featured and tall cards, monograms on compact
// rows only. Every card / row opens its Project Overview; featured cards add labelled Galaxy /
// Constellations destinations. View all is always available (the Projects browser adds search,
// sorting and management), and the count is the real total.
// =============================================================================================

type ProjectsCollectionDensity = "small" | "medium" | "large" | "two-thirds" | "wide";

/**
 * - single: one Project in a Small tile.          - featured: one Project, vertical (Medium).
 * - spotlight: one Project, horizontal (Large+).   - stack: 2–3 stacked cards (Medium).
 * - row: 2–3 tall cards side by side.              - featured-stack: lead + 2–3 stacked cards.
 * - featured-list: lead + rows that fit.           - grid: Full width, one or two balanced rows.
 * - list: rows that fit (Small, Medium with 4+).
 */
type ProjectComposition = "single" | "featured" | "spotlight" | "stack" | "row" | "featured-stack" | "featured-list" | "grid" | "list";

function projectComposition(density: ProjectsCollectionDensity, n: number): ProjectComposition {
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

/** Most Projects a list composition offers (the tile shows only as many as fit). */
const REFINED_PROJECT_OFFER: Record<ProjectsCollectionDensity, number> = { small: 3, medium: 5, large: 5, "two-thirds": 4, wide: 8 };

/**
 * Balanced rows for an adaptive card grid of at most `columns` per row (the Dashboards Full width
 * rule, extended past two rows): 1–4 → one row; 5 → 3 + 2; 6 → 3 + 3; 7 → 4 + 3; 8 → 4 + 4;
 * 9 → 3 + 3 + 3; … Fuller rows first, no empty cells.
 */
export function balancedGridRows(n: number, columns: number): number[] {
  if (n <= 0) return [];
  const cols = Math.max(1, columns);
  const count = Math.ceil(n / cols);
  const base = Math.floor(n / count);
  const extra = n % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Columns that keep each card at least `minPx` wide (1–4). */
export function adaptiveGridColumns(width: number, minPx: number, gapPx: number, max = 4): number {
  if (!width) return max;
  return Math.max(1, Math.min(max, Math.floor((width + gapPx) / (minPx + gapPx))));
}

/** Full width: as many columns as keep a Project card readable, then one or two balanced rows. */
const PROJECT_CARD_MIN_PX = 220;
const PROJECT_GAP_PX = 12;
function projectWideRows(n: number, width: number): number[] {
  const columns = Math.max(1, Math.min(4, Math.floor((width + PROJECT_GAP_PX) / (PROJECT_CARD_MIN_PX + PROJECT_GAP_PX)) || 4));
  if (n <= columns) return [n];
  const total = Math.min(n, columns * 2);
  const top = Math.min(columns, Math.ceil(total / 2));
  return [top, total - top];
}

/** What a row says under the name: the viewer's role (one rule everywhere; nothing when unknown). */
function projectContext(project: HomeProjectCard): string {
  const role = projectRoleOf(project);
  return role ? `Your role: ${role}` : "";
}

/** The Project identity chip on rows and compact cards (Luxia Project icon, quiet). */
function ProjectMark({ size, strong = false }: { size: number; strong?: boolean }) {
  return (
    <GlyphChip size={size} tone={strong ? "strong" : "default"}>
      <LuxiaProjectsIcon size={Math.round(size * 0.52)} color="currentColor" />
    </GlyphChip>
  );
}

/** The row's context line; `time` joins it below 400px (where the time column is hidden). */
function ContextLine({ project, time }: { project: HomeProjectCard; time?: string }) {
  const text = projectContext(project);
  if (!text && !time) return null;
  return (
    <span className={`mt-0.5 block min-w-0 truncate ${NARROW_WRAP} luxia-type-meta`} style={{ color: HT.secondary }}>
      {text}
      {time ? <span className="hidden @max-[25rem]:inline">{`${text ? " · " : ""}${time}`}</span> : null}
    </span>
  );
}

/** In a tile narrower than 400px, names and the role wrap to two lines instead of an ellipsis. */
const NARROW_WRAP = "@max-[25rem]:line-clamp-2 @max-[25rem]:whitespace-normal";

/**
 * One row anatomy: Project chip, bold name, "Your role: X", aligned time, chevron. One destination:
 * the Project. No row is highlighted (hover only).
 * - compact (Small): the role on a second line; no time column (the tile's order says it), so
 *   the name keeps the width.
 * - narrow (beside the lead in Large): role and time under the name instead of a time column.
 * - regular: below 400px the time moves under the name too.
 */
function RefinedProjectRow({ project, onOpen, variant }: { project: HomeProjectCard; onOpen: () => void; variant: "compact" | "regular" | "narrow" }) {
  const compact = variant === "compact";
  const narrow = variant === "narrow";
  const role = projectContext(project);
  // Compact rows keep one line; regular rows let a long role · update wrap to a second line.
  const meta = (text: string) => <span className={`block min-w-0 ${compact ? "truncate" : "mt-0.5 line-clamp-2"} luxia-type-meta`} style={{ color: HT.secondary }}>{text}</span>;
  return (
    <div
      className={`group/project ${PROJECT_STRETCH_CONTAINER} flex w-full min-w-0 items-center transition-colors hover:bg-[var(--home-tile-row-hover)] ${
        compact ? "gap-2 rounded-[8px] px-1.5 py-px" : narrow ? "gap-2.5 rounded-[12px] px-2 py-1.5" : "gap-3 rounded-[12px] px-2.5 py-2 @max-[25rem]:py-1.5"
      }`}
    >
      <ProjectMark size={compact ? 22 : narrow ? 30 : 34} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <ProjectTitleLink project={project} onOpen={onOpen} size="sm" textClass={compact ? "" : NARROW_WRAP} />
          {!compact ? <ProjectPinMark project={project} /> : null}
        </span>
        {narrow
          ? meta([role, project.updatedAt].filter(Boolean).join(" · "))
          : compact
            ? (role ? meta(role) : null)
            : (
<ContextLine project={project} time={project.updatedAt} />
            )}
      </span>
      {!narrow && !compact ? (
        <span className="w-[58px] shrink-0 text-right tabular-nums @max-[25rem]:hidden luxia-type-meta" style={{ color: HT.secondary }}>
          {project.updatedAt}
        </span>
      ) : null}
      <ProjectChevron size={compact ? 12 : 14} />
    </div>
  );
}

/** Stacked card (2–3 Projects sharing the height): chip, name, update and role, chevron. */
function ProjectStackCard({ project, onOpen, rich }: { project: HomeProjectCard; onOpen: () => void; rich: boolean }) {
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} items-center gap-3 px-3.5 py-2.5`} data-home-project-card="stack">
      <ProjectMark size={rich ? 40 : 34} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <ProjectTitleLink project={project} onOpen={onOpen} size="md" />
          <ProjectPinMark project={project} />
        </span>
        {rich ? <ProjectDescription project={project} lines={1} /> : null}
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <ProjectUpdated project={project} showPin={false} />
          <ProjectRole project={project} />
        </span>
      </span>
      <ProjectChevron size={16} />
    </div>
  );
}

/** The Project's real facts with Luxia icons and plain labels (never invented). */
function projectFacts(project: HomeProjectCard) {
  const sources = project.sourceCount ?? 0;
  return [
    { key: "constellations", icon: <LuxiaConstellationIcon size={14} color="currentColor" />, value: project.constellationCount, label: project.constellationCount === 1 ? "Constellation" : "Constellations" },
    { key: "sources", icon: <LuxiaDatasourceIcon size={14} color="currentColor" />, value: sources, label: sources === 1 ? "Data source" : "Data sources" },
    { key: "members", icon: <UserRound size={14} strokeWidth={2} />, value: project.memberCount, label: project.memberCount === 1 ? "Member" : "Members" },
  ];
}

/**
 * The facts block. "rows": one labelled fact per line (tall cards, enough height). "inline":
 * the facts on one wrapping line (compact cards). Information only — never interactive.
 */
function ProjectFactsBlock({ project, layout, max = 3 }: { project: HomeProjectCard; layout: "rows" | "inline"; max?: number }) {
  const facts = projectFacts(project).slice(0, max);
  if (layout === "inline") {
    return (
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 luxia-type-meta" style={{ color: HT.secondary }} data-home-project-facts="">
        {facts.map((fact) => (
          <span key={fact.key} className="inline-flex min-w-0 items-center gap-1">
            <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{fact.icon}</span>
            <span className="truncate"><span className="font-semibold" style={{ color: HT.text }}>{fact.value}</span>{` ${fact.label}`}</span>
          </span>
        ))}
      </span>
    );
  }
  return (
    <dl className="flex min-w-0 flex-col gap-2 rounded-[12px] px-3 py-3" style={{ background: HT.panel }} data-home-project-facts="">
      {facts.map((fact) => (
        <div key={fact.key} className="flex min-w-0 items-center gap-2" style={{ fontSize: 14, lineHeight: "20px" }}>
          <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{fact.icon}</span>
          <dt className="min-w-0 flex-1 truncate" style={{ color: HT.secondary }}>{fact.label}</dt>
          <dd className="shrink-0 font-semibold tabular-nums" style={{ color: HT.text }}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Card header shared by the collection cards: the Project chip and the name (the card's link). */
function ProjectCardHeader({ project, onOpen, chip, lines }: { project: HomeProjectCard; onOpen: () => void; chip: number; lines: 1 | 2 }) {
  return (
    <span className="flex min-w-0 items-start gap-2.5">
      <ProjectMark size={chip} />
      <span className="min-w-0 flex-1 pt-0.5"><ProjectTitleLink project={project} onOpen={onOpen} size="md" lines={lines} /></span>
      <ProjectPinMark project={project} size={13} />
    </span>
  );
}

/** Footer shared by the collection cards: role · update time, and the chevron. */
function ProjectCardFooter({ project }: { project: HomeProjectCard }) {
  const role = projectRoleOf(project);
  return (
    <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
      <span className="line-clamp-2 min-w-0 luxia-type-meta" style={{ color: HT.secondary }}>
        {[role ? `Your role: ${role}` : null, `Updated ${project.updatedAt}`].filter(Boolean).join(" · ")}
      </span>
      <ProjectChevron size={16} />
    </span>
  );
}

/**
 * Tall card (one row of 2–4 Projects). Same anatomy as every Project collection card: chip and
 * name, the description, the labelled facts (Constellations, Data sources, Members), then role ·
 * updated and the chevron. The facts fill the middle, so there is no empty gap.
 */
function ProjectTallCard({ project, onOpen, width }: { project: HomeProjectCard; onOpen: () => void; width: number }) {
  const roomy = width >= 300;
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} flex-col gap-3 px-4 py-3.5`} data-home-project-card="tall">
      <ProjectCardHeader project={project} onOpen={onOpen} chip={roomy ? 40 : 36} lines={2} />
      <ProjectDescription project={project} lines={roomy ? 3 : 2} />
      <ProjectFactsBlock project={project} layout="rows" />
      <span className="mt-auto block"><ProjectCardFooter project={project} /></span>
    </div>
  );
}

/**
 * Compact card (two rows: Full width with 5–8 Projects). The same anatomy, condensed: chip and
 * name, one line of description when there is room, the facts on one line, role · updated.
 */
function ProjectCompactCard({ project, onOpen }: { project: HomeProjectCard; onOpen: () => void }) {
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} @container/pcard flex-col justify-between gap-1.5 px-3.5 py-2.5`} data-home-project-card="compact">
      <span className="flex min-w-0 flex-col gap-1">
        <ProjectCardHeader project={project} onOpen={onOpen} chip={28} lines={1} />
        <span className="hidden @min-[13rem]/pcard:block"><ProjectDescription project={project} lines={1} /></span>
      </span>
      <ProjectFactsBlock project={project} layout="inline" max={2} />
      <ProjectCardFooter project={project} />
    </div>
  );
}

/**
 * The lead Project, vertical (Medium alone, or beside the list in Large / Two-thirds): the Project
 * illustration on a stage across the top (it takes the card's free height, as on the Chats and
 * Dashboards lead cards), the name, update and role, the description, the labelled destinations,
 * then Open project as a secondary action (the collection's job is to browse).
 */
function FeaturedProject({ project, onOpen, onNavigate, quick }: { project: HomeProjectCard; onOpen: () => void; onNavigate?: ProjectListHomeTileProps["onNavigate"]; roomy: boolean; quick?: ProjectQuickAccess }) {
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} @container/featured flex-col gap-2 px-3.5 pt-3.5 ${HOME_TILE_CTA_FOOTER}`} data-home-project-lead="">
      <HomeTileStage inset="card" min={48} max={140}><ProjectTrayArt className={HOME_TILE_LEAD_STAGE_ART} /></HomeTileStage>
      <span className="flex min-w-0 flex-col gap-1">
        <ProjectArchivedStatus project={project} />
        <span className="flex min-w-0 items-center gap-1.5">
          <ProjectTitleLink project={project} onOpen={onOpen} size="lg" lines={2} />
          <ProjectPinMark project={project} />
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <ProjectUpdated project={project} showPin={false} />
          <ProjectRole project={project} />
        </span>
      </span>
      {project.description?.trim() ? <ProjectDescription project={project} lines={2} /> : null}
      {onNavigate ? (
        <span className="block border-t pt-1.5" style={{ borderColor: HT.divider }}>
          {quick
            ? <ProjectQuickAccessGroup project={project} quick={quick} kinds={["constellations", "chats"]} onNavigate={onNavigate} heading={false} />
            : <ProjectDestinations project={project} onNavigate={onNavigate} />}
        </span>
      ) : null}
      <span className="mt-auto flex shrink-0 pt-0.5"><OpenProjectAction project={project} emphasis="secondary" /></span>
    </div>
  );
}

/**
 * The only Project in a Large / Two-thirds / Full width collection. The card is the destination,
 * so Open project is primary. With room for two columns (Two-thirds, Full width) it uses the
 * Individual Two-thirds anatomy: the Project top-left with Open project on the footer line, and
 * Quick access (with Galaxy) in a panel on the right. Narrower, the illustration sits beside a
 * top-aligned summary.
 */
function ProjectSpotlight({ project, onOpen, onNavigate, wide, twoColumn, quick }: { project: HomeProjectCard; onOpen: () => void; onNavigate?: ProjectListHomeTileProps["onNavigate"]; wide: boolean; twoColumn: boolean; quick?: ProjectQuickAccess }) {
  const meta = (
    <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
      <ProjectUpdated project={project} showPin={false} />
      <ProjectRole project={project} />
    </span>
  );
  const title = (
    <span className="flex min-w-0 items-center gap-2">
      <ProjectTitleLink project={project} onOpen={onOpen} size={twoColumn ? "hero" : "lg"} lines={2} />
      <ProjectPinMark project={project} size={14} />
    </span>
  );
  const cta = <OpenProjectAction project={project} emphasis="primary" />;
  if (twoColumn) {
    return (
      <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} grid gap-6 px-5 pt-4 ${HOME_TILE_CTA_FOOTER} ${wide ? "grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 px-7" : "grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"}`} data-home-project-lead="" data-home-project-card="spotlight">
        <div className="flex min-w-0 flex-col">
          <div className={`flex min-w-0 ${wide ? "items-center gap-6" : "flex-col"}`}>
            <ProjectTrayArt className={`-ml-1 shrink-0 ${wide ? "w-[120px]" : "w-[84px]"}`} />
            <div className={`min-w-0 ${wide ? "flex-1" : "mt-2"}`}>
              <ProjectArchivedStatus project={project} />
              {title}
              {meta}
            </div>
          </div>
          {project.description?.trim() ? <span className="mt-2.5 block"><ProjectDescription project={project} lines={2} size="md" /></span> : null}
          <span className={`mt-auto flex pt-3 ${wide ? "max-w-[22rem]" : ""}`}>{cta}</span>
        </div>
        {onNavigate ? (
          <div className="relative z-[1] flex min-w-0 flex-col self-start rounded-[12px] border px-3.5 py-3" style={{ borderColor: HT.divider, background: "var(--home-tile-bg)" }} data-home-project-quick-panel="">
            {quick
              ? <ProjectQuickAccessGroup project={project} quick={quick} kinds={["constellations", "chats", "dashboards", "vidgets"]} onNavigate={onNavigate} galaxy />
              : <ProjectDestinations project={project} onNavigate={onNavigate} layout="stacked" />}
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} items-stretch gap-6 px-6 pt-5 ${HOME_TILE_CTA_FOOTER}`} data-home-project-lead="" data-home-project-card="spotlight">
      <ProjectTrayArt className="mt-1 w-[112px] shrink-0 self-start" />
      <div className="flex min-w-0 flex-1 flex-col">
        <ProjectArchivedStatus project={project} />
        {title}
        {meta}
        {project.description?.trim() ? <span className="mt-2 block"><ProjectDescription project={project} lines={2} size="md" /></span> : null}
        {onNavigate ? (
          <span className="mt-2.5 block border-t pt-1.5" style={{ borderColor: HT.divider }}>
            {quick
              ? <ProjectQuickAccessGroup project={project} quick={quick} kinds={["constellations", "chats"]} onNavigate={onNavigate} heading={false} />
              : <ProjectDestinations project={project} onNavigate={onNavigate} />}
          </span>
        ) : null}
        <span className="mt-auto flex pt-3">{cta}</span>
      </div>
    </div>
  );
}

function RefinedProjectListHomeTile({ view, projects, total, density: baseDensity, twoThirds = false, onOpenProject, onViewAll, onNavigate, quickAccessFor }: ProjectListHomeTileProps) {
  const quickOf = (project: HomeProjectCard) => (ENABLE_PROJECT_QUICK_ACCESS && project.status !== "archived" ? quickAccessFor?.(project) : undefined);
  const box = useProjectBoxSize<HTMLDivElement>();
  const sizeDensity: ProjectsCollectionDensity = baseDensity === "large" && twoThirds ? "two-thirds" : baseDensity;
  // Narrower than a Medium tile's content (the stacked Home on a phone): use the Medium composition,
  // designed for that space, instead of squeezing a Large / Two-thirds / Full width one.
  const density: ProjectsCollectionDensity = isNarrowCollection(sizeDensity, box.w) ? "medium" : sizeDensity;
  const n = projects.length;
  const composition = projectComposition(density, n);
  const listItems = composition === "featured-list" ? projects.slice(1) : composition === "list" ? projects : [];
  const candidate = Math.min(listItems.length, REFINED_PROJECT_OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `projects-refined|${view}|${density}|${composition}|${projects.map((project) => project.id).join(",")}`);
  const copy = HOME_PROJECTS_VIEW_COPY[view];
  const title = copy.title;
  const open = (project: HomeProjectCard) => () => onOpenProject(project.id);

  const rows = composition === "grid" ? projectWideRows(n, box.w || 1200) : [];
  const shown =
    composition === "list" ? fitting
    : composition === "featured-list" ? 1 + fitting
    : composition === "grid" ? rows.reduce((sum, r) => sum + r, 0)
    : composition === "single" || composition === "featured" || composition === "spotlight" ? 1
    : n;
  const countText = view === "pinned" ? `${total} pinned` : plural(total, "Project");
  const surfaceDensity: HomeTileDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  // The real total, and View all: the Projects browser adds search, sorting and management even
  // when every Project fits here.
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3`}>
      <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>
        {density === "small" ? countText : `${countText} · ${copy.orderInline}`}
      </p>
      <OpenCue label={density === "small" ? viewAllCopy(view).short : viewAllCopy(view).label} ariaLabel={viewAllCopy(view).label} onClick={onViewAll} className="-my-1 min-h-8 shrink-0 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]" />
    </div>
  );
  const listLabel = composition === "featured-list" ? `More ${title.toLowerCase()}` : title;
  const list = (variant: "compact" | "regular" | "narrow") => (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className={`flex min-w-0 flex-col ${variant === "compact" ? "-mx-1.5 gap-px" : variant === "regular" ? "-mx-1 gap-1.5" : "-mx-1 gap-1"}`} aria-label={listLabel}>
        {listItems.slice(0, fitting).map((project) => (
          <li key={project.id} className="min-w-0"><RefinedProjectRow project={project} onOpen={open(project)} variant={variant} /></li>
        ))}
      </ul>
    </div>
  );

  let content: ReactNode;
  switch (composition) {
    case "single":
      content = (
        <div className={`group/project ${PROJECT_STRETCH_CONTAINER} flex min-w-0 flex-1 items-center gap-3 rounded-[10px] bg-[var(--home-tile-panel)] px-3 transition-colors hover:bg-[var(--home-tile-panel-hover)]`} data-home-project-lead="">
          <ProjectMark size={34} strong />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><ProjectTitleLink project={projects[0]} onOpen={open(projects[0])} size="md" lines={2} />
            {/* One meta line (role · update), so a two-line name still fits the Small card. */}
            <span className="block min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>{[projectContext(projects[0]), `Updated ${projects[0].updatedAt}`].filter(Boolean).join(" · ")}</span>
          </span>
          <ProjectChevron size={16} />
        </div>
      );
      break;
    case "featured":
      content = <FeaturedProject project={projects[0]} onOpen={open(projects[0])} onNavigate={onNavigate} roomy quick={quickOf(projects[0])} />;
      break;
    case "spotlight":
      content = <ProjectSpotlight project={projects[0]} onOpen={open(projects[0])} onNavigate={onNavigate} wide={density === "wide"} twoColumn={density === "wide" || density === "two-thirds"} quick={quickOf(projects[0])} />;
      break;
    case "stack":
      content = (
        <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
          {projects.map((project) => (
            <li key={project.id} className="flex min-h-0 min-w-0 flex-1"><ProjectStackCard project={project} onOpen={open(project)} rich={n === 2} /></li>
          ))}
        </ul>
      );
      break;
    case "row": {
      const cardW = box.w ? (box.w - (n - 1) * PROJECT_GAP_PX) / n : 0;
      content = (
        <ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label={listLabel}>
          {projects.map((project) => (
            <li key={project.id} className="flex min-h-0 min-w-0"><ProjectTallCard project={project} onOpen={open(project)} width={cardW} /></li>
          ))}
        </ul>
      );
      break;
    }
    case "featured-stack":
    case "featured-list":
      content = (
        <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 ${density === "two-thirds" ? "@md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @md:grid-rows-[minmax(0,1fr)] @md:gap-4" : "@sm:grid-cols-2 @sm:grid-rows-[minmax(0,1fr)]"}`}>
          <div className="flex min-h-0 min-w-0"><FeaturedProject project={projects[0]} onOpen={open(projects[0])} onNavigate={onNavigate} roomy={density === "two-thirds"} quick={quickOf(projects[0])} /></div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {composition === "featured-stack" ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
                {projects.slice(1).map((project) => (
                  <li key={project.id} className="flex min-h-0 min-w-0 flex-1"><ProjectStackCard project={project} onOpen={open(project)} rich={false} /></li>
                ))}
              </ul>
            ) : list(density === "large" ? "narrow" : "regular")}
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
            const items = projects.slice(start, start + size);
            start += size;
            const cardW = box.w ? (box.w - (size - 1) * PROJECT_GAP_PX) / size : 0;
            return (
              <div key={rowIndex} className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {items.map((project) => (
                  <div key={project.id} role="listitem" className="flex min-h-0 min-w-0">
                    {single
                      ? <ProjectTallCard project={project} onOpen={open(project)} width={cardW} />
                      : <ProjectCompactCard project={project} onOpen={open(project)} />}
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
      content = list(density === "small" ? "compact" : "regular");
      break;
  }

  return (
    <HomeTileSurface density={surfaceDensity} label={title} className={`@container ${PROJECT_TILE_CLASS}`}>
      {header}
      <div
        ref={box.ref}
        className={`${density === "small" ? "mt-1" : "mt-3"} flex min-h-0 min-w-0 flex-1 flex-col`}
        data-home-projects-layout={density}
        data-home-projects-composition={composition}
        data-home-projects-shown={shown}
        data-home-projects-total={total}
        data-home-project-variant="refined"
      >
        {content}
      </div>
    </HomeTileSurface>
  );
}

// Public tile: the refined design, or the previous one when the flag is off (which has no Full
// width composition; a saved Full width tile is shown as Large by saved-layout recovery).
export function ProjectListHomeTile(props: ProjectListHomeTileProps) {
  if (ENABLE_REFINED_HOME_PROJECT_TILES) return <RefinedProjectListHomeTile {...props} />;
  return <LegacyProjectListHomeTile {...props} density={props.density === "wide" ? "large" : props.density} />;
}


/**
 * Refined empty state for every Projects collection size: the empty Project illustration, a
 * short title and body from the real context (no pinned Projects, no accessible Projects), and
 * the existing action when there is one (Browse Projects, or Create a Project with permission).
 */
export function ProjectsEmptyTile({ density, label, empty }: {
  density: ProjectsCollectionDensity;
  label: string;
  /** Which Projects view is empty (the copy comes from the caller). */
  view: HomeProjectsView;
  empty: { title: string; body: string; action?: { label: string; onClick: () => void } };
}) {
  const surfaceDensity: HomeTileDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  const action = empty.action ? (
    <button
      type="button"
      onClick={empty.action.onClick}
      className={`relative z-[1] inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold leading-[18px] transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      style={{ borderColor: HT.chipBorder, color: HT.link }}
      data-home-projects-empty-action=""
    >
      {empty.action.label}
      <ChevronRight size={14} strokeWidth={2.2} aria-hidden />
    </button>
  ) : null;
  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} className={PROJECT_TILE_CLASS}>
        <div className={`flex min-h-0 min-w-0 flex-1 items-center gap-3`} data-home-projects-empty="">
          <ProjectTrayArt empty className="w-[52px]" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold" style={{ fontSize: 14, lineHeight: "19px", color: HT.text }}>{empty.title}</p>
            {empty.action ? (
              <button type="button" onClick={empty.action.onClick} className={`relative z-[1] mt-0.5 inline-flex items-center gap-1 rounded-[6px] text-[12px] font-semibold leading-4 ${HOME_TILE_FOCUS_RING}`} style={{ color: HT.link }}>
                {empty.action.label}<ChevronRight size={12} strokeWidth={2.2} aria-hidden />
              </button>
            ) : (
              <p className="line-clamp-2 luxia-type-meta" style={{ color: HT.secondary }}>{empty.body}</p>
            )}
          </div>
        </div>
      </HomeTileSurface>
    );
  }
  const wide = density === "wide" || density === "two-thirds";
  return (
    <HomeTileSurface density={surfaceDensity} label={label} className={PROJECT_TILE_CLASS}>
      <div className={`flex min-h-0 min-w-0 flex-1 items-center justify-center ${wide ? "gap-8" : "flex-col gap-3 text-center"}`} data-home-projects-empty="">
        <ProjectTrayArt empty className={wide ? "w-[150px]" : "w-[118px]"} />
        <div className={`flex min-w-0 flex-col ${wide ? "items-start" : "items-center"} gap-1.5`}>
          <p className="luxia-type-title-card" style={{ color: HT.text }}>{empty.title}</p>
          <p className="max-w-[22rem] luxia-type-body-dense" style={{ color: HT.secondary }}>{empty.body}</p>
          {action ? <div className="mt-1.5">{action}</div> : null}
        </div>
      </div>
    </HomeTileSurface>
  );
}

/**
 * The same Project collection card for the Full-tall management grid (Home): chip and name,
 * description, the labelled facts, role · updated, then its management actions (Open project,
 * Open Galaxy, Pin, options) in an action row. Only the density and the action row differ from
 * the Full width preview cards.
 */
export function ProjectManagementCard({ project, onOpen, actions, corner }: {
  project: HomeProjectCard;
  onOpen: () => void;
  actions: ReactNode;
  /** Compact controls (Pin, options) in the card's top-right corner, beside the name (four-column grid). */
  corner?: ReactNode;
}) {
  const role = projectRoleOf(project);
  const roleLine = (
    <span className="truncate luxia-type-meta" style={{ color: HT.secondary }}>
      {[role ? `Your role: ${role}` : null, `Updated ${project.updatedAt}`].filter(Boolean).join(" · ")}
    </span>
  );
  if (corner) {
    // Four-column grid card: Pin and options beside the name; one footer row (Open project, Open
    // Galaxy) that fits a 240px card; on a wide card (one Project in the row) the Project
    // illustration sits beside the details, as in the Dashboards spotlight, instead of empty space.
    return (
      <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} @container/pm flex-col gap-2.5 px-3.5 py-3.5`} data-home-project-card="management">
        <span className="flex min-w-0 items-start gap-2.5">
          <ProjectMark size={36} />
          <span className="min-w-0 flex-1 pt-0.5"><ProjectTitleLink project={project} onOpen={onOpen} size="md" lines={2} /></span>
          <span className="relative z-[2] -mr-1.5 -mt-1 flex shrink-0 items-center" data-home-project-card-corner="">{corner}</span>
        </span>
        <span className="flex min-w-0 items-center gap-8">
          <span className="flex min-w-0 flex-1 flex-col gap-2.5">
            <ProjectDescription project={project} lines={2} />
            <ProjectFactsBlock project={project} layout="inline" />
            {roleLine}
          </span>
          <ProjectTrayArt className="-my-2 mr-4 hidden w-[132px] shrink-0 @min-[40rem]/pm:block" />
        </span>
        {/* Lifted above the stretched title link, so Open Galaxy is clicked, not the card's Project link. */}
        <span className="relative z-[2] mt-auto flex min-w-0 flex-wrap items-center gap-1 border-t pt-2.5 [&>a]:px-2.5 [&>button]:px-1.5" style={{ borderColor: HT.divider }} data-home-project-card-actions="">
          {actions}
        </span>
      </div>
    );
  }
  return (
    <div className={`${PROJECT_PANEL_CARD} ${PROJECT_STRETCH_CONTAINER} flex-col gap-2.5 px-4 py-3.5`} data-home-project-card="management">
      <ProjectCardHeader project={project} onOpen={onOpen} chip={36} lines={2} />
      <ProjectDescription project={project} lines={2} />
      <ProjectFactsBlock project={project} layout="inline" />
      {roleLine}
      <span className="relative z-[2] mt-auto flex min-w-0 flex-wrap items-center gap-1.5 border-t pt-2.5" style={{ borderColor: HT.divider }}>
        {actions}
      </span>
    </div>
  );
}
