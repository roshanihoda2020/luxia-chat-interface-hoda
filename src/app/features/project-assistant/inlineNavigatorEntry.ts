import { useSyncExternalStore } from "react";

/**
 * Whether a page's own "Open Navigator" entry is on screen. The floating launcher opens the same
 * panel, so it steps aside while that entry is visible and returns once it scrolls away.
 */
let visible = false;
const listeners = new Set<() => void>();

export function reportInlineNavigatorVisible(next: boolean): void {
  if (visible === next) return;
  visible = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInlineNavigatorVisible(): boolean {
  return useSyncExternalStore(subscribe, () => visible, () => false);
}
