import { useSyncExternalStore } from "react";

/**
 * Simplified Core UX preview (design prototype, not an approved product change).
 *
 * Two locks, both required (same pattern as the Explore Concept Demo):
 * 1. Build: only builds made with VITE_CORE_UX_PREVIEW=true contain the switch.
 *    In any other build the flag is false at build time and nothing can turn it on.
 * 2. Activation: open the app with ?core-ux=preview.
 *
 * Once on, it stays on for this browser tab (sessionStorage). "Show original" turns it
 * off, so the original Luxia experience stays one click away for comparison.
 * When the preview is off, every surface renders exactly as on main.
 */
export const CORE_UX_PREVIEW_PARAM = "core-ux";
/** Ids of the isolated first-time demo users created by "Restart First-Time Demo" (preview only). */
export const CORE_UX_DEMO_USER_PREFIX = "core-ux-demo-user-";
const SESSION_KEY = "luxia-core-ux-preview";

/** True only in internal builds (VITE_CORE_UX_PREVIEW=true). */
export const CORE_UX_PREVIEW_BUILD = import.meta.env.VITE_CORE_UX_PREVIEW === "true";

function readInitial(): boolean {
  if (!CORE_UX_PREVIEW_BUILD) return false;
  try {
    const param = new URLSearchParams(window.location.search).get(CORE_UX_PREVIEW_PARAM);
    if (param === "original") {
      window.sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    if (param === "preview") {
      window.sessionStorage.setItem(SESSION_KEY, "1");
      return true;
    }
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

let active = readInitial();
const listeners = new Set<() => void>();

export function isCoreUxPreview(): boolean {
  return active;
}

/**
 * Switches between the simplified preview and the original experience for this tab.
 * Reloads the page so no in-memory state from one experience leaks into the other.
 */
export function setCoreUxPreview(next: boolean): void {
  if (!CORE_UX_PREVIEW_BUILD) return;
  try {
    if (next) window.sessionStorage.setItem(SESSION_KEY, "1");
    else window.sessionStorage.removeItem(SESSION_KEY);
    const url = new URL(window.location.href);
    url.searchParams.set(CORE_UX_PREVIEW_PARAM, next ? "preview" : "original");
    window.location.assign(url.toString());
  } catch {
    active = next;
    listeners.forEach((listener) => listener());
  }
}

export function useCoreUxPreview(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isCoreUxPreview,
    () => false,
  );
}

/**
 * Comparison variants inside the preview (design review only; no effect outside the preview):
 *   b · Simplified Core UX as of checkpoint 50f096c
 *   c · b + workspace sidebar (Projects and conversations in the left navigation)
 *   d · b + expert layout and onboarding corrections
 *   e · c + d combined (default)
 * Activation: ?ux=b|c|d|e (kept for the tab). The original experience stays ?core-ux=original.
 */
export type CoreUxVariant = "b" | "c" | "d" | "e";
export const CORE_UX_VARIANT_PARAM = "ux";
const VARIANT_KEY = "luxia-core-ux-variant";
const VARIANTS: CoreUxVariant[] = ["b", "c", "d", "e"];

function readVariant(): CoreUxVariant {
  if (!CORE_UX_PREVIEW_BUILD) return "b";
  try {
    const param = new URLSearchParams(window.location.search).get(CORE_UX_VARIANT_PARAM) as CoreUxVariant | null;
    if (param && VARIANTS.includes(param)) {
      window.sessionStorage.setItem(VARIANT_KEY, param);
      return param;
    }
    const saved = window.sessionStorage.getItem(VARIANT_KEY) as CoreUxVariant | null;
    return saved && VARIANTS.includes(saved) ? saved : "e";
  } catch {
    return "e";
  }
}

const variant = readVariant();

export function coreUxVariant(): CoreUxVariant {
  return active ? variant : "b";
}
/** Workspace sidebar (Projects and conversations in the left navigation): variants c and e. */
export function isWorkspaceSidebar(): boolean {
  const current = coreUxVariant();
  return active && (current === "c" || current === "e");
}
/** Expert layout and onboarding corrections: variants d and e. */
export function isExpertLayout(): boolean {
  const current = coreUxVariant();
  return active && (current === "d" || current === "e");
}
export function useWorkspaceSidebar(): boolean {
  return useCoreUxPreview() && isWorkspaceSidebar();
}
export function useExpertLayout(): boolean {
  return useCoreUxPreview() && isExpertLayout();
}
/** Switches the comparison variant (reloads, like Show original, so no state leaks between variants). */
export function setCoreUxVariant(next: CoreUxVariant): void {
  if (!CORE_UX_PREVIEW_BUILD) return;
  try {
    window.sessionStorage.setItem(VARIANT_KEY, next);
    const url = new URL(window.location.href);
    url.searchParams.set(CORE_UX_PREVIEW_PARAM, "preview");
    url.searchParams.set(CORE_UX_VARIANT_PARAM, next);
    window.location.assign(url.toString());
  } catch { /* prototype only */ }
}
