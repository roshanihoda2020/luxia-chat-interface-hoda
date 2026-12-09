import type { ToolsConceptState } from "../conceptStore";

/** Neutral Organization availability states (no prices or purchase claims). */
export function conceptAvailability(state: ToolsConceptState, toolId: string): { label: string; tone: "ok" | "wait" | "none" } {
  const acquisition = state.acquisition[toolId];
  if (acquisition === "acquired") {
    return state.readiness[toolId] === "needs-configuration"
      ? { label: "Available · needs configuration", tone: "wait" }
      : { label: "Available in your Organization", tone: "ok" };
  }
  if (acquisition === "requested") return { label: "Requested", tone: "wait" };
  return { label: "Not in your Organization yet", tone: "none" };
}

export function ConceptStatusChip({ state, toolId }: { state: ToolsConceptState; toolId: string }) {
  const { label, tone } = conceptAvailability(state, toolId);
  const colors = tone === "ok"
    ? { background: "var(--luxia-success-10, #ecfdf5)", color: "var(--luxia-success-70, #047857)" }
    : tone === "wait"
      ? { background: "var(--luxia-warning-10, #fffbeb)", color: "var(--luxia-warning-90, #92400e)" }
      : { background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" };
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 luxia-type-caption" style={colors} data-concept-tool-status={toolId}>
      {label}
    </span>
  );
}
