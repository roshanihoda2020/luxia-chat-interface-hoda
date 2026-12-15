import { useSyncExternalStore } from "react";
import { EMPTY_ACTIVATION, type ToolActivationState, type ToolEffect, type ToolInputSpec, type ToolScope } from "@/app/features/tools/scope";
import type { ConceptOutputType, ShortcutAccent, ShortcutCharacter, ConceptResult } from "./behaviour";
import { getConceptBehaviour, isToolsConceptDemo, useToolsConceptDemo } from "./demoMode";

export type { ConceptTable, ConceptChart, ConceptResult } from "./behaviour";

/**
 * Tools Concept Demo state.
 *
 * Stored in this browser's localStorage under the concept-only prefix `luxia-tools-concept:` (one
 * document per Organization), so a customized concept Home and saved configurations survive reloads, new
 * tabs and later visits on this browser. It is NOT account persistence, and it never touches
 * customer keys. "Reset demo" clears every `luxia-tools-concept:` key.
 *
 * Ownership mirrors the product: Organization availability, readiness and Organization
 * activation are shared by the Organization; Project / Constellation activation by everyone in
 * that Project / Constellation; Chat-level Tools by the conversation. Saved configurations and outputs
 * are private to their owner and only ever read through owner-filtered helpers.
 */
export const CONCEPT_STORAGE_PREFIX = "luxia-tools-concept:";
const ORGANIZATION_NAMESPACE = "org-default";
const STORAGE_KEY = `${CONCEPT_STORAGE_PREFIX}v3:${ORGANIZATION_NAMESPACE}:state`;

/** Namespaced identity for concept copies of per-user stores (Home layout, Ask Luxia history). */
export const conceptUserKey = (userId: string) => `tools-concept:${userId}`;

export type ConceptStepStatus = "pending" | "active" | "done" | "failed" | "skipped" | "unknown";

export interface ConceptRunStep {
  id: string;
  label: string;
  /** auto: runs by itself · input: waits for the user · confirm: waits for consent · evaluate: loop check. */
  kind: "auto" | "input" | "confirm" | "evaluate";
  status: ConceptStepStatus;
  detail?: string;
  /** Who does it: "Helios", "Via <Constellation>" or the Tool name. */
  actor?: string;
  /** Galaxy: the Constellation lane this step belongs to. */
  lane?: string;
  /** Parallel execution: steps sharing a group run at the same time. */
  group?: string;
  /** Sequential execution: the step needs these steps to have succeeded. */
  dependsOn?: readonly string[];
  toolId?: string;
  opId?: string;
  effect?: ToolEffect;
  fields?: readonly ToolInputSpec[];
  /** How the input is asked: one question, a choice, a short form, or a file. */
  inputStyle?: "question" | "choice" | "form" | "file";
  /** Values taken from the user's message. */
  prefilled?: Record<string, string>;
  failOnAttempts?: readonly number[];
  failMessage?: string;
  unknownOnAttempts?: readonly number[];
  unknownMessage?: string;
  checkFinding?: string;
  /** Agent loop pass number (future concept). */
  pass?: number;
}

export type ConceptRunStatus =
  | "waiting-input"
  | "waiting-confirmation"
  | "running"
  | "failed"
  | "unknown"
  | "succeeded"
  | "partial"
  | "cancelled";

export interface ConceptRun {
  id: string;
  chatKey: string;
  kind: "tool" | "recipe" | "orchestration";
  title: string;
  toolId?: string;
  opId?: string;
  recipeId?: string;
  source?: ToolScope;
  status: ConceptRunStatus;
  steps: ConceptRunStep[];
  values: Record<string, string>;
  attempts: Record<string, number>;
  result?: ConceptResult;
  /** Galaxy: how the Constellations were executed. */
  executionMode?: "parallel" | "sequential";
  loop?: { max: number };
  createdAt: number;
}

export interface ConceptMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  runId?: string;
  at: number;
}

export interface ConceptContextRef {
  projectId: string;
  kind: "galaxy" | "constellation";
  id: string;
  label: string;
}

/** Concept turns of an existing Project / Constellation / Galaxy Chat (never in its real messages). */
export interface ConceptConversation {
  key: string;
  ownerUserId: string;
  messages: ConceptMessage[];
  createdAt: number;
}

export interface ConfigurationToolRef {
  toolId: string;
  guidance: string;
}

/** A personal saved configuration (a reusable chat setup, not an Agent object): settings only — never history, results, files or credentials. */
export interface SavedConfiguration {
  id: string;
  ownerUserId: string;
  name: string;
  description: string;
  character: ShortcutCharacter;
  accent: ShortcutAccent;
  instructions: string;
  tools: ConfigurationToolRef[];
  contextRef?: ConceptContextRef;
  createdFrom: "ask-luxia" | "project" | "constellation" | "galaxy" | "template";
  starters: string[];
  createdAt: number;
  updatedAt: number;
}

/** Chat shortcut profile of a Constellation (references it; no copy). */
export interface ConstellationShortcutProfile {
  constellationId: string;
  projectId: string;
  name: string;
  description: string;
  character: ShortcutCharacter;
  accent: ShortcutAccent;
  starters: string[];
}

/** Which saved configuration or Constellation shortcut a conversation was started from (Ask Luxia concept history). */
export interface ConversationShortcutLink {
  ref: ShortcutRef;
  ownerUserId: string;
}

export type ShortcutRef =
  | { kind: "personal"; configurationId: string }
  | { kind: "constellation"; projectId: string; constellationId: string };

/**
 * An output saved in the demo (never written to the real saved outputs). Destination: the chat's
 * Project, shown on its Dashboards page under "Saved in this demo". Optionally on a Dashboard.
 */
export interface ConceptOutput {
  id: string;
  ownerUserId: string;
  title: string;
  runId: string;
  type?: ConceptOutputType;
  destination: { kind: "project-outputs" | "dashboard"; projectId: string; projectName: string };
  /** The Dashboard it was added to (an existing Dashboard's name or a new one), demo only. */
  dashboardName?: string;
  savedAt: number;
}

export interface ToolsConceptState {
  version: 3;
  acquisition: Record<string, "acquired" | "requested">;
  readiness: Record<string, "ready" | "needs-configuration" | "setup-requested">;
  activation: ToolActivationState;
  /** "When to use it in this Constellation" (proposed context-level guidance). */
  constellationGuidance: Record<string, Record<string, string>>;
  /**
   * Galaxy Constellation execution per Galaxy chat ("parallel" | "sequential"). As in the original
   * product, a conversation-level choice in the Galaxy panel, not a Project setting.
   */
  galaxyExecution: Record<string, "parallel" | "sequential">;
  /** Background integrations paused by an Admin. */
  backgroundPaused: Record<string, boolean>;
  chatInstructions: Record<string, string>;
  /** Per-Tool usage guidance for one chat (chat key → Tool id → text). */
  chatToolGuidance: Record<string, Record<string, string>>;
  conversations: Record<string, ConceptConversation>;
  runs: Record<string, ConceptRun>;
  savedConfigurations: SavedConfiguration[];
  constellationShortcuts: Record<string, ConstellationShortcutProfile>;
  conversationShortcuts: Record<string, ConversationShortcutLink>;
  outputs: ConceptOutput[];
  /** Runs whose "Save output" offer was answered with "Not now" (the output stays in the chat). */
  outputOffersDismissed: Record<string, true>;
}

function initialState(): ToolsConceptState {
  const behaviour = getConceptBehaviour();
  const seed = behaviour.seed;
  const now = Date.now();
  return {
    version: 3,
    acquisition: { ...seed.acquisition },
    readiness: { ...seed.readiness },
    activation: {
      ...EMPTY_ACTIVATION,
      organization: [...seed.activation.organization],
      project: { ...seed.activation.project },
      constellation: { ...seed.activation.constellation },
    },
    constellationGuidance: JSON.parse(JSON.stringify(seed.constellationGuidance)) as Record<string, Record<string, string>>,
    galaxyExecution: {},
    backgroundPaused: {},
    chatInstructions: {},
    chatToolGuidance: {},
    conversations: {},
    runs: {},
    savedConfigurations: behaviour.savedConfigurations.map((entry, index) => ({
      ...entry,
      tools: entry.tools.map((tool) => ({ ...tool })),
      starters: [...entry.starters],
      createdAt: now - (index + 1) * 86_400_000,
      updatedAt: now - (index + 1) * 86_400_000,
    })),
    constellationShortcuts: Object.fromEntries(behaviour.constellationShortcuts.map((entry) => [entry.constellationId, { ...entry, starters: [...entry.starters] }])),
    conversationShortcuts: {},
    outputs: [],
    outputOffersDismissed: {},
  };
}

// localStorage is the single source of truth (re-read on every access, parsed only when it
// changed), so every module instance and tab sees the same state; changes are announced with a
// window event (this tab) and the storage event (other tabs).
const CHANGE_EVENT = "luxia-tools-concept-change";
let state: ToolsConceptState | null = null;
let stateRaw: string | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function load(): ToolsConceptState {
  const raw = readRaw();
  if (state && raw === stateRaw) return state;
  try {
    const parsed = raw ? (JSON.parse(raw) as ToolsConceptState) : null;
    state = parsed && parsed.version === 3 ? { ...initialState(), ...parsed } : (state ?? initialState());
  } catch {
    state = state ?? initialState();
  }
  stateRaw = raw;
  return state;
}

function commit(next: ToolsConceptState) {
  state = next;
  try {
    stateRaw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, stateRaw);
  } catch {
    /* in-memory only for this page */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

if (typeof window !== "undefined") {
  window.addEventListener(CHANGE_EVENT, () => listeners.forEach((listener) => listener()));
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) listeners.forEach((listener) => listener());
  });
}

/** Applies a change to the concept state. No-op when the demo is off. */
export function updateConcept(recipe: (current: ToolsConceptState) => ToolsConceptState): void {
  if (!isToolsConceptDemo()) return;
  commit(recipe(load()));
}

export function getConceptState(): ToolsConceptState | null {
  return isToolsConceptDemo() ? load() : null;
}

/**
 * Reset demo: removes every concept key of this browser (state, concept Home layouts, concept Ask
 * Luxia history, concept drafts) and starts again from the seeded demo. Customer keys are untouched.
 */
export function resetConceptState(): void {
  if (!isToolsConceptDemo()) return;
  try {
    const remove: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && (key.startsWith(CONCEPT_STORAGE_PREFIX) || key.includes(":tools-concept:"))) remove.push(key);
    }
    remove.forEach((key) => window.localStorage.removeItem(key));
    const removeSession: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key && key.includes(":tools-concept:")) removeSession.push(key);
    }
    removeSession.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    /* ignore */
  }
  state = null;
  stateRaw = null;
  commit(initialState());
  // Every store that caches a concept key (Home layout, Ask Luxia history) reloads from scratch.
  window.location.reload();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The concept state, or null when the Tools Concept Demo is off. */
export function useToolsConcept(): ToolsConceptState | null {
  const on = useToolsConceptDemo();
  const snapshot = useSyncExternalStore(subscribe, () => (on ? load() : null), () => null);
  return on ? snapshot : null;
}

export function newConceptId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// Small helpers for immutable list toggles.
export function toggleId(list: readonly string[] | undefined, id: string, on: boolean): string[] {
  const current = list ?? [];
  if (on) return current.includes(id) ? [...current] : [...current, id];
  return current.filter((entry) => entry !== id);
}

export function shortcutRefKey(ref: ShortcutRef): string {
  return ref.kind === "personal" ? `personal:${ref.configurationId}` : `constellation:${ref.constellationId}`;
}

export function parseShortcutRefKey(key: string, projectId?: string): ShortcutRef | null {
  if (key.startsWith("personal:")) return { kind: "personal", configurationId: key.slice("personal:".length) };
  if (key.startsWith("constellation:") && projectId) return { kind: "constellation", projectId, constellationId: key.slice("constellation:".length) };
  return null;
}
