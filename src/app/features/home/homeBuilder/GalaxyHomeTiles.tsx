import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Clock3 } from "lucide-react";
import { LuxiaConstellationIcon, LuxiaGalaxyIcon, LuxiaProjectsIcon } from "@/assets/icons";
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
  type HomeTileDensity,
} from "./HomeTileSurface";
import {
  GlyphChip,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_FOCUS_RING,
  HomeTilePrimaryAction,
  HomeTileSmallAction,
  KnowledgeGlyph,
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
 * Medium / Large / Full width), in the same anatomy as the other tile families: the name in the
 * shared title scale and primary text colour, the Project as context, the Galaxy icon as the
 * identity mark, one primary action. A Galaxy belongs to one Project, so everything shown is that
 * Project's real data — its name, counts, the Constellations the user can access and the
 * Project's last update — plus, when the user's recent work has it, when they last opened the
 * Galaxy itself. Project activity is always labelled as Project activity. Every route stays
 * Project-scoped (the Galaxy and the Project Overview of that Project).
 */
export interface HomeGalaxyTileItem {
  /** The Project id (one Galaxy per Project). */
  id: string;
  /** "<Project> Galaxy". */
  title: string;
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
      <span className={`${lines === 2 ? "line-clamp-2" : "block truncate"} ${textClass}`} onPointerEnter={tooltipIfCut(galaxy.title)}>{galaxy.title}</span>
    </button>
  );
}

/** The Galaxy identity chip (Luxia Galaxy icon). */
function GalaxyMark({ size, strong = false }: { size: number; strong?: boolean }) {
  return (
    <GlyphChip size={size} tone={strong ? "strong" : "default"}>
      <LuxiaGalaxyIcon size={Math.round(size * 0.52)} color="currentColor" />
    </GlyphChip>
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

/** The Galaxy's Project: a labelled link to its Project Overview, or plain context. */
function GalaxyProject({ galaxy, openProject }: { galaxy: HomeGalaxyTileItem; openProject?: { ariaLabel: string; onClick: () => void } }) {
  const inner = (
    <>
      <LuxiaProjectsIcon size={13} color="currentColor" aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate" onPointerEnter={tooltipIfCut(galaxy.projectName)}>{galaxy.projectName}</span>
    </>
  );
  if (openProject) {
    return (
      <button
        type="button"
        onClick={openProject.onClick}
        aria-label={openProject.ariaLabel}
        className={`relative z-[1] -mx-1 inline-flex max-w-[calc(100%+0.5rem)] min-w-0 items-center gap-1.5 rounded-[8px] px-1 py-0.5 font-semibold transition-colors hover:bg-[var(--home-tile-row-hover)] hover:underline ${HOME_TILE_FOCUS_RING} luxia-type-meta`}
        style={{ color: HT.link }}
        data-home-galaxy-project=""
      >
        {inner}
        <ChevronRight size={12} strokeWidth={2} aria-hidden className="shrink-0" />
      </button>
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 luxia-type-meta" style={{ color: HT.secondary }}>
      <span className="sr-only">Project: </span>
      {inner}
    </span>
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

/** Medium shows up to this many accessible Constellations; the rest are counted. */
const MEDIUM_CONSTELLATIONS = 3;

export interface GalaxyHomeTileProps {
  density: "small" | "medium";
  galaxy: HomeGalaxyTileItem;
  openProject: { ariaLabel: string; onClick: () => void };
}

/**
 * Small — the name (two lines when needed) and its last activity beside the Galaxy mark, then
 *   the shared small action. The whole card opens the Galaxy.
 * Medium — the name on the lg step with the Galaxy mark, its Project as a link (Project Overview)
 *   and its last activity; the Constellations it answers from; then Open Galaxy, the one primary
 *   action. No inner eyebrow and no corner badge: the outer header names the family.
 */
export function GalaxyHomeTile({ density, galaxy, openProject }: GalaxyHomeTileProps) {
  const label = `Galaxy ${galaxy.title}`;

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} className={GALAXY_TILE_CLASS}>
        <div className={`group/galaxy ${STRETCH} -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between rounded-[10px] p-1`} data-home-galaxy-layout="small">
          <div className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <GalaxyTitleLink galaxy={galaxy} size="md" lines={2} />
              <GalaxyActivity galaxy={galaxy} />
            </div>
            <GalaxyMark size={36} strong />
          </div>
          <HomeTileSmallAction label="Open Galaxy" />
        </div>
      </HomeTileSurface>
    );
  }

  const shown = galaxy.constellations.slice(0, MEDIUM_CONSTELLATIONS);
  const more = Math.max(0, galaxy.constellationCount - shown.length);

  return (
    <HomeTileSurface density="medium" label={label} className={GALAXY_TILE_CLASS}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3" data-home-galaxy-layout="medium">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-3">
            <div className="min-w-0 flex-1 space-y-1 pt-0.5">
              <GalaxyTitleLink galaxy={galaxy} size="lg" lines={2} />
              <div><GalaxyProject galaxy={galaxy} openProject={openProject} /></div>
              <div><GalaxyActivity galaxy={galaxy} /></div>
            </div>
            <GalaxyMark size={48} strong />
          </div>
        </div>

        {/* What the Galaxy answers from: the Project's Constellations. */}
        <div className="min-w-0 border-t pt-2.5" style={{ borderColor: HT.divider }} data-home-galaxy-context="">
          <p className="truncate" style={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, color: galaxy.constellationCount === 0 ? HT.secondary : HT.text }} title={galaxyCountsLabel(galaxy)}>
            {galaxyCountsLabel(galaxy)}
          </p>
          {shown.length > 0 ? (
            <ul className="mt-1.5 flex min-w-0 flex-col gap-1" aria-label={`Constellations in ${galaxy.title}`}>
              {shown.map((constellation) => (
                <li key={constellation.id} className="flex min-w-0 items-center gap-2">
                  <KnowledgeGlyph kind={knowledgeKindOf(constellation.typeLabel)} size={22} />
                  <span className="min-w-0 flex-1 truncate" style={{ fontSize: 13, lineHeight: "18px", color: HT.text }} onPointerEnter={tooltipIfCut(constellation.label)}>
                    {constellation.label}
                  </span>
                  {constellation.typeLabel ? <span className="shrink-0 luxia-type-meta" style={{ color: HT.secondary }}>{constellation.typeLabel}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 luxia-type-meta" style={{ color: HT.secondary }}>
              {galaxy.constellationCount === 0
                ? `Constellations added to ${galaxy.projectName} appear here.`
                : "You don't have access to this Project's Constellations yet."}
            </p>
          )}
          {shown.length > 0 && more > 0 ? <p className="mt-1 luxia-type-meta" style={{ color: HT.secondary }}>{`+${more} more`}</p> : null}
        </div>

        <div className={`flex min-w-0 ${HOME_TILE_CTA_FOOTER}`} data-home-galaxy-actions="">
          <HomeTilePrimaryAction label="Open Galaxy" onClick={galaxy.onOpen} ariaLabel={galaxy.openLabel} emphasis="primary" data="data-home-galaxy-open" />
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
      <GalaxyMark size={compact ? 20 : narrow ? 30 : 34} />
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

/** Stacked card (2–3 Galaxies sharing the height): chip, name, Project, Constellations, chevron. */
function GalaxyStackCard({ galaxy }: { galaxy: HomeGalaxyTileItem }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-center gap-3 px-3.5 py-2.5`} data-home-galaxy-card="stack">
      <GalaxyMark size={36} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <GalaxyTitleLink galaxy={galaxy} size="md" />
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <GalaxyProject galaxy={galaxy} />
          <GalaxyCounts galaxy={galaxy} size={18} />
        </span>
      </span>
      <GalaxyChevron size={16} />
    </div>
  );
}

/** Grid / row card: chip and name, Project, then the Constellations and the chevron at the foot. */
function GalaxyCard({ galaxy, tall = false }: { galaxy: HomeGalaxyTileItem; tall?: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} flex-col justify-between ${tall ? "gap-3 px-4 py-3.5" : "gap-1.5 px-3.5 py-2.5"}`} data-home-galaxy-card={tall ? "tall" : "compact"}>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 items-start gap-2.5">
          <GalaxyMark size={tall ? 38 : 28} />
          <span className="min-w-0 flex-1 pt-0.5"><GalaxyTitleLink galaxy={galaxy} size="md" lines={tall ? 2 : 1} /></span>
        </span>
        <GalaxyProject galaxy={galaxy} />
      </span>
      {tall ? <GalaxyActivity galaxy={galaxy} /> : null}
      <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
        <GalaxyCounts galaxy={galaxy} size={20} />
        <GalaxyChevron size={16} />
      </span>
    </div>
  );
}

/**
 * The latest Galaxy, vertical (Medium alone, or beside the rows in Large): a collection lead card
 * with Open Galaxy as a secondary action. The name keeps the lead-card step at every width (two
 * lines when needed); a narrow card sets the mark above the name so "<Project> Galaxy" keeps the
 * card's full width.
 */
function FeaturedGalaxy({ galaxy, roomy = true }: { galaxy: HomeGalaxyTileItem; roomy?: boolean }) {
  const box = useBoxWidth();
  const narrow = box.w > 0 && box.w < 280;
  return (
    <div ref={box.ref} className={`${PANEL} ${STRETCH} flex-col gap-2.5 px-3.5 pt-3.5 ${HOME_TILE_CTA_FOOTER}`} data-home-galaxy-lead="">
      {narrow ? <GalaxyMark size={32} strong /> : null}
      <span className="flex min-w-0 items-start gap-2">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <GalaxyTitleLink galaxy={galaxy} size="lg" lines={2} />
          <GalaxyActivity galaxy={galaxy} />
        </span>
        {narrow ? null : <GalaxyMark size={roomy ? 40 : 32} strong />}
      </span>
      <span className="flex min-w-0 flex-col gap-1.5 border-t pt-2" style={{ borderColor: HT.divider }}>
        <GalaxyProject galaxy={galaxy} />
        <GalaxyCounts galaxy={galaxy} />
      </span>
      <span className="mt-auto flex shrink-0"><HomeTilePrimaryAction label="Open Galaxy" ariaLabel={galaxy.openLabel} proxy emphasis="secondary" data="data-home-galaxy-open" /></span>
    </div>
  );
}

/**
 * The only Galaxy in a Large / Full width collection: the Galaxy mark beside a top-aligned summary,
 * with Open Galaxy on the footer line. The card is the destination, so the action is primary.
 */
function GalaxySpotlight({ galaxy, wide }: { galaxy: HomeGalaxyTileItem; wide: boolean }) {
  return (
    <div className={`${PANEL} ${STRETCH} items-stretch px-6 pt-5 ${HOME_TILE_CTA_FOOTER}`} data-home-galaxy-lead="" data-home-galaxy-card="spotlight">
      <div className={`flex w-full min-w-0 items-stretch ${wide ? "max-w-[48rem] gap-10" : "gap-6"}`}>
        <span className="mt-1 shrink-0 self-start"><GalaxyMark size={wide ? 104 : 80} strong /></span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="block"><GalaxyTitleLink galaxy={galaxy} size={wide ? "hero" : "lg"} lines={2} /></span>
          <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><GalaxyProject galaxy={galaxy} /><GalaxyActivity galaxy={galaxy} /></span>
          <span className="mt-2.5 block border-t pt-2.5" style={{ borderColor: HT.divider }}><GalaxyCounts galaxy={galaxy} /></span>
          <span className={`mt-auto flex pt-3 ${wide ? "max-w-[22rem]" : ""}`}><HomeTilePrimaryAction label="Open Galaxy" ariaLabel={galaxy.openLabel} proxy emphasis="primary" data="data-home-galaxy-open" /></span>
        </div>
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
        emptyArt={(className) => <span className={`${className} flex items-center justify-center`} aria-hidden><GalaxyMark size={56} strong /></span>}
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
          <GalaxyMark size={34} strong />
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
          <div className="flex min-h-0 min-w-0"><FeaturedGalaxy galaxy={galaxies[0]} roomy={false} /></div>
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
