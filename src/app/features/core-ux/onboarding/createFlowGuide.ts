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
    databaseConnector?: string;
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

export interface CreateStageGuide {
  title: string;
  body: string;
  /** The forward instruction, updated from the form's own validation. */
  hint: string;
}

const TYPE_LABEL = { pdf: "PDF", csv: "CSV", database: "Database" } as const;

const sentence = (parts: string[]) => {
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Guidance for the three real stages of Create Constellation (Basics, Add Data, Review). One card per
 * stage frames the whole form, including its own Continue / Previous step / Cancel; the instruction
 * follows what the form still needs. The form is never filled in or submitted by the guide.
 */
export function createStageGuide(stage: CreateFlowState["step"], flow: CreateFlowState | null, concise = false): CreateStageGuide {
  const errors = flow?.errors ?? {};
  const shown = (key: keyof CreateFlowState["errors"]) => Boolean(flow?.visibleErrors.includes(key) && errors[key]);
  const type = flow?.type ?? null;
  const label = type ? TYPE_LABEL[type] : "";

  if (stage === "basics") {
    const hint = shown("type") ? `${errors.type} Then select Continue.`
      : shown("name") ? `${errors.name} Then select Continue.`
      : !type ? "Choose a type and enter a name, then select Continue."
      : errors.name ? "Enter a name, then select Continue."
      : "Select Continue to add your data.";
    return {
      title: "Basics: what kind of knowledge?",
      body: concise
        ? "Each set of documents or data you add is a Constellation. Choose its type and a name your team will recognise."
        : "A Constellation is a set of knowledge in your Project that Luxia answers from. Choose PDF for documents, CSV for a table or Database for live data, and give it a name your team will recognise. The description is optional.",
      hint,
    };
  }

  if (stage === "data" && concise) {
    // Expert layout: one short sentence; the form's own labels carry the detail.
    const existing = flow?.mode === "existing";
    const body = existing
      ? "Choose a Data Source already in Luxia. Only compatible ones are listed."
      : type === "database"
        ? "A Data Source stores your database connection. Name it and choose the tables Luxia may query."
        : "A Data Source stores your files so other Constellations can reuse them. Name it, then add the files.";
    return { ...createStageGuide(stage, flow), body };
  }
  if (stage === "data") {
    const existing = flow?.mode === "existing";
    const what = type === "pdf" ? "documents" : type === "csv" ? "table" : "database";
    const ownership = " Ownership decides who can use the data: Organizational follows your organization\u2019s Access Levels; Private starts with only you, and you can share it later.";
    const body = existing
      ? `Choose a Data Source already in Luxia. Only sources that suit a ${label} Constellation are listed; nothing is copied and its access rules stay as they are.${type === "pdf" ? " All its documents are included unless you narrow the selection." : type === "csv" ? " Then choose the table to use." : " Then select the tables Luxia may query."}`
      : `${type === "database"
        ? "Your database connection is stored in a Data Source, so other Constellations can reuse it. Choose the database type, name it, then select the tables Luxia may query."
        : type === "pdf"
          ? "Your PDFs are stored in a Data Source, so other Constellations can reuse them. Name it, then upload the documents."
          : "Your CSV file is stored in a Data Source, so other Constellations can reuse it. Name it, then upload the file; the default delimiter and header row suit most files."}${ownership}${flow?.existingAvailable ? " Already in Luxia? Choose Use existing Data Source." : ""}`;
    const order: (keyof CreateFlowState["errors"])[] = ["existingSource", "databaseConnector", "dataSourceName", "files", "tables"];
    const visible = order.find((key) => shown(key));
    const todo: string[] = [];
    if (existing && errors.existingSource) todo.push("choose a Data Source");
    if (!existing && type === "database" && errors.databaseConnector) todo.push("choose the database type");
    if (!existing && errors.dataSourceName) todo.push("name the Data Source");
    if (!existing && (type === "pdf" || type === "csv") && errors.files) todo.push(type === "pdf" ? "upload your PDFs" : "upload a CSV file");
    if (type === "database" && errors.tables) todo.push("select at least one table");
    const hint = visible ? `${errors[visible]} Then select Continue.`
      : todo.length ? `${sentence(todo)}, then select Continue.`
      : "Select Continue to review.";
    return { title: `Add Data: your ${what}`, body, hint };
  }

  return {
    title: "Review and create",
    body: "Check the summary. Instructions and other settings are optional and can be changed later.",
    hint: !flow || flow.ready ? (flow?.creating ? "Creating your Constellation…" : "Select Create Constellation.") : `${flow.readinessMessage} Use Previous step to fix it.`,
  };
}
