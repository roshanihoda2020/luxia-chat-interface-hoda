import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Clock3, Pin, UserRound } from "lucide-react";
import { LuxiaArrowRightIcon, LuxiaChatIcon, LuxiaConstellationIcon, LuxiaDashboardIcon, LuxiaGalaxyIcon, LuxiaProjectsIcon, LuxiaVirtualAssistantIcon } from "@/assets/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { ENABLE_PROJECT_QUICK_ACCESS, ENABLE_REFINED_HOME_PROJECT_TILES } from "../homeAskLuxiaFlags";
import { NO_PROJECT_ROLE_LABEL } from "@/app/features/permissions/currentUser";
import { ProjectDestinationActions } from "@/app/features/project/ProjectsPreview";
import type { HomeProjectCard, ProjectDestination } from "@/app/features/project/types";
import { PinButton } from "../PinButton";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileOverline,
  HomeTileStatus,
  HomeTileSurface,
  HomeTileText,
  HomeTileTitleAction,
  useHomeTileSurface,
  type HomeTileDensity,
} from "./HomeTileSurface";
import {
  CardArrow,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_STAGE_ART,
  HomeTilePrimaryAction,
  HomeTileStage,
  HomeTileSmallAction,
  KnowledgeGlyph,
  KnowledgeStack,
  Monogram,
  homeTileTitleStyle,
  knowledgeKindOf,
  type HomeTileTitleStep,
} from "./homeTileVisuals";

/** A Constellation of this Project the user already has access to (from their recent work). */
export interface ProjectHomeTileConstellation {
  id: string;
  label: string;
  typeLabel?: string;
}

interface ProjectHomeTileProps {
  project: HomeProjectCard;
  density: HomeTileDensity;
  /** Two-thirds (8 × 4) composition (density is "large"); refined design only. */
  twoThirds?: boolean;
  onOpenProject: (projectId: string) => void;
  onNavigate: (destination: ProjectDestination, projectId: string) => void;
  onTogglePin?: (projectId: string) => void;
  /** Known Constellations, listed at Large when present (never invented). */
  constellations?: readonly ProjectHomeTileConstellation[];
  onOpenConstellation?: (projectId: string, constellationId: string) => void;
  /** Quick access counts this user may see (ENABLE_PROJECT_QUICK_ACCESS); see ProjectQuickAccess. */
  quickAccess?: ProjectQuickAccess;
}

/**
 * A Quick access count: a number (0 is a real, openable "none yet"), or null when the count is not
 * available (the destination still opens, no number is shown — never invented).
 */
export type ProjectQuickCount = number | null;

/**
 * Project Quick access on Home, built by HomePage from the same authorized data as the Project
 * pages. A destination left undefined is one this user can't open from Home (hidden, not "0").
 */
export interface ProjectQuickAccess {
  constellations: ProjectQuickCount;
  chats: ProjectQuickCount;
  dashboards?: ProjectQuickCount;
  vidgets?: ProjectQuickCount;
}

function plural(count: number, singular: string, pluralLabel = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

/** Constellations shown at Large; more than this are summarised as "+N more". */
const LARGE_CONSTELLATION_ROWS = 3;

/**
 * Specific-Project Home Tile. Uses only real Project data. The outer heading
 * says "Projects" and the corner shows the Project icon, so the card starts
 * with the Project's name.
 * Small: name + counts; the whole card opens the Project.
 * Medium: name, pin and description; a facts grid (Constellations, Sources,
 *   members, your role); last update and Open Project / Open Galaxy.
 * Large: adds the Constellations you can use (with types and a link to all of
 *   them) beside the facts.
 */
/** The previous design (flag off); exported for side-by-side review only. */
export function LegacyProjectHomeTile({
  project,
  density,
  onOpenProject,
  onNavigate,
  onTogglePin,
  constellations = [],
  onOpenConstellation,
}: ProjectHomeTileProps) {
  const description = project.description?.trim();
  const counts = `${plural(project.constellationCount, "Constellation")} · ${plural(project.sourceCount ?? 0, "Data source")}`;
  const open = () => onOpenProject(project.id);
  const archived = project.status === "archived";
  const featured = useHomeTileSurface() === "featured";
  // Same purple corner as the Home Project cards.
  const corner = { icon: (size: number) => <LuxiaProjectsIcon size={size} color="currentColor" /> };

  if (density === "small") {
    // Identity first: the Project's monogram and name; one real fact under it.
    return (
      <HomeTileSurface density="small" label={`Project ${project.name}`} corner={corner}>
        <div className="flex min-h-0 min-w-0 flex-1 items-center gap-3">
          <Monogram name={project.name} size={44} />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className={HOME_TILE_CORNER_CLEARANCE.small}>
            <HomeTileTitleAction
              title={project.name}
              onOpen={open}
              ariaLabel={`Open Project ${project.name}`}
              stretched
              size="dense"
              lines={2}
            />
            </div>
            <HomeTileText>{archived ? `Archived · ${counts}` : counts}</HomeTileText>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate luxia-type-caption" style={{ color: HT.muted }}>
            <Clock3 size={12} strokeWidth={2} aria-hidden className="shrink-0" />
            <span className="truncate">{`Updated ${project.updatedAt}`}</span>
          </span>
          <CardArrow />
        </div>
      </HomeTileSurface>
    );
  }

  // Name first; Archived and the pin sit beside it, all clear of the corner.
  const titleRow = (
    <div className={`flex min-w-0 items-center justify-between gap-2 ${HOME_TILE_CORNER_CLEARANCE[density]}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Monogram name={project.name} size={density === "large" ? 44 : 40} />
        <div className="min-w-0">
          <HomeTileTitleAction title={project.name} onOpen={open} ariaLabel={`Open Project ${project.name}`} lines={2} />
          {archived ? <span className="mt-0.5 inline-block"><HomeTileStatus>Archived</HomeTileStatus></span> : null}
        </div>
      </div>
      {onTogglePin && !archived ? (
        <PinButton
          pinned={project.isPinned}
          label={project.name}
          controlSize="project"
          tone={featured ? "dark" : "light"}
          onToggle={() => onTogglePin(project.id)}
        />
      ) : null}
    </div>
  );

  // Open Project leads; Open Galaxy is the one secondary action. (Constellations are linked from Large's list.)
  const actions = (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <ProjectDestinationActions
        projectId={project.id}
        projectName={project.name}
        compact
        onOpenProject={onOpenProject}
        onNavigate={onNavigate}
      />
    </div>
  );

  const knownKinds = constellations.map((constellation) => knowledgeKindOf(constellation.typeLabel));
  const role = project.viewerProjectRole === undefined
    ? null
    : project.viewerProjectRole ?? NO_PROJECT_ROLE_LABEL;
  const updated = (
    <p className="flex min-w-0 items-center gap-1.5 luxia-type-caption" style={{ color: HT.muted }}>
      <Clock3 size={13} strokeWidth={2} aria-hidden className="shrink-0" />
      <span className="truncate">{`Updated ${project.updatedAt}`}</span>
    </p>
  );

  if (density === "medium") {
    // Three areas spread over the card: the Project, its facts, then when it changed and what to do.
    return (
      <HomeTileSurface density="medium" label={`Project ${project.name}`} corner={corner}>
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3" data-home-project-layout="medium">
          <div className="min-w-0 space-y-2.5">
            {titleRow}
            {description ? <HomeTileText lines={2}>{description}</HomeTileText> : null}
          </div>
          <div className="min-w-0 space-y-2">
            <ProjectFacts project={project} role={role} />
            {knownKinds.length > 0 ? (
              <p className="flex min-w-0 items-center justify-between gap-2 px-1 luxia-type-caption" style={{ color: HT.muted }}>
                <span className="truncate">Constellations you use</span>
                <KnowledgeStack kinds={knownKinds} total={constellations.length} max={5} size={20} label={`${constellations.length} Constellations you use, by type`} />
              </p>
            ) : null}
          </div>
          <div className="min-w-0 space-y-3">
            {updated}
            {actions}
          </div>
        </div>
      </HomeTileSurface>
    );
  }

  const shownConstellations = constellations.slice(0, LARGE_CONSTELLATION_ROWS);
  const moreConstellations = Math.max(0, project.constellationCount - shownConstellations.length);
  const constellationList = shownConstellations.length > 0 && onOpenConstellation ? (
    <div className="min-w-0">
      <p className="mb-1 luxia-type-overline-data" style={{ color: HT.muted }}>
        Constellations
      </p>
      <ul className="min-w-0 divide-y divide-[var(--home-tile-divider)]" aria-label={`Constellations in ${project.name}`}>
        {shownConstellations.map((constellation) => (
          <li key={constellation.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConstellation(project.id, constellation.id)}
              aria-label={`Open Constellation ${constellation.label}`}
              className={`relative z-[1] flex w-full min-w-0 items-center gap-2 rounded-[6px] px-1 py-1.5 text-left hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
            >
              <KnowledgeGlyph kind={knowledgeKindOf(constellation.typeLabel)} size={24} />
              <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={constellation.label}>
                {constellation.label}
              </span>
              {constellation.typeLabel ? (
                <span
                  className="shrink-0 rounded-[6px] px-1.5 py-px luxia-type-caption"
                  style={{ color: HT.secondary, background: HT.chipBg, border: `1px solid ${HT.chipBorder}` }}
                >
                  {constellation.typeLabel}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {moreConstellations > 0 ? (
        <button
          type="button"
          onClick={() => onNavigate("constellations", project.id)}
          aria-label={`View all ${project.constellationCount} Constellations in ${project.name}`}
          className={`relative z-[1] mt-1 inline-flex items-center gap-1 rounded-[6px] px-1 luxia-type-caption hover:underline ${HOME_TILE_FOCUS_RING}`}
          style={{ color: HT.link }}
        >
          {`View all ${project.constellationCount} Constellations`}
          <LuxiaArrowRightIcon size={12} color="currentColor" aria-hidden />
        </button>
      ) : null}
    </div>
  ) : null;

  return (
    <HomeTileSurface density="large" label={`Project ${project.name}`} className="@container" corner={corner}>
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-home-project-layout="large">
        {titleRow}
        {/* Side by side from a 384px card (every desktop Large); stacked on narrow phones. */}
        <div className="grid min-w-0 flex-1 grid-cols-1 content-start gap-3 @sm:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] @sm:gap-4">
          <div className="min-w-0 space-y-3">
            {description ? <HomeTileText lines={constellationList ? 2 : 3}>{description}</HomeTileText> : null}
            {constellationList}
          </div>
          <div className="min-w-0 space-y-2.5 self-start">
            <ProjectFacts project={project} role={role} layout="rows" />
            <div className="px-1">{updated}</div>
          </div>
        </div>
      </div>
      <div className="mt-3">{actions}</div>
    </HomeTileSurface>
  );
}

/**
 * The Project's real facts: Constellations, Sources, members and the viewer's
 * role (when known). Medium: a 2 × 2 grid of value-over-label pairs. Large's
 * narrower side column: label / value rows.
 */
function ProjectFacts({ project, role, layout = "grid" }: { project: HomeProjectCard; role: string | null; layout?: "grid" | "rows" }) {
  const facts = [
    { label: project.constellationCount === 1 ? "Constellation" : "Constellations", value: String(project.constellationCount) },
    { label: (project.sourceCount ?? 0) === 1 ? "Data source" : "Data sources", value: String(project.sourceCount ?? 0) },
    { label: project.memberCount === 1 ? "Member" : "Members", value: String(project.memberCount) },
    ...(role ? [{ label: "Your role", value: role }] : []),
  ];
  if (layout === "rows") {
    return (
      <dl className="flex min-w-0 flex-col gap-1.5 rounded-[10px] px-3.5 py-3" style={{ background: HT.panel }} data-home-project-facts="">
        {facts.map((fact) => (
          <div key={fact.label} className="flex min-w-0 items-baseline justify-between gap-3">
            <dt className="shrink-0 luxia-type-caption" style={{ color: HT.muted }}>{fact.label}</dt>
            <dd className="min-w-0 truncate text-right luxia-type-body-dense-strong" style={{ color: HT.text }} title={fact.value}>{fact.value}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl
      className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-2.5 rounded-[10px] px-3.5 py-3"
      style={{ background: HT.panel }}
      data-home-project-facts=""
    >
      {facts.map((fact) => (
        <div key={fact.label} className="flex min-w-0 flex-col-reverse">
          <dt className="truncate luxia-type-caption" style={{ color: HT.muted }}>{fact.label}</dt>
          <dd className="truncate luxia-type-body-dense-strong" style={{ color: HT.text }} title={fact.value}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// =============================================================================================
// Refined Project tiles (ENABLE_REFINED_HOME_PROJECT_TILES). Same design principles as the
// refined Chat tiles, with a Project identity of their own:
// - Illustration: ProjectTrayArt (the Luxia Project tray, with a small Constellation network
//   behind it) — a sibling of the Chat bubbles: same halo and layering, no decorative plus marks.
// - The saved Project name is the strongest element; a subtle PROJECT overline on individual and
//   featured cards only (collection rows rely on the section heading).
// - Navigation: the card / row opens the Project Overview (existing Open Project navigation).
//   Galaxy and Constellations are labelled destination rows that open exactly what they name
//   (existing destinations, only shown when available). No icon-only actions.
// - Pin stays a real, labelled action ("Pin" / "Pinned") on individual Medium and larger tiles;
//   elsewhere a subtle labelled status mark. Pinning also remains in the Projects library and the
//   Full-tall section.
// - Metadata icons are muted and never look like buttons. Full text tooltips only when cut off.
// =============================================================================================

/** Full text as a tooltip only when it is actually cut off (truncated or line-clamped). */
export function projectTooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    const cut = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4;
    if (cut) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

/** Live size of an element (ResizeObserver), for compositions that depend on the card's width. */
export function useProjectBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

/**
 * The Project illustration: a Project folder holding its work — two layered cards, the front one
 * with a small Constellation network (connected knowledge) — on a soft halo, in the same rounded,
 * layered family as the Chat illustration. `empty` shows the cards without content (empty
 * states). Decorative.
 */
export function ProjectTrayArt({ className = "", empty = false }: { className?: string; empty?: boolean }) {
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-home-project-art="">
      <circle cx="78" cy="50" r="46" fill="var(--home-project-art-halo, var(--luxia-opacity-brand-secondary-12))" />
      {/* Organized work held by the Project: two layered cards (the front one with a small
          Constellation network: connected knowledge, not a chart). */}
      <rect x="66" y="10" width="50" height="56" rx="11" fill="var(--luxia-purple-30)" transform="rotate(9 91 38)" />
      <rect x="40" y="14" width="52" height="58" rx="11" fill="#FFFFFF" stroke="var(--luxia-purple-20)" strokeWidth="1.2" transform="rotate(-6 66 43)" />
      {empty ? (
        <>
          <rect x="52" y="28" width="26" height="4" rx="2" fill="var(--luxia-purple-20)" transform="rotate(-6 66 43)" />
          <rect x="52" y="37" width="18" height="4" rx="2" fill="var(--luxia-purple-20)" transform="rotate(-6 66 43)" />
        </>
      ) : (
        <g transform="rotate(-6 66 43)">
          <path d="M54 44 L64 30 L78 36 L72 50 Z M64 30 L72 50" fill="none" stroke="var(--luxia-purple-30)" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="54" cy="44" r="3.4" fill="var(--luxia-purple-50)" />
          <circle cx="64" cy="30" r="4.2" fill="var(--luxia-purple-60)" />
          <circle cx="78" cy="36" r="3.4" fill="var(--luxia-purple-50)" />
          <circle cx="72" cy="50" r="3.4" fill="var(--luxia-purple-50)" />
        </g>
      )}
      {/* The Project folder in front: back tab, then the rounded front with its label slot. */}
      <path d="M22 50 a10 10 0 0 1 10 -10 H50 l8 8 H106 a10 10 0 0 1 10 10 V62 H22 Z" fill="var(--luxia-purple-70)" />
      <rect x="22" y="54" width="94" height="42" rx="12" fill="var(--luxia-purple-60)" />
      <rect x="57" y="71" width="24" height="6" rx="3" fill="var(--luxia-purple-20)" />
    </svg>
  );
}

/** Featured: a softer shadow than the Galaxy shell's and a lighter illustration halo. */
export const PROJECT_TILE_CLASS = [
  "data-[home-tile-surface=featured]:[--home-tile-shadow:0_2px_10px_rgba(16,5,32,0.16)]!",
  "data-[home-tile-surface=featured]:[--home-tile-hover-shadow:0_4px_16px_rgba(16,5,32,0.22),0_0_0_1px_rgba(198,177,245,0.24)]!",
  "data-[home-tile-surface=featured]:[--home-project-art-halo:rgba(198,177,245,0.14)]",
].join(" ");

/** Card / row whose stretched title link opens the Project; focus shows on the whole card. */
export const PROJECT_STRETCH_CONTAINER = "relative has-[[data-project-link]:focus-visible]:ring-2 has-[[data-project-link]:focus-visible]:ring-[var(--luxia-border-focus)]";
const PROJECT_STRETCH_LINK = "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";
export const PROJECT_PANEL_CARD = "group/project relative flex h-full w-full min-w-0 rounded-[14px] bg-[var(--home-tile-panel)] transition-colors hover:bg-[var(--home-tile-panel-hover)]";

type ProjectTitleSize = HomeTileTitleStep;
const projectTitleStyle = homeTileTitleStyle;

/** Cards have no "Project" eyebrow (the tile header names the family); an archived Project still says so. */
export function ProjectArchivedStatus({ project }: { project: HomeProjectCard }) {
  return project.status === "archived" ? <span className="mb-1 inline-flex"><HomeTileStatus>Archived</HomeTileStatus></span> : null;
}

/** The Project name as the card's one Project link, stretched over the whole card / row. */
export function ProjectTitleLink({ project, onOpen, size, lines = 1, textClass = "" }: { project: HomeProjectCard; onOpen: () => void; size: ProjectTitleSize; lines?: 1 | 2; textClass?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open Project ${project.name}`}
      className={`block max-w-full min-w-0 text-left font-bold ${PROJECT_STRETCH_LINK}`}
      style={projectTitleStyle(size)}
      data-project-link=""
    >
      {/* The clamp sits on the text, not the link, so the link's stretched area stays clickable. */}
      <span className={`${lines === 2 ? "line-clamp-2" : "block truncate"} ${textClass}`} onPointerEnter={projectTooltipIfCut(project.name)}>
        {project.name}
      </span>
    </button>
  );
}

function ProjectTitleText({ project, size, lines = 2 }: { project: HomeProjectCard; size: ProjectTitleSize; lines?: 1 | 2 }) {
  return (
    <h3 className={`min-w-0 font-bold ${lines === 2 ? "line-clamp-2" : "truncate"}`} style={projectTitleStyle(size)} onPointerEnter={projectTooltipIfCut(project.name)}>
      {project.name}
    </h3>
  );
}

/** The viewer's Project role, when known ("Project Owner" …). Hidden when there is none. */
export function projectRoleOf(project: HomeProjectCard): string | null {
  return project.viewerProjectRole ?? null;
}

/** Subtle pin status, with a text alternative. Not interactive. */
export function ProjectPinMark({ project, size = 12 }: { project: HomeProjectCard; size?: number }) {
  if (!project.isPinned) return null;
  return (
    <span className="inline-flex shrink-0" style={{ color: HT.muted }} role="img" aria-label="Pinned">
      <Pin size={size} strokeWidth={2} aria-hidden />
    </span>
  );
}

/** Project metadata type (12/16), the same on every tile size and family. */
const PROJECT_META = { fontSize: 12, lineHeight: "16px" } as const;

/** Clock + "Updated …" (or the bare time), with the pin status. Not interactive. */
export function ProjectUpdated({ project, form = "long", showPin = true }: { project: HomeProjectCard; form?: "long" | "short"; showPin?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2" style={{ ...PROJECT_META, color: HT.secondary }}>
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <Clock3 size={12} strokeWidth={1.75} aria-hidden style={{ color: HT.muted }} className="shrink-0" />
        <span className="truncate">{form === "long" ? `Updated ${project.updatedAt}` : project.updatedAt}</span>
      </span>
      {showPin ? <ProjectPinMark project={project} /> : null}
    </span>
  );
}

/** The viewer's role as quiet context, in the one wording used on every Project surface ("Your role: Project Owner"). */
export function ProjectRole({ project }: { project: HomeProjectCard }) {
  const role = projectRoleOf(project);
  if (!role) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" style={{ ...PROJECT_META, color: HT.secondary }} data-home-project-role="">
      <UserRound size={12} strokeWidth={1.75} aria-hidden style={{ color: HT.muted }} className="shrink-0" />
      <span className="truncate">{`Your role: ${role}`}</span>
    </span>
  );
}

/**
 * The Project description, clamped; full text on hover only when cut off.
 * `size`: "sm" (body-dense 13/18) on Small tiles and collection cards; "md" (body-small 14/20) on
 * Individual Medium / Large / Two-thirds tiles and one-item spotlights, as every family does.
 */
export function ProjectDescription({ project, lines, size = "sm" }: { project: HomeProjectCard; lines: 1 | 2 | 3; size?: "sm" | "md" }) {
  const description = project.description?.trim();
  if (!description) return null;
  const clamp = lines === 1 ? "line-clamp-1" : lines === 2 ? "line-clamp-2" : "line-clamp-3";
  return (
    <p
      className={`${clamp} min-w-0 ${size === "md" ? "luxia-type-body-small" : "luxia-type-body-dense"}`}
      style={{ color: HT.secondary, overflowWrap: "anywhere" }}
      onPointerEnter={projectTooltipIfCut(description)}
    >
      {description}
    </p>
  );
}

type DestinationLayout = "stacked" | "inline";

/**
 * A labelled destination row: icon, what it is ("Galaxy", "Constellations"), its name or count,
 * and a chevron. The whole row is one button that opens exactly that destination (existing
 * navigation). Layered above the card's stretched Project link; never nested in another control.
 */
function ProjectDestinationRow({ kind, value, icon, onClick, ariaLabel, layout }: {
  kind: string;
  value: string;
  icon: ReactNode;
  onClick?: () => void;
  ariaLabel: string;
  layout: DestinationLayout;
}) {
  const kindStyle = { fontSize: 11, lineHeight: "14px", letterSpacing: "0.02em", color: HT.secondary };
  const valueStyle = { fontSize: 13, lineHeight: "18px", color: HT.text, fontWeight: 600 };
  const inner = (
    <>
      <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{icon}</span>
      {layout === "stacked" ? (
        <span className="flex min-w-0 flex-1 flex-col text-left">
          <span style={kindStyle}>{kind}</span>
          <span className="truncate" style={valueStyle} onPointerEnter={projectTooltipIfCut(value)}>{value}</span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-1 items-baseline gap-2 text-left">
          <span className="shrink-0" style={kindStyle}>{kind}</span>
          <span className="min-w-0 truncate" style={valueStyle} onPointerEnter={projectTooltipIfCut(value)}>{value}</span>
        </span>
      )}
      {onClick ? <ChevronRight size={15} strokeWidth={2.2} aria-hidden className="shrink-0" style={{ color: HT.link }} /> : null}
    </>
  );
  const box = "-mx-1.5 flex w-[calc(100%+0.75rem)] min-w-0 items-center gap-2 rounded-[10px] px-1.5 py-1";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`relative z-[1] ${box} transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      data-home-project-nav={kind.toLowerCase()}
    >
      {inner}
    </button>
  ) : (
    <span className={box} data-home-project-info={kind.toLowerCase()}>{inner}</span>
  );
}

/**
 * The Project's Galaxy and Constellations as labelled destinations (existing navigation:
 * Galaxy, and the Project's Constellations list). Constellations without any to open is shown as
 * information only.
 */
export function ProjectDestinations({ project, onNavigate, layout = "inline" }: {
  project: HomeProjectCard;
  onNavigate?: (destination: ProjectDestination, projectId: string) => void;
  layout?: DestinationLayout;
}) {
  if (!onNavigate) return null;
  const count = project.constellationCount;
  return (
    <div className={`flex min-w-0 flex-col ${layout === "stacked" ? "gap-1" : "gap-0.5"}`} data-home-project-destinations="">
      <ProjectDestinationRow
        kind="Galaxy"
        value={`${project.name} Galaxy`}
        icon={<LuxiaGalaxyIcon size={14} color="currentColor" />}
        onClick={() => onNavigate("galaxy", project.id)}
        ariaLabel={`Open Galaxy: ${project.name} Galaxy`}
        layout={layout}
      />
      <ProjectDestinationRow
        kind="Constellations"
        value={count > 0 ? String(count) : "None yet"}
        icon={<LuxiaConstellationIcon size={14} color="currentColor" />}
        onClick={count > 0 ? () => onNavigate("constellations", project.id) : undefined}
        ariaLabel={`Open Constellations in ${project.name} (${count})`}
        layout={layout}
      />
    </div>
  );
}

const ACTION_SIZE = {
  lg: "h-11 text-[15px] leading-5",
  md: "h-10 text-[14px] leading-5",
  sm: "h-9 text-[13px] leading-[18px]",
} as const;

/**
 * Open project, with its emphasis declared by the composition (see HomeTilePrimaryAction). Without
 * `onOpen` the card's stretched title link is the Project control and this is its visible label.
 */
export function OpenProjectAction({ project, onOpen, emphasis }: { project: HomeProjectCard; onOpen?: () => void; emphasis: "primary" | "secondary" }) {
  return (
    <HomeTilePrimaryAction
      label="Open project"
      onClick={onOpen}
      ariaLabel={`Open Project ${project.name}`}
      proxy={!onOpen}
      emphasis={emphasis}
      data="data-home-project-open"
    />
  );
}

/** Pin / Pinned as a labelled toggle (existing pin preference). Never icon-only. */
export function ProjectPinToggle({ project, onToggle, size = "md" }: { project: HomeProjectCard; onToggle: () => void; size?: keyof typeof ACTION_SIZE }) {
  const pinned = project.isPinned;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={pinned}
      aria-label={`Pin ${project.name}`}
      className={`relative z-[1] inline-flex ${ACTION_SIZE[size]} ${size === "sm" ? "w-[6.5rem]" : "w-[7.25rem]"} shrink-0 items-center justify-center gap-1.5 rounded-[12px] border px-3 font-semibold transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      style={{ borderColor: HT.chipBorder, color: HT.link, background: pinned ? "var(--home-tile-panel)" : undefined }}
      data-home-project-pin={pinned ? "pinned" : "unpinned"}
    >
      <Pin size={size === "sm" ? 13 : 15} strokeWidth={2} aria-hidden fill={pinned ? "currentColor" : "none"} />
      {pinned ? "Pinned" : "Pin"}
    </button>
  );
}

/** Chevron: "opens the Project" (decorative; the stretched title link is the control). */
export function ProjectChevron({ size = 14 }: { size?: number }) {
  return (
    // Decorative and click-through: its hover nudge (a transform) must not lift it above the
    // card's stretched Project link and swallow the click.
    <span aria-hidden className="pointer-events-none inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2.2} className="transition-transform duration-150 group-hover/project:translate-x-0.5" />
    </span>
  );
}

type QuickKind = "constellations" | "chats" | "dashboards" | "vidgets";

const QUICK_ACCESS: Record<QuickKind, { label: string; one: string; icon: (size: number) => ReactNode }> = {
  constellations: { label: "Constellations", one: "Constellation", icon: (size) => <LuxiaConstellationIcon size={size} color="currentColor" /> },
  chats: { label: "Chats", one: "Chat", icon: (size) => <LuxiaChatIcon size={size} color="currentColor" /> },
  dashboards: { label: "Dashboards", one: "Dashboard", icon: (size) => <LuxiaDashboardIcon size={size} color="currentColor" /> },
  vidgets: { label: "Vidgets", one: "Vidget", icon: (size) => <LuxiaVirtualAssistantIcon size={size} color="currentColor" /> },
};

/** Quick access entries this user can open, in display order (hidden when not permitted). */
export function quickAccessEntries(quick: ProjectQuickAccess, kinds: readonly QuickKind[]) {
  return kinds.filter((kind) => quick[kind] !== undefined).map((kind) => ({ kind, count: quick[kind] as ProjectQuickCount }));
}

/**
 * One Quick access link: Luxia icon, label, the real count and a chevron, as one compact row.
 * Opens that Project page only (layered above the card's Project link, never nested). 0 is
 * shown as a quiet 0; an unavailable count shows no number.
 */
export function ProjectQuickLink({ kind, count, project, onNavigate }: {
  kind: QuickKind | "galaxy";
  count?: ProjectQuickCount;
  project: HomeProjectCard;
  onNavigate: (destination: ProjectDestination, projectId: string) => void;
}) {
  const galaxy = kind === "galaxy";
  const meta = galaxy ? null : QUICK_ACCESS[kind];
  const label = galaxy ? "Galaxy" : meta!.label;
  const ariaLabel = galaxy
    ? `Open Galaxy: ${project.name} Galaxy`
    : count == null
      ? `Open ${label} in ${project.name}`
      : `Open ${label} in ${project.name} (${count})`;
  const box = "-mx-1.5 flex h-8 w-[calc(100%+0.75rem)] min-w-0 items-center gap-2 rounded-[10px] px-1.5 text-left";
  const data = { "data-home-project-quick": kind, "data-home-project-quick-count": count == null ? "unavailable" : String(count) };
  if (count === 0) {
    // Nothing to open yet: plain information, no link and no chevron.
    return (
      <span className={box} {...data} data-home-project-quick-empty="">
        <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{meta!.icon(15)}</span>
        <span className="min-w-0 flex-1 truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}>{label}</span>
        <span className="shrink-0 tabular-nums" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}><span className="sr-only">{`${label}: `}</span>0</span>
        <span aria-hidden className="w-3.5 shrink-0" />
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onNavigate(kind, project.id)}
      aria-label={ariaLabel}
      className={`relative z-[1] ${box} transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      {...data}
    >
      <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.link }}>
        {galaxy ? <LuxiaGalaxyIcon size={15} color="currentColor" /> : meta!.icon(15)}
      </span>
      <span className="min-w-0 flex-1 truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.text, fontWeight: 600 }}>{label}</span>
      {count != null ? (
        <span aria-hidden className="shrink-0 tabular-nums" style={{ fontSize: 13, lineHeight: "18px", color: HT.secondary }}>{count}</span>
      ) : null}
      <ChevronRight size={14} strokeWidth={2} aria-hidden className="shrink-0" style={{ color: HT.muted }} />
    </button>
  );
}

/** "Quick access" heading: the shared tile eyebrow, labelling the Quick access group. */
function QuickAccessHeading({ id, className = "" }: { id: string; className?: string }) {
  return <HomeTileOverline id={id} className={className}>Quick access</HomeTileOverline>;
}

/**
 * Quick access group: the permitted destinations (grid or list), then Galaxy as a secondary row
 * when asked. One labelled group; each entry is its own button.
 */
export function ProjectQuickAccessGroup({ project, quick, kinds, onNavigate, columns = 1, galaxy = false, heading = true }: {
  project: HomeProjectCard;
  quick: ProjectQuickAccess;
  kinds: readonly QuickKind[];
  onNavigate: (destination: ProjectDestination, projectId: string) => void;
  columns?: 1 | 2;
  galaxy?: boolean;
  heading?: boolean;
}) {
  const id = `project-quick-${project.id}`;
  const entries = quickAccessEntries(quick, kinds);
  return (
    <div role="group" aria-labelledby={heading ? id : undefined} aria-label={heading ? undefined : `Quick access in ${project.name}`} className="min-w-0" data-home-project-quick-access="">
      {heading ? <QuickAccessHeading id={id} className="mb-1" /> : null}
      <div className={`grid min-w-0 ${columns === 2 ? "grid-cols-2 gap-x-5" : "grid-cols-1"}`}>
        {entries.map((entry) => (
          <ProjectQuickLink key={entry.kind} kind={entry.kind} count={entry.count} project={project} onNavigate={onNavigate} />
        ))}
      </div>
      {galaxy ? (
        <div className="mt-1 border-t pt-1" style={{ borderColor: HT.divider }}>
          <ProjectQuickLink kind="galaxy" project={project} onNavigate={onNavigate} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Pin as a compact corner toggle (existing pin preference): outline when not pinned, filled when
 * pinned; tooltip and accessible name "Pin project" / "Unpin project", aria-pressed, 32 px target.
 * It is the only pin indicator on the card.
 */
export function ProjectCornerPin({ project, onToggle, className = "absolute right-3 top-3" }: { project: HomeProjectCard; onToggle: () => void; className?: string }) {
  const pinned = project.isPinned;
  const action = pinned ? "Unpin project" : "Pin project";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={pinned}
          aria-label={`${action}: ${project.name}`}
          className={`${className} z-[2] inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
          style={{ color: pinned ? HT.link : HT.muted }}
          data-home-project-pin={pinned ? "pinned" : "unpinned"}
          data-home-project-pin-style="corner"
        >
          <Pin size={16} strokeWidth={2} aria-hidden fill={pinned ? "currentColor" : "none"} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{action}</TooltipContent>
    </Tooltip>
  );
}

function RefinedProjectHomeTile({
  project,
  density,
  twoThirds = false,
  onOpenProject,
  onNavigate,
  onTogglePin,
  constellations = [],
  onOpenConstellation,
  quickAccess,
}: ProjectHomeTileProps) {
  const open = () => onOpenProject(project.id);
  const archived = project.status === "archived";
  const label = `Project ${project.name}`;
  const pin = onTogglePin && !archived ? () => onTogglePin(project.id) : undefined;

  if (density === "small") {
    // A shortcut to one Project: the name (two lines when needed) and when it changed beside a
    // compact illustration, then the shared small action. The whole card opens the Project
    // Overview; its focus shows once, on the tile itself. No eyebrow: the outer header names it.
    return (
      <HomeTileSurface density="small" label={label} className={PROJECT_TILE_CLASS}>
        <div className="group/project relative -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1" data-home-project-layout="small" data-home-project-variant="refined">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1">
              <ProjectArchivedStatus project={project} />
              <ProjectTitleLink project={project} onOpen={open} size="md" lines={2} />
              <div className="mt-0.5"><ProjectUpdated project={project} /></div>
            </div>
            <ProjectTrayArt className="-mr-1 -mt-0.5 w-[54px]" />
          </div>
          <HomeTileSmallAction label="Open project" />
        </div>
      </HomeTileSurface>
    );
  }

  if (ENABLE_PROJECT_QUICK_ACCESS && quickAccess && onNavigate) {
    return (
      <QuickAccessProjectTile
        project={project}
        density={density}
        twoThirds={twoThirds}
        known={onOpenConstellation && project.constellationCount > 0 ? constellations.slice(0, 2) : []}
        onOpenConstellation={onOpenConstellation}
        quick={quickAccess}
        onOpen={open}
        onNavigate={onNavigate}
        pin={pin}
        label={label}
      />
    );
  }

  // Open project leads; Pin / Pinned is a fixed-width secondary button beside it (never wraps).
  // In the shared CTA footer, so Open project sits on the same baseline as every other tile's action.
  const actions = (size: keyof typeof ACTION_SIZE) => (
    <div className={`flex min-w-0 items-center gap-2 ${HOME_TILE_CTA_FOOTER}`} data-home-project-actions="">
      <OpenProjectAction project={project} onOpen={open} emphasis="primary" />
      {pin ? <ProjectPinToggle project={project} onToggle={pin} size={size} /> : null}
    </div>
  );
  // With a Pin button visible, the pin status isn't repeated beside the time.
  const meta = () => (
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
      <ProjectUpdated project={project} showPin={!pin} />
      <ProjectRole project={project} />
    </span>
  );
  const hasDescription = Boolean(project.description?.trim());

  if (density === "medium") {
    // Header (PROJECT, large name, update and role, illustration), a short description, the
    // labelled Galaxy / Constellations destinations, then Open project and Pin.
    return (
      <HomeTileSurface density="medium" label={label} className={PROJECT_TILE_CLASS}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between" data-home-project-layout="medium" data-home-project-variant="refined">
          <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-1.5">
              <ProjectArchivedStatus project={project} />
              <ProjectTitleText project={project} size="lg" />
              {meta()}
            </div>
            <ProjectTrayArt className="-mr-2 w-[104px]" />
          </div>
          {hasDescription ? <div className="mt-3"><ProjectDescription project={project} lines={2} size="md" /></div> : null}
          <div className="mt-3 border-t pt-2" style={{ borderColor: HT.divider }}>
            <ProjectDestinations project={project} onNavigate={onNavigate} />
          </div>
          </div>
          <div className="mt-3">{actions("md")}</div>
        </div>
      </HomeTileSurface>
    );
  }

  // Header shared by Large and Two-thirds: the illustration integrated beside PROJECT, the name,
  // update / role and the description.
  const header = (artClass: string, titleSize: ProjectTitleSize, lines: 2 | 3) => (
    <div className="flex min-w-0 items-start gap-4">
      <ProjectTrayArt className={`-ml-1 ${artClass}`} />
      <div className="min-w-0 flex-1">
        <ProjectArchivedStatus project={project} />
        <ProjectTitleText project={project} size={titleSize} />
        <div className="mt-1.5">{meta()}</div>
        {hasDescription ? <div className="mt-2"><ProjectDescription project={project} lines={lines} size="md" /></div> : null}
      </div>
    </div>
  );

  if (!twoThirds) {
    // Large: one connected composition — the Project header, its two destinations side by side
    // (Galaxy, Constellations), then Open project and Pin.
    return (
      <HomeTileSurface density="large" label={label} className={`@container ${PROJECT_TILE_CLASS}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3.5" data-home-project-layout="large" data-home-project-variant="refined">
          {header("w-[84px] @min-[30rem]:w-[112px]", "hero", 2)}
          {onNavigate ? (
            <div className="grid min-w-0 grid-cols-1 gap-2 border-t pt-3 @min-[26rem]:grid-cols-2" style={{ borderColor: HT.divider }}>
              <ProjectDestinationCard kind="galaxy" project={project} onNavigate={onNavigate} />
              <ProjectDestinationCard kind="constellations" project={project} onNavigate={onNavigate} />
            </div>
          ) : null}
          {actions("md")}
        </div>
      </HomeTileSurface>
    );
  }

  // Two-thirds: two functional areas. Left: the Project (illustration with the header,
  // description, Open project and Pin). Right: where to go — Galaxy, Constellations and the
  // Constellations this user works with in this Project (only real, matching data).
  const known = onOpenConstellation && project.constellationCount > 0 ? constellations.slice(0, 3) : [];
  return (
    <HomeTileSurface density="large" label={label} className={`@container ${PROJECT_TILE_CLASS}`}>
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @min-[33rem]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @min-[33rem]:gap-6" data-home-project-layout="two-thirds" data-home-project-variant="refined">
        <div className="flex min-w-0 flex-col justify-between gap-4">
          {header("w-[88px]", "hero", 3)}
          {actions("md")}
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-3">
          <div className="rounded-[14px] px-3 py-2" style={{ background: HT.panel }}>
            <ProjectDestinations project={project} onNavigate={onNavigate} layout="stacked" />
          </div>
          {known.length > 0 && onOpenConstellation ? <ProjectKnownConstellations project={project} constellations={known} onOpenConstellation={onOpenConstellation} /> : null}
        </div>
      </div>
    </HomeTileSurface>
  );
}

/** The Constellations this user works with in this Project (real, matching data only), each opening that Constellation. */
function ProjectKnownConstellations({ project, constellations, onOpenConstellation }: {
  project: HomeProjectCard;
  constellations: readonly ProjectHomeTileConstellation[];
  onOpenConstellation: (projectId: string, constellationId: string) => void;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1" style={{ fontSize: 12, lineHeight: "16px", color: HT.secondary }}>Constellations you use</p>
      <ul className="flex min-w-0 flex-col gap-0.5" aria-label={`Constellations you use in ${project.name}`}>
        {constellations.map((constellation) => (
          <li key={constellation.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConstellation(project.id, constellation.id)}
              aria-label={`Open Constellation: ${constellation.label}`}
              className={`relative z-[1] -mx-1.5 flex w-[calc(100%+0.75rem)] min-w-0 items-center gap-2 rounded-[10px] px-1.5 py-1 text-left transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
              data-home-project-nav="constellation"
            >
              <KnowledgeGlyph kind={knowledgeKindOf(constellation.typeLabel)} size={22} />
              <span className="min-w-0 flex-1 truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.text, fontWeight: 600 }} onPointerEnter={projectTooltipIfCut(constellation.label)}>{constellation.label}</span>
              <ChevronRight size={15} strokeWidth={2.2} aria-hidden className="shrink-0" style={{ color: HT.link }} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Medium / Large / Two-thirds with Project Quick access (ENABLE_PROJECT_QUICK_ACCESS):
 * - The Project header (PROJECT, name, update and role, description, illustration).
 * - Quick access with real, permitted counts — Medium: Constellations, Chats. Large / Two-thirds:
 *   Constellations, Chats, Dashboards, Vidgets, then Galaxy as a secondary row.
 * - Open project, full width, the one primary action.
 * - The pin as a compact corner toggle (the only pin indicator); archived Projects show the
 *   non-interactive status instead.
 */
function QuickAccessProjectTile({ project, density, twoThirds, known = [], onOpenConstellation, quick, onOpen, onNavigate, pin, label }: {
  project: HomeProjectCard;
  density: HomeTileDensity;
  twoThirds: boolean;
  /** Two-thirds: the Constellations this user works with in this Project. */
  known?: readonly ProjectHomeTileConstellation[];
  onOpenConstellation?: (projectId: string, constellationId: string) => void;
  quick: ProjectQuickAccess;
  onOpen: () => void;
  onNavigate: (destination: ProjectDestination, projectId: string) => void;
  pin?: () => void;
  label: string;
}) {
  const meta = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
      <ProjectUpdated project={project} showPin={!pin} />
      <ProjectRole project={project} />
    </span>
  );
  const cornerPin = pin ? <ProjectCornerPin project={project} onToggle={pin} /> : null;
  const openAction = <OpenProjectAction project={project} onOpen={onOpen} emphasis="primary" />;
  const hasDescription = Boolean(project.description?.trim());
  const box = useProjectBoxSize<HTMLDivElement>();

  if (density === "medium") {
    return (
      <HomeTileSurface density="medium" label={label} className={PROJECT_TILE_CLASS}>
        {cornerPin}
        <div ref={box.ref} className="flex min-h-0 min-w-0 flex-1 flex-col gap-3" data-home-project-layout="medium" data-home-project-variant="quick-access">
          {/* The Project illustration on a stage across the top (it takes the card's free height, as
              on every Medium Individual tile), then identity, description, Quick access, the action. */}
          <HomeTileStage min={64} max={140}><ProjectTrayArt className={HOME_TILE_STAGE_ART} /></HomeTileStage>
          <div className="min-w-0 space-y-1.5">
            <ProjectArchivedStatus project={project} />
            <ProjectTitleText project={project} size="lg" />
            {meta}
          </div>
          {hasDescription ? <ProjectDescription project={project} lines={2} size="md" /> : null}
          <div className="border-t pt-1.5" style={{ borderColor: HT.divider }}>
            <ProjectQuickAccessGroup project={project} quick={quick} kinds={["constellations", "chats"]} onNavigate={onNavigate} heading={false} />
          </div>
          <div className={`mt-auto flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-project-actions="">{openAction}</div>
        </div>
      </HomeTileSurface>
    );
  }

  const kinds = ["constellations", "chats", "dashboards", "vidgets"] as const;
  if (!twoThirds) {
    return (
      <HomeTileSurface density="large" label={label} className={`@container ${PROJECT_TILE_CLASS}`}>
        {cornerPin}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-2.5" data-home-project-layout="large" data-home-project-variant="quick-access">
          <div className="flex min-w-0 items-start gap-3 pr-8">
            <ProjectTrayArt className="-ml-1 w-[68px] @min-[28rem]:w-[88px]" />
            <div className="min-w-0 flex-1">
              <ProjectArchivedStatus project={project} />
              <ProjectTitleText project={project} size="hero" lines={2} />
              <div className="mt-1">{meta}</div>
              {hasDescription ? <div className="mt-1.5"><ProjectDescription project={project} lines={2} size="md" /></div> : null}
            </div>
          </div>
          <div className="border-t pt-2" style={{ borderColor: HT.divider }}>
            <ProjectQuickAccessGroup project={project} quick={quick} kinds={kinds} onNavigate={onNavigate} columns={2} galaxy />
          </div>
          <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-project-actions="">{openAction}</div>
        </div>
      </HomeTileSurface>
    );
  }

  // Two-thirds: the same two-column anatomy as the Dashboard and Vidget Two-thirds tiles. Left: the
  // Project, top-aligned (illustration, name, update and role, description, the Constellations this
  // user works with), with Open project on the shared footer line. Right: the Quick access panel,
  // sharing the top edge.
  return (
    <HomeTileSurface density="large" label={label} className={`@container ${PROJECT_TILE_CLASS}`}>
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @min-[33rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[33rem]:gap-6" data-home-project-layout="two-thirds" data-home-project-variant="quick-access">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 flex-col">
            <ProjectTrayArt className="-ml-1 -mt-1 w-[96px]" />
            <div className="mt-3"><ProjectArchivedStatus project={project} /></div>
            <ProjectTitleText project={project} size="hero" />
            <div className="mt-1.5">{meta}</div>
            {hasDescription ? <div className="mt-2"><ProjectDescription project={project} lines={2} size="md" /></div> : null}
            {known.length > 0 && onOpenConstellation ? <div className="mt-3"><ProjectKnownConstellations project={project} constellations={known} onOpenConstellation={onOpenConstellation} /></div> : null}
          </div>
          <div className={`mt-auto flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-project-actions="">{openAction}</div>
        </div>
        <div className="relative flex min-w-0 flex-col self-start rounded-[14px] px-4 py-3.5" style={{ background: HT.panel }} data-home-project-quick-panel="">
          {pin ? <ProjectCornerPin project={project} onToggle={pin} className="absolute right-2 top-2" /> : null}
          <ProjectQuickAccessGroup project={project} quick={quick} kinds={kinds} onNavigate={onNavigate} galaxy />
        </div>
      </div>
    </HomeTileSurface>
  );
}

/**
 * A destination as a small labelled card (Large): icon, what it is, its name or count, chevron.
 * One button; opens exactly that destination. Without anything to open, information only.
 */
function ProjectDestinationCard({ kind, project, onNavigate }: {
  kind: "galaxy" | "constellations";
  project: HomeProjectCard;
  onNavigate: (destination: ProjectDestination, projectId: string) => void;
}) {
  const count = project.constellationCount;
  const galaxy = kind === "galaxy";
  const value = galaxy ? `${project.name} Galaxy` : count > 0 ? String(count) : "None yet";
  const onClick = galaxy ? () => onNavigate("galaxy", project.id) : count > 0 ? () => onNavigate("constellations", project.id) : undefined;
  const inner = (
    <>
      <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>
        {galaxy ? <LuxiaGalaxyIcon size={16} color="currentColor" /> : <LuxiaConstellationIcon size={16} color="currentColor" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span style={{ fontSize: 11, lineHeight: "14px", letterSpacing: "0.02em", color: HT.secondary }}>{galaxy ? "Galaxy" : "Constellations"}</span>
        <span className="truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.text, fontWeight: 600 }} onPointerEnter={projectTooltipIfCut(value)}>{value}</span>
      </span>
      {onClick ? <ChevronRight size={15} strokeWidth={2.2} aria-hidden className="shrink-0" style={{ color: HT.link }} /> : null}
    </>
  );
  const box = "flex min-w-0 items-center gap-2.5 rounded-[12px] px-3 py-2";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-label={galaxy ? `Open Galaxy: ${project.name} Galaxy` : `Open Constellations in ${project.name} (${count})`}
      className={`relative z-[1] ${box} transition-colors hover:bg-[var(--home-tile-panel-hover)] ${HOME_TILE_FOCUS_RING}`}
      style={{ background: HT.panel }}
      data-home-project-nav={galaxy ? "galaxy" : "constellations"}
    >
      {inner}
    </button>
  ) : (
    <span className={box} style={{ background: HT.panel }} data-home-project-info="constellations">{inner}</span>
  );
}

// Public tile: the refined design, or the previous one when the flag is off.
export function ProjectHomeTile(props: ProjectHomeTileProps) {
  return ENABLE_REFINED_HOME_PROJECT_TILES ? <RefinedProjectHomeTile {...props} /> : <LegacyProjectHomeTile {...props} />;
}
