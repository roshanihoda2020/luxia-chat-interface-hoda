import { CANONICAL_CONSTELLATIONS as constellationCatalog } from "@/app/features/constellation/catalog";
import { getProjectMemberships } from "@/app/features/permissions/data";
import type { ProjectRole } from "@/app/features/permissions/types";
import { PUBLISHED_TOOL_CAPABILITIES, resolveEffectiveTools, type EffectiveTool, type ToolCapability, type ToolScope } from "@/app/features/tools/scope";
import type { ConceptTemplate } from "./behaviour";
import { getConceptBehaviour, getConceptTools } from "./demoMode";
import {
  getConceptState,
  newConceptId,
  toggleId,
  updateConcept,
  type AgentRef,
  type AgentToolRef,
  type ConceptContextRef,
  type ConceptOutput,
  type ConstellationAgentProfile,
  type PersonalAgent,
  type ToolsConceptState,
} from "./conceptStore";

// ── Catalog ──────────────────────────────────────────────────────────────────────────────────

let catalogCache: { tools: readonly ToolCapability[]; map: ReadonlyMap<string, ToolCapability> } | null = null;

/**
 * Every Tool of the concept: the published Tools (with their concept facets) and the concept
 * library. Published Tools keep their verified facts; facets only add presentation.
 */
export function getConceptCatalog(): ReadonlyMap<string, ToolCapability> {
  const concept = getConceptTools();
  if (catalogCache && catalogCache.tools === concept) return catalogCache.map;
  const facets = getConceptBehaviour().publishedFacets;
  const published = PUBLISHED_TOOL_CAPABILITIES.map((tool) => ({ ...tool, ...facets[tool.id] }));
  const map = new Map<string, ToolCapability>([...published, ...concept].map((tool) => [tool.id, tool]));
  catalogCache = { tools: concept, map };
  return map;
}

export function conceptCatalogList(): ToolCapability[] {
  return [...getConceptCatalog().values()];
}

/**
 * Tools a person may add to one chat: chat scope supported, never a background integration, ready
 * for the Organization, and not already in effect. Same rule for the Tools control and "@".
 */
export function chatAddableTools(state: ToolsConceptState, presentIds: ReadonlySet<string>): ToolCapability[] {
  return conceptCatalogList().filter((tool) => tool.supportedScopes.includes("chat") && tool.kind !== "background" && isConceptToolUsable(state, tool.id) && !presentIds.has(tool.id));
}

export function isConceptToolUsable(state: ToolsConceptState, toolId: string): boolean {
  if (state.acquisition[toolId] !== "acquired") return false;
  if ((state.readiness[toolId] ?? "ready") !== "ready") return false;
  return !state.backgroundPaused[toolId];
}

export type ConceptAvailability = "available" | "not-added" | "requested" | "needs-setup" | "setup-requested" | "restricted";

export function conceptAvailability(state: ToolsConceptState, tool: ToolCapability): ConceptAvailability {
  const acquisition = state.acquisition[tool.id];
  if (!acquisition) return tool.catalog === "restricted" ? "restricted" : "not-added";
  if (acquisition === "requested") return "requested";
  const readiness = state.readiness[tool.id] ?? "ready";
  if (readiness === "needs-configuration") return "needs-setup";
  if (readiness === "setup-requested") return "setup-requested";
  return "available";
}

export const AVAILABILITY_LABEL: Record<ConceptAvailability, string> = {
  available: "Available to Organization",
  "not-added": "Not added",
  requested: "Requested",
  "needs-setup": "Needs setup",
  "setup-requested": "Setup requested",
  restricted: "Customer-specific",
};

// ── Roles ────────────────────────────────────────────────────────────────────────────────────

export function conceptProjectRole(userId: string, projectId: string): ProjectRole | null {
  const membership = getProjectMemberships(projectId).find((entry) => entry.userId === userId && entry.status === "active");
  return membership?.projectRole ?? null;
}

export function constellationInfo(constellationId: string): { id: string; name: string; projectId: string; status: string } | null {
  const record = constellationCatalog.find((entry) => entry.id === constellationId);
  return record ? { id: record.id, name: record.name, projectId: record.projectId, status: record.status } : null;
}

export function constellationsOfProject(projectId: string): Array<{ id: string; name: string }> {
  return constellationCatalog.filter((entry) => entry.projectId === projectId && entry.status !== "archived").map((entry) => ({ id: entry.id, name: entry.name }));
}

// ── Organization (Admin) ─────────────────────────────────────────────────────────────────────

export function acquireConceptTool(toolId: string): void {
  const tool = getConceptCatalog().get(toolId);
  updateConcept((s) => ({
    ...s,
    acquisition: { ...s.acquisition, [toolId]: "acquired" },
    readiness: { ...s.readiness, [toolId]: tool?.connection === "needs-connection" ? "needs-configuration" : "ready" },
  }));
}

export function requestConceptTool(toolId: string): void {
  updateConcept((s) => (s.acquisition[toolId] ? s : { ...s, acquisition: { ...s.acquisition, [toolId]: "requested" } }));
}

/** What removing a Tool from the Organization would affect (shown before confirming). */
export interface RemovalImpact {
  organizationWide: boolean;
  projects: string[];
  constellations: string[];
  chats: number;
  agents: number;
}

export function removalImpact(state: ToolsConceptState, toolId: string): RemovalImpact {
  return {
    organizationWide: state.activation.organization.includes(toolId),
    projects: Object.entries(state.activation.project).filter(([, ids]) => ids.includes(toolId)).map(([id]) => id),
    constellations: Object.entries(state.activation.constellation).filter(([, ids]) => ids.includes(toolId)).map(([id]) => id),
    chats: Object.values(state.activation.chat).filter((ids) => ids.includes(toolId)).length,
    // Counted across owners on purpose: the Admin sees how many agents rely on it, never whose.
    agents: state.agents.filter((agent) => agent.tools.some((ref) => ref.toolId === toolId)).length,
  };
}

/** Removes the Tool from the Organization: every activation goes too. Agents keep the reference and explain it later. */
export function releaseConceptTool(toolId: string): void {
  updateConcept((s) => {
    const acquisition = { ...s.acquisition };
    delete acquisition[toolId];
    const strip = (record: Readonly<Record<string, readonly string[]>>) =>
      Object.fromEntries(Object.entries(record).map(([key, ids]) => [key, ids.filter((id) => id !== toolId)]));
    return {
      ...s,
      acquisition,
      activation: {
        organization: s.activation.organization.filter((id) => id !== toolId),
        project: strip(s.activation.project),
        constellation: strip(s.activation.constellation),
        chat: strip(s.activation.chat),
      },
    };
  });
}

/** Proposed: the Admin asks Luxia to set up the connection. Nothing is connected by this. */
export function requestConceptSetup(toolId: string): void {
  updateConcept((s) => ({ ...s, readiness: { ...s.readiness, [toolId]: "setup-requested" } }));
}

/** Demo control only: simulates Luxia finishing the setup. No real connection exists. */
export function simulateSetupCompleted(toolId: string): void {
  updateConcept((s) => ({ ...s, readiness: { ...s.readiness, [toolId]: "ready" } }));
}

export function setBackgroundPaused(toolId: string, paused: boolean): void {
  updateConcept((s) => ({ ...s, backgroundPaused: { ...s.backgroundPaused, [toolId]: paused } }));
}

/**
 * Scope eligibility, enforced by every activation action: a Tool can be turned on only at a scope it
 * supports, and background integrations are never executable at Project, Constellation or Chat level.
 * Turning a Tool off is always allowed (clears stale activations).
 */
export function canActivateAt(toolId: string, scope: ToolScope): boolean {
  const tool = getConceptCatalog().get(toolId);
  if (!tool || !tool.supportedScopes.includes(scope)) return false;
  return scope === "organization" || tool.kind !== "background";
}

export function setOrganizationToolActive(toolId: string, on: boolean): void {
  if (on && !canActivateAt(toolId, "organization")) return;
  updateConcept((s) => ({ ...s, activation: { ...s.activation, organization: toggleId(s.activation.organization, toolId, on) } }));
}

export function setProjectToolActive(projectId: string, toolId: string, on: boolean): void {
  if (on && !canActivateAt(toolId, "project")) return;
  updateConcept((s) => ({
    ...s,
    activation: { ...s.activation, project: { ...s.activation.project, [projectId]: toggleId(s.activation.project[projectId], toolId, on) } },
  }));
}

export function setConstellationToolActive(constellationId: string, toolId: string, on: boolean): void {
  if (on && !canActivateAt(toolId, "constellation")) return;
  updateConcept((s) => ({
    ...s,
    activation: {
      ...s.activation,
      constellation: { ...s.activation.constellation, [constellationId]: toggleId(s.activation.constellation[constellationId], toolId, on) },
    },
  }));
}

export function setConstellationGuidance(constellationId: string, toolId: string, text: string): void {
  updateConcept((s) => ({
    ...s,
    constellationGuidance: { ...s.constellationGuidance, [constellationId]: { ...s.constellationGuidance[constellationId], [toolId]: text } },
  }));
}

/** Constellation execution for one Galaxy chat (conversation-level, as in the original product). */
export function setGalaxyExecution(chatKey: string, mode: "parallel" | "sequential"): void {
  updateConcept((s) => ({ ...s, galaxyExecution: { ...s.galaxyExecution, [chatKey]: mode } }));
}

/** Chat-level only: never touches Project or Constellation activation. */
export function setChatToolActive(chatKey: string, toolId: string, on: boolean): void {
  if (on && !canActivateAt(toolId, "chat")) return;
  updateConcept((s) => ({
    ...s,
    activation: { ...s.activation, chat: { ...s.activation.chat, [chatKey]: toggleId(s.activation.chat[chatKey], toolId, on) } },
  }));
}

export function setChatToolGuidance(chatKey: string, toolId: string, text: string): void {
  updateConcept((s) => ({ ...s, chatToolGuidance: { ...s.chatToolGuidance, [chatKey]: { ...(s.chatToolGuidance[chatKey] ?? {}), [toolId]: text } } }));
}

/** Records which saved configuration (or Constellation) a fresh chat was started from. */
export function linkChatToAgent(chatKey: string, ref: AgentRef, ownerUserId: string): void {
  updateConcept((s) => ({ ...s, conversationAgents: { ...s.conversationAgents, [chatKey]: { ref, ownerUserId } } }));
}

/**
 * A conversation that gets its id only when the first message is sent: moves what was set before
 * (Tools, guidance, instructions, origin) from its provisional key to its real key.
 */
export function moveChatConfig(fromKey: string, toKey: string): void {
  if (fromKey === toKey) return;
  updateConcept((s) => {
    const take = <T,>(record: Record<string, T>): Record<string, T> => {
      if (!(fromKey in record)) return record;
      const { [fromKey]: moved, ...rest } = record;
      return { ...rest, [toKey]: moved };
    };
    return {
      ...s,
      activation: { ...s.activation, chat: take({ ...s.activation.chat }) },
      chatToolGuidance: take(s.chatToolGuidance),
      chatInstructions: take(s.chatInstructions),
      conversationAgents: take(s.conversationAgents),
    };
  });
}

export function setChatInstructions(chatKey: string, text: string): void {
  updateConcept((s) => ({ ...s, chatInstructions: { ...s.chatInstructions, [chatKey]: text } }));
}

/** Tools a scope target can turn on: available to the Organization and supporting that scope. */
export function eligibleConceptTools(state: ToolsConceptState, scope: ToolScope): ToolCapability[] {
  return conceptCatalogList().filter((tool) => tool.supportedScopes.includes(scope) && tool.kind !== "background" && state.acquisition[tool.id] === "acquired");
}

/** Tools of the scope that exist but can't be turned on yet (not added, needs setup…). */
export function blockedConceptTools(state: ToolsConceptState, scope: ToolScope): Array<{ tool: ToolCapability; reason: string }> {
  return conceptCatalogList()
    .filter((tool) => tool.supportedScopes.includes(scope) && tool.kind !== "background")
    .map((tool) => ({ tool, availability: conceptAvailability(state, tool) }))
    .filter((entry) => entry.availability !== "available" && entry.availability !== "restricted")
    .map(({ tool, availability }) => ({
      tool,
      reason: availability === "not-added" || availability === "requested"
        ? "Not added to the Organization yet."
        : availability === "setup-requested" ? "Setup requested from Luxia." : "Needs a connection set up by Luxia.",
    }));
}

/** Tools in effect for a conversation, with their source (usable ones only). */
export function effectiveConceptTools(state: ToolsConceptState, context: { projectId?: string | null; constellationId?: string | null; chatKey?: string | null }): EffectiveTool[] {
  return resolveEffectiveTools(context, state.activation, getConceptCatalog(), (id) => isConceptToolUsable(state, id))
    .filter((entry) => entry.tool.kind !== "background");
}

// ── Agents ───────────────────────────────────────────────────────────────────────────────────

export function agentsOf(state: ToolsConceptState | null, userId: string): PersonalAgent[] {
  return state ? state.agents.filter((entry) => entry.ownerUserId === userId) : [];
}

export function saveAgent(input: Omit<PersonalAgent, "id" | "createdAt" | "updatedAt">): string {
  const id = newConceptId("agent");
  const now = Date.now();
  updateConcept((s) => ({ ...s, agents: [...s.agents, { ...input, id, name: input.name.trim(), createdAt: now, updatedAt: now }] }));
  return id;
}

export function updateAgent(id: string, ownerUserId: string, patch: Partial<Omit<PersonalAgent, "id" | "ownerUserId" | "createdAt">>): void {
  updateConcept((s) => ({
    ...s,
    agents: s.agents.map((entry) => (entry.id === id && entry.ownerUserId === ownerUserId
      ? { ...entry, ...patch, name: (patch.name ?? entry.name).trim(), updatedAt: Date.now() }
      : entry)),
  }));
}

/** Deletes a personal agent (its Home tiles are removed by the caller). */
export function deleteAgent(id: string, ownerUserId: string): void {
  updateConcept((s) => ({ ...s, agents: s.agents.filter((entry) => !(entry.id === id && entry.ownerUserId === ownerUserId)) }));
}

export function updateConstellationAgentProfile(constellationId: string, profile: ConstellationAgentProfile | null): void {
  updateConcept((s) => {
    const next = { ...s.constellationAgents };
    if (profile) next[constellationId] = profile;
    else delete next[constellationId];
    return { ...s, constellationAgents: next };
  });
}

export function templateTools(state: ToolsConceptState, template: ConceptTemplate): Array<AgentToolRef & { available: boolean; reason?: string }> {
  const catalog = getConceptCatalog();
  return template.tools.map((ref) => {
    const tool = catalog.get(ref.toolId);
    if (!tool) return { ...ref, available: false, reason: "Not in this Organization." };
    const availability = conceptAvailability(state, tool);
    if (availability === "available") return { ...ref, available: true };
    return { ...ref, available: false, reason: availability === "needs-setup" || availability === "setup-requested" ? `${tool.name} needs a connection set up by Luxia.` : `${tool.name} isn't added to your Organization yet.` };
  });
}

/** One agent as Home, the collection and chats show it, resolved live. */
export interface ResolvedAgent {
  key: string;
  ref: AgentRef;
  kind: "personal" | "constellation";
  name: string;
  description: string;
  character: PersonalAgent["character"];
  accent: PersonalAgent["accent"];
  /** "Personal" or "<Project> · <Constellation>". */
  sourceLabel: string;
  projectId?: string;
  tools: Array<{ toolId: string; name: string; source?: ToolScope; available: boolean; reason?: string; guidance?: string }>;
  starters: string[];
  instructions?: string;
  contextRef?: ConceptContextRef;
  status: "ready" | "attention" | "no-access" | "archived" | "deleted";
  /** Why it isn't ready, in plain words. */
  reason?: string;
  canManage: boolean;
}

/**
 * Starts a fresh chat from a saved configuration or a Constellation: records where it came from and,
 * for a saved configuration, applies its usable Tools (with their guidance) and instructions to this
 * chat only. A Constellation brings its own current Tools; nothing is copied. Never copies messages.
 */
export function applyAgentToChat(chatKey: string, agent: ResolvedAgent, ownerUserId: string): void {
  linkChatToAgent(chatKey, agent.ref, ownerUserId);
  if (agent.kind !== "personal") return;
  agent.tools.filter((tool) => tool.available).forEach((tool) => {
    setChatToolActive(chatKey, tool.toolId, true);
    if (tool.guidance?.trim()) setChatToolGuidance(chatKey, tool.toolId, tool.guidance.trim());
  });
  if (agent.instructions) setChatInstructions(chatKey, agent.instructions);
}

export function resolveAgent(
  state: ToolsConceptState,
  ref: AgentRef,
  userId: string,
  projectName: (projectId: string) => string,
): ResolvedAgent {
  const catalog = getConceptCatalog();
  if (ref.kind === "personal") {
    const agent = state.agents.find((entry) => entry.id === ref.agentId && entry.ownerUserId === userId);
    if (!agent) {
      return {
        key: `personal:${ref.agentId}`, ref, kind: "personal", name: "Agent removed", description: "", character: "orbit", accent: "lavender",
        sourceLabel: "Personal", tools: [], starters: [], status: "deleted", reason: "This saved configuration was deleted.", canManage: false,
      };
    }
    const tools = agent.tools.map((toolRef) => {
      const tool = catalog.get(toolRef.toolId);
      const usable = tool ? isConceptToolUsable(state, toolRef.toolId) : false;
      return {
        toolId: toolRef.toolId,
        name: tool?.name ?? "Removed Tool",
        source: "chat" as ToolScope,
        guidance: toolRef.guidance,
        available: usable,
        reason: usable ? undefined : !tool ? "This Tool no longer exists." : conceptAvailability(state, tool) === "not-added" ? `${tool.name} was removed from your Organization.` : `${tool.name} needs setup by Luxia.`,
      };
    });
    const contextOk = !agent.contextRef || Boolean(conceptProjectRole(userId, agent.contextRef.projectId));
    const unavailable = tools.filter((tool) => !tool.available);
    return {
      key: `personal:${agent.id}`, ref, kind: "personal", name: agent.name, description: agent.description, character: agent.character, accent: agent.accent,
      sourceLabel: agent.contextRef ? `Personal · ${projectName(agent.contextRef.projectId)}` : "Personal",
      projectId: agent.contextRef?.projectId,
      tools, starters: agent.starters, instructions: agent.instructions, contextRef: agent.contextRef,
      status: !contextOk ? "no-access" : unavailable.length ? "attention" : "ready",
      reason: !contextOk ? `You can no longer use ${agent.contextRef!.label}.` : unavailable.length ? unavailable.map((tool) => tool.reason).join(" ") : undefined,
      canManage: true,
    };
  }
  const info = constellationInfo(ref.constellationId);
  const profile = state.constellationAgents[ref.constellationId];
  const role = conceptProjectRole(userId, ref.projectId);
  const base = {
    key: `constellation:${ref.constellationId}`, ref, kind: "constellation" as const,
    name: profile?.name ?? info?.name ?? "Constellation",
    description: profile?.description ?? "Shared Constellation of the Project.",
    character: profile?.character ?? "beacon", accent: profile?.accent ?? "midnight",
    sourceLabel: `${projectName(ref.projectId)} · ${info?.name ?? "Constellation"}`,
    projectId: ref.projectId,
    starters: profile?.starters ?? [],
    canManage: role === "Project Owner" || role === "Project Manager",
  };
  if (!info) return { ...base, tools: [], status: "deleted", reason: "This Constellation no longer exists." };
  if (info.status === "archived") return { ...base, tools: [], status: "archived", reason: "This Constellation is archived." };
  if (!role) return { ...base, tools: [], status: "no-access", reason: "You are no longer a member of this Project." };
  const tools = effectiveConceptTools(state, { projectId: ref.projectId, constellationId: ref.constellationId })
    .map((entry) => ({ toolId: entry.tool.id, name: entry.tool.name, source: entry.source, available: true, guidance: state.constellationGuidance[ref.constellationId]?.[entry.tool.id] }));
  return { ...base, tools, status: "ready" };
}

/** Agents the user can see: their personal agents and the Constellation agents of their Projects. */
export function accessibleAgentRefs(state: ToolsConceptState, userId: string): AgentRef[] {
  const personal: AgentRef[] = agentsOf(state, userId).map((agent) => ({ kind: "personal", agentId: agent.id }));
  const shared: AgentRef[] = Object.values(state.constellationAgents)
    .filter((profile) => conceptProjectRole(userId, profile.projectId) && constellationInfo(profile.constellationId)?.status !== "archived")
    .map((profile) => ({ kind: "constellation", projectId: profile.projectId, constellationId: profile.constellationId }));
  return [...personal, ...shared];
}

// ── Outputs (private) ────────────────────────────────────────────────────────────────────────

export function saveConceptOutput(input: Omit<ConceptOutput, "id" | "savedAt">): string {
  const id = newConceptId("output");
  updateConcept((s) => ({ ...s, outputs: [...s.outputs, { ...input, id, savedAt: Date.now() }] }));
  return id;
}

/** "Not now": the offer closes; the output stays in the conversation (nothing is deleted). */
export function dismissOutputOffer(runId: string) {
  updateConcept((s) => ({ ...s, outputOffersDismissed: { ...(s.outputOffersDismissed ?? {}), [runId]: true } }));
}

/** Adds a saved demo output to a Dashboard (by name). Real Dashboards are never changed. */
export function addConceptOutputToDashboard(outputId: string, dashboardName: string) {
  updateConcept((s) => ({ ...s, outputs: s.outputs.map((output) => (output.id === outputId ? { ...output, dashboardName } : output)) }));
}

export function currentConcept(): ToolsConceptState | null {
  return getConceptState();
}
