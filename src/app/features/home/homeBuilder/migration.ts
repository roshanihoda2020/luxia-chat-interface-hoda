import { HOME_LAYOUT_SCHEMA_VERSION, HOME_SYSTEM_SECTION_TILE_TYPES, type HomeSections } from "./types";

/**
 * Saved Home layouts are user data, so old versions are converted, never
 * dropped. Migration is deterministic and idempotent: running it on its own
 * output changes nothing, and every tile keeps its id, position, size, style,
 * target and other config.
 *
 * Version 1 → 2: the Pinned projects / Recent projects tiles become the
 * Projects collection with the matching view. Everything else is unchanged.
 *
 * Version 2 → 3: system-managed sections leave the tile grid. "Continue where you
 * left off" (Your focus) is removed; Get started and Discover become section
 * visibility (shown unless the user had hidden or removed the tile); a What's New
 * tile is removed (the Updates notice keeps its own per-user preference). Every
 * other tile keeps its id, position, size, style, target and config. The raw text
 * is backed up before anything is saved (storage.ts).
 */

/** Tile types that only exist in version 1 layouts, and the Projects view each becomes. */
export const LEGACY_PROJECT_LIST_TILE_VIEWS = {
  "pinned-projects": "pinned",
  "recent-projects": "updated",
} as const;

export interface HomeLayoutMigrationContext {
  /**
   * The Show 3 / 6 / 9 / All choice the old Recent projects section kept in a
   * shared key. Only passed when that value can be attributed to this user;
   * a migrated Recent tile then keeps it as its own `limit`.
   */
  legacyRecentLimit?: string | null;
}

export interface HomeLayoutMigrationResult {
  data: unknown;
  /** Version the stored data had, when it was migrated. */
  migratedFrom?: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function migrateTileV1(raw: unknown, context: HomeLayoutMigrationContext): unknown {
  if (!isPlainObject(raw) || typeof raw.type !== "string") return raw;
  if (!Object.prototype.hasOwnProperty.call(LEGACY_PROJECT_LIST_TILE_VIEWS, raw.type)) return raw;
  const view = LEGACY_PROJECT_LIST_TILE_VIEWS[raw.type as keyof typeof LEGACY_PROJECT_LIST_TILE_VIEWS];
  const config = isPlainObject(raw.config) ? raw.config : {};
  const limit = view === "updated" && config.limit === undefined && context.legacyRecentLimit
    ? { limit: context.legacyRecentLimit }
    : {};
  return { ...raw, type: "projects-collection", config: { ...config, view, ...limit } };
}

const SYSTEM_TYPES: readonly string[] = HOME_SYSTEM_SECTION_TILE_TYPES;

function guideVisibility(tiles: unknown[], type: string): "shown" | "hidden" {
  const tile = tiles.find((entry) => isPlainObject(entry) && entry.type === type);
  if (!isPlainObject(tile)) return "hidden"; // removed (or never added): respect it, don't force it back
  const config = isPlainObject(tile.config) ? tile.config : {};
  return config.hidden === true ? "hidden" : "shown";
}

function migrateV2(raw: Record<string, unknown> & { tiles: unknown[] }): Record<string, unknown> {
  const sections: HomeSections = {
    // A Get started tile the user kept follows onboarding again ("auto": shown while setup is
    // unfinished); one they hid or removed stays hidden.
    getStarted: guideVisibility(raw.tiles, "get-started") === "shown" ? "auto" : "hidden",
    discover: guideVisibility(raw.tiles, "try-example"),
  };
  return {
    ...raw,
    schemaVersion: 3,
    tiles: raw.tiles.filter((tile) => !(isPlainObject(tile) && typeof tile.type === "string" && SYSTEM_TYPES.includes(tile.type))),
    sections,
  };
}

/**
 * Converts stored layout data to the current schema. Data that is already
 * current, or that isn't a recognisable layout, is returned unchanged (and
 * then validated or rejected by parseHomeLayout as usual).
 */
export function migrateHomeLayoutData(
  raw: unknown,
  context: HomeLayoutMigrationContext = {},
): HomeLayoutMigrationResult {
  if (!isPlainObject(raw) || !Array.isArray(raw.tiles) || (raw.schemaVersion !== 1 && raw.schemaVersion !== 2)) {
    return { data: raw };
  }
  const migratedFrom = raw.schemaVersion as number;
  let data: Record<string, unknown> & { tiles: unknown[] } = raw as Record<string, unknown> & { tiles: unknown[] };
  if (data.schemaVersion === 1) {
    data = { ...data, schemaVersion: 2, tiles: data.tiles.map((tile) => migrateTileV1(tile, context)) };
  }
  if (data.schemaVersion === 2) data = migrateV2(data) as typeof data;
  return { data: { ...data, schemaVersion: HOME_LAYOUT_SCHEMA_VERSION }, migratedFrom };
}
