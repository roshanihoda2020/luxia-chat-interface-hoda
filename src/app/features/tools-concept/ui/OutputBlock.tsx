import { useState, type ReactNode } from "react";
import { BarChart3, Check, CheckCircle2, ChevronDown, Code2, Copy, Download, File, FileText, Presentation, Table2 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import type { ConceptArtifact, ConceptOutputType } from "../behaviour";
import { dismissOutputOffer, saveConceptOutput } from "../conceptActions";
import { useToolsConcept, type ConceptOutput, type ConceptRun } from "../conceptStore";
import { AddToDashboardDialog } from "./SaveOutputDialog";

/**
 * Output experience (Tools Concept Demo). An output is a generated artifact with its own identity,
 * distinct from the conversation and from a saved configuration. It appears inline at the end of a
 * run (no modal, no prompt at the end of the conversation) with a progressive preview.
 *
 * Destinations follow confirmed requirements only:
 * - Project, Constellation and Galaxy chats → the chat's Project outputs (simulated; the existing
 *   rule decides who may save: Owner, Manager or Analyst). "Not now" keeps the output in the chat.
 * - Ask Luxia → preview and supported actions only; no Project required, no personal library.
 * Storage, retention, ownership and deletion are open engineering questions (ENGINEERING-QUESTIONS §7).
 */
export type OutputContext =
  | {
      kind: "project";
      project: { id: string; name: string };
      /** Existing rule: Owner, Manager and Analyst may create saved outputs; Member may not. */
      canSave: boolean;
      userId: string;
      onOpenProjectOutputs?: (projectId: string) => void;
    }
  | { kind: "ask-luxia" };

/** Saved-output types that Dashboards show today (chart, table, report). */
export const DASHBOARD_COMPATIBLE: ReadonlySet<ConceptOutputType> = new Set(["Chart", "Table", "Report"]);

const TYPE_ICON: Record<ConceptOutputType, typeof FileText> = {
  Chart: BarChart3,
  Table: Table2,
  Report: FileText,
  Document: File,
  Presentation,
  Code: Code2,
};

export function OutputTypeIcon({ type, size = 16 }: { type: ConceptOutputType; size?: number }) {
  const Icon = TYPE_ICON[type] ?? FileText;
  return <Icon size={size} aria-hidden />;
}

const muted = { color: "var(--luxia-text-muted)" } as const;
const secondary = { color: "var(--luxia-text-secondary)" } as const;
const frame = { borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" } as const;

/** Types whose content is not already drawn above by the result (chart and table are). */
const hasOwnPreview = (artifact: ConceptArtifact) => Boolean(artifact.sections?.length || artifact.slides?.length || artifact.code);

/** Progressive preview: a compact first view, everything when expanded. Never a modal. */
export function OutputPreview({ artifact, expanded }: { artifact: ConceptArtifact; expanded: boolean }) {
  if (artifact.slides?.length) {
    const slides = expanded ? artifact.slides : artifact.slides.slice(0, 1);
    return (
      <div className={`grid gap-2 ${expanded ? "sm:grid-cols-2" : ""}`} data-output-preview="slides">
        {slides.map((slide, index) => (
          <figure key={slide.title} className="relative flex aspect-[16/9] min-w-0 flex-col justify-between overflow-hidden rounded-[10px] border p-3" style={{ ...frame, maxWidth: expanded ? undefined : 360 }}>
            <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "linear-gradient(90deg, var(--luxia-purple-60), var(--luxia-purple-30, #c6b1f5))" }} />
            <figcaption className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{slide.title}</figcaption>
            <ul className="flex min-w-0 flex-col gap-0.5">
              {slide.points.map((point) => (
                <li key={point} className="flex min-w-0 items-start gap-1.5 luxia-type-caption" style={secondary}>
                  <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full" style={{ background: "var(--luxia-purple-50)" }} />
                  <span className="min-w-0">{point}</span>
                </li>
              ))}
            </ul>
            <span className="self-end luxia-type-caption" style={muted}>{index + 1} / {artifact.slides!.length}</span>
          </figure>
        ))}
      </div>
    );
  }
  if (artifact.code) {
    const lines = artifact.code.source.split("\n");
    const shown = expanded ? lines : lines.slice(0, 4);
    return (
      <div className="relative min-w-0 overflow-hidden rounded-[10px] border" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-purple-100, #1e1442)" }} data-output-preview="code">
        <pre className="max-w-full overflow-x-auto p-3 font-mono text-[12px] leading-[1.6]" style={{ color: "#ece6ff" }} tabIndex={0} aria-label={`${artifact.code.language} code`}>
          <code>{shown.map((line, index) => (
            <span key={index} className="block whitespace-pre">
              <span aria-hidden className="mr-3 inline-block w-4 select-none text-right" style={{ color: "rgba(236,230,255,0.4)" }}>{index + 1}</span>
              {line || " "}
            </span>
          ))}</code>
        </pre>
        {!expanded && lines.length > shown.length ? (
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-8" style={{ background: "linear-gradient(transparent, var(--luxia-purple-100, #1e1442))" }} />
        ) : null}
      </div>
    );
  }
  if (artifact.sections?.length) {
    const sections = expanded ? artifact.sections : artifact.sections.slice(0, 1);
    const paper = artifact.type === "Document";
    return (
      <div className={`min-w-0 rounded-[10px] border ${paper ? "px-5 py-4" : "p-3"}`} style={{ ...frame, boxShadow: paper ? "0 1px 2px rgba(30,20,66,0.06)" : undefined }} data-output-preview={paper ? "document" : "report"}>
        <div className="flex flex-col gap-2.5">
          {sections.map((section) => (
            <div key={section.heading} className="min-w-0">
              <p className="luxia-type-label-small" style={{ color: "var(--luxia-purple-70)" }}>{section.heading}</p>
              <p className={`luxia-type-body-dense ${expanded ? "" : "line-clamp-2"}`} style={{ color: "var(--luxia-text-primary)" }}>{section.text}</p>
            </div>
          ))}
        </div>
        {!expanded && artifact.sections.length > 1 ? (
          <p className="mt-2 luxia-type-caption" style={muted}>+ {artifact.sections.length - 1} more {artifact.sections.length - 1 === 1 ? "section" : "sections"}</p>
        ) : null}
      </div>
    );
  }
  return null;
}

function DownloadSimulated() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]">
          <Button type="button" variant="ghost" size="compact" disabled aria-label="Download (simulated, no file generated)" data-output-download=""><Download size={14} aria-hidden />Download</Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>Simulated — no file is generated in the demo.</TooltipContent>
    </Tooltip>
  );
}

function CopyCode({ source }: { source: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="compact"
      onClick={() => {
        void navigator.clipboard?.writeText(source).then(() => setCopied(true), () => setCopied(false));
      }}
      data-output-copy=""
    >
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function Footer({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-2.5" style={{ borderColor: "var(--luxia-opacity-brand-secondary-16, rgba(107,79,216,0.16))" }}>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
      {actions ? <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1.5">{actions}</div> : null}
    </div>
  );
}

export function OutputBlock({ run, context }: { run: ConceptRun; context?: OutputContext }) {
  const state = useToolsConcept();
  const artifact = run.result?.artifact;
  const [expanded, setExpanded] = useState(false);
  const [dashboardFor, setDashboardFor] = useState<ConceptOutput | null>(null);
  if (!artifact) return null;
  const saved = state?.outputs.find((output) => output.runId === run.id) ?? null;
  const dismissed = Boolean(state?.outputOffersDismissed?.[run.id]);
  const ownPreview = hasOwnPreview(artifact);
  const compatible = DASHBOARD_COMPATIBLE.has(artifact.type);
  const project = context?.kind === "project" ? context : null;

  const save = () => {
    if (!project || !project.canSave) return;
    saveConceptOutput({
      ownerUserId: project.userId,
      title: artifact.title,
      runId: run.id,
      type: artifact.type,
      destination: { kind: "project-outputs", projectId: project.project.id, projectName: project.project.name },
    });
  };

  const outputState = !project ? "ask-luxia" : saved ? "saved" : !project.canSave ? "view-only" : dismissed ? "dismissed" : "offer";
  const secondaryActions = (
    <>
      {artifact.code ? <CopyCode source={artifact.code.source} /> : null}
      <DownloadSimulated />
    </>
  );

  let footer: ReactNode;
  if (outputState === "offer") {
    footer = (
      <Footer
        actions={<>
          {secondaryActions}
          <Button type="button" variant="tertiary" size="compact" onClick={() => dismissOutputOffer(run.id)} data-output-not-now="">Not now</Button>
          <Button type="button" variant="primary" size="compact" onClick={save} data-output-save="">Save output</Button>
        </>}
      >
        <span className="luxia-type-caption" style={secondary}>Save to {project!.project.name} outputs?</span>
      </Footer>
    );
  } else if (outputState === "dismissed") {
    footer = (
      <Footer actions={<>{secondaryActions}<Button type="button" variant="ghost" size="compact" onClick={save} data-output-save="">Save output</Button></>}>
        <span className="luxia-type-caption" style={secondary} data-output-kept="">Kept in this conversation.</span>
      </Footer>
    );
  } else if (outputState === "saved" && saved) {
    footer = (
      <Footer
        actions={<>
          {secondaryActions}
          {compatible && !saved.dashboardName ? (
            <Button type="button" variant="secondary" size="compact" onClick={() => setDashboardFor(saved)} data-output-add-dashboard="">Add to a Dashboard…</Button>
          ) : null}
        </>}
      >
        <span className="inline-flex min-w-0 items-center gap-1.5 luxia-type-caption" style={{ color: "var(--luxia-success-70, #1f7a4d)" }} data-output-saved="">
          <CheckCircle2 size={13} aria-hidden />
          <span className="min-w-0">Saved to {saved.destination.projectName} outputs{saved.dashboardName ? ` · on “${saved.dashboardName}”` : ""}</span>
        </span>
        {project?.onOpenProjectOutputs ? (
          <button
            type="button"
            className="rounded-[6px] luxia-type-caption font-semibold underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ color: "var(--luxia-purple-60)" }}
            onClick={() => project.onOpenProjectOutputs?.(saved.destination.projectId)}
            data-output-view-saved=""
          >
            View
          </button>
        ) : null}
      </Footer>
    );
  } else if (outputState === "view-only") {
    footer = (
      <Footer actions={secondaryActions}>
        <span className="luxia-type-caption" style={secondary}>Kept in this conversation. Saving outputs in this Project needs Owner, Manager or Analyst access.</span>
      </Footer>
    );
  } else {
    footer = (
      <Footer actions={secondaryActions}>
        <span className="luxia-type-caption" style={secondary} data-output-ask-luxia="">Kept in this conversation.</span>
      </Footer>
    );
  }

  return (
    <section
      className="mt-3 min-w-0 rounded-[12px] border p-3"
      style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", background: "var(--luxia-opacity-brand-secondary-04)" }}
      aria-label={`Output: ${artifact.title}`}
      data-tool-run-output=""
      data-output-type={artifact.type}
      data-output-state={outputState}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: "var(--luxia-surface)", color: "var(--luxia-purple-60)" }}>
          <OutputTypeIcon type={artifact.type} />
        </span>
        <span className="min-w-[9rem] flex-1">
          <span className="block truncate luxia-type-caption font-semibold uppercase tracking-[0.06em]" style={muted}>Output · {artifact.format ? `${artifact.type} (${artifact.format})` : artifact.type}</span>
          <span className="block truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{artifact.title}</span>
          <span className="block truncate luxia-type-caption" style={secondary}>{artifact.summary}</span>
        </span>
        {ownPreview ? (
          <Button type="button" variant="ghost" size="compact" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} data-output-expand="">
            <ChevronDown size={14} aria-hidden className={`transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} />
            {expanded ? "Show less" : "Expand"}
          </Button>
        ) : null}
      </div>
      {ownPreview ? <div className="mt-3"><OutputPreview artifact={artifact} expanded={expanded} /></div> : null}
      {footer}
      <AddToDashboardDialog output={dashboardFor} onClose={() => setDashboardFor(null)} />
    </section>
  );
}
