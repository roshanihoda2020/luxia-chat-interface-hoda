import type { ToolInputSpec, ToolScope } from "@/app/features/tools/scope";
import type { ConceptOperationBehaviour, ConceptResult } from "./behaviour";
import { getConceptCatalog } from "./conceptActions";
import { getConceptBehaviour } from "./demoMode";
import { getConceptState, newConceptId, updateConcept, type ConceptRun, type ConceptRunStep } from "./conceptStore";

/**
 * Simulated Tool execution (concept only). A run is a list of steps:
 * - input steps ask only for what the message didn't already say (one question, a choice, a short
 *   form or a file); confirm steps come BEFORE the consequential step they protect;
 * - auto steps run on a timer. A failed step stops the run: Retry re-runs only that step (never
 *   completed ones), "Continue without it" skips it and every step that depends on it;
 * - an "unknown" outcome (the external system didn't confirm) offers Check status, never Retry,
 *   so a consequential action is never sent twice;
 * - steps in the same group run at the same time (parallel Constellations);
 * - Cancel stops the run.
 * Nothing leaves the browser; every result is mock data.
 */
const STEP_MS = 850;
const timers = new Map<string, number>();

const findOperation = (toolId: string, opId: string): ConceptOperationBehaviour | undefined =>
  getConceptBehaviour().operations.find((entry) => entry.toolId === toolId && entry.opId === opId);

/** Steps of one operation. `prefix` keeps step ids and values apart inside a bigger run. */
function operationSteps(input: {
  toolId: string;
  opId: string;
  text: string;
  prefix?: string;
  actor?: string;
  lane?: string;
  group?: string;
  dependsOn?: readonly string[];
  pass?: number;
  /** Orchestration: the shared failure point is placed by the caller. */
  withoutScriptedFailures?: boolean;
  labelOverride?: string;
}): ConceptRunStep[] {
  const prefix = input.prefix ?? "";
  const tool = getConceptCatalog().get(input.toolId);
  const operation = tool?.operations?.find((entry) => entry.id === input.opId);
  const behaviour = findOperation(input.toolId, input.opId);
  const name = tool?.name ?? "Tool";
  const steps: ConceptRunStep[] = [];
  const fields: readonly ToolInputSpec[] = operation?.inputs ?? [];
  if (fields.length) {
    const prefilled = Object.fromEntries(Object.entries(behaviour?.prefill?.(input.text) ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string") ?? {}) as Record<string, string>;
    const missing = fields.filter((field) => field.required && !prefilled[field.id]);
    const style = missing.length > 1 ? "form" : missing[0]?.kind === "select" ? "choice" : missing[0]?.kind === "file" ? "file" : "question";
    steps.push({
      id: `${prefix}input`,
      label: missing.length ? (style === "choice" ? missing[0].label : `Details for ${operation?.label ?? name}`) : "Details taken from your message",
      kind: "input",
      status: "pending",
      toolId: input.toolId,
      opId: input.opId,
      actor: input.actor,
      lane: input.lane,
      fields: missing.length ? (style === "form" ? fields : missing) : [],
      inputStyle: style,
      prefilled,
      pass: input.pass,
    });
  }
  if (operation?.consequential) {
    steps.push({
      id: `${prefix}confirm`,
      label: `${operation.label} in ${name}`,
      kind: "confirm",
      status: "pending",
      toolId: input.toolId,
      opId: input.opId,
      effect: operation.effect,
      actor: input.actor,
      lane: input.lane,
      pass: input.pass,
    });
  }
  const specs = behaviour?.steps ?? [{ id: "run", label: `Running ${name}` }];
  specs.forEach((spec, index) => {
    steps.push({
      ...spec,
      ...(input.withoutScriptedFailures ? { failOnAttempts: undefined, failMessage: undefined } : {}),
      id: `${prefix}${spec.id}`,
      label: input.labelOverride && index === 0 ? input.labelOverride : spec.label,
      kind: "auto",
      status: "pending",
      toolId: input.toolId,
      opId: input.opId,
      effect: operation?.effect,
      actor: input.actor ?? name,
      lane: input.lane,
      group: input.group,
      dependsOn: index === 0 ? input.dependsOn : undefined,
      pass: input.pass,
    });
  });
  return steps;
}

function save(run: ConceptRun) {
  updateConcept((s) => ({ ...s, runs: { ...s.runs, [run.id]: run } }));
}

function getRun(runId: string): ConceptRun | undefined {
  return getConceptState()?.runs[runId];
}

/** Values of one operation (prefilled from the message, then what the user entered). */
function valuesOf(run: ConceptRun, prefix: string): Record<string, string> {
  const input = run.steps.find((step) => step.id === `${prefix}input`);
  const values: Record<string, string> = { ...(input?.prefilled ?? {}) };
  for (const [key, value] of Object.entries(run.values)) {
    if (key.startsWith(`${prefix}input.`)) values[key.slice(`${prefix}input.`.length)] = value;
  }
  return values;
}

function describeValues(step: ConceptRunStep, values: Record<string, string>): string | undefined {
  const parts = Object.entries(values).filter(([, value]) => Boolean(value)).map(([, value]) => value);
  return parts.length ? parts.join(" · ") : step.detail;
}

function composeResult(run: ConceptRun): ConceptResult {
  const behaviour = getConceptBehaviour();
  const skipped = run.steps.filter((step) => step.status === "skipped" && step.kind === "auto");
  const gaps = skipped.length ? ` Not included: ${[...new Set(skipped.map((step) => step.lane ?? step.label))].join(", ")}.` : "";
  if (run.kind === "tool" && run.toolId && run.opId) {
    const result = findOperation(run.toolId, run.opId)?.result(valuesOf(run, "")) ?? { text: "Done (simulated)." };
    return { ...result, text: result.text + gaps };
  }
  if (run.kind === "recipe" && run.recipeId) {
    const recipe = behaviour.recipes.find((entry) => entry.id === run.recipeId);
    const values = Object.assign({}, ...run.steps.filter((step) => step.kind === "input").map((step) => valuesOf(run, step.id.replace(/input$/, ""))), run.values);
    const result = recipe?.result(values) ?? { text: "Done (simulated)." };
    return { ...result, text: result.text + gaps };
  }
  // Orchestration: one line per contribution that ran, then the first structured result.
  const lines: string[] = [];
  let structured: ConceptResult | undefined;
  const ranOps = new Map<string, { toolId: string; opId: string; prefix: string; actor?: string }>();
  for (const step of run.steps) {
    if (step.kind !== "auto" || step.status !== "done" || !step.toolId || !step.opId) continue;
    const prefix = step.id.slice(0, step.id.length - (findOperation(step.toolId, step.opId)?.steps.find((spec) => step.id.endsWith(spec.id))?.id.length ?? 0));
    ranOps.set(prefix, { toolId: step.toolId, opId: step.opId, prefix, actor: step.actor });
  }
  for (const entry of ranOps.values()) {
    const result = findOperation(entry.toolId, entry.opId)?.result(valuesOf(run, entry.prefix));
    if (!result) continue;
    lines.push(`${entry.actor ? `${entry.actor}: ` : ""}${result.text}`);
    if (!structured && (result.table || result.chart)) structured = result;
  }
  const lanes = [...new Set(run.steps.filter((step) => step.lane && step.status === "done").map((step) => step.lane!))];
  if (lanes.length) lines.unshift(`Answered from ${lanes.join(" and ")}.`);
  return { text: (lines.join(" ") || "Done (simulated).") + gaps, table: structured?.table, chart: structured?.chart, artifact: structured?.artifact };
}

/** Marks steps whose dependency was skipped or failed-and-skipped. */
function skipDependents(steps: ConceptRunStep[]): ConceptRunStep[] {
  let changed = true;
  let next = steps;
  while (changed) {
    changed = false;
    next = next.map((step) => {
      if (step.status !== "pending" || !step.dependsOn?.length) return step;
      const blocker = next.find((other) => step.dependsOn!.includes(other.id) && other.status === "skipped");
      if (!blocker) return step;
      changed = true;
      return { ...step, status: "skipped" as const, detail: `Skipped: it needs ${blocker.lane ?? blocker.label}` };
    });
  }
  return next;
}

/** Moves the run forward until it needs the user, a timer, or it ends. */
function advance(runId: string) {
  const run = getRun(runId);
  if (!run || ["cancelled", "failed", "unknown", "succeeded", "partial"].includes(run.status)) return;
  let steps = skipDependents(run.steps);
  const next = steps.find((step) => step.status === "pending" || step.status === "active");
  if (!next) {
    const partial = steps.some((step) => step.status === "skipped" && step.kind === "auto");
    const done = { ...run, steps, status: partial ? "partial" as const : "succeeded" as const };
    save({ ...done, result: composeResult(done) });
    return;
  }
  if (next.kind === "input") {
    // Everything already in the message: no question at all.
    if (!next.fields?.length) {
      steps = steps.map((step) => (step.id === next.id ? { ...step, status: "done" as const, detail: describeValues(step, step.prefilled ?? {}) ?? "From your message" } : step));
      save({ ...run, steps });
      advance(runId);
      return;
    }
    save({ ...run, steps: steps.map((step) => (step.id === next.id ? { ...step, status: "active" as const } : step)), status: "waiting-input" });
    return;
  }
  if (next.kind === "confirm") {
    save({ ...run, steps: steps.map((step) => (step.id === next.id ? { ...step, status: "active" as const } : step)), status: "waiting-confirmation" });
    return;
  }
  // Auto / evaluate: a whole group starts together (parallel Constellations).
  const batch = next.group
    ? steps.filter((step) => step.group === next.group && step.status === "pending" && step.kind !== "input" && step.kind !== "confirm"
      && !(step.dependsOn ?? []).some((id) => steps.find((other) => other.id === id)?.status !== "done"))
    : [next];
  const batchIds = new Set(batch.map((step) => step.id));
  save({ ...run, steps: steps.map((step) => (batchIds.has(step.id) ? { ...step, status: "active" as const } : step)), status: "running" });
  window.clearTimeout(timers.get(runId));
  timers.set(runId, window.setTimeout(() => {
    timers.delete(runId);
    const current = getRun(runId);
    if (!current || current.status !== "running") return;
    const attempts = { ...current.attempts };
    let failed = false;
    let unknown = false;
    const updatedSteps = current.steps.map((step) => {
      if (!batchIds.has(step.id)) return step;
      const attempt = (attempts[step.id] ?? 0) + 1;
      attempts[step.id] = attempt;
      if (step.unknownOnAttempts?.includes(attempt)) {
        unknown = true;
        return { ...step, status: "unknown" as const, detail: step.unknownMessage ?? "The outcome couldn't be confirmed." };
      }
      if (step.failOnAttempts?.includes(attempt)) {
        failed = true;
        return { ...step, status: "failed" as const, detail: step.failMessage ?? "This step failed." };
      }
      return { ...step, status: "done" as const };
    });
    save({ ...current, attempts, steps: updatedSteps, status: unknown ? "unknown" : failed ? "failed" : "running" });
    if (!failed && !unknown) advance(runId);
  }, next.group ? STEP_MS * 1.6 : STEP_MS));
}

function begin(run: Omit<ConceptRun, "id" | "status" | "values" | "attempts" | "createdAt">): string {
  const id = newConceptId("run");
  save({ ...run, id, status: "running", values: {}, attempts: {}, createdAt: Date.now() });
  advance(id);
  return id;
}

export function startOperationRun(input: { chatKey: string; toolId: string; opId: string; source: ToolScope; text: string }): string {
  const tool = getConceptCatalog().get(input.toolId);
  const operation = tool?.operations?.find((entry) => entry.id === input.opId);
  return begin({
    chatKey: input.chatKey,
    kind: "tool",
    title: operation ? `${tool!.name} · ${operation.label}` : tool?.name ?? "Tool",
    toolId: input.toolId,
    opId: input.opId,
    source: input.source,
    steps: operationSteps({ toolId: input.toolId, opId: input.opId, text: input.text }),
  });
}

/** Several Tools cooperating, each part using the previous result; optional bounded loop. */
export function startRecipeRun(input: { chatKey: string; recipeId: string; text: string }): string | null {
  const recipe = getConceptBehaviour().recipes.find((entry) => entry.id === input.recipeId);
  if (!recipe) return null;
  const steps: ConceptRunStep[] = [];
  let previousLast: string | undefined;
  const lastOf: Record<string, string> = {};
  recipe.parts.forEach((part) => {
    const partSteps = operationSteps({
      toolId: part.toolId,
      opId: part.opId,
      text: input.text,
      prefix: `${part.id}-`,
      pass: recipe.loop ? 1 : undefined,
      dependsOn: part.usesPrevious ? [lastOf[part.usesPrevious] ?? previousLast!].filter(Boolean) : undefined,
      labelOverride: part.label,
    });
    const last = [...partSteps].reverse().find((step) => step.kind === "auto");
    if (last) {
      lastOf[part.id] = last.id;
      previousLast = last.id;
      if (part.usesPrevious) last.detail = `Uses the result of “${recipe.parts.find((entry) => entry.id === part.usesPrevious)?.label}”`;
    }
    steps.push(...partSteps);
  });
  if (recipe.loop) {
    steps.push(
      { id: "eval-1", label: recipe.loop.evaluateLabel, kind: "evaluate", status: "pending", actor: "Agent", pass: 1, detail: recipe.loop.gap },
      { id: "refine-2", label: recipe.loop.refineLabel, kind: "auto", status: "pending", actor: "Agent", pass: 2 },
      { id: "eval-2", label: recipe.loop.evaluateLabel, kind: "evaluate", status: "pending", actor: "Agent", pass: 2, detail: recipe.loop.done },
    );
  }
  return begin({
    chatKey: input.chatKey,
    kind: "recipe",
    title: recipe.title,
    recipeId: recipe.id,
    steps,
    loop: recipe.loop ? { max: recipe.loop.max } : undefined,
  });
}

/**
 * Galaxy: Helios coordinates. Project Tools run directly (Helios); each Constellation answers from
 * its knowledge and runs its own Tools (delegated). Parallel: the Constellations run at the same
 * time and one failure doesn't stop the others. Sequential: each Constellation builds on the
 * previous one, so skipping one skips those that depend on it.
 */
export function startOrchestrationRun(input: {
  chatKey: string;
  text: string;
  mode: "parallel" | "sequential";
  direct: ReadonlyArray<{ toolId: string; opId: string }>;
  lanes: ReadonlyArray<{ constellationId: string; label: string; ops: ReadonlyArray<{ toolId: string; opId: string }> }>;
}): string {
  const steps: ConceptRunStep[] = [
    { id: "understand", label: "Understanding the request", kind: "auto", status: "pending", actor: "Helios" },
    {
      id: "select", label: "Choosing the Constellations", kind: "auto", status: "pending", actor: "Helios",
      detail: `${input.lanes.map((lane) => lane.label).join(", ") || "None needed"} · ${input.mode === "parallel" ? "in parallel" : "one after another"}`,
    },
  ];
  input.direct.forEach((entry, index) => {
    steps.push(...operationSteps({ ...entry, text: input.text, prefix: `d${index}-`, actor: "Helios", withoutScriptedFailures: true }));
  });
  let previousLaneLast: string | undefined;
  input.lanes.forEach((lane, laneIndex) => {
    const group = input.mode === "parallel" ? "lanes" : undefined;
    const knowledgeId = `l${laneIndex}-knowledge`;
    const laneSteps: ConceptRunStep[] = [{
      id: knowledgeId,
      label: "Answering from its knowledge",
      kind: "auto",
      status: "pending",
      actor: `Via ${lane.label}`,
      lane: lane.label,
      group,
      dependsOn: input.mode === "sequential" && previousLaneLast ? [previousLaneLast] : undefined,
      // Partial failure, shown once: the first Constellation doesn't answer on the first attempt.
      ...(laneIndex === 0 ? { failOnAttempts: [1], failMessage: `${lane.label} didn't respond in time.` } : {}),
    }];
    lane.ops.forEach((entry, opIndex) => {
      // Delegated Tool steps ask nothing in the Galaxy demo: inputs come from the request.
      const delegated = operationSteps({ ...entry, text: input.text, prefix: `l${laneIndex}-${opIndex}-`, actor: `Via ${lane.label}`, lane: lane.label, group, withoutScriptedFailures: true })
        .filter((step) => step.kind === "auto" || step.kind === "confirm")
        .map((step) => (step.kind === "auto" ? { ...step, dependsOn: [knowledgeId] } : step));
      laneSteps.push(...delegated);
    });
    previousLaneLast = [...laneSteps].reverse().find((step) => step.kind === "auto")?.id;
    steps.push(...laneSteps);
  });
  steps.push({ id: "combine", label: "Combining the results", kind: "auto", status: "pending", actor: "Helios" });
  return begin({ chatKey: input.chatKey, kind: "orchestration", title: "Galaxy task", steps, executionMode: input.mode });
}

export function submitRunInput(runId: string, values: Record<string, string>): string | null {
  const run = getRun(runId);
  const step = run?.steps.find((entry) => entry.status === "active" && entry.kind === "input");
  if (!run || !step) return null;
  const missing = (step.fields ?? []).find((field) => field.required && !values[field.id]?.trim());
  if (missing) return `${missing.label} is required.`;
  const merged = { ...run.values };
  for (const [key, value] of Object.entries(values)) merged[`${step.id}.${key}`] = value;
  const all = { ...(step.prefilled ?? {}), ...values };
  save({
    ...run,
    values: merged,
    status: "running",
    steps: run.steps.map((entry) => (entry.id === step.id ? { ...entry, status: "done", detail: describeValues(entry, all) } : entry)),
  });
  advance(runId);
  return null;
}

export function confirmRun(runId: string): void {
  const run = getRun(runId);
  const step = run?.steps.find((entry) => entry.status === "active" && entry.kind === "confirm");
  if (!run || !step) return;
  save({ ...run, status: "running", steps: run.steps.map((entry) => (entry.id === step.id ? { ...entry, status: "done", detail: "Confirmed by you" } : entry)) });
  advance(runId);
}

/** Retries only the failed step(s). Never offered for an unknown outcome. */
export function retryRun(runId: string): void {
  const run = getRun(runId);
  if (!run || run.status !== "failed") return;
  save({ ...run, status: "running", steps: run.steps.map((step) => (step.status === "failed" ? { ...step, status: "pending", detail: undefined } : step)) });
  advance(runId);
}

/** Skips the failed step (and what depends on it) and finishes with what succeeded. */
export function continueWithoutFailed(runId: string): void {
  const run = getRun(runId);
  if (!run || run.status !== "failed") return;
  save({ ...run, status: "running", steps: run.steps.map((step) => (step.status === "failed" ? { ...step, status: "skipped" } : step)) });
  advance(runId);
}

/**
 * Unknown outcome: checks what actually happened (a read) instead of repeating the action.
 * The simulation finds that the action did complete once.
 */
export function checkRunStatus(runId: string): void {
  const run = getRun(runId);
  if (!run || run.status !== "unknown") return;
  save({
    ...run,
    status: "running",
    steps: run.steps.map((step) => (step.status === "unknown" ? { ...step, status: "done", detail: step.checkFinding ?? "Checked: it completed." } : step)),
  });
  advance(runId);
}

export function cancelRun(runId: string): void {
  const run = getRun(runId);
  if (!run || ["succeeded", "partial", "cancelled"].includes(run.status)) return;
  window.clearTimeout(timers.get(runId));
  timers.delete(runId);
  save({ ...run, status: "cancelled", steps: run.steps.map((step) => (step.status === "active" ? { ...step, status: "skipped" } : step)) });
}

/** After a reload, timers are gone: continue runs that were mid-step. */
export function resumeConceptRuns(): void {
  const runs = getConceptState()?.runs ?? {};
  for (const run of Object.values(runs)) {
    if (run.status === "running" && !timers.has(run.id)) {
      save({ ...run, steps: run.steps.map((step) => (step.status === "active" && step.kind !== "input" && step.kind !== "confirm" ? { ...step, status: "pending" } : step)) });
      advance(run.id);
    }
  }
}
