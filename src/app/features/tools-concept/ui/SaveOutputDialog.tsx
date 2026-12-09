import { useEffect, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { listProjectDashboards } from "@/app/features/project-overview/projectDashboardStore";
import { addConceptOutputToDashboard } from "../conceptActions";
import type { ConceptOutput } from "../conceptStore";

const NEW = "__new__";

/**
 * Add a saved output to a Dashboard (optional step, Tools Concept Demo). Dashboards are selections
 * of a Project's saved outputs (existing product). The Project's Dashboards are read for their
 * names only; the choice is kept in concept state and real Dashboards are never changed.
 */
export function AddToDashboardDialog({ output, onClose }: { output: ConceptOutput | null; onClose: () => void }) {
  const [choice, setChoice] = useState("");
  const [newName, setNewName] = useState("");
  const dashboards = output ? listProjectDashboards(output.destination.projectId) : [];
  useEffect(() => {
    if (!output) return;
    setChoice(listProjectDashboards(output.destination.projectId)[0]?.name ?? NEW);
    setNewName("");
  }, [output]);
  if (!output) return null;
  const name = choice === NEW ? newName.trim() : choice;

  return (
    <LuxiaDialog
      open
      onClose={onClose}
      title="Add to a Dashboard"
      footer={<>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          type="button"
          variant="primary"
          disabled={!name}
          onClick={() => { addConceptOutputToDashboard(output.id, name); onClose(); }}
          data-output-dashboard-confirm=""
        >
          Add
        </Button>
      </>}
    >
      <div className="flex flex-col gap-3 py-4" data-output-dashboard-dialog="">
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          “{output.title}” is saved in {output.destination.projectName}. Choose a Dashboard to show it on. Demo only: real Dashboards are unchanged.
        </p>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="sr-only">Dashboard</legend>
          {dashboards.map((dashboard) => (
            <label key={dashboard.id} className="flex min-h-9 items-center gap-2 rounded-[8px] px-2 luxia-type-body-dense hover:bg-[var(--luxia-opacity-brand-primary-04)]">
              <input type="radio" name="output-dashboard" checked={choice === dashboard.name} onChange={() => setChoice(dashboard.name)} />
              {dashboard.name}
            </label>
          ))}
          <label className="flex min-h-9 flex-wrap items-center gap-2 rounded-[8px] px-2 luxia-type-body-dense hover:bg-[var(--luxia-opacity-brand-primary-04)]">
            <input type="radio" name="output-dashboard" checked={choice === NEW} onChange={() => setChoice(NEW)} />
            New Dashboard
            {choice === NEW ? (
              <input
                aria-label="New Dashboard name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Name"
                autoFocus
                className="min-w-[10rem] flex-1 rounded-[8px] border px-2 py-1 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                style={{ borderColor: "var(--luxia-border-default)" }}
                data-output-dashboard-new=""
              />
            ) : null}
          </label>
        </fieldset>
      </div>
    </LuxiaDialog>
  );
}
