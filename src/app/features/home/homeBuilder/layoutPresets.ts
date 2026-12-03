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

export interface HomeLayoutPreset {
  id: HomeLayoutPresetId;
  name: string;
  /** One line for the gallery card. */
  summary: string;
  /** Workflow benefits for the gallery detail panel. */
  benefits: string[];
  /** The official Luxia Default: its layout comes from createDefaultHomeLayout, not from rows. */
  official?: boolean;
  /** Why the preset can't be used by this user (shown instead of Apply), or null. */
  unavailableReason?: (ctx: HomePresetContext) => string | null;
  /**
   * The lead tile's appearance when the user's Discover section is shown at the moment the layout is
   * applied (Featured otherwise). Chosen per layout from rendered comparisons: under the dark Discover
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
};
const slot = (size: HomeTileSize, ...choices: TileChoice[]): Slot => ({ size, choices });

/**
 * Five layouts. An Individual tile and a Collection of the same family appear together only when the
 * collection holds at least one more item than the Individual shows (it then adds other items and its
 * own collection action); otherwise the row alternative without the collection is used. A collection
 * (type + view) and an individual entity appear at most once per layout. Rows that can't be filled
 * meaningfully are dropped rather than filled with unrelated or duplicate tiles.
 */
export const HOME_LAYOUT_PRESETS: readonly HomeLayoutPreset[] = [
  {
    id: "essential",
    name: "Luxia Default",
    summary: "The official starting Home for everyone.",
    benefits: ["Discover what Luxia can do", "Open recently updated Projects", "Continue recent Chats", "Review Dashboards and open the tools"],
    official: true,
    rows: [],
  },
  {
    id: "ai-productivity",
    leadWithDiscover: "default",
    name: "AI Productivity",
    summary: "Quick access to your AI tools, recent Chats and Projects.",
    benefits: ["Open the Luxia tools you use directly", "Continue recent Chats", "Return to the Projects you work in"],
    rows: [
      [
        [slot("two-thirds", c.tools("featured")), slot("medium", c.chats("soft"))],
      ],
      [
        [slot("wide", c.projects("updated", "default"))],
      ],
    ],
  },
  {
    id: "data-insights",
    leadWithDiscover: "default",
    name: "Data & Insights",
    summary: "Your key Dashboard and its saved results first.",
    benefits: ["Open the Dashboard with your latest saved results", "Browse your other Dashboards", "Report findings with Writing Assistant", "Continue the related Chats and Projects"],
    unavailableReason: (ctx) => (ctx.dashboardCount > 0 ? null : "Available once you can open a Dashboard in one of your Projects."),
    rows: [
      [
        [slot("two-thirds", c.dashboard("featured")), slot("medium", c.writing("soft"))],
      ],
      [
        // Only when it adds several other Dashboards to the one featured above.
        [slot("wide", c.dashboards("default", (ctx) => ctx.dashboardCount >= 4))],
      ],
      [
        [slot("two-thirds", c.chats("default")), slot("medium", c.projects("updated", "default"))],
      ],
    ],
  },
  {
    id: "project-management",
    leadWithDiscover: "default",
    name: "Project Management",
    summary: "The Project you lead, with Quick access, and your other Projects.",
    benefits: ["Open the Project you lead and its Constellations, Chats, Dashboards and Vidgets", "Keep pinned Projects close", "Follow recent activity across Projects", "Review Dashboards and Chats"],
    unavailableReason: (ctx) => (ctx.hasProjects ? null : "Available once you are a member of a Project."),
    rows: [
      [
        [slot("two-thirds", c.project("featured")), slot("medium", c.projects("pinned", "default", (ctx) => ctx.pinnedOthers > 0), c.chats("soft"))],
      ],
      [
        [slot("wide", c.projects("updated", "default", (ctx) => ctx.projectCount >= 5))],
        [slot("two-thirds", c.projects("updated", "default", (ctx) => ctx.projectCount >= 3)), slot("medium", c.dashboards("default"))],
      ],
      [
        [slot("large", c.dashboards("default")), slot("large", c.chats("soft"))],
        // Chats already shown above: Dashboards across the row.
        [slot("wide", c.dashboards("default"))],
      ],
    ],
  },
  {
    id: "customer-experience",
    leadWithDiscover: "default",
    name: "Customer Experience",
    summary: "The Vidgets you manage or review, with their Projects.",
    benefits: ["Open your main Vidget (settings when you manage it)", "See every Vidget you can open", "Open the Vidget's Project", "Review related Dashboards and Chats"],
    unavailableReason: (ctx) => (ctx.vidgetCount > 0 ? null : "Needs a Project role that manages or reviews Vidgets."),
    rows: [
      [
        // Several Vidgets: the main one and the collection of all of them. One Vidget: it and its Project.
        [slot("two-thirds", c.vidget("featured")), slot("medium", c.vidgets("default", (ctx) => ctx.vidgetCount >= 2))],
        [slot("two-thirds", c.vidget("featured")), slot("medium", c.project("default", "vidgetProject"))],
      ],
      [
        [slot("large", c.project("default", "vidgetProject")), slot("large", c.dashboards("soft"))],
        [slot("large", c.dashboards("soft")), slot("large", c.chats("default"))],
      ],
      [
        [slot("two-thirds", c.chats("default")), slot("medium", c.writing("default"))],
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

/**
 * The preset as this user's Home: rows in order, each the first fully resolvable alternative,
 * stacked without gaps. Tile ids are stable per preset and position (so re-applying is identical).
 */
export function resolveHomeLayoutPreset(preset: HomeLayoutPreset, ctx: HomePresetContext): HomeLayout {
  const tiles: HomeTile[] = [];
  const used = new Set<string>();
  let y = 0;
  // Visual weight: while Discover is shown, the lead tile takes the layout's leadWithDiscover
  // appearance instead of Featured (same position and size). Decided here, once, when applying.
  const discoverShown = ctx.sections.discover === "shown";
  const surfaceFor = (surface: TileChoice["surface"]): TileChoice["surface"] =>
    surface === "featured" && discoverShown && preset.leadWithDiscover ? preset.leadWithDiscover : surface;
  preset.rows.forEach((alternatives, rowIndex) => {
    for (const alternative of alternatives) {
      const picked: { choice: TileChoice; target?: HomeTileTarget; size: HomeTileSize }[] = [];
      let complete = true;
      for (const s of alternative) {
        let found = false;
        for (const choice of s.choices) {
          const resolved = resolveChoice(choice, ctx);
          if (!resolved) continue;
          // An individual entity, and a collection (type + view), appear once per preset.
          const key = resolved.target ? `${choice.type}:${resolved.target.entityId}` : `coll:${choice.type}:${choice.config?.view ?? ""}`;
          if (key && used.has(key)) continue;
          picked.push({ choice, target: resolved.target, size: s.size });
          used.add(key);
          found = true;
          break;
        }
        if (!found) { complete = false; break; }
      }
      if (!complete) {
        // Release entities claimed by this incomplete alternative.
        for (const p of picked) used.delete(p.target ? `${p.choice.type}:${p.target.entityId}` : `coll:${p.choice.type}:${p.choice.config?.view ?? ""}`);
        continue;
      }
      let x = 0;
      let rowHeight = 0;
      picked.forEach((p, index) => {
        const preset_ = getHomeTileSizePreset(p.size);
        const definition = getHomeTileDefinition(p.choice.type);
        tiles.push({
          id: `preset-${preset.id}-${rowIndex}-${index}`,
          type: p.choice.type,
          ...(p.target ? { target: p.target } : {}),
          x,
          y,
          w: preset_.w,
          h: preset_.h,
          config: { ...definition.defaultConfig, ...p.choice.config, surface: surfaceFor(p.choice.surface) },
        });
        x += preset_.w;
        rowHeight = Math.max(rowHeight, preset_.h);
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
