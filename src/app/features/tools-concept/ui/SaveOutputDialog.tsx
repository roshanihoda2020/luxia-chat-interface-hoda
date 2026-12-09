import { useEffect, useState } from "react";
import { LayoutDashboard } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { saveConceptOutput } from "../conceptActions";
import type { ConceptRun } from "../conceptStore";
import { ResultChart, ResultTable } from "./ToolRunCard";

/**
 * Save output (concept boundary). Shows where a structured result could go: a Project Dashboard
 * (supported result types, Projects where the user can create Dashboards) or personal outputs
 * (future). Saves only into concept state; real Dashboards are never written.
 */
export function SaveOutputDialog({
  run,
  projects,
  userId,
  onClose,
}: {
  run: ConceptRun | null;
  /** Projects where this user can create Dashboards (existing rule). */
  projects: ReadonlyArray<{ id: string; name: string }>;
  userId: string;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [saved, setSaved] = useState<{ projectName: string } | null>(null);
  useEffect(() => {
    if (!run) return;
    setTitle(`${run.title} result`);
    setProjectId(projects[0]?.id ?? "");
    setSaved(null);
  }, [run, projects]);
  if (!run?.result || (!run.result.table && !run.result.chart)) return null;
  const { table, chart } = run.result;
  const project = projects.find((entry) => entry.id === projectId);

  const save = () => {
    if (!project || !title.trim()) return;
    saveConceptOutput({ ownerUserId: userId, title: title.trim(), runId: run.id, destination: { kind: "dashboard", projectId: project.id, projectName: project.name } });
    setSaved({ projectName: project.name });
  };

  return (
    <LuxiaDialog
      open
      onClose={onClose}
      title={saved ? "Output saved (concept)" : "Save output"}
      footer={saved ? <Button type="button" variant="primary" onClick={onClose}>Done</Button> : <>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="button" variant="primary" onClick={save} disabled={!project || !title.trim()} data-save-output-confirm="">Save output</Button>
      </>}
    >
      <div className="flex flex-col gap-4 py-4" data-save-output-dialog="">
        {saved ? (
          <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
            In the product, this output would appear on a Dashboard in <strong>{saved.projectName}</strong>, as shown below. In this demo it is kept only in this browser; real Dashboards are unchanged.
          </p>
        ) : (
          <>
            <div>
              <label htmlFor="output-title" className="mb-1 block luxia-type-label-small">Name</label>
              <input id="output-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-[8px] border px-3 py-2 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ borderColor: "var(--luxia-border-default)" }} />
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 luxia-type-label-small">Where</legend>
              <label className="flex items-center gap-2 luxia-type-body-dense">
                <input type="radio" name="output-destination" defaultChecked />
                Dashboard in
                <select aria-label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={projects.length === 0} className="rounded-[8px] border px-2 py-1 luxia-type-body-dense" style={{ borderColor: "var(--luxia-border-default)" }}>
                  {projects.length === 0 ? <option>No Project where you can create Dashboards</option> : projects.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-muted)" }}>
                <input type="radio" name="output-destination" disabled />
                My outputs <span className="luxia-type-caption">(planned, not available yet)</span>
              </label>
            </fieldset>
          </>
        )}
        <div className="rounded-[12px] border p-3" style={{ borderColor: "var(--luxia-border-default)" }} aria-label="Dashboard preview">
          <p className="mb-2 flex items-center gap-1.5 luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }}>
            <LayoutDashboard size={13} aria-hidden /> Dashboard preview · {title || "Untitled"}
          </p>
          {chart ? <ResultChart chart={chart} /> : table ? <ResultTable table={table} /> : null}
        </div>
      </div>
    </LuxiaDialog>
  );
}
