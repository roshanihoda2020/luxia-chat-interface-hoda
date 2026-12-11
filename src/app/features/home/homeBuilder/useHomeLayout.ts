import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { Undo2 } from "lucide-react";
import { luxiaToast } from "@/app/features/shared/luxiaToast";
import { HOME_BUILDER_STATUS_EVENT } from "./HomeBuilderToolbar";
import { createDefaultHomeLayout, type HomeDefaultFacts, type HomeDefaultStage } from "./defaultLayout";
import { addHomeTile, configureHomeTile, removeHomeTile, setHomeTileConfig } from "./layoutOps";
import { getHomeTileDefinition } from "./registry";
import {
  clearHomeLayout,
  readHomeLayout,
  readHomeMyDefault,
  writeHomeLayout,
  writeHomeMyDefault,
  type HomeMyDefault,
} from "./storage";
import {
  getHomeLayoutPreset,
  readHomeBeforePresetLayout,
  readHomePresetMarker,
  writeHomeBeforePresetLayout,
  writeHomePresetMarker,
  type HomeLayoutPresetId,
  type HomePresetMarker,
} from "./layoutPresets";
import { DEFAULT_HOME_SECTIONS } from "./types";
import type {
  HomeLayout,
  HomeSections,
  HomeTile,
  HomeTileConfig,
  HomeTileConfigValue,
  HomeTileSurfaceStyle,
  HomeTileTarget,
  HomeTileType,
} from "./types";

/** The user's saved Home Layout, or null when they have none (they then follow the Luxia default). */
function readSavedLayout(userId: string): HomeLayout | null {
  const result = readHomeLayout(userId);
  return result.source === "saved" ? result.layout : null;
}

/** Undo stays on screen long enough to read and reach (Sonner's default is 4s). */
const UNDO_TOAST_DURATION_MS = 8000;

let undoToastSequence = 0;

/**
 * A fresh toast id per Undo offer. Sonner delivers `dismiss(id)` on the next
 * animation frame, so reusing one id let the dismissal of the previous Undo
 * remove the toast created right after it. With unique ids, dismissing an
 * older Undo can never reach a newer one.
 */
function nextUndoToastId(): string {
  undoToastSequence += 1;
  return `home-builder-undo-${undoToastSequence}`;
}

/** What a Home Builder change offers to undo (title, description, and an optional merge key). */
export interface HomeLayoutUndoOffer {
  title: string;
  description: string;
  /** Confirmation once undone (e.g. "Dashboards is back where it was."); defaults to "Undone: <title>". */
  undone?: string;
  /**
   * Changes with the same key in quick succession (e.g. several arrow-key moves of one tile) share
   * one Undo: the toast updates in place and Undo returns to the layout from before the first one.
   */
  mergeKey?: string;
}

/**
 * Fired on window right after Add Tile saves a tile, so the Home Tile Grid can bring it into view,
 * focus and highlight it, and name it in the Undo (`offerUndo(label)`). If nothing handles it, the
 * Undo names the tile type.
 */
export const HOME_TILE_ADDED_EVENT = "luxia:home-tile-added";
export interface HomeTileAddedDetail {
  tile: HomeTile;
  offerUndo: (label: string) => void;
}

/**
 * Fired on window whenever the Undo available in Customize Home changes: detail is the change it
 * reverts plus `run`, or null when there is nothing to undo. The Customize toolbar keeps an Undo
 * button from it, so Undo stays reachable after the toast has closed.
 */
export const HOME_BUILDER_UNDO_EVENT = "luxia:home-builder-undo";
export type HomeBuilderUndoDetail = { title: string; run: () => void } | null;

let publishedUndo: HomeBuilderUndoDetail = null;
/** The Undo last published, for a toolbar that mounts after it (e.g. re-rendered in a new place). */
export function readHomeBuilderUndo(): HomeBuilderUndoDetail {
  return publishedUndo;
}

/** Home Builder toasts that are not Undo offers (saved, couldn't save): the same Builder style and spot. */
const BUILDER_TOAST = { position: "bottom-right", className: "luxia-home-undo-toast" } as const;

/**
 * The current user's Home Layout plus Home Builder actions. Every change is
 * saved immediately for that user only. State remembers its owner, so the
 * first render after a user switch already shows the new user's layout.
 * Only the most recent change can be undone.
 *
 * A user with no saved layout follows the Luxia default for their setup stage;
 * a saved layout is never replaced by it.
 */
export function useHomeLayout(userId: string, stage: HomeDefaultStage = "returning", facts: HomeDefaultFacts = {}) {
  const hasProjects = Boolean(facts.hasProjects);
  const canRunVerifai = Boolean(facts.canRunVerifai);
  const hasDashboards = Boolean(facts.hasDashboards);
  const hasChats = Boolean(facts.hasChats);
  const hasVidgets = Boolean(facts.hasVidgets);
  const minimal = Boolean(facts.minimal);
  const expert = Boolean(facts.expert);
  // Targets as one stable key, so the default is rebuilt only when a chosen entity changes.
  const targetsKey = JSON.stringify(facts.targets ?? {});
  const [state, setState] = useState(() => ({ userId, layout: readSavedLayout(userId) }));
  const storedLayout = useMemo(() => readSavedLayout(userId), [userId]);
  const savedLayout = state.userId === userId ? state.layout : storedLayout;
  const defaultLayout = useMemo(
    () => createDefaultHomeLayout(stage, { hasProjects, canRunVerifai, hasDashboards, hasChats, hasVidgets, targets: JSON.parse(targetsKey), minimal, expert }),
    [stage, hasProjects, canRunVerifai, hasDashboards, hasChats, hasVidgets, targetsKey, minimal, expert],
  );
  const layout = savedLayout ?? defaultLayout;

  const [myDefaultState, setMyDefaultState] = useState(() => ({ userId, value: readHomeMyDefault(userId) }));
  const storedMyDefault = useMemo(() => readHomeMyDefault(userId), [userId]);
  const myDefault: HomeMyDefault | null = myDefaultState.userId === userId ? myDefaultState.value : storedMyDefault;

  // Recommended layouts: which preset was applied last, and the layout from before presets.
  const [presetState, setPresetState] = useState(() => ({
    userId,
    marker: readHomePresetMarker(userId),
    hasBefore: readHomeBeforePresetLayout(userId) !== null,
  }));
  const storedPresetState = useMemo(
    () => ({ userId, marker: readHomePresetMarker(userId), hasBefore: readHomeBeforePresetLayout(userId) !== null }),
    [userId],
  );
  const presets = presetState.userId === userId ? presetState : storedPresetState;

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const editing = editingUserId === userId;

  /** The Undo currently offered (toast id and the user whose layout it restores). */
  const activeUndoRef = useRef<{
    toastId: string;
    userId: string;
    previous: HomeLayout;
    mergeKey?: string;
    /** When the toast closes on its own (merging after that would undo something no longer shown). */
    expiresAt: number;
  } | null>(null);

  /**
   * The Undo shown in the Customize toolbar during this edit session. It outlives the toast and is
   * cleared by a newer change, by undoing, or by leaving Customize Home.
   */
  const [sessionUndo, setSessionUndo] = useState<{ userId: string; toastId: string; title: string } | null>(null);

  /** The confirmation for the Undo currently offered (read when the toolbar's Undo runs it). */
  const undoConfirmationRef = useRef("");

  /** Closes the current Undo, if any. Only that toast's id is dismissed. */
  function retireUndo() {
    const active = activeUndoRef.current;
    if (!active) return;
    activeUndoRef.current = null;
    setSessionUndo(null);
    luxiaToast.dismiss(active.toastId);
  }

  /** Reverts to the layout from before the offered change, if that Undo is still the current one. */
  function runUndo(toastId: string, owner: string, restore: HomeLayout, confirmation: string) {
    const active = activeUndoRef.current;
    // Ignore an Undo that a newer change, or a user switch, has replaced.
    if (!active || active.toastId !== toastId || active.userId !== owner) return;
    if (!commit(restore)) return;
    // Undo has no toast of its own: the Customize toolbar's status line confirms it (and announces it).
    window.dispatchEvent(new CustomEvent(HOME_BUILDER_STATUS_EVENT, { detail: confirmation }));
  }

  // Another user's Undo must never apply to this user's Home.
  useEffect(() => retireUndo, [userId]);

  /** The active Undo this change may join (same merge key, same user, toast still shown). */
  function mergeableUndo(mergeKey?: string) {
    const active = activeUndoRef.current;
    if (!mergeKey || !active || active.mergeKey !== mergeKey || active.userId !== userId) return null;
    return Date.now() < active.expiresAt - 400 ? active : null;
  }

  function commit(next: HomeLayout, keepUndo = false): boolean {
    if (!writeHomeLayout(userId, next)) {
      luxiaToast.error({ title: "Couldn't save your Home layout", description: "Nothing was changed. Try again.", ...BUILDER_TOAST });
      return false;
    }
    // Any newer change makes an earlier Undo stale (unless it joins that Undo).
    if (!keepUndo) retireUndo();
    setState({ userId, layout: next });
    return true;
  }

  function offerUndo(title: string, description: string, previous: HomeLayout, mergeKey?: string, undone?: string) {
    // Joining: same toast, updated in place; Undo still returns to before the first change.
    const joined = mergeableUndo(mergeKey);
    if (!joined) retireUndo();
    const toastId = joined?.toastId ?? nextUndoToastId();
    const restore = joined?.previous ?? previous;
    const owner = userId;
    activeUndoRef.current = { toastId, userId: owner, previous: restore, mergeKey, expiresAt: Date.now() + UNDO_TOAST_DURATION_MS };
    // What the status line says once this change (or, merged, this series of changes) is undone.
    const confirmation = undone ?? `Undone: ${title}`;
    undoConfirmationRef.current = confirmation;
    setSessionUndo({ userId: owner, toastId, title });
    luxiaToast.info({
      id: toastId,
      title,
      description,
      duration: UNDO_TOAST_DURATION_MS,
      // Presentation only: Luxia-styled, bottom right so it never covers the Customize toolbar.
      position: "bottom-right",
      className: "luxia-home-undo-toast",
      icon: createElement(Undo2, { size: 16, strokeWidth: 2.25, "aria-hidden": true }),
      action: {
        label: "Undo",
        onClick: () => runUndo(toastId, owner, restore, confirmation),
      },
    });
  }

  // Publish the Undo to the Customize toolbar while customizing (children subscribe before this runs).
  const toolbarUndo = editing && sessionUndo && sessionUndo.userId === userId ? sessionUndo : null;
  const runLatestUndo = useRef<() => void>(() => {});
  runLatestUndo.current = () => {
    const active = activeUndoRef.current;
    if (active) runUndo(active.toastId, active.userId, active.previous, undoConfirmationRef.current);
  };
  useEffect(() => {
    const detail: HomeBuilderUndoDetail = toolbarUndo ? { title: toolbarUndo.title, run: () => runLatestUndo.current() } : null;
    publishedUndo = detail;
    window.dispatchEvent(new CustomEvent<HomeBuilderUndoDetail>(HOME_BUILDER_UNDO_EVENT, { detail }));
  }, [toolbarUndo?.toastId, toolbarUndo?.title, editing]);

  function addTile(type: HomeTileType, target?: HomeTileTarget, config?: HomeTileConfig): HomeTile | null {
    const previous = layout;
    const result = addHomeTile(layout, type, target, config);
    if (!commit(result.layout)) return null;
    let offered = false;
    const offer = (label: string) => {
      if (offered) return;
      offered = true;
      offerUndo(`${label} added`, "It's on your Home now. Undo removes it again.", previous, undefined, `Undone: ${label} removed again.`);
    };
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent<HomeTileAddedDetail>(HOME_TILE_ADDED_EVENT, {
        detail: { tile: result.tile, offerUndo: offer },
      }));
    }
    offer(`${getHomeTileDefinition(type).label} tile`);
    return result.tile;
  }

  function removeTile(tile: HomeTile, label: string) {
    const previous = layout;
    if (!commit(removeHomeTile(layout, tile.id))) return;
    offerUndo(
      `${label} removed from Home`,
      "Nothing else in Luxia was changed. You can add it again from Add Tile.",
      previous,
      undefined,
      `Undone: ${label} is back on your Home.`,
    );
  }

/**
   * Configure Tile: a different item and/or card style, saved together so one
   * Undo restores both. Place and size never change.
   */
  function configureTile(
    tile: HomeTile,
    changes: {
      target?: HomeTileTarget;
      surface?: HomeTileSurfaceStyle;
      config?: Record<string, HomeTileConfigValue>;
    },
    labels: { before: string; after: string; surface?: string; setting?: string },
  ) {
    const previous = layout;
    const next = configureHomeTile(layout, tile.id, changes);
    if (next === layout || !commit(next)) return;
    const updated = next.tiles.find((entry) => entry.id === tile.id);
    const itemChanged = updated?.target?.entityId !== tile.target?.entityId;
    const settingsChanged = JSON.stringify({ ...updated?.config, surface: null })
      !== JSON.stringify({ ...tile.config, surface: null });
    if (itemChanged) {
      offerUndo(
        `Tile changed to ${labels.after}${labels.surface ? ` · ${labels.surface} style` : ""}`,
        `It was ${labels.before}. Its place and size on your Home stay the same.`,
        previous,
        undefined,
        `Undone: back to ${labels.before}.`,
      );
    } else if (settingsChanged) {
      offerUndo(
        `${labels.before} now shows ${labels.setting ?? "different items"}${labels.surface ? ` · ${labels.surface} style` : ""}`,
        "Its place and size on your Home stay the same.",
        previous,
      );
    } else {
      offerUndo(
        `${labels.after} is now ${labels.surface ?? "restyled"}`,
        "Only how this tile looks changed. It keeps its place, size and item.",
        previous,
      );
    }
  }

  /**
   * Shows or hides a system section (Get started, Discover). Saved with the layout, so My
   * Default, Undo and Reset carry it; other tiles never move.
   */
  function setSectionVisibility<K extends keyof HomeSections>(key: K, value: HomeSections[K], label: string) {
    const current = layout.sections ?? DEFAULT_HOME_SECTIONS;
    if (current[key] === value) return;
    const previous = layout;
    const next: HomeLayout = { ...layout, sections: { ...current, [key]: value } };
    if (!commit(next)) return;
    const hidden = value === "hidden";
    offerUndo(
      hidden ? `${label} hidden` : `${label} shown`,
      hidden ? "Show it again from Customize Home › Layout › Home sections." : "It's back on your Home.",
      previous,
    );
  }

  /** Replaces the current Home with the original Luxia default. The saved layout is kept. */
  function resetToDefault() {
    const previous = layout;
    clearHomeLayout(userId);
    setState({ userId, layout: null });
    offerUndo(
      "Home reset to the Luxia default",
      myDefault ? "Your saved layout is still available." : "You can undo this.",
      previous,
    );
  }

  /** Keeps a copy of the current Home as the saved layout. The current Home itself doesn't change. */
  function saveAsMyDefault() {
    const saved = writeHomeMyDefault(userId, layout);
    if (!saved) {
      luxiaToast.error({ title: "Couldn't save your layout", description: "Your Home is unchanged. Try again.", ...BUILDER_TOAST });
      return;
    }
    const replaced = myDefault !== null;
    setMyDefaultState({ userId, value: saved });
    luxiaToast.success({
      title: replaced ? "Saved layout updated" : "Layout saved",
      description: "Restore it anytime from Layout › Restore saved layout.",
      ...BUILDER_TOAST,
    });
  }

  /** Replaces the current Home with a copy of the saved layout, which itself doesn't change. */
  function restoreMyDefault() {
    if (!myDefault) return;
    const previous = layout;
    if (!commit(myDefault.layout)) return;
    offerUndo(
      "Saved layout restored",
      "Your saved layout is unchanged.",
      previous,
    );
  }

  /**
   * Replaces the current Home with a recommended layout (already resolved for this user). The first
   * time after a layout of the user's own, that layout is kept as "before presets", so switching
   * between presets always returns to it. My Default is never touched. Undo restores the previous one.
   */
  function applyPreset(presetId: HomeLayoutPresetId, next: HomeLayout) {
    const previous = layout;
    const previousJson = JSON.stringify(previous);
    const marker = presets.marker;
    const previousIsPreset = marker !== null && marker.applied === previousJson;
    const hasBefore = presets.hasBefore && previousIsPreset ? true : writeHomeBeforePresetLayout(userId, previous) || presets.hasBefore;
    if (!commit(next)) return;
    const nextMarker: HomePresetMarker = { presetId, applied: JSON.stringify(next), appliedAt: Date.now() };
    writeHomePresetMarker(userId, nextMarker);
    setPresetState({ userId, marker: nextMarker, hasBefore });
    const name = getHomeLayoutPreset(presetId)?.name ?? "Recommended layout";
    offerUndo(`${name} applied`, "Your earlier Home is kept in Layout › Back to Home before recommended layouts.", previous);
  }

  /** Back to the layout the user had before applying recommended layouts. */
  function restoreBeforePresets() {
    const before = readHomeBeforePresetLayout(userId);
    if (!before) return;
    const previous = layout;
    if (!commit(before)) return;
    writeHomeBeforePresetLayout(userId, null);
    writeHomePresetMarker(userId, null);
    setPresetState({ userId, marker: null, hasBefore: false });
    offerUndo("Home before recommended layouts restored", "Recommended layouts stay available in Layout.", previous);
  }

  const layoutJson = JSON.stringify(layout);

  return {
    layout,
    editing,
    startEditing: () => setEditingUserId(userId),
    // Leaving Customize Home ends its session Undo (an open toast keeps its own Undo until it closes).
    stopEditing: () => {
      setEditingUserId(null);
      setSessionUndo(null);
    },
    addTile,
    removeTile,
    configureTile,
    /** System section visibility (Get started, Discover); the Luxia default when never set. */
    sections: layout.sections ?? DEFAULT_HOME_SECTIONS,
    setSectionVisibility,
    resetToDefault,
    myDefault,
    saveAsMyDefault,
    restoreMyDefault,
    /**
     * Saves a tile's own display settings changed in place on Home (e.g. a
     * Full-width list's Show 3 / 6 / 9 / All or Grid / List). Like those
     * controls before, this offers no Undo.
     */
    updateTileConfig: (tile: HomeTile, patch: Record<string, HomeTileConfigValue>) => {
      const next = setHomeTileConfig(layout, tile.id, patch);
      if (next !== layout) commit(next);
    },
    /**
     * Saves a rearranged or resized layout (drag, keyboard move, size change) and, with `undo`,
     * offers Undo. One Undo is active at a time; a matching `mergeKey` updates it in place.
     */
    updateLayout: (next: HomeLayout, undo?: HomeLayoutUndoOffer) => {
      const previous = layout;
      const joins = Boolean(undo && mergeableUndo(undo.mergeKey));
      if (commit(next, joins) && undo) offerUndo(undo.title, undo.description, previous, undo.mergeKey, undo.undone);
    },
    isDefaultLayout: layoutJson === JSON.stringify(defaultLayout),
    /** The Luxia Default for this user (Reset to Luxia default and the gallery's Luxia Default card). */
    defaultLayout,
    applyPreset,
    restoreBeforePresets,
    /** The preset the current Home exactly matches, if any. */
    currentPresetId: presets.marker && presets.marker.applied === layoutJson ? presets.marker.presetId : null,
    /** The preset applied last, when the Home has been customized since. */
    customizedFromPresetId: presets.marker && presets.marker.applied !== layoutJson ? presets.marker.presetId : null,
    /** A layout from before presets is kept (Layout › Back to Home before recommended layouts). */
    hasLayoutBeforePresets: presets.hasBefore,
    /** True when the current Home matches the saved layout. */
    isMyDefaultLayout: myDefault !== null && layoutJson === JSON.stringify(myDefault.layout),
  };
}
