import { useSyncExternalStore } from "react";
import type { ToolCapability } from "@/app/features/tools/scope";
import { EMPTY_CONCEPT_BEHAVIOUR, type ConceptBehaviour } from "./behaviour";

/**
 * Tools & Agents integration gate. While the integration is in progress, everything new is behind
 * two locks (the approved baseline is unchanged without them); removal is reviewed after final owner
 * approval.
 * 1. Build: only builds made with VITE_TOOLS_CONCEPT_DEMO=true contain it; otherwise the flag is
 *    false at build time and the fixture module is never loaded.
 * 2. Activation: open the app with ?tools-demo=concept. It then stays on for this browser tab
 *    (sessionStorage) until Exit.
 *
 * Tool behaviour is simulated in this prototype and labelled as such; its state lives only under the
 * namespaced prefix in conceptStore.ts, never in customer stores.
 */
export const TOOLS_CONCEPT_DEMO_PARAM = "tools-demo";
const SESSION_KEY = "luxia-tools-concept-demo";

export const TOOLS_CONCEPT_DEMO_BUILD = import.meta.env.VITE_TOOLS_CONCEPT_DEMO === "true";

let active = false;
let conceptTools: readonly ToolCapability[] = [];
let conceptBehaviour: ConceptBehaviour = EMPTY_CONCEPT_BEHAVIOUR;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

if (TOOLS_CONCEPT_DEMO_BUILD) {
  let requested = false;
  try {
    requested = new URLSearchParams(window.location.search).get(TOOLS_CONCEPT_DEMO_PARAM) === "concept"
      || window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    requested = false;
  }
  if (requested) {
    void import("./fixtures.concept").then((module) => {
      conceptTools = module.CONCEPT_TOOLS;
      conceptBehaviour = module.CONCEPT_BEHAVIOUR;
      active = true;
      try {
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* still on for this page */
      }
      emit();
    });
  }
}

export function isToolsConceptDemo(): boolean {
  return active;
}

/** The neutral concept Tools (empty unless the demo is on). */
export function getConceptTools(): readonly ToolCapability[] {
  return active ? conceptTools : [];
}

/** Simulation details of the concept Tools (empty unless the demo is on). */
export function getConceptBehaviour(): ConceptBehaviour {
  return active ? conceptBehaviour : EMPTY_CONCEPT_BEHAVIOUR;
}

export function exitToolsConceptDemo(): void {
  if (!active) return;
  active = false;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function useToolsConceptDemo(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isToolsConceptDemo,
    () => false,
  );
}
