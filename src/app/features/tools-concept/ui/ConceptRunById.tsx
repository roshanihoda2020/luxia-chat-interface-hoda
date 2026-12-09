import { useToolsConcept } from "../conceptStore";
import { ToolRunCard } from "./ToolRunCard";

/**
 * A concept Tool run under its Ask Luxia answer (Tools Concept Demo only). Ask Luxia outputs offer
 * preview and supported actions only: no Project is required and there is no personal library.
 * Renders nothing outside the demo.
 */
export function ConceptRunById({ runId }: { runId: string; userId?: string; dashboardProjects?: ReadonlyArray<{ id: string; name: string }> }) {
  const state = useToolsConcept();
  const run = state?.runs[runId];
  if (!state || !run) return null;
  return (
    <div className="mt-2 w-full max-w-[640px]" data-concept-run-for-answer={runId}>
      <ToolRunCard run={run} output={{ kind: "ask-luxia" }} />
    </div>
  );
}
