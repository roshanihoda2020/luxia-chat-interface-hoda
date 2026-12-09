import { useState } from "react";
import { useToolsConcept, type ConceptRun } from "../conceptStore";
import { SaveOutputDialog } from "./SaveOutputDialog";
import { ToolRunCard } from "./ToolRunCard";

/** A concept Tool run under its answer (Tools Concept Demo only). Renders nothing outside the demo. */
export function ConceptRunById({ runId, userId, dashboardProjects = [] }: { runId: string; userId: string; dashboardProjects?: ReadonlyArray<{ id: string; name: string }> }) {
  const state = useToolsConcept();
  const [saving, setSaving] = useState<ConceptRun | null>(null);
  const run = state?.runs[runId];
  if (!state || !run) return null;
  return (
    <div className="mt-2 w-full max-w-[640px]" data-concept-run-for-answer={runId}>
      <ToolRunCard run={run} onSaveOutput={setSaving} />
      <SaveOutputDialog run={saving} projects={dashboardProjects} userId={userId} onClose={() => setSaving(null)} />
    </div>
  );
}
