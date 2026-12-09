import { CheckCircle2, Circle, Loader2, MinusCircle, PenLine, ShieldCheck, XCircle } from "lucide-react";
import type { ConceptRun } from "../conceptStore";

/**
 * Galaxy Activity panel → the latest concept task: which Constellations Helios involved, what it
 * ran directly and what it delegated. Task steps only, never model reasoning.
 */
export function GalaxyConceptActivity({ run }: { run: ConceptRun }) {
  const icon = (status: string, kind: string) => {
    const props = { size: 14, "aria-hidden": true, className: "mt-0.5 shrink-0" } as const;
    if (status === "done") return <CheckCircle2 {...props} style={{ color: "#86efac" }} />;
    if (status === "failed") return <XCircle {...props} style={{ color: "#fca5a5" }} />;
    if (status === "skipped") return <MinusCircle {...props} style={{ color: "rgba(255,255,255,0.45)" }} />;
    if (status === "active" && kind === "input") return <PenLine {...props} style={{ color: "#c6b1f5" }} />;
    if (status === "active" && kind === "confirm") return <ShieldCheck {...props} style={{ color: "#c6b1f5" }} />;
    if (status === "active") return <Loader2 {...props} className="mt-0.5 shrink-0 animate-spin motion-reduce:animate-none" style={{ color: "#c6b1f5" }} />;
    return <Circle {...props} style={{ color: "rgba(255,255,255,0.3)" }} />;
  };
  return (
    <div className="mb-3 rounded-[12px] px-3.5 py-3" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} data-galaxy-concept-activity={run.status}>
      <p className="mb-2 flex items-center gap-2 luxia-type-label-small" style={{ color: "rgba(255,255,255,0.9)" }}>
        Concept task
        <span className="rounded-full px-1.5 text-[10px] font-semibold uppercase" style={{ background: "rgba(198,177,245,0.2)", color: "rgba(198,177,245,0.95)" }}>Simulated</span>
      </p>
      <ol className="flex flex-col gap-1.5">
        {run.steps.map((step) => (
          <li key={step.id} className="flex min-w-0 items-start gap-2 luxia-type-caption" style={{ color: step.status === "pending" ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.88)" }}>
            {icon(step.status, step.kind)}
            <span className="min-w-0">
              {step.label}
              {step.actor ? <span style={{ color: "rgba(255,255,255,0.55)" }}> · {step.actor}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
