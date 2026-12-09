import { HOME_TILE_SIZE_PRESETS } from "@/app/features/home/homeBuilder/grid";
import { getHomeLayoutStorageKey, readHomeLayout, writeHomeLayout } from "@/app/features/home/homeBuilder/storage";
import type { HomeLayout, HomeTile } from "@/app/features/home/homeBuilder/types";
import { getConceptBehaviour } from "./demoMode";
import { conceptUserKey, type AgentRef } from "./conceptStore";

/**
 * Concept Home layout (Tools Concept Demo only). The demo Home is the real Home Builder under a
 * namespaced user key (`tools-concept:<userId>`), so the real layout, My Default and presets are
 * never read for writing or written. On the first demo visit it is seeded once: the demo Agent
 * tiles on top, then a copy of the user's current Home below. Later visits keep what the user
 * customised (never re-seeded unless Reset demo clears the concept keys).
 */
export function ensureConceptHomeSeed(userId: string): string {
  const key = conceptUserKey(userId);
  try {
    if (localStorage.getItem(getHomeLayoutStorageKey(key)) !== null) return key;
    const behaviour = getConceptBehaviour();
    const seed = behaviour.homeSeed[userId] ?? behaviour.homeSeed.default ?? [];
    const base = readHomeLayout(userId).layout;
    const seedTiles: HomeTile[] = seed.map((entry, index) => {
      const preset = HOME_TILE_SIZE_PRESETS[entry.size];
      return {
        id: `concept-${entry.type}-${index}`,
        type: entry.type,
        ...(entry.entityId ? { target: { scope: "agent" as const, entityId: entry.entityId, ...(entry.projectId ? { projectId: entry.projectId } : {}) } } : {}),
        x: entry.x,
        y: entry.y,
        w: preset.w,
        h: preset.h,
        config: { surface: entry.surface },
      };
    });
    const offset = seedTiles.reduce((max, tile) => Math.max(max, tile.y + tile.h), 0);
    const layout: HomeLayout = {
      ...base,
      tiles: [...seedTiles, ...base.tiles.map((tile) => ({ ...tile, y: tile.y + offset }))],
    };
    writeHomeLayout(key, layout);
  } catch {
    /* storage unavailable: the concept Home falls back to the default layout */
  }
  return key;
}

/** Home tile target for an Agent reference. */
export function agentTileTarget(ref: AgentRef): { scope: "agent"; entityId: string; projectId?: string } {
  return ref.kind === "personal"
    ? { scope: "agent", entityId: `personal:${ref.agentId}` }
    : { scope: "agent", entityId: `constellation:${ref.constellationId}`, projectId: ref.projectId };
}

/** Is this shortcut already on the user's concept Home? (Reads the namespaced layout only.) */
export function isShortcutOnConceptHome(userId: string, ref: AgentRef): boolean {
  const key = ensureConceptHomeSeed(userId);
  const target = agentTileTarget(ref);
  return readHomeLayout(key).layout.tiles.some((tile) => tile.type === "agent" && tile.target?.entityId === target.entityId);
}

/**
 * Add a shortcut tile to the concept Home from outside Home (Constellation Settings / Constellation
 * chat). Appended at the bottom in the default medium size; arranging it stays in Customize Home.
 * Writes only the namespaced concept layout. Returns false when it was already there or storage failed.
 */
export function addShortcutToConceptHome(userId: string, ref: AgentRef): boolean {
  const key = ensureConceptHomeSeed(userId);
  const { layout } = readHomeLayout(key);
  const target = agentTileTarget(ref);
  if (layout.tiles.some((tile) => tile.type === "agent" && tile.target?.entityId === target.entityId)) return false;
  const preset = HOME_TILE_SIZE_PRESETS.medium;
  const bottom = layout.tiles.reduce((max, tile) => Math.max(max, tile.y + tile.h), 0);
  const tile: HomeTile = { id: `concept-agent-${Date.now().toString(36)}`, type: "agent", target, x: 0, y: bottom, w: preset.w, h: preset.h, config: {} };
  return writeHomeLayout(key, { ...layout, tiles: [...layout.tiles, tile] });
}
