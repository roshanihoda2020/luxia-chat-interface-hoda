import { LEGACY_HOME_PREFERENCE_OWNER } from "../homePreferenceScope";
import { readSavedHomeRecentPreviewCount } from "../homeRecentPreviewCount";
import { createDefaultHomeLayout } from "./defaultLayout";
import { HOME_TILE_GRID } from "./grid";
import { migrateHomeLayoutData } from "./migration";
import { parseHomeLayout, recoverHomeLayout, serializeHomeLayout, type HomeLayoutRecovery } from "./validation";
import type { HomeLayout } from "./types";

/**
 * Per prototype user. The `v1` segment is the storage key format, not the
 * layout schema: layouts carry their own `schemaVersion` and older versions
 * are migrated on read (migration.ts). Independent of the Home preference keys.
 */
const HOME_LAYOUT_STORAGE_PREFIX = "luxia-home-layout:v1:";

/** One-time copy of a layout as it was before its first schema migration. Never overwritten. */
const HOME_LAYOUT_BACKUP_PREFIX = "luxia-home-layout:pre-migration-backup:";

export function getHomeLayoutStorageKey(userId: string): string {
  return `${HOME_LAYOUT_STORAGE_PREFIX}${userId}`;
}

export function getHomeLayoutBackupKey(userId: string): string {
  return `${HOME_LAYOUT_BACKUP_PREFIX}${userId}`;
}

/**
 * Copies of saved layout text this build had to recover (a tile size or tile it cannot show),
 * newest last, as `[{ savedAt, text }]`. A text already kept is not added again; the oldest copy
 * goes after HOME_LAYOUT_RECOVERY_BACKUP_LIMIT. Only text the user's own Home saved is kept,
 * never a recovered version.
 */
const HOME_LAYOUT_RECOVERY_BACKUP_LIMIT = 5;
const HOME_LAYOUT_RECOVERY_BACKUP_PREFIX = "luxia-home-layout:recovery-backup:";

export function getHomeLayoutRecoveryBackupKey(userId: string): string {
  return `${HOME_LAYOUT_RECOVERY_BACKUP_PREFIX}${userId}`;
}

/**
 * What this build changed when it showed a recovered layout, per user (this page session).
 * writeHomeLayout uses it to put the saved sizes and set-aside tiles back, so a save never
 * silently replaces the original with the recovered fallback.
 */
interface HomeLayoutRecord {
  /** id → the size the user's layout saved and the size this build shows instead. */
  resized: Map<string, { original: { w: number; h: number }; shown: { w: number; h: number } }>;
  setAside: HomeLayoutRecovery["setAside"];
}
const recoveries = new Map<string, HomeLayoutRecord>();

export type HomeLayoutReadResult = {
  layout: HomeLayout;
  /** "default" when nothing was saved, the saved value was invalid, or storage failed. */
  source: "saved" | "default";
  /** Schema version the saved layout was migrated from, if it was. */
  migratedFrom?: number;
  /** Why a saved value was rejected, for debugging. */
  error?: string;
  /** Present when the saved layout was shown recovered (see recoverHomeLayout). */
  recovered?: { warnings: string[] };
};

/**
 * Always returns a usable layout. An older saved layout is migrated in memory;
 * the stored text stays as it was until the user's next change saves the new
 * version, and a copy of it is kept once under the backup key. An invalid
 * saved value is left in place (not deleted) so it can be inspected; the
 * default is used instead.
 */
export function readHomeLayout(userId: string): HomeLayoutReadResult {
  if (!userId) return { layout: createDefaultHomeLayout(), source: "default" };
  try {
    const raw = localStorage.getItem(getHomeLayoutStorageKey(userId));
    if (raw === null) return { layout: createDefaultHomeLayout(), source: "default" };
    let data: unknown;
    try {
      data = JSON.parse(raw) as unknown;
    } catch {
      return { layout: createDefaultHomeLayout(), source: "default", error: "stored layout is not valid JSON" };
    }
    const migration = migrateHomeLayoutData(data, {
      // The old shared Show choice belongs to the identity sessions start as (homePreferenceScope).
      legacyRecentLimit: userId === LEGACY_HOME_PREFERENCE_OWNER
        ? (() => {
          const count = readSavedHomeRecentPreviewCount();
          return count === null ? null : String(count);
        })()
        : null,
    });
    const parsed = parseHomeLayout(migration.data);
    if (!parsed.ok) {
      // Recover tile by tile instead of falling back to the default Home (which the next edit
      // would then save over the user's layout). Back up the raw text first.
      const recovery = recoverHomeLayout(migration.data);
      if (!recovery || recovery.layout.tiles.length === 0 || !backUpForRecovery(userId, raw)) {
        recoveries.delete(userId);
        return { layout: createDefaultHomeLayout(), source: "default", error: parsed.error };
      }
      if (migration.migratedFrom !== undefined) backUpHomeLayoutOnce(userId, raw);
      const resized: HomeLayoutRecord["resized"] = new Map();
      for (const tile of recovery.layout.tiles) {
        const original = recovery.resized.get(tile.id);
        if (original) resized.set(tile.id, { original, shown: { w: tile.w, h: tile.h } });
      }
      recoveries.set(userId, { resized, setAside: recovery.setAside });
      return {
        layout: recovery.layout,
        source: "saved",
        migratedFrom: migration.migratedFrom,
        error: parsed.error,
        recovered: { warnings: recovery.warnings },
      };
    }
    recoveries.delete(userId);
    if (migration.migratedFrom !== undefined) {
      backUpHomeLayoutOnce(userId, raw);
      // Also keep this exact pre-migration text with the recovery copies (the one-time backup
      // above may already hold an older version's text).
      backUpForRecovery(userId, raw);
    }
    return { layout: parsed.layout, source: "saved", migratedFrom: migration.migratedFrom };
  } catch {
    return { layout: createDefaultHomeLayout(), source: "default", error: "storage unavailable" };
  }
}

function backUpHomeLayoutOnce(userId: string, raw: string): void {
  try {
    const key = getHomeLayoutBackupKey(userId);
    if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
  } catch {
    /* a missing backup never blocks reading the layout */
  }
}

/** True when the recovery backups hold `raw` (added now if needed). False: don't recover. */
function backUpForRecovery(userId: string, raw: string, savedAt = Date.now()): boolean {
  try {
    const key = getHomeLayoutRecoveryBackupKey(userId);
    let copies: { savedAt: number; text: string }[] = [];
    try {
      const existing = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
      if (Array.isArray(existing)) copies = existing.filter((copy) => typeof copy?.text === "string");
    } catch {
      /* an unreadable backup value is replaced */
    }
    if (copies.some((copy) => copy.text === raw)) return true;
    copies = [...copies, { savedAt, text: raw }].slice(-HOME_LAYOUT_RECOVERY_BACKUP_LIMIT);
    localStorage.setItem(key, JSON.stringify(copies));
    return true;
  } catch {
    return false;
  }
}

type Rect = { x: number; y: number; w: number; h: number };

function isRect(value: Record<string, unknown>): boolean {
  return [value.x, value.y, value.w, value.h].every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0);
}

function overlapsRect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * The text to store for a valid layout, with what a recovery changed put back: a tile still
 * shown at its recovered size is stored at its saved size again (when that fits where the tile
 * now is, without touching another tile), and set-aside tiles are kept (when their cells are
 * still free). A tile the user resized or removed keeps the user's choice. Anything that no
 * longer fits remains in the recovery backup.
 */
function withRecoveryRestored(userId: string, text: string, update = true): string {
  const recovery = recoveries.get(userId);
  if (!recovery) return text;
  const stored = JSON.parse(text) as { tiles: (Rect & Record<string, unknown>)[] } & Record<string, unknown>;
  const others = (id: unknown) => stored.tiles.filter((tile) => tile.id !== id);
  const stillResized: HomeLayoutRecord["resized"] = new Map();
  for (const tile of stored.tiles) {
    const entry = recovery.resized.get(String(tile.id));
    if (!entry || entry.shown.w !== tile.w || entry.shown.h !== tile.h) continue;
    const restored: Rect = { x: tile.x, y: tile.y, w: entry.original.w, h: entry.original.h };
    if (restored.x + restored.w > HOME_TILE_GRID.columns) continue;
    if (others(tile.id).some((other) => overlapsRect(other, restored))) continue;
    tile.w = entry.original.w;
    tile.h = entry.original.h;
    stillResized.set(String(tile.id), entry);
  }
  const ids = new Set(stored.tiles.map((tile) => tile.id));
  const setAside = recovery.setAside.filter((tile) => {
    if (ids.has(tile.id) || !isRect(tile)) return false;
    if (stored.tiles.some((other) => overlapsRect(other, tile as unknown as Rect))) return false;
    stored.tiles.push(tile as Rect & Record<string, unknown>);
    ids.add(tile.id);
    return true;
  });
  if (update) recoveries.set(userId, { resized: stillResized, setAside });
  return JSON.stringify(stored);
}

/** Saves only a valid layout. Returns false when invalid or storage fails. */
export function writeHomeLayout(userId: string, layout: HomeLayout): boolean {
  if (!userId) return false;
  const valid = serializeHomeLayout(layout);
  if (valid === null) return false;
  const text = withRecoveryRestored(userId, valid);
  try {
    localStorage.setItem(getHomeLayoutStorageKey(userId), text);
    return true;
  } catch {
    return false;
  }
}

/** Reset to default: removes this user's saved layout only (any migration backup is kept). */
export function clearHomeLayout(userId: string): void {
  if (!userId) return;
  recoveries.delete(userId);
  try {
    localStorage.removeItem(getHomeLayoutStorageKey(userId));
  } catch {
    /* ignore quota / private-mode failures */
  }
}

/**
 * My Default: one optional snapshot of a Home Layout the user chose to keep,
 * separate from the automatically saved current Home. Per prototype user, in
 * this browser only. Reset to Luxia Default never touches it.
 */
const HOME_MY_DEFAULT_STORAGE_PREFIX = "luxia-home-my-default:v1:";

export function getHomeMyDefaultStorageKey(userId: string): string {
  return `${HOME_MY_DEFAULT_STORAGE_PREFIX}${userId}`;
}

export interface HomeMyDefault {
  layout: HomeLayout;
  savedAt: number;
}

/** The user's My Default, or null when none is saved or the saved value is unusable. */
export function readHomeMyDefault(userId: string): HomeMyDefault | null {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(getHomeMyDefaultStorageKey(userId));
    if (raw === null) return null;
    const data = JSON.parse(raw) as { savedAt?: unknown; layout?: unknown };
    const migrated = migrateHomeLayoutData(data.layout, { legacyRecentLimit: null }).data;
    const parsed = parseHomeLayout(migrated);
    // A My Default this build can't fully show is recovered for display only; its stored text is
    // never rewritten here (only the user's own "Save as My Default" replaces it).
    const layout = parsed.ok ? parsed.layout : recoverHomeLayout(migrated)?.layout;
    if (!layout || layout.tiles.length === 0) return null;
    return { layout, savedAt: typeof data.savedAt === "number" ? data.savedAt : 0 };
  } catch {
    return null;
  }
}

/** Saves a copy of `layout` as the user's My Default. Returns the snapshot, or null when invalid or storage fails. */
export function writeHomeMyDefault(userId: string, layout: HomeLayout, savedAt = Date.now()): HomeMyDefault | null {
  if (!userId) return null;
  const text = serializeHomeLayout(layout);
  if (text === null) return null;
  try {
    // Like the current Home: tiles shown at a recovered size are kept at their saved size.
    localStorage.setItem(
      getHomeMyDefaultStorageKey(userId),
      JSON.stringify({ savedAt, layout: JSON.parse(withRecoveryRestored(userId, text, false)) as unknown }),
    );
    return { layout: JSON.parse(text) as HomeLayout, savedAt };
  } catch {
    return null;
  }
}
