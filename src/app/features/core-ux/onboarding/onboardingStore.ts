import { useSyncExternalStore } from "react";

/**
 * Simplified Core UX · guided setup. Prototype-only (mock) persistence: progress lives in this
 * browser's localStorage, per demo user. Production storage and a real first-login signal are an
 * open Engineering question (see docs/simplified-core-ux/HANDOFF.md).
 */

export type SetupStepId = "profile" | "orientation" | "project" | "knowledge" | "question";
export type SetupStatus = "new" | "active" | "paused" | "skipped" | "hidden";

export interface SetupProgress {
  status: SetupStatus;
  activeStep: SetupStepId | null;
  /** Coach-mark index inside the active step (resumes at the same mark). */
  mark: number;
  profileSaved: boolean;
  orientationDone: boolean;
  /** Optional steps the user chose to skip (excluded from the score). */
  skipped: SetupStepId[];
  /** The first-entry welcome was answered (start or not now); it never shows again by itself. */
  welcomed: boolean;
  /**
   * Revisiting: the guide shows completed steps again (Back, Review, Replay) with Next instead of
   * asking for the real action again. Readiness and completion still come only from real facts.
   */
  review: boolean;
  /**
   * Required steps the user chose to do later ("Add knowledge later"): still not done and never
   * credited; the guide stays closed until the user resumes it.
   */
  deferred: SetupStepId[];
}

/** Facts from the real workspace (never from visiting a page). */
export interface SetupFacts {
  userName: string;
  hasJobTitle: boolean;
  hasProject: boolean;
  canCreateProject: boolean;
  usableKnowledge: boolean;
  /** Owner / Manager of at least one Project (may add knowledge). */
  canAddKnowledge: boolean;
  askedQuestion: boolean;
}

export interface SetupActions {
  goHome: () => void;
  openProfile: () => void;
  openNewProject: () => void;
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
const EMPTY: SetupProgress = { status: "new", activeStep: null, mark: 0, profileSaved: false, orientationDone: false, skipped: [], welcomed: false, review: false, deferred: [] };

let env: SetupEnv | null = null;
let progress: SetupProgress = EMPTY;
let progressUser: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function load(userId: string): SetupProgress {
  try {
    const raw = window.localStorage.getItem(KEY(userId));
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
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
  updateSetupProgress({ status: "active", activeStep: "profile", mark: 0, review: true, welcomed: true });
}

/** Called from the real profile save. */
export function markProfileSaved(userId: string): void {
  if (userId === progressUser) updateSetupProgress({ profileSaved: true });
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

export function useSetupStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
