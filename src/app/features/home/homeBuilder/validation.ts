import { HOME_TILE_GRID, HOME_TILE_SIZE_PRESETS } from "./grid";
import { migrateHomeLayoutData } from "./migration";
import { getHomeTileDefinition, isHomeTileType } from "./registry";
import {
  HOME_LAYOUT_SCHEMA_VERSION,
  isHomeTileSurfaceStyle,
  type HomeLayout,
  type HomeSections,
  HOME_SYSTEM_SECTION_TILE_TYPES,
  type HomeTileConfig,
  type HomeTile,
  type HomeTileTarget,
} from "./types";

/** Guards against corrupted or runaway stored data. */
export const HOME_LAYOUT_LIMITS = {
  maxTiles: 48,
  maxRow: 500,
  maxIdLength: 128,
  maxConfigKeys: 24,
} as const;

export type HomeLayoutParseResult =
  | { ok: true; layout: HomeLayout }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGridInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isNonEmptyId(value: unknown): value is string {
  return (
    typeof value === "string"
    && value.trim().length > 0
    && value.length <= HOME_LAYOUT_LIMITS.maxIdLength
  );
}

function parseTarget(
  raw: unknown,
  allowedScopes: readonly string[],
): HomeTileTarget | string {
  if (!isPlainObject(raw)) return "target must be an object";
  if (typeof raw.scope !== "string" || !allowedScopes.includes(raw.scope)) {
    return `target scope "${String(raw.scope)}" is not allowed`;
  }
  if (!isNonEmptyId(raw.entityId)) return "target entityId is invalid";
  if (raw.projectId !== undefined && !isNonEmptyId(raw.projectId)) {
    return "target projectId is invalid";
  }
  return {
    scope: raw.scope as HomeTileTarget["scope"],
    entityId: raw.entityId,
    ...(raw.projectId !== undefined ? { projectId: raw.projectId as string } : {}),
  };
}

function parseConfig(raw: unknown): HomeTileConfig | string {
  if (raw === undefined) return {};
  if (!isPlainObject(raw)) return "config must be an object";
  const entries = Object.entries(raw);
  if (entries.length > HOME_LAYOUT_LIMITS.maxConfigKeys) return "config has too many keys";
  const config: HomeTileConfig = {};
  for (const [key, value] of entries) {
    const valid =
      value === null
      || typeof value === "string"
      || typeof value === "boolean"
      || (typeof value === "number" && Number.isFinite(value));
    if (!valid) return `config "${key}" must be a string, number, boolean or null`;
    // An unknown card style falls back to the tile's default instead of rejecting the layout.
    if (key === "surface" && !isHomeTileSurfaceStyle(value)) continue;
    config[key] = value as HomeTileConfig[string];
  }
  return config;
}

function parseTile(raw: unknown, index: number): HomeTile | string {
  const at = `tile ${index}`;
  if (!isPlainObject(raw)) return `${at}: must be an object`;
  if (!isNonEmptyId(raw.id)) return `${at}: id is invalid`;
  if (!isHomeTileType(raw.type)) return `${at}: unknown type "${String(raw.type)}"`;
  if ((HOME_SYSTEM_SECTION_TILE_TYPES as readonly string[]).includes(raw.type)) {
    return `${at}: "${raw.type}" is a Home section, not a tile`;
  }

  const { x, y, w, h } = raw;
  if (!isGridInt(x) || !isGridInt(y) || !isGridInt(w) || !isGridInt(h)) {
    return `${at}: x, y, w and h must be non-negative integers`;
  }
  if (x + w > HOME_TILE_GRID.columns) return `${at}: exceeds ${HOME_TILE_GRID.columns} columns`;
  if (y > HOME_LAYOUT_LIMITS.maxRow) return `${at}: row is out of range`;

  const definition = getHomeTileDefinition(raw.type);
  const sizeAllowed = definition.allowedSizes.some((sizeId) => {
    const preset = HOME_TILE_SIZE_PRESETS[sizeId];
    return preset.w === w && preset.h === h;
  });
  if (!sizeAllowed) return `${at}: size ${w}x${h} is not allowed for "${raw.type}"`;

  let target: HomeTileTarget | undefined;
  if (raw.target !== undefined) {
    const parsed = parseTarget(raw.target, definition.targetScopes);
    if (typeof parsed === "string") return `${at}: ${parsed}`;
    target = parsed;
  } else if (definition.requiresTarget) {
    return `${at}: a target is required for "${raw.type}"`;
  }

  const config = parseConfig(raw.config);
  if (typeof config === "string") return `${at}: ${config}`;

  return {
    id: raw.id,
    type: raw.type,
    ...(target ? { target } : {}),
    x,
    y,
    w,
    h,
    config,
  };
}

/** System section visibility; unknown values fall back to the Luxia default for that section. */
function parseSections(raw: unknown): HomeSections | undefined {
  if (!isPlainObject(raw)) return undefined;
  return {
    getStarted: raw.getStarted === "shown" || raw.getStarted === "hidden" ? raw.getStarted : "auto",
    discover: raw.discover === "hidden" ? "hidden" : "shown",
  };
}

function overlaps(a: HomeTile, b: HomeTile): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Validates untrusted layout data and returns a clean copy.
 * Tile order is kept exactly as given; nothing is sorted or repositioned.
 */
export function parseHomeLayout(raw: unknown): HomeLayoutParseResult {
  if (!isPlainObject(raw)) return { ok: false, error: "layout must be an object" };
  if (raw.schemaVersion !== HOME_LAYOUT_SCHEMA_VERSION) {
    return { ok: false, error: `unsupported schemaVersion "${String(raw.schemaVersion)}"` };
  }
  if (!Array.isArray(raw.tiles)) return { ok: false, error: "tiles must be an array" };
  if (raw.tiles.length > HOME_LAYOUT_LIMITS.maxTiles) {
    return { ok: false, error: "too many tiles" };
  }

  const tiles: HomeTile[] = [];
  const ids = new Set<string>();
  for (let index = 0; index < raw.tiles.length; index += 1) {
    const tile = parseTile(raw.tiles[index], index);
    if (typeof tile === "string") return { ok: false, error: tile };
    if (ids.has(tile.id)) return { ok: false, error: `duplicate tile id "${tile.id}"` };
    const collision = tiles.find((placed) => overlaps(placed, tile));
    if (collision) {
      return { ok: false, error: `tile "${tile.id}" overlaps "${collision.id}"` };
    }
    ids.add(tile.id);
    tiles.push(tile);
  }

  const sections = parseSections(raw.sections);
  return { ok: true, layout: { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, ...(sections ? { sections } : {}) } };
}

/** JSON for storage. Returns null when the layout does not validate. */
export function serializeHomeLayout(layout: HomeLayout): string | null {
  const result = parseHomeLayout(layout);
  return result.ok ? JSON.stringify(result.layout) : null;
}

/** Parses stored JSON text (migrating older versions); malformed JSON is reported, never thrown. */
export function deserializeHomeLayout(text: string): HomeLayoutParseResult {
  try {
    return parseHomeLayout(migrateHomeLayoutData(JSON.parse(text) as unknown).data);
  } catch {
    return { ok: false, error: "stored layout is not valid JSON" };
  }
}

// ---------------------------------------------------------------------------------------------
// Saved-layout recovery (read side only). The strict parser above stays the rule for anything
// that is written. When a saved layout fails it (for example a tile size this build does not
// offer, such as Two-thirds saved by a newer build or with its flag on), the layout is recovered
// tile by tile instead of being replaced by the default Home:
// - a tile whose only problem is its size takes the nearest allowed size of its type, at the
//   same position, and only when that touches no other tile (other tiles never move);
// - any other unreadable tile, or a tile that collides, is set aside: not shown, but kept so the
//   next save can put it back unchanged (storage.ts). Nothing else is dropped.
// The caller keeps the raw text in a backup before anything is written (storage.ts).
// ---------------------------------------------------------------------------------------------

export interface HomeLayoutRecovery {
  layout: HomeLayout;
  /** Tiles shown at a different size than saved: id → the saved (original) w and h. */
  resized: Map<string, { w: number; h: number }>;
  /** Raw tiles that could not be shown at all (kept verbatim for the next save). */
  setAside: Record<string, unknown>[];
  warnings: string[];
}

/** Recovers what it can from a layout the strict parser rejects. Null when there is no tile list at all. */
export function recoverHomeLayout(raw: unknown): HomeLayoutRecovery | null {
  if (!isPlainObject(raw) || raw.schemaVersion !== HOME_LAYOUT_SCHEMA_VERSION || !Array.isArray(raw.tiles)) return null;
  const rawTiles = raw.tiles.slice(0, HOME_LAYOUT_LIMITS.maxTiles);
  const warnings: string[] = [];
  const setAside: Record<string, unknown>[] = [];
  const resized = new Map<string, { w: number; h: number }>();
  const ids = new Set<string>();
  // Pass 1: every tile that is valid as saved keeps its exact place (first come wins a collision).
  const accepted: (HomeTile | null)[] = rawTiles.map(() => null);
  const pending: number[] = [];
  const placed: HomeTile[] = [];
  rawTiles.forEach((rawTile, index) => {
    const tile = parseTile(rawTile, index);
    if (typeof tile === "string") {
      pending.push(index);
      return;
    }
    if (ids.has(tile.id) || placed.some((other) => overlaps(other, tile))) {
      warnings.push(`tile "${tile.id}" collides or repeats an id: set aside`);
      if (isPlainObject(rawTile)) setAside.push(rawTile);
      return;
    }
    ids.add(tile.id);
    placed.push(tile);
    accepted[index] = tile;
  });
  // Pass 2: tiles whose only problem is their size get the nearest size that fits where they are.
  for (const index of pending) {
    const rawTile = rawTiles[index];
    const repaired = isPlainObject(rawTile) ? resizeToAllowed(rawTile, index, placed, ids) : null;
    if (repaired) {
      ids.add(repaired.tile.id);
      placed.push(repaired.tile);
      accepted[index] = repaired.tile;
      resized.set(repaired.tile.id, repaired.original);
      warnings.push(`tile "${repaired.tile.id}" shown at ${repaired.tile.w}x${repaired.tile.h} instead of ${repaired.original.w}x${repaired.original.h}`);
    } else {
      warnings.push(`tile ${index} could not be shown: set aside`);
      if (isPlainObject(rawTile)) setAside.push(rawTile);
    }
  }
  const tiles = accepted.filter((tile): tile is HomeTile => tile !== null);
  const sections = parseSections(raw.sections);
  return { layout: { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles, ...(sections ? { sections } : {}) }, resized, setAside, warnings };
}

function resizeToAllowed(
  rawTile: Record<string, unknown>,
  index: number,
  placed: readonly HomeTile[],
  ids: ReadonlySet<string>,
): { tile: HomeTile; original: { w: number; h: number } } | null {
  const { type, x, y, w, h } = rawTile;
  if (!isHomeTileType(type) || !isGridInt(x) || !isGridInt(y) || !isGridInt(w) || !isGridInt(h)) return null;
  if (!isNonEmptyId(rawTile.id) || ids.has(rawTile.id)) return null;
  const definition = getHomeTileDefinition(type);
  // Prefer sizes inside the saved footprint (they can never touch another tile), then the
  // closest size overall.
  const candidates = definition.allowedSizes
    .map((sizeId) => HOME_TILE_SIZE_PRESETS[sizeId])
    .map((preset) => ({ w: preset.w, h: preset.h, inside: preset.w <= w && preset.h <= h, distance: Math.abs(preset.w - w) + Math.abs(preset.h - h) }))
    .sort((a, b) => Number(b.inside) - Number(a.inside) || a.distance - b.distance || b.w * b.h - a.w * a.h);
  for (const size of candidates) {
    if (x + size.w > HOME_TILE_GRID.columns) continue;
    const tile = parseTile({ ...rawTile, w: size.w, h: size.h }, index);
    if (typeof tile === "string") return null; // another problem than the size: not repairable
    if (placed.some((other) => overlaps(other, tile))) continue;
    return { tile, original: { w, h } };
  }
  return null;
}
