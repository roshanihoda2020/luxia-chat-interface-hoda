import { ENABLE_REFINED_LUXIA_DEFAULT } from "../homeAskLuxiaFlags";
import { getHomeTileSizePreset } from "./grid";
import { getHomeTileDefinition } from "./registry";
import {
  DEFAULT_HOME_SECTIONS,
  HOME_LAYOUT_SCHEMA_VERSION,
  type HomeLayout,
  type HomeTile,
  type HomeTileConfig,
  type HomeTileSize,
  type HomeTileTarget,
  type HomeTileType,
} from "./types";

/**
 * Stable IDs so the default layout is identical for every user and every load.
 * Saved layouts (including ones made from an earlier default) are kept as they
 * are: only users without a saved layout, and Reset to default, get this one.
 */
export const DEFAULT_HOME_TILE_IDS = {
  getStarted: "default-get-started",
  tryExample: "default-try-example",
  whatsNew: "default-whats-new",
  projects: "default-projects",
  dashboards: "default-dashboards",
  writingAssistant: "default-writing-assistant",
  verifai: "default-verifai",
  chats: "default-chats",
  constellations: "default-constellations",
  dataSources: "default-data-sources",
  galaxies: "default-galaxies",
  tools: "default-tools",
  vidgets: "default-vidgets",
  project: "default-project",
  galaxy: "default-galaxy",
  chat: "default-chat",
  dashboard: "default-dashboard",
  vidget: "default-vidget",
} as const;

function defaultTile(
  id: string,
  type: HomeTileType,
  x: number,
  y: number,
  size: HomeTileSize,
  config: HomeTileConfig = {},
  target?: HomeTileTarget,
): HomeTile {
  const definition = getHomeTileDefinition(type);
  const preset = getHomeTileSizePreset(size);
  return {
    id,
    type,
    ...(target ? { target } : {}),
    x,
    y,
    w: preset.w,
    h: preset.h,
    config: { ...definition.defaultConfig, ...config },
  };
}

/**
 * Which Luxia default a user without a saved layout sees, from the same setup
 * facts Get started checks (data, a Project, a usable Constellation, a Chat).
 * - guided: setup is not finished, so Home teaches before it lists.
 * - returning: setup is done, so Home leads with work and keeps discovery close.
 */
export type HomeDefaultStage = "guided" | "returning";

const WRITING_ASSISTANT: HomeTileTarget = { scope: "tool", entityId: "writing-assistant" };
const VERIFAI: HomeTileTarget = { scope: "tool", entityId: "verifai" };

/** Facts that shape a default beyond its stage. Each is independent of the others. */
export interface HomeDefaultFacts {
  /** The user can see at least one active Project. */
  hasProjects?: boolean;
  /**
   * The user can run a VerifAI review (a Project role and a Constellation they can use), from
   * the same access data as the VerifAI workspace. Without it, VerifAI stays on the Tools page
   * and in Add Tile, but the default Home doesn't show a tool the user can't use yet.
   */
  canRunVerifai?: boolean;
  /** The user can open at least one Dashboard (ENABLE_REFINED_LUXIA_DEFAULT). */
  hasDashboards?: boolean;
  /** The user has at least one Chat to list (ENABLE_REFINED_LUXIA_DEFAULT). */
  hasChats?: boolean;
  /** The user manages or reviews at least one Vidget (ENABLE_REFINED_LUXIA_DEFAULT). */
  hasVidgets?: boolean;
  /**
   * The entities shown as Individual tiles (ENABLE_REFINED_LUXIA_DEFAULT); a missing one is left out.
   * `soleProject`: the user's only Project, when they have exactly one (minimal default).
   */
  targets?: Partial<Record<"project" | "galaxy" | "chat" | "dashboard" | "vidget" | "soleProject", HomeTileTarget>>;
  /** Simplified Core UX preview: the minimal default (see createMinimalDefaultHomeLayout). */
  minimal?: boolean;
}

/**
 * The Luxia default Home, on the existing 12-column grid and size presets.
 * The fixed header, Hero (Ask Luxia + Continue), search and What's New notice sit
 * above it and are not tiles.
 *
 * The system sections sit above the tiles and are not tiles either (layout version 3):
 * Get started (while setup is unfinished) then Discover. Both can be hidden and restored.
 *
 * returning: tools, then work
 *   ┌────────────── 6 ───────────┬────────── 6 ───────────┐
 *   │ Writing Assistant · Large  │ VerifAI · Large        │  rows 0–4
 *   │ Soft                       │ Soft (with access)     │
 *   ├────────────────────────────┼────────────────────────┤
 *   │ Projects (updated) · Large │ Dashboards · Large     │  rows 4–8
 *   └────────────────────────────┴────────────────────────┘
 *
 * guided (setup not finished): work first when there is a Project
 *   ┌────────────── 6 ───────────┬────────── 6 ───────────┐
 *   │ Projects · Large           │ Dashboards · Large     │  only with a Project
 *   ├────────────────────────────┼────────────────────────┤
 *   │ Writing Assistant · Large  │ VerifAI · Large        │  VerifAI with access
 *   └────────────────────────────┴────────────────────────┘
 *   Without a Project there is no empty Projects card (Projects and Dashboards
 *   stay in Add Tile).
 *
 * Without VerifAI access, Writing Assistant keeps its Large size on its own.
 * Recent Chats sit in the Hero's Continue list and What's New in the notice above
 * the grid, so neither is a default tile; Data Sources and Constellations are
 * added from Add Tile. Each tool appears once.
 *
 * Only users without a saved layout, and Reset to Luxia default, get this one.
 * Every tile stays optional: removable, movable, resizable and restylable.
 * Returns a fresh copy on every call.
 */
export function createDefaultHomeLayout(
  stage: HomeDefaultStage = "returning",
  facts: HomeDefaultFacts = {},
): HomeLayout {
  if (facts.minimal) return createMinimalDefaultHomeLayout(facts);
  if (ENABLE_REFINED_LUXIA_DEFAULT) return createRefinedDefaultHomeLayout(facts);
  const tiles: HomeTile[] = [];
  let y = 0;
  const work = () => {
    tiles.push(
      defaultTile(DEFAULT_HOME_TILE_IDS.projects, "projects-collection", 0, y, "large", { view: "updated", surface: "default" }),
      defaultTile(DEFAULT_HOME_TILE_IDS.dashboards, "dashboards-collection", 6, y, "large", { surface: "default" }),
    );
    y += 4;
  };
  const tools = () => {
    tiles.push(defaultTile(DEFAULT_HOME_TILE_IDS.writingAssistant, "tool", 0, y, "large", { surface: "soft" }, WRITING_ASSISTANT));
    if (facts.canRunVerifai) {
      tiles.push(defaultTile(DEFAULT_HOME_TILE_IDS.verifai, "tool", 6, y, "large", { surface: "soft" }, VERIFAI));
    }
    y += 4;
  };

  // Get started and Discover are system sections above the tiles (layout version 3): Get started
  // follows onboarding ("auto"), Discover is shown; both can be hidden and restored.
  if (stage === "guided") {
    if (facts.hasProjects) work();
    tools();
  } else {
    tools();
    work();
  }
  return { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, sections: { ...DEFAULT_HOME_SECTIONS } };
}

/**
 * Simplified Core UX preview · minimal default for new or reset users (saved layouts are never
 * replaced). Below the setup guide, Ask Luxia and Search: Your Projects beside Recent chats, with no
 * Individual tile repeating an item of its collection. Everything else (Galaxies, tools, Dashboards,
 * Vidgets, Discover) stays one click away in Customize Home.
 *
 *   ┌────────── 6 ───────────┬────────── 6 ───────────┐
 *   │ Projects (updated)     │ Recent chats           │
 *   └────────────────────────┴────────────────────────┘
 *
 * With exactly one Project there is nothing to list yet: that Project is an Individual Project tile
 * (Medium; Recent chats Two-thirds beside it), and the Projects collection takes its place once a
 * second Project exists.
 */
function createMinimalDefaultHomeLayout(facts: HomeDefaultFacts): HomeLayout {
  const tiles: HomeTile[] = [];
  const both = Boolean(facts.hasProjects && facts.hasChats);
  const alone = (type: HomeTileType): HomeTileSize => (getHomeTileDefinition(type).allowedSizes.includes("wide") ? "wide" : "large");
  const sole = facts.targets?.soleProject;
  if (facts.hasProjects && sole) {
    tiles.push(defaultTile(DEFAULT_HOME_TILE_IDS.project, "project", 0, 0, "medium", { surface: "default" }, sole));
  } else if (facts.hasProjects) {
    tiles.push(defaultTile(DEFAULT_HOME_TILE_IDS.projects, "projects-collection", 0, 0, both ? "large" : alone("projects-collection"), { view: "updated", surface: "default" }));
  }
  if (facts.hasChats) {
    // Beside a Medium Project tile, Recent chats takes the rest of the row (Two-thirds, where offered).
    const besideSole = Boolean(both && sole && getHomeTileDefinition("chats-collection").allowedSizes.includes("two-thirds"));
    const x = besideSole ? 4 : both ? 6 : 0;
    const size: HomeTileSize = besideSole ? "two-thirds" : both ? "large" : alone("chats-collection");
    tiles.push(defaultTile(DEFAULT_HOME_TILE_IDS.chats, "chats-collection", x, 0, size, { surface: "default" }));
  }
  return { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, sections: { ...DEFAULT_HOME_SECTIONS, discover: "hidden" } };
}

/**
 * The refined Luxia Default (ENABLE_REFINED_LUXIA_DEFAULT), in product order: each family as one
 * Individual tile (the entity this user is most likely to need) beside its global collection, the
 * two alternating sides row by row. Appearances step from Featured to Soft to Default down the page,
 * matching within each row. Discover follows the tiles; Get started follows onboarding.
 *
 *   ┌── 4 ──────┬──────── 8 ─────────────┐
 *   │ Project   │ Recently updated       │  Featured
 *   ├───────────┴───────────┬────────────┤
 *   │ Galaxies              │ Galaxy     │  Featured
 *   ├── 4 ──────┬───────────┴────────────┤
 *   │ Chat      │ Recent chats           │  Soft
 *   ├───────────┴──────┬─────────────────┤
 *   │ Writing Assistant  │ VerifAI       │  Soft
 *   ├────────────────────┴──┬────────────┤
 *   │ Dashboards            │ Dashboard  │  Default
 *   ├── 4 ──────┬───────────┴────────────┤
 *   │ Vidget    │ Vidgets                │  Default
 *   └───────────┴────────────────────────┘
 *
 * Nothing is shown that this user can't use: without an entity the collection takes the full row,
 * a family with nothing to list is left out. Without a Project (first-time users) the onboarding
 * default stays: Tools beside Chats.
 */
function createRefinedDefaultHomeLayout(facts: HomeDefaultFacts): HomeLayout {
  const tiles: HomeTile[] = [];
  if (!facts.hasProjects) {
    tiles.push(
      defaultTile(DEFAULT_HOME_TILE_IDS.tools, "tools-collection", 0, 0, "two-thirds", { surface: "soft" }),
      defaultTile(DEFAULT_HOME_TILE_IDS.chats, "chats-collection", 8, 0, "medium", { surface: "default" }),
    );
    return { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, sections: { ...DEFAULT_HOME_SECTIONS } };
  }
  const targets = facts.targets ?? {};
  type Entry = { id: string; type: HomeTileType; size: HomeTileSize; config: HomeTileConfig; target?: HomeTileTarget };
  const individual = (key: "project" | "galaxy" | "chat" | "dashboard" | "vidget", type: HomeTileType, surface: HomeTileConfig["surface"]): Entry | false =>
    Boolean(targets[key]) && { id: DEFAULT_HOME_TILE_IDS[key], type, size: "medium", config: { surface }, target: targets[key] };
  const collection = (id: string, type: HomeTileType, surface: HomeTileConfig["surface"], extra: HomeTileConfig = {}): Entry =>
    ({ id, type, size: "two-thirds", config: { ...extra, surface } });
  const rows: Array<Array<Entry | false>> = [
    [individual("project", "project", "featured"), collection(DEFAULT_HOME_TILE_IDS.projects, "projects-collection", "featured", { view: "updated" })],
    [collection(DEFAULT_HOME_TILE_IDS.galaxies, "galaxies-collection", "featured"), individual("galaxy", "galaxy", "featured")],
    facts.hasChats ? [individual("chat", "chat", "soft"), collection(DEFAULT_HOME_TILE_IDS.chats, "chats-collection", "soft")] : [],
    // The two tools as direct destinations (VerifAI only for users who can run a review).
    [
      { id: DEFAULT_HOME_TILE_IDS.writingAssistant, type: "tool", size: "large", config: { surface: "soft" }, target: WRITING_ASSISTANT },
      Boolean(facts.canRunVerifai) && { id: DEFAULT_HOME_TILE_IDS.verifai, type: "tool", size: "large", config: { surface: "soft" }, target: VERIFAI },
    ],
    facts.hasDashboards ? [collection(DEFAULT_HOME_TILE_IDS.dashboards, "dashboards-collection", "default"), individual("dashboard", "dashboard", "default")] : [],
    facts.hasVidgets ? [individual("vidget", "vidget", "default"), collection(DEFAULT_HOME_TILE_IDS.vidgets, "vidgets-collection", "default")] : [],
  ];
  let y = 0;
  for (const row of rows) {
    const present = row.filter((entry): entry is Entry => Boolean(entry));
    if (present.length === 0) continue;
    let x = 0;
    for (const entry of present) {
      const fill = present.length === 1 && getHomeTileDefinition(entry.type).allowedSizes.includes("wide");
      const tile = defaultTile(entry.id, entry.type, x, y, fill ? "wide" : entry.size, entry.config, entry.target);
      tiles.push(tile);
      x += tile.w;
    }
    y += 4;
  }
  return { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, sections: { ...DEFAULT_HOME_SECTIONS } };
}
