import { useSyncExternalStore } from "react";

/**
 * Prototype-only onboarding state. Create Constellation publishes the real state of its form here
 * (nothing is stored or sent anywhere), so the guided setup can point at the next thing to do and
 * move on as soon as the user has done it. The form itself is unchanged and never driven by the guide.
 */
export interface CreateFlowState {
  step: "basics" | "data" | "review";
  type: "pdf" | "csv" | "database" | null;
  mode: "new" | "existing";
  existingAvailable: boolean;
  /** Raw validation (what still blocks Continue), from the form's own validators. */
  errors: {
    type?: string;
    name?: string;
    dataSourceName?: string;
    files?: string;
    tables?: string;
    existingSource?: string;
  };
  /** Errors the form is showing right now (after a Continue attempt). */
  visibleErrors: string[];
  ready: boolean;
  readinessMessage: string;
  creating: boolean;
}

let state: CreateFlowState | null = null;
const listeners = new Set<() => void>();

export function publishCreateFlow(next: CreateFlowState | null) {
  if (JSON.stringify(next) === JSON.stringify(state)) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export function useCreateFlow(): CreateFlowState | null {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => state,
  );
}

export interface CreatePhase {
  id: string;
  /** Selector of the real control or group the spotlight frames. */
  target: string;
  title: string;
  body: string;
  done: boolean;
  side?: "bottom" | "top" | "right" | "left";
}

const TYPE_LABEL = { pdf: "PDF", csv: "CSV", database: "Database" } as const;

/**
 * Every contextual substep of "Add knowledge" for the chosen type and Data Source mode, in order.
 * A substep is done when the form says so (its own validation), never because it was shown.
 * The guide shows the first one that is not done.
 */
export function createPhases(flow: CreateFlowState, focusedId: string | null): CreatePhase[] {
  const { step, type, mode, errors } = flow;
  const pastBasics = step !== "basics";
  const pastData = step === "review";
  const shown = (key: string) => flow.visibleErrors.includes(key);
  const label = type ? TYPE_LABEL[type] : "";
  // One mark per meaningful part of the form, not per field: the decision (type), the details
  // (name, then the form's own Continue), where the data lives, the data itself, then Create.
  const phases: CreatePhase[] = [
    {
      id: "type",
      target: '[data-guide-create-target="type"]',
      title: "What kind of knowledge?",
      body: "A Constellation is a set of knowledge in your Project that Luxia answers from. Choose PDF for documents, CSV for a table, or Database for live data.",
      done: pastBasics || !errors.type,
    },
    {
      id: "name",
      target: '[data-guide-create-target="name"]',
      title: shown("name") && errors.name ? "Check the name" : "Name it, then Continue",
      body: shown("name") && errors.name
        ? errors.name
        : "Use a name your team will recognise. The description is optional.",
      side: "top",
      done: pastBasics,
    },
  ];

  const continueHint = " Then Continue to review.";
  if (mode === "existing") {
    const more = type === "database";
    phases.push({
      id: "existing",
      target: '[data-guide-create-target="existing"]',
      title: shown("existingSource") && errors.existingSource ? "Choose a Data Source" : "Use data already in Luxia",
      body: `Only Data Sources that suit a ${label} Constellation are listed. Nothing is copied.${type === "pdf" ? " All its documents are included unless you narrow the selection." : ""}${more ? "" : continueHint}`,
      done: more ? pastData || !errors.existingSource : pastData,
    });
  } else {
    const dsFieldId = type ? `ds-name-${type === "database" ? "db" : type}` : "";
    phases.push({
      id: "data-source",
      target: '[data-guide-create-target="data-source"]',
      title: "Name the Data Source",
      body: `A Data Source stores your ${type === "database" ? "database connection" : "files"}, so other Constellations can reuse it. Ownership and tags can stay as they are.${flow.existingAvailable ? " Already in Luxia? Choose Use existing Data Source above." : ""}`,
      done: pastData || (!errors.dataSourceName && focusedId !== dsFieldId),
    });
    if (type === "pdf" || type === "csv") {
      phases.push({
        id: "upload",
        target: '[data-guide-create-target="upload"]',
        title: shown("files") && errors.files ? "Add a file first" : type === "pdf" ? "Upload your PDFs" : "Upload a CSV file",
        body: shown("files") && errors.files
          ? errors.files
          : (type === "pdf"
            ? "Drop the documents here or browse. You can add more later."
            : "Luxia reads the columns as a table. The default delimiter and header row suit most files.") + continueHint,
        side: "top",
        done: pastData,
      });
    }
  }
  if (type === "database") {
    phases.push({
      id: "tables",
      target: '[data-guide-create-target="tables"]',
      title: shown("tables") && errors.tables ? "Select at least one table" : "Choose the tables",
      body: `Luxia may query only the tables you select. Views are optional.${continueHint}`,
      side: "top",
      done: pastData,
    });
  }
  phases.push(flow.ready
    ? {
      id: "create",
      target: '[data-guide-create-target="primary"]',
      title: "Create your Constellation",
      body: "Check the summary, then create it. Instructions and other settings are optional and can be changed later.",
      side: "top",
      done: false,
    }
    : {
      id: "create-blocked",
      target: '[data-guide-create-target="readiness"]',
      title: "Something still needs attention",
      body: `${flow.readinessMessage} Use Previous step to fix it.`,
      done: false,
    });
  return phases;
}
