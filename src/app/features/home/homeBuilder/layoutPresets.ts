/**
 * Recommended Home layouts (ENABLE_HOME_RECOMMENDED_LAYOUTS): the Luxia Default and four specialist
 * starting compositions,
 * resolved for the signed-in user from data Home already holds (so only accessible entities).
 *
 * Model
 * - A preset is a list of rows. Each row is a list of slots laid left to right on the 12-column
 *   grid; a slot lists candidate tiles and uses the first one that resolves for this user.
 * - A row lists alternative slot lists; the first alternative whose slots all resolve is used, so a
 *   row is either complete or omitted: no gaps, no unavailable tiles.
 * - Individual tiles name a semantic selector (most recent Chat, lead Project, …), never an id.
 *
 * Distinct from the Luxia Default (createDefaultHomeLayout), My Default (the user's saved layout)
 * and the current layout. Applying a preset keeps the layout from before presets (see storage
 * helpers below) and offers Undo; My Default is never touched.
 */
import { getHomeTileSizePreset } from "./grid";
import { getHomeTileDefinition } from "./registry";
import {
  HOME_LAYOUT_SCHEMA_VERSION,
  type HomeLayout,
  type HomeSections,
  type HomeTile,
  type HomeTileConfig,
  type HomeTileSize,
  type HomeTileSurfaceStyle as HomeTileSurface,
  type HomeTileTarget,
  type HomeTileType,
} from "./types";

export type HomeLayoutPresetId =
  | "essential"
  | "ai-productivity"
  | "data-insights"
  | "project-management"
  | "customer-experience";

/** Presets retired since; a saved marker pointing at one is read as the preset that absorbed it. */
const RETIRED_PRESETS: Record<string, HomeLayoutPresetId> = { "business-review": "data-insights" };

/** What a preset may use, from data already filtered to this user's access. */
export interface HomePresetContext {
  hasProjects: boolean;
  projectCount: number;
  /** Pinned Projects other than `leadProject`. */
  pinnedOthers: number;
  chatCount: number;
  dashboardCount: number;
  vidgetCount: number;
  /** At least one Luxia tool can be offered on Home (Home eligible, opened directly). */
  hasTools: boolean;
  /** The tools Home may offer as shortcuts (ids). */
  homeToolIds: readonly string[];
  /** The user can run a VerifAI review (a Project role and a usable Constellation). */
  canRunVerifai: boolean;
  /** The user's current Home sections; specialist layouts keep them (Discover is the user's choice). */
  sections: HomeSections;
  /** Home shows Discover after the tiles (returning users), so it never sits directly above the lead. */
  discoverAfterTiles?: boolean;
  /** Most recently opened accessible Chat. */
  recentChat?: HomeTileTarget;
  /** Most recently updated Project where the user is Owner or Manager, else the most recent one. */
  leadProject?: HomeTileTarget;
  /** Newest accessible Dashboard with at least one saved output, else the newest. */
  richDashboard?: HomeTileTarget;
  /** Newest Vidget the user manages, else one they review. */
  focusVidget?: HomeTileTarget;
  /** The Project of `focusVidget`. */
  vidgetProject?: HomeTileTarget;
  /** Constellations the user can chat with (Projects they can access). */
  constellationCount?: number;
  /** Pinned Project ids, in the user's order (the Pinned projects view). */
  pinnedProjectIds?: readonly string[];
}

type Selector = "recentChat" | "leadProject" | "richDashboard" | "focusVidget" | "vidgetProject";

interface TileChoice {
  type: HomeTileType;
  surface: HomeTileSurface;
  config?: HomeTileConfig;
  /** Individual tile: which entity (resolved per user). */
  select?: Selector;
  /** Fixed target that needs no data (a tool). */
  target?: HomeTileTarget;
  /** Extra condition for this choice. */
  when?: (ctx: HomePresetContext) => boolean;
}

interface Slot {
  size: HomeTileSize;
  /** Candidates, best first. */
  choices: TileChoice[];
}

export interface HomeLayoutBenefit {
  text: string;
  /** The tile type (and Projects view) that delivers it, or the Discover section. */
  shows: HomeTileType | "discover";
  view?: string;
}

export interface HomeLayoutPreset {
  id: HomeLayoutPresetId;
  name: string;
  /** One line for the gallery card. */
  summary: string;
  /** Workflow benefits for the gallery detail panel; each listed only when its tile is in the result. */
  benefits: HomeLayoutBenefit[];
  /** What the layout leads with, for the gallery ("Leads with …"). */
  leads: string;
  /** Next step when unavailable, shown under "What unlocks this". */
  unlockHint?: string;
  /** The official Luxia Default: its layout comes from createDefaultHomeLayout, not from rows. */
  official?: boolean;
  /** Why the preset can't be used by this user (shown instead of Apply), or null. */
  unavailableReason?: (ctx: HomePresetContext) => string | null;
  /**
   * The lead tile's appearance when the user's Discover section is shown above the tiles at the moment
   * the layout is applied (Featured otherwise). Chosen per layout from rendered comparisons: under the dark Discover
   * band a Featured lead stacks two dark masses, and a Soft lead reads as secondary. Applied once, at
   * apply time; showing or hiding Discover later never changes the user's tile appearances.
   */
  leadWithDiscover?: HomeTileSurface;
  /** Rows of alternative slot lists. */
  rows: Slot[][][];
}

const WRITING_ASSISTANT: HomeTileTarget = { scope: "tool", entityId: "writing-assistant" };

const hasProjects = (ctx: HomePresetContext) => ctx.hasProjects;
const hasDashboards = (ctx: HomePresetContext) => ctx.dashboardCount > 0;
const hasTools = (ctx: HomePresetContext) => ctx.hasTools;

const c = {
  projects: (view: "pinned" | "updated" | "name", surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "projects-collection", surface, config: { view }, when: (ctx) => hasProjects(ctx) && (when ? when(ctx) : true) }),
  chats: (surface: HomeTileSurface): TileChoice => ({ type: "chats-collection", surface }),
  dashboards: (surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "dashboards-collection", surface, when: (ctx) => hasDashboards(ctx) && (when ? when(ctx) : true) }),
  tools: (surface: HomeTileSurface): TileChoice => ({ type: "tools-collection", surface, when: hasTools }),
  vidgets: (surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "vidgets-collection", surface, when: (ctx) => ctx.vidgetCount > 0 && (when ? when(ctx) : true) }),
  writing: (surface: HomeTileSurface): TileChoice => ({ type: "tool", surface, target: WRITING_ASSISTANT, when: (ctx) => hasTools(ctx) && ctx.homeToolIds.includes(WRITING_ASSISTANT.entityId) }),
  project: (surface: HomeTileSurface, select: "leadProject" | "vidgetProject" = "leadProject"): TileChoice => ({ type: "project", surface, select }),
  dashboard: (surface: HomeTileSurface): TileChoice => ({ type: "dashboard", surface, select: "richDashboard" }),
  vidget: (surface: HomeTileSurface): TileChoice => ({ type: "vidget", surface, select: "focusVidget" }),
  chat: (surface: HomeTileSurface): TileChoice => ({ type: "chat", surface, select: "recentChat" }),
  constellations: (surface: HomeTileSurface): TileChoice => ({ type: "constellations-collection", surface, when: (ctx) => (ctx.constellationCount ?? 0) > 0 }),
};
const slot = (size: HomeTileSize, ...choices: TileChoice[]): Slot => ({ size, choices });

/**
 * Five layouts, each led by a different family (Tools, a Dashboard, a Project, a Vidget). A collection
 * (type + view) and an individual entity appear at most once per layout, and an individual tile never
 * sits beside or directly above/below a collection of its own family that lists it (see
 * `resolveHomeLayoutPreset`): the collection's row falls back to its next alternative, so a family's
 * collection may appear further down the page instead. Rows that can't be filled meaningfully are
 * dropped rather than filled with unrelated or duplicate tiles.
 */
export const HOME_LAYOUT_PRESETS: readonly HomeLayoutPreset[] = [
  {
    id: "essential",
    name: "Luxia Default",
    summary: "The official starting Home for everyone.",
    benefits: [
      { text: "Discover what Luxia can do", shows: "discover" },
      { text: "Open recently updated Projects", shows: "projects-collection" },
      { text: "Continue recent Chats", shows: "chats-collection" },
      { text: "Review Dashboards", shows: "dashboards-collection" },
      { text: "Open the Luxia tools", shows: "tools-collection" },
      { text: "Open a Luxia tool directly", shows: "tool" },
    ],
    leads: "Your recent work",
    official: true,
    rows: [],
  },
  {
    // Distinct from the Default: led by the tools and the single latest Chat, then the Projects and
    // the Constellations you can chat with. No Chats collection: it would repeat the latest Chat.
    id: "ai-productivity",
    leadWithDiscover: "default",
    name: "AI Productivity",
    summary: "Your Luxia tools and latest Chat first, then Projects and Constellations.",
    benefits: [
      { text: "Open the Luxia tools you use directly", shows: "tools-collection" },
      { text: "Continue your latest Chat", shows: "chat" },
      { text: "Return to recently updated Projects", shows: "projects-collection" },
      { text: "Chat with a Constellation", shows: "constellations-collection" },
    ],
    leads: "Your Luxia tools",
    unlockHint: "Ask a Project Owner to add you to their Project. Your Projects and the Constellations you can chat with then appear beside your tools.",
    unavailableReason: (ctx) => (ctx.hasTools && (ctx.hasProjects || ctx.recentChat) ? null : ctx.hasTools ? "Available once you are a member of a Project or have a recent Chat." : "Available once a Luxia tool can be opened from Home."),
    rows: [
      [
        [slot("two-thirds", c.tools("featured")), slot("medium", c.chat("default"))],
        [slot("two-thirds", c.tools("featured")), slot("medium", c.projects("updated", "default"))],
      ],
      [
        [slot("two-thirds", c.projects("updated", "default")), slot("medium", c.constellations("soft"))],
        [slot("wide", c.projects("updated", "default"))],
      ],
    ],
  },
  {
    id: "data-insights",
    leadWithDiscover: "default",
    name: "Data & Insights",
    summary: "Your key Dashboard and its saved results first.",
    benefits: [
      { text: "Open the Dashboard with your latest saved results", shows: "dashboard" },
      { text: "Report findings with Writing Assistant", shows: "tool" },
      { text: "Continue recent Chats", shows: "chats-collection" },
      { text: "Return to recently updated Projects", shows: "projects-collection" },
      { text: "Browse your other Dashboards", shows: "dashboards-collection" },
    ],
    leads: "Your main Dashboard",
    unlockHint: "Dashboards live in Projects. When a Project you are a member of has a Dashboard you can open, this layout leads with it.",
    unavailableReason: (ctx) => (ctx.dashboardCount > 0 ? null : ctx.hasProjects ? "Available once one of your Projects has a Dashboard you can open." : "Available once you are a member of a Project with a Dashboard."),
    rows: [
      [
        [slot("two-thirds", c.dashboard("featured")), slot("medium", c.writing("soft"), c.chats("soft"))],
      ],
      [
        [slot("two-thirds", c.chats("default")), slot("medium", c.projects("updated", "default"))],
        [slot("wide", c.projects("updated", "default"))],
      ],
      [
        // Only when it adds several other Dashboards; never directly under the featured one.
        [slot("wide", c.dashboards("default", (ctx) => ctx.dashboardCount >= 4))],
      ],
    ],
  },
  {
    id: "project-management",
    leadWithDiscover: "default",
    name: "Project Management",
    summary: "The Project you lead, with Quick access, and your other Projects.",
    benefits: [
      { text: "Open the Project you lead, with Quick access to what's inside it", shows: "project" },
      { text: "Keep pinned Projects close", shows: "projects-collection", view: "pinned" },
      { text: "Review Dashboards", shows: "dashboards-collection" },
      { text: "Continue recent Chats", shows: "chats-collection" },
      { text: "Write with Writing Assistant", shows: "tool" },
      { text: "Follow recent activity across Projects", shows: "projects-collection", view: "updated" },
    ],
    leads: "The Project you lead",
    unlockHint: "Ask a Project Owner to add you to their Project. This layout then leads with the Project where you have the most responsibility.",
    unavailableReason: (ctx) => (ctx.hasProjects ? null : "Available once you are a member of a Project."),
    rows: [
      [
        [slot("two-thirds", c.project("featured")), slot("medium", c.projects("pinned", "default", (ctx) => ctx.pinnedOthers > 0), c.chats("soft"))],
      ],
      [
        [slot("large", c.dashboards("default")), slot("large", c.chats("soft"))],
        [slot("wide", c.dashboards("default"))],
        [slot("two-thirds", c.chats("default")), slot("medium", c.writing("soft"))],
      ],
      [
        // Below a row of other tiles, so the lead Project in this list is never right next to it.
        [slot("wide", c.projects("updated", "default", (ctx) => ctx.projectCount >= 5))],
        [slot("two-thirds", c.projects("updated", "default", (ctx) => ctx.projectCount >= 3)), slot("medium", c.writing("soft"))],
      ],
    ],
  },
  {
    id: "customer-experience",
    leadWithDiscover: "default",
    name: "Customer Experience",
    summary: "The Vidgets you manage or review, with their Projects.",
    benefits: [
      { text: "Open your main Vidget (settings when you manage it)", shows: "vidget" },
      { text: "Open the Vidget's Project", shows: "project" },
      { text: "Review Dashboards", shows: "dashboards-collection" },
      { text: "Continue recent Chats", shows: "chats-collection" },
      { text: "Write with Writing Assistant", shows: "tool" },
      { text: "See every Vidget you can open", shows: "vidgets-collection" },
    ],
    leads: "Your main Vidget",
    unlockHint: "Vidgets are managed in Projects. When you have a Project role that manages or reviews Vidgets, this layout leads with your main Vidget.",
    unavailableReason: (ctx) => (ctx.vidgetCount > 0 ? null : "Needs a Project role that manages or reviews Vidgets."),
    rows: [
      [
        [slot("two-thirds", c.vidget("featured")), slot("medium", c.project("default", "vidgetProject"), c.chats("soft"))],
      ],
      [
        [slot("large", c.dashboards("soft")), slot("large", c.chats("default"))],
        [slot("wide", c.dashboards("soft"))],
        [slot("two-thirds", c.chats("default")), slot("medium", c.writing("soft"))],
      ],
      [
        // Every Vidget, below a row of other tiles so the main Vidget isn't repeated right beside it.
        [slot("two-thirds", c.vidgets("default", (ctx) => ctx.vidgetCount >= 2)), slot("medium", c.writing("default"))],
        [slot("wide", c.vidgets("default", (ctx) => ctx.vidgetCount >= 2))],
      ],
    ],
  },
];

export function getHomeLayoutPreset(id: string): HomeLayoutPreset | undefined {
  return HOME_LAYOUT_PRESETS.find((preset) => preset.id === id);
}

function resolveChoice(choice: TileChoice, ctx: HomePresetContext): { target?: HomeTileTarget } | null {
  if (choice.when && !choice.when(ctx)) return null;
  if (choice.select) {
    const target = ctx[choice.select];
    return target ? { target } : null;
  }
  return { target: choice.target };
}

/** The family a tile type belongs to (an Individual tile and its Collection share one). */
function familyOf(type: HomeTileType): string {
  return type.replace(/-collection$/, "").replace(/ies$/, "y").replace(/s$/, "");
}

interface PlacedTile {
  choice: TileChoice;
  target?: HomeTileTarget;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The tiles share an edge (side by side, or one directly above the other). */
function touches(a: PlacedTile, b: PlacedTile): boolean {
  const overlapX = a.x < b.x + b.w && b.x < a.x + a.w;
  const overlapY = a.y < b.y + b.h && b.y < a.y + a.h;
  return (overlapY && (a.x + a.w === b.x || b.x + b.w === a.x)) || (overlapX && (a.y + a.h === b.y || b.y + b.h === a.y));
}

/**
 * An Individual tile next to a Collection of its family that lists the same entity would show it
 * twice side by side. Pinned projects lists only pinned Projects; every other collection lists all.
 */
function repeatsNeighbour(a: PlacedTile, b: PlacedTile, ctx: HomePresetContext): boolean {
  if (familyOf(a.choice.type) !== familyOf(b.choice.type)) return false;
  const individual = a.target ? a : b.target ? b : null;
  const collection = individual === a ? b : a;
  if (!individual || collection.target || !individual.target) return false;
  if (collection.choice.type === "projects-collection" && collection.choice.config?.view === "pinned" && ctx.pinnedProjectIds) {
    return ctx.pinnedProjectIds.includes(individual.target.entityId);
  }
  return true;
}

const usedKey = (choice: TileChoice, target?: HomeTileTarget) =>
  target ? `${choice.type}:${target.entityId}` : `coll:${choice.type}:${choice.config?.view ?? ""}`;

/**
 * The preset as this user's Home: rows in order, each the first fully resolvable alternative,
 * stacked without gaps. Tile ids are stable per preset and position (so re-applying is identical).
 */
export function resolveHomeLayoutPreset(preset: HomeLayoutPreset, ctx: HomePresetContext): HomeLayout {
  const tiles: HomeTile[] = [];
  const placed: PlacedTile[] = [];
  const used = new Set<string>();
  let y = 0;
  // Visual weight: while Discover is shown directly above the tiles, the lead tile takes the layout's
  // leadWithDiscover appearance instead of Featured (same position and size). With Discover after the
  // tiles the lead stays Featured: the page's one focal tile. Decided here, once, when applying.
  const discoverShown = ctx.sections.discover === "shown" && !ctx.discoverAfterTiles;
  const surfaceFor = (surface: TileChoice["surface"]): TileChoice["surface"] =>
    surface === "featured" && discoverShown && preset.leadWithDiscover ? preset.leadWithDiscover : surface;
  preset.rows.forEach((alternatives, rowIndex) => {
    for (const alternative of alternatives) {
      const picked: (PlacedTile & { size: HomeTileSize })[] = [];
      let complete = true;
      let x = 0;
      for (const s of alternative) {
        const { w, h } = getHomeTileSizePreset(s.size);
        let found = false;
        for (const choice of s.choices) {
          const resolved = resolveChoice(choice, ctx);
          if (!resolved) continue;
          // An individual entity, and a collection (type + view), appear once per preset.
          const key = usedKey(choice, resolved.target);
          if (used.has(key)) continue;
          const candidate: PlacedTile = { choice, target: resolved.target, x, y, w, h };
          // Never the same entity twice in neighbouring tiles.
          if ([...placed, ...picked].some((other) => touches(other, candidate) && repeatsNeighbour(other, candidate, ctx))) continue;
          picked.push({ ...candidate, size: s.size });
          used.add(key);
          found = true;
          break;
        }
        if (!found) { complete = false; break; }
        x += w;
      }
      if (!complete) {
        // Release entities claimed by this incomplete alternative.
        for (const p of picked) used.delete(usedKey(p.choice, p.target));
        continue;
      }
      let rowHeight = 0;
      picked.forEach((p, index) => {
        const definition = getHomeTileDefinition(p.choice.type);
        placed.push(p);
        tiles.push({
          id: `preset-${preset.id}-${rowIndex}-${index}`,
          type: p.choice.type,
          ...(p.target ? { target: p.target } : {}),
          x: p.x,
          y,
          w: p.w,
          h: p.h,
          config: { ...definition.defaultConfig, ...p.choice.config, surface: surfaceFor(p.choice.surface) },
        });
        rowHeight = Math.max(rowHeight, p.h);
      });
      y += rowHeight;
      return;
    }
  });
  return {
    schemaVersion: HOME_LAYOUT_SCHEMA_VERSION,
    tiles,
    // Specialist layouts keep the user's own section choices (Discover, Get started).
    sections: { ...ctx.sections },
  };
}

// ---------------------------------------------------------------------------------------------
// Storage: the layout from before presets, and which preset was applied last.
// ---------------------------------------------------------------------------------------------

export function getHomeBeforePresetKey(userId: string): string {
  return `luxia-home-layout:before-preset:${userId}`;
}
export function getHomePresetMarkerKey(userId: string): string {
  return `luxia-home-preset:v1:${userId}`;
}

export interface HomePresetMarker {
  presetId: HomeLayoutPresetId;
  /** The layout exactly as applied (to tell "current" from "customized from"). */
  applied: string;
  appliedAt: number;
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function readHomePresetMarker(userId: string): HomePresetMarker | null {
  const value = readJson(getHomePresetMarkerKey(userId)) as HomePresetMarker | null;
  if (!value || typeof value.presetId !== "string" || typeof value.applied !== "string") return null;
  // A retired preset (Business Review) reads as the preset that absorbed it; the layout itself is the
  // user's and is never touched.
  const presetId = RETIRED_PRESETS[value.presetId] ?? value.presetId;
  return getHomeLayoutPreset(presetId) ? { ...value, presetId: presetId as HomeLayoutPresetId } : null;
}

export function writeHomePresetMarker(userId: string, marker: HomePresetMarker | null): void {
  try {
    if (marker) localStorage.setItem(getHomePresetMarkerKey(userId), JSON.stringify(marker));
    else localStorage.removeItem(getHomePresetMarkerKey(userId));
  } catch {
    /* storage unavailable: the gallery simply shows no current preset */
  }
}

export function readHomeBeforePresetLayout(userId: string): HomeLayout | null {
  const value = readJson(getHomeBeforePresetKey(userId)) as HomeLayout | null;
  return value && Array.isArray(value.tiles) ? value : null;
}

export function writeHomeBeforePresetLayout(userId: string, layout: HomeLayout | null): boolean {
  try {
    if (layout) localStorage.setItem(getHomeBeforePresetKey(userId), JSON.stringify(layout));
    else localStorage.removeItem(getHomeBeforePresetKey(userId));
    return true;
  } catch {
    return false;
  }
}
