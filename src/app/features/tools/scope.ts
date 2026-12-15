/**
 * Tool capability model: what a Tool is, where it can operate and how its activation resolves
 * for a conversation. Frontend contract only; the production registry and activation API are
 * not defined yet.
 *
 * Four operational scopes (Galaxy is not one): Organization, Project, Constellation, Chat.
 * Scope is independent of access: who may see, acquire, activate or run a Tool is computed
 * separately (see the permission helpers below) and re-checked when a Tool runs.
 */
import { canConfigureConstellation, canEditGalaxySettings, isOrganizationAdmin } from "@/app/features/permissions/accessGuards";
import type { ProjectRole } from "@/app/features/permissions/types";
import { LUXIA_TOOLS } from "./data";
import type { LuxiaToolInteraction } from "./types";

export type ToolScope = "organization" | "project" | "constellation" | "chat";

export const TOOL_SCOPE_ORDER: readonly ToolScope[] = ["organization", "project", "constellation", "chat"];

export const TOOL_SCOPE_LABEL: Record<ToolScope, string> = {
  organization: "Organization",
  project: "Project",
  constellation: "Constellation",
  chat: "This chat",
};

/** One input a Tool may need before it runs (drives the in-chat form). */
export interface ToolInputSpec {
  id: string;
  label: string;
  kind: "text" | "textarea" | "select" | "date" | "file";
  required?: boolean;
  options?: readonly string[];
  placeholder?: string;
  help?: string;
  /** File inputs: accepted extensions (".pdf,.docx"). */
  accept?: string;
}

export interface ToolCapability {
  id: string;
  name: string;
  summary: string;
  /** Short capability phrases ("Creates a record", "Reads a document"). */
  capabilities: readonly string[];
  origin: "luxia" | "customer";
  /** Scopes this Tool can operate in. Empty = not confirmed for this Tool. */
  supportedScopes: readonly ToolScope[];
  interactionModes: readonly LuxiaToolInteraction[];
  /** Plain-language facts about where it can be used today. */
  whereItWorks: readonly string[];
  /** Extra availability condition shown to users ("Needs a Project with a Constellation"). */
  availabilityNote?: string;
  requiresConfiguration: boolean;
  standalonePath?: string;
  /** When the AI should use it (shown to users as "Used when…"). */
  usageGuidance?: string;
  inputs?: readonly ToolInputSpec[];
  /** Changes something outside Luxia: needs the user's confirmation before that step runs. */
  consequential?: boolean;
  /** True for concept fixtures; never set for published Tools. */
  concept: boolean;
  // ── Customer-facing facets (Tools Concept Demo). Independent of each other; HTTP transport is
  //    never stored here and never used to infer an operation's effect.
  /** How the Tool reaches the user. */
  kind?: ToolKind;
  /** Where the Tool comes from. */
  originKind?: ToolOrigin;
  /** User-facing operations ("commands" in the internal Admin Panel), with their effect. */
  operations?: readonly ToolOperation[];
  /** Whether a connection must be set up (by Luxia) before it can run. */
  connection?: "none" | "luxia-managed" | "needs-connection";
  /** "proposed": the scopes are a concept assumption, not a verified production contract. */
  scopeStatus?: "verified" | "proposed";
  /** "restricted": a customer-specific capability, never listed in the Catalog. */
  catalog?: "listed" | "restricted";
  /** Where the example comes from (shown in the details). */
  evidence?: string;
  /** When it is useful, in plain words. */
  whenUseful?: string;
  limitations?: readonly string[];
  /** Visual key for the Tool glyph. */
  glyph?: string;
}

export type ToolKind = "workspace" | "interactive" | "automatic" | "background";
export type ToolOrigin = "luxia" | "integration" | "custom-api" | "customer-specific";
/** What an operation does, in user terms (never derived from GET/POST). */
export type ToolEffect = "reads" | "creates" | "changes" | "deletes" | "sends";

export interface ToolOperation {
  id: string;
  label: string;
  purpose: string;
  effect: ToolEffect;
  /** Changes something outside Luxia: Luxia asks before it runs. */
  consequential?: boolean;
  /** Example operation for the concept, not a verified command of the real Tool. */
  illustrative?: boolean;
  /** Parent operation, for subcommands. */
  parent?: string;
  result?: "text" | "table" | "chart" | "file" | "status";
  inputs?: readonly ToolInputSpec[];
}

export const TOOL_KIND_LABEL: Record<ToolKind, string> = {
  workspace: "Workspace",
  interactive: "In chat",
  automatic: "Automatic",
  background: "Background",
};

export const TOOL_ORIGIN_LABEL: Record<ToolOrigin, string> = {
  luxia: "Luxia",
  integration: "Integration",
  "custom-api": "Custom API",
  "customer-specific": "Customer-specific",
};

export const TOOL_EFFECT_LABEL: Record<ToolEffect, string> = {
  reads: "Reads",
  creates: "Creates",
  changes: "Changes",
  deletes: "Deletes",
  sends: "Sends",
};

/**
 * The published Tools, with only verified facts. Writing Assistant is an Organization-wide
 * capability; VerifAI's operational scope is not confirmed, so none is claimed.
 */
const REAL_TOOL_FACTS: Record<string, Pick<ToolCapability, "supportedScopes" | "whereItWorks" | "availabilityNote" | "capabilities">> = {
  "writing-assistant": {
    supportedScopes: ["organization"],
    capabilities: ["Rewrite", "Summarize", "Translate", "Save to a Dashboard"],
    whereItWorks: [
      "Its own workspace (Tools → Writing Assistant)",
      "Answers in Chat and Ask Luxia can be opened in it",
    ],
  },
  verifai: {
    supportedScopes: [],
    capabilities: ["Checklist review", "Findings with evidence", "Export"],
    whereItWorks: [
      "Its own workspace (Tools → VerifAI)",
      "Inside Project Chats with @verifai",
      "From the + menu in Ask Luxia",
    ],
    availabilityNote: "Needs a Project role and a Constellation you can use.",
  },
};

export const PUBLISHED_TOOL_CAPABILITIES: readonly ToolCapability[] = LUXIA_TOOLS.map((tool) => ({
  id: tool.id,
  name: tool.name,
  summary: tool.description,
  origin: "luxia",
  interactionModes: tool.interactions,
  requiresConfiguration: false,
  standalonePath: tool.href,
  concept: false,
  ...REAL_TOOL_FACTS[tool.id],
}));

/** Activation per scope target. Organization and Project activation are shared by everyone in them. */
export interface ToolActivationState {
  organization: readonly string[];
  project: Readonly<Record<string, readonly string[]>>;
  constellation: Readonly<Record<string, readonly string[]>>;
  chat: Readonly<Record<string, readonly string[]>>;
}

export const EMPTY_ACTIVATION: ToolActivationState = { organization: [], project: {}, constellation: {}, chat: {} };

export interface ToolContext {
  projectId?: string | null;
  constellationId?: string | null;
  /** Key of the conversation (Chat-level Tools). */
  chatKey?: string | null;
}

export interface EffectiveTool {
  tool: ToolCapability;
  /** The scope the Tool comes from in this conversation (shown as its source). */
  source: ToolScope;
}

/**
 * Tools available in one conversation: Organization ∪ Project ∪ Constellation ∪ Chat, each tagged
 * with its source. A Tool inherited from a higher scope is listed once, at that scope; the same
 * Tool added to the Chat adds nothing. Unknown ids and unready Tools are left out.
 */
export function resolveEffectiveTools(
  context: ToolContext,
  activation: ToolActivationState,
  catalog: ReadonlyMap<string, ToolCapability>,
  isReady: (toolId: string) => boolean = () => true,
): EffectiveTool[] {
  const result: EffectiveTool[] = [];
  const seen = new Set<string>();
  const add = (ids: readonly string[] | undefined, source: ToolScope) => {
    for (const id of ids ?? []) {
      const tool = catalog.get(id);
      if (!tool || seen.has(id) || !isReady(id)) continue;
      seen.add(id);
      result.push({ tool, source });
    }
  };
  add(activation.organization, "organization");
  if (context.projectId) add(activation.project[context.projectId], "project");
  if (context.constellationId) add(activation.constellation[context.constellationId], "constellation");
  if (context.chatKey) add(activation.chat[context.chatKey], "chat");
  return result;
}

/**
 * Galaxy: Helios runs Project Tools itself and delegates each Constellation's Tools through that
 * Constellation. Organization Tools are available to both.
 */
export function resolveGalaxyTools(
  projectId: string,
  constellationIds: readonly string[],
  activation: ToolActivationState,
  catalog: ReadonlyMap<string, ToolCapability>,
  isReady: (toolId: string) => boolean = () => true,
): { direct: EffectiveTool[]; delegated: Array<{ constellationId: string; tools: ToolCapability[] }> } {
  const direct = resolveEffectiveTools({ projectId }, activation, catalog, isReady);
  const directIds = new Set(direct.map((entry) => entry.tool.id));
  const delegated = constellationIds
    .map((constellationId) => ({
      constellationId,
      tools: (activation.constellation[constellationId] ?? [])
        .filter((id) => !directIds.has(id) && isReady(id))
        .map((id) => catalog.get(id))
        .filter((tool): tool is ToolCapability => Boolean(tool)),
    }))
    .filter((entry) => entry.tools.length > 0);
  return { direct, delegated };
}

// Permissions. Acquisition is Organization Admin only. Project and Constellation activation reuse the
// existing Owner/Manager configuration rights as a reversible concept proposal (not a confirmed
// production rule). Use of an activated Project Tool needs only an active Project membership.

export function canAcquireTools(userId?: string): boolean {
  return isOrganizationAdmin(userId);
}

export function canManageProjectTools(projectRole: ProjectRole | null | undefined): boolean {
  return canEditGalaxySettings(projectRole);
}

export function canManageConstellationTools(projectRole: ProjectRole | null | undefined): boolean {
  return canConfigureConstellation(projectRole);
}

export function scopeSummary(tool: ToolCapability): string {
  if (tool.supportedScopes.length === 0) return "Scope not confirmed";
  return tool.supportedScopes.map((scope) => TOOL_SCOPE_LABEL[scope]).join(" · ");
}

// ── Approved integration model (Tools & Agents integration, Revision 2 decisions) ──────────────

/**
 * Decision 3. Each scope sets a Tool On, Optional or Off. Customer labels: "On for this …",
 * "Can be turned on", "Not available". Lower scopes only narrow: once a higher scope is Off, nothing
 * below can turn the Tool back on. Only "on" makes a Tool active for the conversation.
 */
export type ToolSetting = "on" | "optional" | "off";

export const TOOL_SETTING_LABEL: Record<ToolSetting, (scope: ToolScope) => string> = {
  on: (scope) => (scope === "chat" ? "On for this chat" : `On for this ${TOOL_SCOPE_LABEL[scope]}`),
  optional: () => "Can be turned on",
  off: () => "Not available",
};

/** One level per scope, top to bottom; undefined = not set here (inherits). */
export type ToolSettingChain = Partial<Record<ToolScope, ToolSetting>>;

export interface ResolvedToolSetting {
  setting: ToolSetting;
  /** The scope whose setting decides the result. */
  decidedBy: ToolScope | null;
  /** True when a lower scope asked for more than a higher scope allows (ignored: narrowing only). */
  blockedWidening: boolean;
}

/**
 * Resolves a Tool's setting for a conversation from Organization down to Chat. A scope may keep,
 * narrow or (where the scope above allows it) turn on; it can never widen past an Off above it.
 * Nothing set anywhere = Off (a Tool must first be made available to the Organization).
 */
export function resolveToolSetting(chain: ToolSettingChain): ResolvedToolSetting {
  let setting: ToolSetting = "off";
  let decidedBy: ToolScope | null = null;
  let blockedWidening = false;
  let closed = false;
  for (const scope of TOOL_SCOPE_ORDER) {
    const value = chain[scope];
    if (value === undefined) continue;
    if (closed) {
      if (value !== "off") blockedWidening = true;
      continue;
    }
    setting = value;
    decidedBy = scope;
    if (value === "off") closed = true;
  }
  return { setting, decidedBy, blockedWidening };
}

/** Why a Tool can't be used or changed here (shown to users as the reason). */
export type ToolUnavailableReason = "not-ready" | "needs-setup" | "not-permitted" | "off-higher";

export const TOOL_UNAVAILABLE_REASON_LABEL: Record<ToolUnavailableReason, string> = {
  "not-ready": "Not ready yet",
  "needs-setup": "Needs setup by your Organization",
  "not-permitted": "You don't have permission to change this",
  "off-higher": "Turned off at a higher level",
};

/**
 * Decision 8. Tool categories from the signed Building Blocks guide: Connectors get information,
 * Integrations bring an outside system's functions into Luxia, Extensions carry out an action.
 */
export type ToolCategory = "connector" | "integration" | "extension";

export const TOOL_CATEGORY_LABEL: Record<ToolCategory, string> = {
  connector: "Connector",
  integration: "Integration",
  extension: "Extension",
};

/**
 * Decision 8. Confirmation levels: a PROPOSED technical model from the draft Tools documents, not a
 * production guarantee. The approved operation labels (Reads / Creates / Changes / Deletes / Sends)
 * are grouped under them; writes ask first, destructive actions always ask.
 */
export type ToolConfirmationLevel = "read" | "write" | "destructive";
export const TOOL_CONFIRMATION_MODEL_STATUS = "proposed" as const;

export const TOOL_CONFIRMATION_LEVEL_LABEL: Record<ToolConfirmationLevel, string> = {
  read: "Read",
  write: "Write",
  destructive: "Destructive",
};

export function confirmationLevelOf(effect: ToolEffect): ToolConfirmationLevel {
  if (effect === "reads") return "read";
  if (effect === "deletes") return "destructive";
  return "write";
}

/**
 * Decision 9 (PROVISIONAL, pending confirmation): Galaxy's "verification" capability is treated as the
 * VerifAI Tool in this prototype. Ids are mapped here only; no id is renamed, nothing is merged and
 * no backend contract changes. The VerifAI workspace stays as it is.
 */
export const PROVISIONAL_TOOL_ID_ALIASES: Readonly<Record<string, string>> = { verification: "verifai" };

export function canonicalToolId(id: string): string {
  return PROVISIONAL_TOOL_ID_ALIASES[id] ?? id;
}

/**
 * Decision 10. Who may assign Tools at each scope. Org Admin manages the Organization scope only and
 * never inherits Project Owner: Project, Galaxy and Constellation Tools need an explicit Owner or
 * Manager role. Any user may choose Tools for their own chat, within what the scopes above allow.
 * Analysts and Members can't assign Project or Constellation Tools.
 */
export function canAssignToolsAt(
  scope: ToolScope,
  actor: { userId?: string; projectRole?: ProjectRole | null; ownsChat?: boolean },
): boolean {
  switch (scope) {
    case "organization":
      return canAcquireTools(actor.userId);
    case "project":
      return canManageProjectTools(actor.projectRole);
    case "constellation":
      return canManageConstellationTools(actor.projectRole);
    case "chat":
      return Boolean(actor.ownsChat);
  }
}
