import { useSyncExternalStore } from "react";

/**
 * Simplified Core UX · guided setup. Prototype-only (mock) persistence: progress lives in this
 * browser's localStorage, per demo user. Production storage and a real first-login signal are an
 * open Engineering question (see docs/simplified-core-ux/HANDOFF.md).
 */

export type SetupStepId = "orientation" | "project" | "knowledge" | "question";
export type SetupStatus = "new" | "active" | "paused" | "skipped" | "hidden";

export interface SetupProgress {
  status: SetupStatus;
  /** The stage the user is working on (follows real facts; reconciled on resume). */
  activeStep: SetupStepId | null;
  orientationDone: boolean;
  /** Optional stages the user chose to skip (never counted as done). */
  skipped: SetupStepId[];
  /** The first-entry welcome was answered (start or not now); it never shows again by itself. */
  welcomed: boolean;
  /** Informational substeps acknowledged with Next (ids from the journey definition). */
  seen: string[];
  /**
   * Guide Back / Review / Replay: an earlier substep the user is reading again. Never changes the
   * product; Next walks forward until it reaches the live substep, then this is cleared.
   */
  viewing: { step: SetupStepId; index: number } | null;
  /** Required stages the user chose to do later ("Add knowledge later"): never credited. */
  deferred: SetupStepId[];
  /** The guidance bar was collapsed to one line by the user (kept until they expand it). */
  collapsed: boolean;
}

/** Facts from the real workspace (never from visiting a page). */
export interface SetupFacts {
  userName: string;
  hasProject: boolean;
  canCreateProject: boolean;
  usableKnowledge: boolean;
  /** Owner / Manager of at least one Project (may add knowledge). */
  canAddKnowledge: boolean;
  askedQuestion: boolean;
  /** The Project knowledge would be added to (the first one this user may configure). */
  knowledgeProjectName?: string | null;
}

export interface SetupActions {
  goHome: () => void;
  openNewProject: () => void;
  /** Opens the Project Overview where the purpose's real control lives. */
  openProject: (purpose: "knowledge" | "question") => void;
  addKnowledge: () => void;
  askFirstQuestion: () => void;
}

export interface SetupEnv {
  userId: string;
  facts: SetupFacts;
  actions: SetupActions;
  /** The app view ("home", "project", "chat", "constellation-create", …). */
  view: string;
}

const KEY = (userId: string) => `luxia-core-ux-setup:v1:user:${userId}`;
const EMPTY: SetupProgress = { status: "new", activeStep: null, orientationDone: false, skipped: [], welcomed: false, seen: [], viewing: null, deferred: [], collapsed: false };

let env: SetupEnv | null = null;
let progress: SetupProgress = EMPTY;
let progressUser: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function load(userId: string): SetupProgress {
  try {
    const raw = window.localStorage.getItem(KEY(userId));
    if (!raw) return EMPTY;
    const saved = { ...EMPTY, ...JSON.parse(raw) } as SetupProgress;
    // Records from earlier prototype versions may name a stage that no longer exists.
    const stages: SetupStepId[] = ["orientation", "project", "knowledge", "question"];
    return {
      ...saved,
      activeStep: saved.activeStep && stages.includes(saved.activeStep) ? saved.activeStep : null,
      viewing: saved.viewing && stages.includes(saved.viewing.step) ? saved.viewing : null,
      skipped: saved.skipped.filter((id) => stages.includes(id)),
    };
  } catch {
    return EMPTY;
  }
}

/** App publishes the current facts and actions on every change. */
export function publishSetupEnv(next: SetupEnv): void {
  if (progressUser !== next.userId) {
    progressUser = next.userId;
    progress = load(next.userId);
  }
  env = next;
  emit();
}

export function updateSetupProgress(patch: Partial<SetupProgress> | ((current: SetupProgress) => Partial<SetupProgress>)): void {
  if (!progressUser) return;
  const delta = typeof patch === "function" ? patch(progress) : patch;
  progress = { ...progress, ...delta };
  try { window.localStorage.setItem(KEY(progressUser), JSON.stringify(progress)); } catch { /* prototype only */ }
  emit();
}

/** Replays the whole guide from its first step for the signed-in user; real work is never redone. */
export function replaySetup(): void {
  updateSetupProgress({ status: "active", viewing: { step: "orientation", index: 0 }, welcomed: true });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let snapshot: { env: SetupEnv | null; progress: SetupProgress } = { env, progress };
function getSnapshot() {
  if (snapshot.env !== env || snapshot.progress !== progress) snapshot = { env, progress };
  return snapshot;
}

/** Only the guide's status (re-renders only when it changes). */
export function useSetupStatus(): SetupStatus {
  return useSyncExternalStore(subscribe, () => progress.status, () => progress.status);
}

export function useSetupStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
