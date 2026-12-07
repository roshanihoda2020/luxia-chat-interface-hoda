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
  /** Another Vidget the user can open (not `focusVidget`), managed first. */
  otherVidget?: HomeTileTarget;
  /**
   * The Galaxy to lead with: the one the user last opened, else the Galaxy of their most recently
   * updated Project that has Constellations (an empty Galaxy has nothing to ask). Accessible only.
   */
  focusGalaxy?: HomeTileTarget;
  /** Constellations the user can chat with (Projects they can access). */
  constellationCount?: number;
  /** Pinned Project ids, in the user's order (the Pinned projects view). */
  pinnedProjectIds?: readonly string[];
}

type Selector = "recentChat" | "leadProject" | "richDashboard" | "focusVidget" | "vidgetProject" | "otherVidget" | "focusGalaxy";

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
  /** One short line for the layout list. */
  summary: string;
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
const VERIFAI: HomeTileTarget = { scope: "tool", entityId: "verifai" };

const hasProjects = (ctx: HomePresetContext) => ctx.hasProjects;
const hasDashboards = (ctx: HomePresetContext) => ctx.dashboardCount > 0;
const hasTools = (ctx: HomePresetContext) => ctx.hasTools;

const c = {
  projects: (view: "pinned" | "updated" | "name", surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "projects-collection", surface, config: { view }, when: (ctx) => hasProjects(ctx) && (when ? when(ctx) : true) }),
  // Only with Chats to list: a specialist layout never adds an empty collection.
  chats: (surface: HomeTileSurface): TileChoice => ({ type: "chats-collection", surface, when: (ctx) => ctx.chatCount > 0 }),
  dashboards: (surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "dashboards-collection", surface, when: (ctx) => hasDashboards(ctx) && (when ? when(ctx) : true) }),
  tools: (surface: HomeTileSurface): TileChoice => ({ type: "tools-collection", surface, when: hasTools }),
  vidgets: (surface: HomeTileSurface, when?: (ctx: HomePresetContext) => boolean): TileChoice => ({ type: "vidgets-collection", surface, when: (ctx) => ctx.vidgetCount > 0 && (when ? when(ctx) : true) }),
  writing: (surface: HomeTileSurface): TileChoice => ({ type: "tool", surface, target: WRITING_ASSISTANT, when: (ctx) => hasTools(ctx) && ctx.homeToolIds.includes(WRITING_ASSISTANT.entityId) }),
  // Only for users who can run a review; otherwise the tile could only say what is missing.
  verifai: (surface: HomeTileSurface): TileChoice => ({ type: "tool", surface, target: VERIFAI, when: (ctx) => hasTools(ctx) && ctx.canRunVerifai && ctx.homeToolIds.includes(VERIFAI.entityId) }),
  project: (surface: HomeTileSurface, select: "leadProject" | "vidgetProject" = "leadProject"): TileChoice => ({ type: "project", surface, select }),
  dashboard: (surface: HomeTileSurface): TileChoice => ({ type: "dashboard", surface, select: "richDashboard" }),
  vidget: (surface: HomeTileSurface, select: "focusVidget" | "otherVidget" = "focusVidget"): TileChoice => ({ type: "vidget", surface, select }),
  chat: (surface: HomeTileSurface): TileChoice => ({ type: "chat", surface, select: "recentChat" }),
  galaxy: (surface: HomeTileSurface): TileChoice => ({ type: "galaxy", surface, select: "focusGalaxy" }),
};
const slot = (size: HomeTileSize, ...choices: TileChoice[]): Slot => ({ size, choices });

/**
 * Five layouts with different compositions, each built around a different way of working: the
 * balanced Luxia Default, the tools beside continuing work, one Dashboard, one Project, and Vidgets.
 * A collection (type + view) and an individual entity appear at most once per layout, and an
 * individual tile never shares the page with a collection of its own family that lists it (see
 * `resolveHomeLayoutPreset`): the row falls back to its next alternative. Rows that can't be filled
 * meaningfully are dropped rather than filled with unrelated or duplicate tiles.
 */
export const HOME_LAYOUT_PRESETS: readonly HomeLayoutPreset[] = [
  {
    id: "essential",
    name: "Luxia Default",
    summary: "A balanced overview of your Projects, Chats, Galaxies, Dashboards, Tools and Vidgets.",
    official: true,
    rows: [],
  },
  {
    // Built around AI-assisted work: Writing Assistant leads beside the Chats; then VerifAI, a Galaxy
    // (one conversation across a Project's Constellations) and Dashboards as three equal cards. Without
    // a Galaxy to ask, the second row keeps VerifAI beside the Dashboards. No Tools collection: it
    // would list both tools again.
    id: "ai-productivity",
    leadWithDiscover: "default",
    name: "AI Productivity",
    summary: "Your AI tools and a Galaxy beside your Chats and Dashboards.",
    unlockHint: "Ask a Project Owner to add you to their Project. Your Projects and Dashboards then appear beside your tools.",
    unavailableReason: (ctx) => (ctx.hasTools && (ctx.hasProjects || ctx.recentChat) ? null : ctx.hasTools ? "Available once you are a member of a Project or have a recent Chat." : "Available once a Luxia tool can be opened from Home."),
    rows: [
      [
        [slot("medium", c.writing("featured")), slot("two-thirds", c.chats("default"), c.projects("updated", "default"))],
        [slot("two-thirds", c.tools("featured")), slot("medium", c.chat("default"), c.projects("updated", "default"))],
      ],
      [
        [slot("medium", c.verifai("soft")), slot("medium", c.galaxy("default")), slot("medium", c.dashboards("default"), c.projects("updated", "default"))],
        [slot("medium", c.verifai("soft")), slot("two-thirds", c.dashboards("default"), c.projects("updated", "default"))],
        [slot("wide", c.dashboards("default"), c.projects("updated", "default"))],
      ],
    ],
  },
  {
    // Built around one Dashboard and its saved outputs, Writing Assistant beside it to report the
    // findings, then recent Chats and Projects. Collections are global (every accessible item, across
    // Projects). No Dashboards collection: it would list the lead Dashboard again.
    id: "data-insights",
    leadWithDiscover: "default",
    name: "Data & Insights",
    summary: "One key Dashboard and its saved results first.",
    unlockHint: "Dashboards live in Projects. When a Project you are a member of has a Dashboard you can open, this layout leads with it.",
    unavailableReason: (ctx) => (ctx.dashboardCount > 0 ? null : ctx.hasProjects ? "Available once one of your Projects has a Dashboard you can open." : "Available once you are a member of a Project with a Dashboard."),
    // Two-thirds suits the Dashboard's content (identity plus its saved-output types) and keeps it the
    // page's clear lead; Writing Assistant sits beside it to report the findings.
    rows: [
      [
        [slot("two-thirds", c.dashboard("featured")), slot("medium", c.writing("soft"), c.chats("soft"))],
      ],
      [
        [slot("large", c.chats("default")), slot("large", c.projects("updated", "default"))],
        [slot("wide", c.projects("updated", "default"))],
        [slot("wide", c.chats("default"))],
      ],
    ],
  },
  {
    // Built around the Project the user leads (its Quick access covers what's inside it), with recent
    // Chats beside it, then Dashboards and pinned Projects. Collections are global, not the lead's. Two rows, so the lead keeps
    // the focus. No Recently updated list: it would repeat the lead.
    id: "project-management",
    leadWithDiscover: "default",
    name: "Project Management",
    summary: "The Project you lead, plus recent Chats and Dashboards from all your Projects.",
    unlockHint: "Ask a Project Owner to add you to their Project. This layout then leads with the Project where you have the most responsibility.",
    unavailableReason: (ctx) => (ctx.hasProjects ? null : "Available once you are a member of a Project."),
    // Two-thirds suits the lead Project's content (identity, the Constellations you use, Quick access)
    // and keeps it the page's clear lead.
    rows: [
      [
        [slot("two-thirds", c.project("featured")), slot("medium", c.chats("soft"), c.projects("pinned", "default", (ctx) => ctx.pinnedOthers > 0), c.writing("soft"))],
      ],
      [
        [slot("two-thirds", c.dashboards("default")), slot("medium", c.projects("pinned", "default", (ctx) => ctx.pinnedOthers > 0), c.writing("soft"))],
        [slot("wide", c.dashboards("default"))],
      ],
    ],
  },
  {
    // Built around Vidgets: the main one beside another (the user's Project role decides Open or
    // Review on each) and the main Vidget's Project, then Dashboards from all accessible Projects. No Vidgets collection: it
    // would list the main Vidget again.
    id: "customer-experience",
    leadWithDiscover: "default",
    name: "Customer Experience",
    summary: "Your Vidgets and the main Vidget's Project, then Dashboards from all your Projects.",
    unlockHint: "Vidgets are managed in Projects. When you have a Project role that manages or reviews Vidgets, this layout leads with your main Vidget.",
    unavailableReason: (ctx) => (ctx.vidgetCount > 0 ? null : "Needs a Project role that manages or reviews Vidgets."),
    // A Vidget's real content (identity, channel, source, one action) fits Medium and leaves air at
    // Two-thirds. Three equal cards read as one set: the main Vidget, another Vidget and its Project
    // (else its Project and Writing Assistant); then the Dashboards at Full width. Two-thirds only when
    // nothing else can fill the row.
    rows: [
      [
        [slot("medium", c.vidget("featured")), slot("medium", c.vidget("default", "otherVidget"), c.project("default", "vidgetProject")), slot("medium", c.project("default", "vidgetProject"), c.writing("soft"), c.chats("soft"))],
        [slot("two-thirds", c.vidget("featured")), slot("medium", c.project("default", "vidgetProject"), c.chats("soft"))],
      ],
      [
        [slot("wide", c.dashboards("soft"), c.chats("default"))],
      ],
    ],
  },
];

// ---------------------------------------------------------------------------------------------
// Individual tile selection: which entity a layout places, from existing signals only. Each rule
// takes data Home has already filtered to the user's access, is deterministic (ties fall back to
// name order) and never reads list order on its own.
// ---------------------------------------------------------------------------------------------

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

/** First candidate in preference tiers (lower tier wins), then by `order`. */
function pickBest<T>(items: readonly T[], tier: (item: T) => number, order: (a: T, b: T) => number): T | undefined {
  return items.slice().sort((a, b) => tier(a) - tier(b) || order(a, b))[0];
}

export interface PresetProjectCandidate {
  id: string;
  name: string;
  isPinned?: boolean;
  status?: string;
  updatedAtTimestamp?: number;
  /** The user's own Project role; Organization Admin grants none. */
  viewerProjectRole?: string | null;
}

/** Owner or Manager: the Project roles that lead a Project. */
export const leadsProject = (role?: string | null) => role === "Project Owner" || role === "Project Manager";

/**
 * The Project a layout leads with ("The Project you lead"): a Project the user leads (Owner or
 * Manager), pinned ones first; else a pinned Project; else any. Within a tier, the most recently
 * updated, then by name. Archived Projects are never chosen.
 */
export function pickLeadProject<T extends PresetProjectCandidate>(projects: readonly T[]): T | undefined {
  const active = projects.filter((project) => project.status !== "archived");
  const tier = (project: T) => (leadsProject(project.viewerProjectRole) ? 0 : 2) + (project.isPinned ? 0 : 1);
  return pickBest(active, tier, (a, b) => (b.updatedAtTimestamp ?? 0) - (a.updatedAtTimestamp ?? 0) || byName(a, b));
}

export interface PresetChatCandidate {
  chatId: string;
  title: string;
  lastOpenedAt?: number;
}

/** The Chat to continue: the most recently opened one, then by title. */
export function pickRecentChat<T extends PresetChatCandidate>(chats: readonly T[]): T | undefined {
  return pickBest(chats, () => 0, (a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0) || a.title.localeCompare(b.title, undefined, { numeric: true }));
}

export interface PresetDashboardCandidate {
  id: string;
  name: string;
  outputIds: readonly string[];
  updatedAtTimestamp: number;
}

/** The Dashboard to lead with: one with saved outputs first, then the most recently updated, then by name. */
export function pickFocusDashboard<T extends PresetDashboardCandidate>(dashboards: readonly T[]): T | undefined {
  return pickBest(dashboards, (dashboard) => (dashboard.outputIds.length > 0 ? 0 : 1), (a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp || byName(a, b));
}

export interface PresetVidgetCandidate {
  id: string;
  name: string;
  status: string;
  updatedAt: string;
}

/**
 * The Vidget to lead with: one the user can manage (their Project role allows settings) before one
 * they only review; within that, a published (live) Vidget before a draft; then the most recently
 * updated, then by name. `exclude` skips a Vidget already placed, and any with the same name, so two
 * Vidget tiles never read as one.
 */
export function pickFocusVidget<T extends PresetVidgetCandidate>(
  vidgets: readonly T[],
  canManage: (vidget: T) => boolean,
  exclude?: T,
): T | undefined {
  const candidates = exclude ? vidgets.filter((vidget) => vidget.id !== exclude.id && vidget.name !== exclude.name) : vidgets;
  const tier = (vidget: T) => (canManage(vidget) ? 0 : 2) + (vidget.status === "published" ? 0 : 1);
  return pickBest(candidates, tier, (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || byName(a, b));
}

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

/**
 * An Individual tile and a Collection of its family that lists the same entity would show it twice
 * on one page (a layout is only a few rows, so every tile is "nearby"). Pinned projects lists only
 * pinned Projects; every other collection lists all of its family.
 */
function repeatsEntity(a: PlacedTile, b: PlacedTile, ctx: HomePresetContext): boolean {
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
          // Never the same entity twice on the page.
          if ([...placed, ...picked].some((other) => repeatsEntity(other, candidate, ctx))) continue;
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
