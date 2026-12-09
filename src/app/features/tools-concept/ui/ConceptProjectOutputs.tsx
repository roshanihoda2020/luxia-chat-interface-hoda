import { useState } from "react";
import { ChevronDown, LayoutDashboard } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { useToolsConcept } from "../conceptStore";
import { ResultChart, ResultTable } from "./ToolRunCard";
import { OutputPreview, OutputTypeIcon } from "./OutputBlock";

function savedAgo(at: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : new Date(at).toLocaleDateString();
}

/**
 * Outputs saved from chats in the Tools Concept Demo, shown on the Project's Dashboards page under
 * the existing sections. Concept state only: the Project's real saved outputs are never written.
 */
export function ConceptProjectOutputs({ projectId }: { projectId: string }) {
  const state = useToolsConcept();
  const [open, setOpen] = useState<string | null>(null);
  if (!state) return null;
  const outputs = state.outputs.filter((output) => output.destination.projectId === projectId).sort((a, b) => b.savedAt - a.savedAt);

  return (
    <section className="mt-10 min-w-0" aria-labelledby="concept-outputs-heading" data-concept-project-outputs={projectId}>
      <h2 id="concept-outputs-heading" className="luxia-type-title-section" style={{ color: "var(--luxia-purple-70)" }}>Saved in this demo</h2>
      <p className="mt-1 mb-4 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
        Outputs saved from this Project's chats in the Tools concept demo. Kept only in this browser; the Project's saved outputs are unchanged.
      </p>
      {outputs.length === 0 ? (
        <p className="rounded-[12px] border border-dashed px-4 py-6 text-center luxia-type-body-dense" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }} data-concept-project-outputs-empty="">
          No outputs saved in the demo yet. Use Save output under a chart, table, report, document, presentation or code result in this Project's chats.
        </p>
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Outputs saved in this demo">
          {outputs.map((output) => {
            const run = state.runs[output.runId];
            const artifact = run?.result?.artifact;
            const type = output.type ?? artifact?.type ?? "Report";
            const expanded = open === output.id;
            return (
              <li key={output.id} className="min-w-0 rounded-[12px] border p-3" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-concept-output={output.id} data-output-type={type}>
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: "var(--luxia-opacity-brand-secondary-08, rgba(107,79,216,0.08))", color: "var(--luxia-purple-60)" }}>
                    <OutputTypeIcon type={type} />
                  </span>
                  <span className="min-w-[9rem] flex-1">
                    <span className="block truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{output.title}</span>
                    <span className="block truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                      {type}{artifact?.format ? ` (${artifact.format})` : ""} · saved {savedAgo(output.savedAt)}
                    </span>
                  </span>
                  {output.dashboardName ? (
                    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-opacity-brand-primary-04)", color: "var(--luxia-text-secondary)" }} data-concept-output-dashboard="">
                      <LayoutDashboard size={12} aria-hidden /> {output.dashboardName}
                    </span>
                  ) : null}
                  {run?.result ? (
                    <Button type="button" variant="ghost" size="compact" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : output.id)} data-concept-output-preview="">
                      <ChevronDown size={14} aria-hidden className={`transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} />
                      {expanded ? "Hide preview" : "Preview"}
                    </Button>
                  ) : null}
                </div>
                {expanded && run?.result ? (
                  <div className="mt-3 min-w-0">
                    {run.result.chart ? <ResultChart chart={run.result.chart} /> : null}
                    {run.result.table ? <ResultTable table={run.result.table} /> : null}
                    {artifact ? <div className="mt-2"><OutputPreview artifact={artifact} expanded /></div> : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
