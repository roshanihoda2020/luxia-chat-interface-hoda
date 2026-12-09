import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Circle, CircleHelp, Download, FileUp, LayoutDashboard, Loader2, MinusCircle, PenLine, Repeat2, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { TOOL_EFFECT_LABEL, TOOL_SCOPE_LABEL, type ToolInputSpec } from "@/app/features/tools/scope";
import type { ConceptChart, ConceptTable } from "../behaviour";
import { getConceptCatalog } from "../conceptActions";
import { cancelRun, checkRunStatus, confirmRun, continueWithoutFailed, retryRun, submitRunInput } from "../conceptEngine";
import type { ConceptRun, ConceptRunStep } from "../conceptStore";
import { ToolGlyph } from "./ToolGlyph";

/**
 * In-chat Tool interaction (concept). Hierarchy: what you need to do → one status line → the
 * result → the steps, collapsed once the run is over. Inputs are asked progressively (one question,
 * a choice, a short form, a file); confirmations state the effect in plain words; an unknown
 * outcome offers Check status instead of a blind retry. VerifAI keeps its own review card.
 */
const STATUS_TEXT: Record<ConceptRun["status"], string> = {
  "waiting-input": "Waiting for your answer",
  "waiting-confirmation": "Waiting for your confirmation",
  running: "Working",
  failed: "A step failed",
  unknown: "Outcome not confirmed",
  succeeded: "Done",
  partial: "Done, partly",
  cancelled: "Cancelled",
};

const tone = (status: ConceptRun["status"]) =>
  status === "failed" ? "var(--luxia-error)" : status === "unknown" || status === "partial" ? "var(--luxia-warning-90, #8a6d00)" : "var(--luxia-text-secondary)";

function StepIcon({ step }: { step: ConceptRunStep }) {
  const common = { size: 14, "aria-hidden": true, className: "mt-[3px] shrink-0" } as const;
  if (step.status === "done") return step.kind === "evaluate" ? <Repeat2 {...common} style={{ color: "var(--luxia-purple-60)" }} /> : <CheckCircle2 {...common} style={{ color: "var(--luxia-success, #16a34a)" }} />;
  if (step.status === "failed") return <XCircle {...common} style={{ color: "var(--luxia-error)" }} />;
  if (step.status === "unknown") return <CircleHelp {...common} style={{ color: "var(--luxia-warning-90, #8a6d00)" }} />;
  if (step.status === "skipped") return <MinusCircle {...common} style={{ color: "var(--luxia-text-muted)" }} />;
  if (step.status === "active" && step.kind === "input") return <PenLine {...common} style={{ color: "var(--luxia-purple-60)" }} />;
  if (step.status === "active" && step.kind === "confirm") return <ShieldCheck {...common} style={{ color: "var(--luxia-purple-60)" }} />;
  if (step.status === "active") return <Loader2 {...common} className="mt-[3px] shrink-0 animate-spin motion-reduce:animate-none" style={{ color: "var(--luxia-purple-60)" }} />;
  return <Circle {...common} style={{ color: "var(--luxia-neutral-300, #cbd5e1)" }} />;
}

const FIELD = "w-full rounded-[10px] border bg-[var(--luxia-surface)] px-3 py-2 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
const FIELD_STYLE = { borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-primary)" };

function FieldControl({ field, value, onChange, describedBy, autoFocus }: { field: ToolInputSpec; value: string; onChange: (value: string) => void; describedBy?: string; autoFocus?: boolean }) {
  const id = useId();
  let control: ReactNode;
  if (field.kind === "select") {
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={FIELD} style={FIELD_STYLE} aria-describedby={describedBy} data-tool-field={field.id}>
        <option value="">Choose…</option>
        {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    );
  } else if (field.kind === "file") {
    control = (
      <label className={`${FIELD} flex cursor-pointer items-center gap-2`} style={FIELD_STYLE}>
        <FileUp size={15} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
        <span className="min-w-0 flex-1 truncate" style={{ color: value ? "var(--luxia-text-primary)" : "var(--luxia-text-muted)" }}>{value || "Choose a file"}</span>
        {/* Concept: only the file name is kept; the file never leaves the browser. */}
        <input id={id} type="file" accept={field.accept} className="sr-only" aria-describedby={describedBy} data-tool-field={field.id} onChange={(e) => onChange(e.target.files?.[0]?.name ?? "")} />
      </label>
    );
  } else {
    control = (
      <input id={id} type={field.kind === "date" ? "date" : "text"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={FIELD} style={FIELD_STYLE} aria-describedby={describedBy} data-tool-field={field.id} autoFocus={autoFocus} />
    );
  }
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block luxia-type-label-small" style={{ color: "var(--luxia-text-primary)" }}>
        {field.label}{field.required ? null : <span className="font-normal" style={{ color: "var(--luxia-text-muted)" }}> (optional)</span>}
      </label>
      {control}
      {field.help ? <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{field.help}</p> : null}
    </div>
  );
}

/** Asks only what is missing: a choice is one tap, a single value is one line, more is a short form. */
function InputPrompt({ run, step }: { run: ConceptRun; step: ConceptRunStep }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  useEffect(() => { setError(null); setValues({}); }, [step.id]);
  const fields = step.fields ?? [];
  const submit = (event?: FormEvent, override?: Record<string, string>) => {
    event?.preventDefault();
    setError(submitRunInput(run.id, override ?? values));
  };
  const known = Object.entries(step.prefilled ?? {}).filter(([, value]) => value);
  const who = step.actor && step.actor !== "Agent" ? `${step.actor} · ` : "";

  if (step.inputStyle === "choice" && fields[0]) {
    const field = fields[0];
    return (
      <div className="flex flex-col gap-2" data-tool-run-form="" data-input-style="choice">
        <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{who}{field.label}?</p>
        <div role="group" aria-label={field.label} className="flex flex-wrap gap-2">
          {field.options?.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => submit(undefined, { [field.id]: option })}
              className="min-h-9 rounded-full border px-3.5 luxia-type-label-small outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
              style={{ borderColor: "var(--luxia-opacity-brand-secondary-32)", color: "var(--luxia-purple-70)", background: "var(--luxia-surface)" }}
              data-tool-choice={option}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5" data-tool-run-form="" data-input-style={step.inputStyle}>
      <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>
        {who}{step.inputStyle === "question" && fields[0] ? `Which ${fields[0].label.replace(/^[A-Z][a-z]/, (m) => m.toLowerCase())}?` : step.inputStyle === "file" ? "Add the document to continue." : "A few details before this continues."}
      </p>
      {known.length ? (
        <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>From your message: {known.map(([, value]) => value).join(" · ")}</p>
      ) : null}
      <div className={step.inputStyle === "form" ? "grid gap-3 sm:grid-cols-2" : "flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end"}>
        {fields.map((field, index) => (
          <div key={field.id} className={step.inputStyle === "form" ? "" : "min-w-0 flex-1"}>
            <FieldControl field={field} value={values[field.id] ?? step.prefilled?.[field.id] ?? ""} onChange={(value) => setValues((current) => ({ ...current, [field.id]: value }))} describedBy={error ? errorId : undefined} autoFocus={index === 0 && step.inputStyle === "question"} />
          </div>
        ))}
        {step.inputStyle !== "form" ? <Button type="submit" variant="primary" size="compact" className="shrink-0" data-tool-run-continue="">Continue</Button> : null}
      </div>
      {error ? <p id={errorId} role="alert" className="luxia-type-caption" style={{ color: "var(--luxia-error)" }}>{error}</p> : null}
      {step.inputStyle === "form" ? (
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" size="compact" data-tool-run-continue="">Continue</Button>
          <Button type="button" variant="tertiary" size="compact" onClick={() => cancelRun(run.id)} data-tool-run-cancel="">Cancel</Button>
        </div>
      ) : null}
    </form>
  );
}

function ConfirmPrompt({ run, step }: { run: ConceptRun; step: ConceptRunStep }) {
  const tool = step.toolId ? getConceptCatalog().get(step.toolId) : undefined;
  const values = run.steps.filter((entry) => entry.toolId === step.toolId && entry.kind === "input" && entry.status === "done").map((entry) => entry.detail).filter(Boolean);
  const destructive = step.effect === "deletes";
  return (
    <div className="flex flex-col gap-2.5" data-tool-run-confirm="">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 luxia-type-caption font-semibold" style={{ background: destructive ? "var(--luxia-error-10, #fef2f2)" : "var(--luxia-opacity-brand-secondary-12)", color: destructive ? "var(--luxia-error-70, #b91c1c)" : "var(--luxia-purple-70)" }} data-effect={step.effect}>
          {destructive ? <AlertTriangle size={12} aria-hidden /> : <ShieldCheck size={12} aria-hidden />}
          {step.effect ? TOOL_EFFECT_LABEL[step.effect] : "Changes"} · asks first
        </span>
        <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{tool?.name}</span>
      </div>
      <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>
        <strong>{step.label}</strong>{values.length ? `: ${values.join(" · ")}` : ""}. {destructive ? "This can't be undone." : ""} In this demo nothing is actually changed.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={destructive ? "destructive" : "primary"} size="compact" onClick={() => confirmRun(run.id)} data-tool-run-confirm-button="">{destructive ? "Yes, do it" : "Confirm"}</Button>
        <Button type="button" variant="secondary" size="compact" onClick={() => cancelRun(run.id)} data-tool-run-cancel="">Don't do it</Button>
      </div>
    </div>
  );
}

export function ResultTable({ table }: { table: ConceptTable }) {
  return (
    <div className="mt-2 max-w-full overflow-x-auto rounded-[10px] border" style={{ borderColor: "var(--luxia-border-default)" }} tabIndex={0} aria-label="Result table">
      <table className="w-full min-w-[280px] text-left luxia-type-body-dense">
        <thead style={{ background: "var(--luxia-opacity-brand-primary-04)" }}>
          <tr>{table.columns.map((column) => <th key={column} scope="col" className="px-3 py-1.5 luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.join("|")} className="border-t" style={{ borderColor: "var(--luxia-border-default)" }}>
              {row.map((cell, index) => <td key={index} className="px-3 py-1.5" style={{ color: "var(--luxia-text-primary)" }}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ResultChart({ chart }: { chart: ConceptChart }) {
  const max = Math.max(...chart.points.map((point) => Math.abs(point.value)), 1);
  const hasNegative = chart.points.some((point) => point.value < 0);
  const w = 320;
  const h = 150;
  const top = 14;
  const baseline = hasNegative ? top + (h - top - 22) * 0.6 : h - 22;
  const scale = (baseline - top) / max;
  const step = (w - 24) / chart.points.length;
  const coords = chart.points.map((point, index) => ({ x: 12 + step * index + step / 2, y: baseline - point.value * scale, point }));
  return (
    <figure className="mt-2 rounded-[10px] border p-3" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-tool-run-chart="">
      <figcaption className="mb-1 luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }}>{chart.title}{chart.unit ? ` (${chart.unit})` : ""}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-[420px]" role="img" aria-label={`${chart.title}: ${chart.points.map((point) => `${point.label} ${point.value}`).join(", ")}`}>
        <line x1="8" x2={w - 8} y1={baseline} y2={baseline} stroke="var(--luxia-border-default)" />
        {chart.kind === "line" ? (
          <>
            <polyline points={coords.map((c) => `${c.x},${c.y}`).join(" ")} fill="none" stroke="var(--luxia-purple-50)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {coords.map((c) => <circle key={c.point.label} cx={c.x} cy={c.y} r="3.5" fill="var(--luxia-surface)" stroke="var(--luxia-purple-60)" strokeWidth="2" />)}
          </>
        ) : coords.map((c) => (
          <rect
            key={c.point.label}
            x={c.x - step * 0.3}
            width={step * 0.6}
            y={Math.min(c.y, baseline)}
            height={Math.max(2, Math.abs(baseline - c.y))}
            rx="4"
            fill={c.point.value < 0 ? "var(--luxia-blue-50)" : "var(--luxia-purple-50)"}
            fillOpacity={c.point.missing ? 0.25 : 1}
          />
        ))}
        {coords.map((c) => (
          <text key={`l-${c.point.label}`} x={c.x} y={h - 6} textAnchor="middle" fontSize="11" fill="var(--luxia-text-secondary)">{c.point.label}</text>
        ))}
      </svg>
    </figure>
  );
}

function OutputBlock({ run, onSaveOutput }: { run: ConceptRun; onSaveOutput?: (run: ConceptRun) => void }) {
  const artifact = run.result?.artifact;
  if (!artifact) return null;
  return (
    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-3 rounded-[12px] border px-3 py-2.5" style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", background: "var(--luxia-opacity-brand-secondary-04)" }} data-tool-run-output="">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: "var(--luxia-surface)", color: "var(--luxia-purple-60)" }}>
        <LayoutDashboard size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block luxia-type-caption font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--luxia-text-muted)" }}>Output · {artifact.type}</span>
        <span className="block truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{artifact.title}</span>
        <span className="block truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{artifact.summary}</span>
      </span>
      <span className="flex shrink-0 gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]">
              <Button type="button" variant="ghost" size="compact" disabled aria-label="Download (simulated, no file generated)"><Download size={14} aria-hidden />Download</Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Simulated — no file is generated in the demo.</TooltipContent>
        </Tooltip>
        {onSaveOutput && (run.result?.table || run.result?.chart) ? (
          <Button type="button" variant="secondary" size="compact" onClick={() => onSaveOutput(run)} data-tool-run-save-output="">Save to Dashboard…</Button>
        ) : null}
      </span>
    </div>
  );
}

function StepList({ run }: { run: ConceptRun }) {
  const lanes = [...new Set(run.steps.map((step) => step.lane).filter((lane): lane is string => Boolean(lane)))];
  const renderStep = (step: ConceptRunStep) => (
    <li key={step.id} className="flex min-w-0 items-start gap-2" data-tool-step={step.id} data-step-status={step.status}>
      <StepIcon step={step} />
      <span className="min-w-0 flex-1">
        <span className="luxia-type-body-dense" style={{ color: step.status === "pending" ? "var(--luxia-text-muted)" : "var(--luxia-text-primary)" }}>
          {step.pass ? <span className="mr-1 luxia-type-caption" style={{ color: "var(--luxia-purple-60)" }}>Pass {step.pass}{run.loop ? ` of max ${run.loop.max}` : ""} ·</span> : null}
          {step.label}
        </span>
        {step.actor && !step.lane ? <span className="ml-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{step.actor}</span> : null}
        {step.detail && step.status !== "pending" ? <span className="block luxia-type-caption" style={{ color: step.status === "failed" ? "var(--luxia-error)" : "var(--luxia-text-secondary)" }}>{step.detail}</span> : null}
      </span>
    </li>
  );
  if (!lanes.length) return <ol className="flex flex-col gap-1.5" aria-label="Steps">{run.steps.map(renderStep)}</ol>;
  const before = run.steps.filter((step) => !step.lane && run.steps.indexOf(step) < run.steps.findIndex((entry) => entry.lane));
  const after = run.steps.filter((step) => !step.lane && !before.includes(step));
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-1.5" aria-label="Helios">{before.map(renderStep)}</ol>
      <div className={`grid gap-2 ${run.executionMode === "parallel" ? "sm:grid-cols-2" : ""}`} data-run-lanes={run.executionMode}>
        {lanes.map((lane, index) => (
          <div key={lane} className="min-w-0 rounded-[10px] border p-2.5" style={{ borderColor: "var(--luxia-border-default)" }} data-run-lane={lane}>
            <p className="mb-1.5 luxia-type-caption font-semibold" style={{ color: "var(--luxia-purple-70)" }}>
              {run.executionMode === "sequential" ? `${index + 1}. ` : ""}{lane}
            </p>
            <ol className="flex flex-col gap-1.5">{run.steps.filter((step) => step.lane === lane).map(renderStep)}</ol>
          </div>
        ))}
      </div>
      <ol className="flex flex-col gap-1.5" aria-label="Combining">{after.map(renderStep)}</ol>
    </div>
  );
}

export function ToolRunCard({ run, onSaveOutput }: { run: ConceptRun; onSaveOutput?: (run: ConceptRun) => void }) {
  const active = run.steps.find((step) => step.status === "active");
  const failed = run.steps.find((step) => step.status === "failed");
  const unknown = run.steps.find((step) => step.status === "unknown");
  const finished = run.status === "succeeded" || run.status === "partial";
  const over = finished || run.status === "cancelled";
  const [showSteps, setShowSteps] = useState(!over);
  useEffect(() => { if (over) setShowSteps(false); }, [over]);
  const tool = run.toolId ? getConceptCatalog().get(run.toolId) : undefined;
  const doneCount = run.steps.filter((step) => step.status === "done").length;
  const statusLine = run.status === "running" && active ? active.label : STATUS_TEXT[run.status];

  return (
    <section
      aria-label={`${run.title}: ${STATUS_TEXT[run.status]}`}
      className="w-full min-w-0 max-w-[640px] rounded-[14px] border p-3.5"
      style={{ borderColor: run.status === "waiting-input" || run.status === "waiting-confirmation" ? "var(--luxia-opacity-brand-secondary-40)" : "var(--luxia-border-default)", background: "var(--luxia-surface)" }}
      data-tool-run={run.id}
      data-tool-run-status={run.status}
      data-tool-run-kind={run.kind}
    >
      <header className="flex min-w-0 items-center gap-2.5">
        {tool ? <ToolGlyph tool={tool} size={28} /> : (
          <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-[9px]" style={{ background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}>
            <Repeat2 size={14} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>
            {run.title}
            {run.executionMode ? <span className="ml-1.5 font-normal luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>· {run.executionMode === "parallel" ? "Constellations in parallel" : "Constellations in sequence"}</span> : null}
          </span>
          <span role="status" aria-live="polite" className="flex items-center gap-1.5 luxia-type-caption" style={{ color: tone(run.status) }} data-tool-run-state="">
            {run.status === "running" ? <Loader2 size={12} aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
            {statusLine}
          </span>
        </span>
        {run.source ? (
          <span className="hidden shrink-0 rounded-full px-2 py-0.5 luxia-type-caption sm:inline" style={{ background: "var(--luxia-opacity-brand-primary-04)", color: "var(--luxia-text-secondary)" }}>
            {TOOL_SCOPE_LABEL[run.source]}
          </span>
        ) : null}
      </header>

      {/* 1. What you need to do. */}
      {run.status === "waiting-input" && active ? <div className="mt-3"><InputPrompt key={active.id} run={run} step={active} /></div> : null}
      {run.status === "waiting-confirmation" && active ? <div className="mt-3"><ConfirmPrompt run={run} step={active} /></div> : null}
      {run.status === "failed" && failed ? (
        <div className="mt-3 flex flex-col gap-2" data-tool-run-recovery="">
          <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>
            <strong>{failed.lane ?? failed.label}:</strong> {failed.detail} Completed steps are kept and won't run again.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" size="compact" onClick={() => retryRun(run.id)} data-tool-run-retry="">Retry this step</Button>
            <Button type="button" variant="secondary" size="compact" onClick={() => continueWithoutFailed(run.id)} data-tool-run-skip="">Continue without it</Button>
          </div>
        </div>
      ) : null}
      {run.status === "unknown" && unknown ? (
        <div className="mt-3 flex flex-col gap-2 rounded-[10px] border p-3" style={{ borderColor: "var(--luxia-warning-50, #ffcc00)", background: "var(--luxia-warning-10, #fffbeb)" }} data-tool-run-unknown="">
          <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>
            {unknown.detail} Trying again could do it twice, so Luxia checks first.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" size="compact" onClick={() => checkRunStatus(run.id)} data-tool-run-check="">Check status</Button>
            <Button type="button" variant="tertiary" size="compact" onClick={() => cancelRun(run.id)} data-tool-run-cancel="">Stop here</Button>
          </div>
        </div>
      ) : null}

      {/* 3. The result. */}
      {finished && run.result ? (
        <div className="mt-3" data-tool-run-result="">
          <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>{run.result.text}</p>
          {run.result.chart ? <ResultChart chart={run.result.chart} /> : null}
          {run.result.table ? <ResultTable table={run.result.table} /> : null}
          <OutputBlock run={run} onSaveOutput={onSaveOutput} />
        </div>
      ) : null}
      {run.status === "cancelled" ? (
        <p className="mt-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Stopped. Nothing after this point ran.</p>
      ) : null}

      {/* 4. Details. */}
      <div className="mt-3 border-t pt-2" style={{ borderColor: "var(--luxia-border-default)" }}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSteps((value) => !value)}
            aria-expanded={showSteps}
            className="inline-flex min-h-8 items-center gap-1 rounded-[8px] px-1 luxia-type-caption font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ color: "var(--luxia-purple-60)" }}
            data-tool-run-details=""
          >
            <ChevronDown size={14} aria-hidden className={`transition-transform ${showSteps ? "rotate-180" : ""}`} />
            {showSteps ? "Hide steps" : `Steps · ${doneCount} of ${run.steps.length} done`}
          </button>
          {run.status === "running" ? (
            <Button type="button" variant="ghost" size="compact" className="ml-auto" onClick={() => cancelRun(run.id)} data-tool-run-cancel="">Cancel</Button>
          ) : null}
          {(run.status === "failed") ? (
            <Button type="button" variant="ghost" size="compact" className="ml-auto" onClick={() => cancelRun(run.id)} data-tool-run-cancel="">Cancel</Button>
          ) : null}
        </div>
        {showSteps ? <div className="mt-2"><StepList run={run} /></div> : null}
      </div>
    </section>
  );
}
