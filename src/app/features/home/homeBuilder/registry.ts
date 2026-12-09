import { ENABLE_HOME_COLLECTION_LAYERING, ENABLE_HOME_QUICK_APPEARANCE_SWITCHER, ENABLE_HOME_TWO_THIRDS_SIZE, ENABLE_REFINED_HOME_TOOL_TILES, ENABLE_REFINED_HOME_VIDGET_TILES, ENABLE_REFINED_HOME_DASHBOARD_TILES, ENABLE_REFINED_HOME_PROJECT_TILES } from "../homeAskLuxiaFlags";
import { HOME_TILE_GRID, findHomeTileSizeByDimensions, getHomeTileSizePreset } from "./grid";
import {
  isHomeTileSurfaceStyle,
  type HomeTile,
  type HomeTileConfig,
  type HomeTileSize,
  type HomeTileSurfaceStyle,
  type HomeTileTargetScope,
  type HomeTileType,
} from "./types";

/** Full width spans every grid column. */
const HOME_TILE_FULL_WIDTH_COLUMNS = HOME_TILE_GRID.columns;

/** Collection: several accessible items. Item: one chosen (or resolved) item. Tool: a Luxia tool. Guide: dismissible help. */
export type HomeTileModel = "collection" | "item" | "tool" | "guide";

/** The kind of Luxia content a tile is about; collections and items share these. */
export type HomeTileCategory =
  | "projects"
  | "chats"
  | "galaxies"
  | "constellations"
  | "data-sources"
  | "dashboards"
  | "continue"
  | "tools"
  | "updates"
  | "guide"
  | "vidgets"
  /** Tools Concept Demo only. */
  | "agents";

export interface HomeTileDefinition {
  type: HomeTileType;
  model: HomeTileModel;
  label: string;
  /** One line for the Home Tile Library. */
  description: string;
  category: HomeTileCategory;
  /** Sizes this tile may snap to. The first entry is not implied as default. */
  allowedSizes: readonly HomeTileSize[];
  defaultSize: HomeTileSize;
  /** Target scopes this tile accepts; empty means the tile never has a target. */
  targetScopes: readonly HomeTileTargetScope[];
  /** Whether a target is mandatory for this tile. */
  requiresTarget: boolean;
  /** Maximum instances per layout; undefined means unlimited. */
  maxInstances?: number;
  defaultConfig: HomeTileConfig;
  /** Card style when the user hasn't chosen one (Your focus keeps its dark hero look). */
  defaultSurface?: HomeTileSurfaceStyle;
  /**
   * Sizes at which the tile grows with its content (`h` only reserves a starting
   * span). At every other size the tile fills exactly its grid slot height.
   */
  contentHeightSizes?: readonly HomeTileSize[];
  /**
   * Sizes at which the card follows its own content height (never shorter than a Small tile) and
   * stretches only to match a taller tile in the same row. The saved size and position are
   * unchanged; only the empty space below short content goes away.
   */
  compactHeightSizes?: readonly HomeTileSize[];
  /**
   * The card shows its own title and description, so the Home section heading above it would only
   * repeat them: the heading stays for assistive tech (visually hidden) and its height goes to the card,
   * so rows, resizing and the Builder controls line up exactly as with a visible heading.
   */
  cardOwnsHeading?: boolean;
  /**
   * Sizes at which the rendered component already ends with its own Home
   * section margin, so the grid must not add its row gap below it.
   */
  ownBottomSpacingSizes?: readonly HomeTileSize[];
  /**
   * Collection tiles drawn as a layered surface on Home (ENABLE_HOME_COLLECTION_LAYERING): a
   * decorative backing card behind the tile, so a collection reads differently from a tile for
   * one item. Opt-in per collection family; individual tiles never have it.
   */
  layeredSurface?: boolean;
  /**
   * Customize Home shows the quick appearance switcher (Default / Soft / Featured swatches) on
   * this tile's card (ENABLE_HOME_QUICK_APPEARANCE_SWITCHER). Opt-in per tile type.
   */
  quickAppearance?: boolean;
}

function itemTile(
  type: HomeTileType,
  label: string,
  description: string,
  category: HomeTileCategory,
  scope: HomeTileTargetScope,
  defaultSize: HomeTileSize,
  allowedSizes: readonly HomeTileSize[] = ["small", "medium"],
): HomeTileDefinition {
  return {
    type,
    model: scope === "tool" ? "tool" : "item",
    label,
    description,
    category,
    allowedSizes,
    defaultSize,
    targetScopes: [scope],
    requiresTarget: true,
    defaultConfig: {},
  };
}

/**
 * Two-thirds (8 × 4) only for tiles with a designed Two-thirds layout, and only while its flag is
 * on. Listed by width so the Size menu reads Small → Full width.
 */
const TWO_THIRDS: readonly HomeTileSize[] = ENABLE_HOME_TWO_THIRDS_SIZE ? ["two-thirds"] : [];

/**
 * Sizes only the refined Project tiles design (ENABLE_REFINED_HOME_PROJECT_TILES): Full width
 * 12 × 4 for the Projects collection, Two-thirds for the individual Project (with its own flag).
 */
const PROJECTS_FULL_WIDTH: readonly HomeTileSize[] = ENABLE_REFINED_HOME_PROJECT_TILES ? ["wide"] : [];
const PROJECT_TWO_THIRDS: readonly HomeTileSize[] = ENABLE_REFINED_HOME_PROJECT_TILES ? TWO_THIRDS : [];
/** Two-thirds for the individual Dashboard: only with the refined Dashboard design (its own flag). */
const DASHBOARD_TWO_THIRDS: readonly HomeTileSize[] = ENABLE_REFINED_HOME_DASHBOARD_TILES ? TWO_THIRDS : [];

/** Collections never have a target and may be added any number of times. */
function collectionTile(
  type: HomeTileType,
  label: string,
  description: string,
  category: HomeTileCategory,
  options: Pick<HomeTileDefinition, "allowedSizes"> & Partial<HomeTileDefinition> = {
    allowedSizes: ["small", "medium", "large", "wide"],
  },
): HomeTileDefinition {
  return {
    type,
    model: "collection",
    label,
    description,
    category,
    defaultSize: "medium",
    targetScopes: [],
    requiresTarget: false,
    defaultConfig: {},
    ...options,
  };
}

/**
 * Tile catalog. Collections first, then specific items, then tools.
 * The Projects collection replaces the former Pinned projects / Recent projects
 * tiles (now its "pinned" / "updated" views) and keeps their Full-width section.
 */
export const HOME_TILE_DEFINITIONS: Record<HomeTileType, HomeTileDefinition> = {
  "projects-collection": collectionTile(
    "projects-collection",
    "Projects",
    "Your pinned, recently updated or all Projects.",
    "projects",
    {
      allowedSizes: ["small", "medium", "large", ...TWO_THIRDS, ...PROJECTS_FULL_WIDTH, "wide-tall"],
      defaultConfig: { view: "pinned" },
      contentHeightSizes: ["wide-tall"],
      layeredSurface: true,
      quickAppearance: true,
    },
  ),
  "chats-collection": collectionTile(
    "chats-collection",
    "Chats",
    "Your Constellation Chats, most recently opened first.",
    "chats",
    { allowedSizes: ["small", "medium", "large", ...TWO_THIRDS, "wide"], layeredSurface: true, quickAppearance: true },
  ),
  "galaxies-collection": collectionTile(
    "galaxies-collection",
    "Galaxies",
    "The Galaxy of each Project you can access.",
    "galaxies",
    { allowedSizes: ["small", "medium", "large", ...TWO_THIRDS, "wide"], layeredSurface: true, quickAppearance: true },
  ),
  "constellations-collection": collectionTile(
    "constellations-collection",
    "Constellations",
    "Constellations you can use, grouped by Project.",
    "constellations",
    // Not offered in the Tile Library (HOME_TILE_TYPES_NOT_ADDABLE); saved tiles still render and
    // share the collection identity and appearance switcher of the other collections.
    { allowedSizes: ["small", "medium", "large", "wide"], layeredSurface: true, quickAppearance: true },
  ),
  "data-sources-collection": collectionTile(
    "data-sources-collection",
    "Data Sources",
    "Data Sources you can access.",
    "data-sources",
    { allowedSizes: ["small", "medium", "large", "wide"], layeredSurface: true, quickAppearance: true },
  ),
  "dashboards-collection": collectionTile(
    "dashboards-collection",
    "Dashboards",
    "Named Dashboards from your Projects, recently updated first.",
    "dashboards",
    { allowedSizes: ["small", "medium", "large", ...TWO_THIRDS, "wide"], layeredSurface: true, quickAppearance: true },
  ),
  "your-focus": {
    type: "your-focus",
    model: "item",
    label: "Your focus",
    description: "Continue your most recent Chat or Galaxy, or the one you choose.",
    category: "continue",
    allowedSizes: ["small", "medium", "large", "wide"],
    defaultSize: "wide",
    targetScopes: [],
    requiresTarget: false,
    maxInstances: 1,
    defaultConfig: {},
    defaultSurface: "featured",
    contentHeightSizes: ["wide"],
    // At Full width HomeHero's root section carries HI.sectionGap (mb-7).
    ownBottomSpacingSizes: ["wide"],
  },
  project: {
    ...itemTile(
    "project",
    "Project",
    "One Project card with quick links to its Galaxy.",
    "projects",
    "project",
    "medium",
    ["small", "medium", "large", ...PROJECT_TWO_THIRDS],
    ),
    quickAppearance: true,
  },
  chat: {
    ...itemTile(
    "chat",
    "Chat",
    "Continue one Constellation Chat.",
    "chats",
    "chat",
    "small",
    ),
    quickAppearance: true,
  },
  galaxy: {
    ...itemTile(
    "galaxy",
    "Galaxy",
    "Open one Project's Galaxy directly.",
    "galaxies",
    "galaxy",
    "small",
    ),
    // The layered backing is collection identity (applied to collections only), so an individual
    // Galaxy gets the appearance switcher but not the layers.
    quickAppearance: true,
  },
  // Not offered in the Tile Library; saved tiles still render in the refined pattern.
  constellation: {
    ...itemTile(
      "constellation",
      "Constellation",
      "Open one Constellation you can use.",
      "constellations",
      "constellation",
      "small",
    ),
    quickAppearance: true,
  },
  "data-source": {
    ...itemTile(
      "data-source",
      "Data Source",
      "Open one Data Source's settings.",
      "data-sources",
      "data-source",
      "small",
    ),
    quickAppearance: true,
  },
  dashboard: {
    ...itemTile(
    "dashboard",
    "Dashboard",
    "One named Dashboard and its saved outputs.",
    "dashboards",
    "dashboard",
    "small",
    ["small", "medium", "large", ...DASHBOARD_TWO_THIRDS],
    ),
    quickAppearance: true,
  },
  "vidgets-collection": collectionTile(
    "vidgets-collection",
    "Vidgets",
    "Customer-facing assistants in the Projects you manage.",
    "vidgets",
    ENABLE_REFINED_HOME_VIDGET_TILES
      ? { allowedSizes: ["small", "medium", "large", ...TWO_THIRDS, "wide"], layeredSurface: true, quickAppearance: true }
      : { allowedSizes: ["small", "medium", "large", "wide"] },
  ),
  // Refined Tools only: every available tool with equal weight (offered by the library while
  // ENABLE_REFINED_HOME_TOOL_TILES is on; a saved one shows as a plain list when it is off).
  "tools-collection": collectionTile(
    "tools-collection",
    "Tools",
    "The Luxia tools you open directly.",
    "tools",
    // Compact rows (Small), a stacked list (Medium) and the Tools page cards or a two-column list
    // (Two-thirds), whatever the number of tools (see toolsCollectionComposition). Large is not
    // offered; a saved Large tile is shown at the nearest offered size and keeps its saved size.
    { allowedSizes: ["small", "medium", ...TWO_THIRDS], layeredSurface: true, quickAppearance: true },
  ),
  "whats-new": collectionTile(
    "whats-new",
    "What's New",
    "Product updates and Luxia news, newest first.",
    "updates",
    { allowedSizes: ["small", "medium", "large"], maxInstances: 1 },
  ),
  tool: {
    ...itemTile(
      "tool",
      "Tool",
      "Open a Luxia tool such as Writing Assistant or VerifAI.",
      "tools",
      "tool",
      "small",
      // Refined: Small (launcher), Medium (the Tools page card with its stage) and Large (the Tools
      // page's wide card, name and description beside the stage), used in pairs as in the Luxia Default.
      ["small", "medium", "large"],
    ),
    // Previous design: a Large tool card is a compact product card that shows its own heading.
    ...(ENABLE_REFINED_HOME_TOOL_TILES
      ? { quickAppearance: true }
      : { compactHeightSizes: ["large"] as HomeTileSize[], cardOwnsHeading: true }),
  },
  // Refined Vidgets only: one Vidget the user manages or reviews (Home's Vidget rule).
  vidget: {
    ...itemTile(
      "vidget",
      "Vidget",
      "One customer-facing assistant from a Project you manage.",
      "vidgets",
      "vidget",
      "medium",
      ["small", "medium", "large", ...TWO_THIRDS],
    ),
    quickAppearance: true,
  },
  // Tools Concept Demo only (the Library offers them only when the demo passes its chat-shortcut category; "agent" is the internal id).
  agent: {
    ...itemTile("agent", "Chat shortcut", "A saved configuration or Constellation, ready to start a fresh chat.", "agents", "agent", "medium", ["small", "medium", "large"]),
    quickAppearance: true,
  },
  "agents-collection": collectionTile(
    "agents-collection",
    "Chat shortcuts",
    "Your saved configurations and the Constellations you can use.",
    "agents",
    { allowedSizes: ["medium", "large", "wide"], defaultSize: "large", layeredSurface: true, quickAppearance: true },
  ),
  "get-started": {
    type: "get-started",
    model: "guide",
    label: "Get started",
    description: "Short steps from your data to your first Chat.",
    category: "guide",
    allowedSizes: ["large", "wide"],
    defaultSize: "wide",
    targetScopes: [],
    requiresTarget: false,
    maxInstances: 1,
    defaultConfig: {},
    defaultSurface: "soft",
    contentHeightSizes: ["wide"],
  },
  "try-example": {
    type: "try-example",
    model: "guide",
    label: "Discover",
    description: "What Luxia can do, as illustrated starting points that open the real feature.",
    category: "guide",
    allowedSizes: ["small", "medium", "large", "wide"],
    defaultSize: "large",
    targetScopes: [],
    requiresTarget: false,
    maxInstances: 1,
    // Stored on the tile (not as defaultSurface) so saved layouts without a style keep rendering as before.
    defaultConfig: { surface: "featured" },
    contentHeightSizes: ["wide"],
  },
};

export const HOME_TILE_CATEGORY_LABELS: Record<HomeTileCategory, string> = {
  projects: "Projects",
  chats: "Chats",
  galaxies: "Galaxies",
  constellations: "Constellations",
  "data-sources": "Data Sources",
  dashboards: "Dashboards",
  continue: "Continue",
  tools: "Tools",
  updates: "Updates",
  guide: "Getting started",
  vidgets: "Vidgets",
  agents: "Chat shortcuts",
};

export const HOME_TILE_MODEL_LABELS: Record<HomeTileModel, string> = {
  collection: "Collections",
  item: "Specific items",
  tool: "Tools",
  guide: "Getting started",
};

export function isHomeGuideTile(tile: Pick<HomeTile, "type">): boolean {
  return getHomeTileDefinition(tile.type).model === "guide";
}

/** A Guide tile the user hid: it renders as a slim bar in its own place. */
export function isHomeTileCollapsed(tile: Pick<HomeTile, "type"> & { config?: HomeTileConfig }): boolean {
  return isHomeGuideTile(tile) && tile.config?.hidden === true;
}

export function isHomeCollectionTile(tile: Pick<HomeTile, "type">): boolean {
  return getHomeTileDefinition(tile.type).model === "collection";
}

export function isHomeTileType(value: unknown): value is HomeTileType {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(HOME_TILE_DEFINITIONS, value);
}

export function getHomeTileDefinition(type: HomeTileType): HomeTileDefinition {
  return HOME_TILE_DEFINITIONS[type];
}

/**
 * Whether a tile is drawn as a layered collection surface: from its registration (a collection
 * that opts in), never from its title, item count or size. Off while ENABLE_HOME_COLLECTION_LAYERING is off.
 */
/** Whether Customize Home shows the quick appearance switcher on this tile (from its registration). */
export function homeTileHasQuickAppearance(tile: Pick<HomeTile, "type">): boolean {
  return ENABLE_HOME_QUICK_APPEARANCE_SWITCHER && HOME_TILE_DEFINITIONS[tile.type].quickAppearance === true;
}

export function homeTileIsLayeredCollection(tile: Pick<HomeTile, "type">): boolean {
  if (!ENABLE_HOME_COLLECTION_LAYERING) return false;
  const definition = HOME_TILE_DEFINITIONS[tile.type];
  return definition.model === "collection" && definition.layeredSurface === true;
}

/** The size preset a tile is currently at, if its dimensions match one. */
export function getHomeTileSizeId(tile: Pick<HomeTile, "w" | "h">): HomeTileSize | undefined {
  return findHomeTileSizeByDimensions(tile.w, tile.h)?.id;
}

/**
 * True when the tile grows with its content at its current size (otherwise it fills its slot).
 * A hidden Guide tile also hugs its slim bar, so hiding it never leaves an empty slot.
 */
export function homeTileUsesContentHeight(
  tile: Pick<HomeTile, "type" | "w" | "h"> & { config?: HomeTileConfig },
): boolean {
  if (isHomeTileCollapsed(tile)) return true;
  const size = getHomeTileSizeId(tile);
  return Boolean(size && getHomeTileDefinition(tile.type).contentHeightSizes?.includes(size));
}

/** True when the tile's Home section heading is visually hidden (see cardOwnsHeading). */
export function homeTileHidesSectionHeading(tile: Pick<HomeTile, "type">): boolean {
  return Boolean(getHomeTileDefinition(tile.type).cardOwnsHeading);
}

/** True when the card follows its content height at its current size (see compactHeightSizes). */
export function homeTileUsesCompactHeight(tile: Pick<HomeTile, "type" | "w" | "h">): boolean {
  const size = getHomeTileSizeId(tile);
  return Boolean(size && getHomeTileDefinition(tile.type).compactHeightSizes?.includes(size));
}

/**
 * Smaller allowed sizes a dragged tile may take to fit beside other tiles,
 * largest first (narrower, never taller). Empty for tiles at a content-height
 * size (Full-width Your focus / Projects collection): shrinking those swaps their
 * whole section for a compact tile, so it's never done automatically.
 */
export function getHomeTileFitSizes(tile: HomeTile): Array<{ id: HomeTileSize; w: number; h: number }> {
  if (homeTileUsesContentHeight(tile)) return [];
  return getHomeTileDefinition(tile.type).allowedSizes
    .map((id) => getHomeTileSizePreset(id))
    .filter((size) => size.w < tile.w && size.h <= tile.h)
    .sort((a, b) => b.w - a.w || b.h - a.h)
    .map(({ id, w, h }) => ({ id, w, h }));
}

/**
 * Smaller sizes a Full-width tile may take so another tile fits beside it,
 * largest first. Only offered after the user rests a dragged tile beside it
 * (never automatically): these tiles switch from their full Home section to a
 * compact tile. Empty for tiles that aren't Full width.
 */
export function getHomeTileBesideSizes(tile: HomeTile): Array<{ id: HomeTileSize; w: number; h: number }> {
  if (tile.w !== HOME_TILE_FULL_WIDTH_COLUMNS) return [];
  return getHomeTileDefinition(tile.type).allowedSizes
    .map((id) => getHomeTileSizePreset(id))
    .filter((size) => size.w < HOME_TILE_FULL_WIDTH_COLUMNS)
    .sort((a, b) => b.w - a.w || b.h - a.h)
    .map(({ id, w, h }) => ({ id, w, h }));
}

/** The tile's card style: its saved choice, or its type's default (Default white unless stated). */
export function getHomeTileSurfaceStyle(tile: Pick<HomeTile, "type" | "config">): HomeTileSurfaceStyle {
  const saved = tile.config.surface;
  if (isHomeTileSurfaceStyle(saved)) return saved;
  return getHomeTileDefinition(tile.type).defaultSurface ?? "default";
}

/** The style a newly added tile of this type starts with. */
export function getHomeTileStartingSurface(type: HomeTileType): HomeTileSurfaceStyle {
  return getHomeTileSurfaceStyle({ type, config: getHomeTileDefinition(type).defaultConfig });
}

/** True when the rendered component already ends with its own section margin at this size. */
export function homeTileHasOwnBottomSpacing(tile: Pick<HomeTile, "type" | "w" | "h">): boolean {
  const size = getHomeTileSizeId(tile);
  return Boolean(size && getHomeTileDefinition(tile.type).ownBottomSpacingSizes?.includes(size));
}
