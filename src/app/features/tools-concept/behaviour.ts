import type { ToolCapability } from "@/app/features/tools/scope";

/**
 * Simulation types of the Tools Concept Demo. The data (Tools, operations, mock results, agents,
 * templates, the demo Home) lives in fixtures.concept.ts, which is loaded only in the demo, so
 * customer builds contain none of it.
 */

export interface ConceptTable {
  columns: readonly string[];
  rows: ReadonlyArray<readonly string[]>;
}

export interface ConceptChart {
  title: string;
  kind: "bar" | "line";
  unit?: string;
  points: ReadonlyArray<{ label: string; value: number; missing?: boolean }>;
}

/** Output types shown in the demo. Chart, Table and Report exist as saved-output types today. */
export type ConceptOutputType = "Chart" | "Table" | "Report" | "Document" | "Presentation" | "Code";

/** An output (artifact) a run produced: a file-like result with its own identity. Mock content. */
export interface ConceptArtifact {
  title: string;
  type: ConceptOutputType;
  summary: string;
  /** File format label for documents, e.g. "PDF". */
  format?: string;
  sections?: ReadonlyArray<{ heading: string; text: string }>;
  slides?: ReadonlyArray<{ title: string; points: readonly string[] }>;
  code?: { language: string; source: string };
}

/** What a finished simulated step or run gives back. Always mock data. */
export interface ConceptResult {
  text: string;
  table?: ConceptTable;
  chart?: ConceptChart;
  artifact?: ConceptArtifact;
}

export interface ConceptStepSpec {
  id: string;
  label: string;
  /** Simulation: this step fails on these attempt numbers. */
  failOnAttempts?: readonly number[];
  failMessage?: string;
  /** Simulation: the external outcome of this step can't be confirmed on these attempts. */
  unknownOnAttempts?: readonly number[];
  unknownMessage?: string;
  /** What "Check status" finds for an unknown outcome. */
  checkFinding?: string;
}

/** How one operation of a concept Tool behaves. */
export interface ConceptOperationBehaviour {
  toolId: string;
  opId: string;
  /** Words that make the simulated AI choose this operation. */
  triggers: readonly string[];
  /** Values the AI takes from the user's message (asks only for what is still missing). */
  prefill?: (text: string) => Partial<Record<string, string>>;
  steps: readonly ConceptStepSpec[];
  result: (values: Record<string, string>) => ConceptResult;
}

/** Several Tools cooperating on one task (composition), optionally with a bounded loop. */
export interface ConceptRecipe {
  id: string;
  title: string;
  triggers: readonly string[];
  /** Each part runs one operation; `usesPrevious` names the part whose result it needs. */
  parts: ReadonlyArray<{ id: string; toolId: string; opId: string; label: string; usesPrevious?: string }>;
  /** Bounded agent loop (future concept): evaluate the result, refine, at most `max` passes. */
  loop?: { max: number; evaluateLabel: string; gap: string; refineLabel: string; done: string };
  prefill?: (text: string) => Partial<Record<string, string>>;
  result: (values: Record<string, string>) => ConceptResult;
}

export type AgentCharacter = "orbit" | "prism" | "bloom" | "beacon" | "comet" | "spark";
export type AgentAccent = "violet" | "sky" | "lavender" | "midnight" | "ocean" | "sunlit";

export const AGENT_CHARACTERS: readonly AgentCharacter[] = ["orbit", "prism", "bloom", "beacon", "comet", "spark"];
export const AGENT_ACCENTS: readonly AgentAccent[] = ["violet", "sky", "lavender", "midnight", "ocean", "sunlit"];

export interface ConceptAgentSeed {
  id: string;
  ownerUserId: string;
  name: string;
  description: string;
  character: AgentCharacter;
  accent: AgentAccent;
  instructions: string;
  tools: ReadonlyArray<{ toolId: string; guidance: string }>;
  contextRef?: { projectId: string; kind: "galaxy" | "constellation"; id: string; label: string };
  createdFrom: "ask-luxia" | "project" | "constellation" | "galaxy" | "template";
  /** A short example exchange, shown when the agent's chat starts (concept). */
  starters: readonly string[];
}

/** Shared profile of a Constellation used as an agent (managed in Constellation Settings). */
export interface ConceptConstellationAgentSeed {
  constellationId: string;
  projectId: string;
  name: string;
  description: string;
  character: AgentCharacter;
  accent: AgentAccent;
  starters: readonly string[];
}

export interface ConceptTemplate {
  id: string;
  name: string;
  purpose: string;
  character: AgentCharacter;
  accent: AgentAccent;
  instructions: string;
  tools: ReadonlyArray<{ toolId: string; guidance: string }>;
  requiredContext: string;
  configuration: string;
}

export interface ConceptSeedState {
  acquisition: Record<string, "acquired" | "requested">;
  readiness: Record<string, "ready" | "needs-configuration" | "setup-requested">;
  activation: {
    organization: string[];
    project: Record<string, string[]>;
    constellation: Record<string, string[]>;
  };
  constellationGuidance: Record<string, Record<string, string>>;
  galaxyExecution: Record<string, "parallel" | "sequential">;
}

/** Tiles of the demo Home seeded into the concept Home layout (individual + collection). */
export interface ConceptHomeSeedTile {
  type: "agent" | "agents-collection";
  /** Agent reference ("personal:<id>" or "constellation:<id>"). */
  entityId?: string;
  projectId?: string;
  size: "small" | "medium" | "large" | "wide";
  surface: "featured" | "soft" | "default";
  x: number;
  y: number;
}

export interface ConceptBehaviour {
  /** Concept facets of the published Tools (Writing Assistant, VerifAI) for the concept catalog. */
  publishedFacets: Record<string, Partial<ToolCapability>>;
  operations: readonly ConceptOperationBehaviour[];
  recipes: readonly ConceptRecipe[];
  agents: readonly ConceptAgentSeed[];
  constellationAgents: readonly ConceptConstellationAgentSeed[];
  templates: readonly ConceptTemplate[];
  seed: ConceptSeedState;
  homeSeed: Record<string, readonly ConceptHomeSeedTile[]>;
  /** Questions suggested in a chat, per Tool. */
  prompts: Record<string, string>;
}

export const EMPTY_CONCEPT_BEHAVIOUR: ConceptBehaviour = {
  publishedFacets: {},
  operations: [],
  recipes: [],
  agents: [],
  constellationAgents: [],
  templates: [],
  seed: { acquisition: {}, readiness: {}, activation: { organization: [], project: {}, constellation: {} }, constellationGuidance: {}, galaxyExecution: {} },
  homeSeed: {},
  prompts: {},
};
