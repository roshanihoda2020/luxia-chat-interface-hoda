import type { EffectiveTool } from "@/app/features/tools/scope";
import { chatAddableTools, constellationsOfProject, effectiveConceptTools, getConceptCatalog } from "./conceptActions";
import { startOperationRun, startOrchestrationRun, startRecipeRun } from "./conceptEngine";
import { getConceptBehaviour } from "./demoMode";
import { getConceptState, newConceptId, updateConcept, type ConceptMessage } from "./conceptStore";

/**
 * Concept answers. The simulated AI reads the message, picks the relevant Tool operation (or a
 * composition of Tools, or a Galaxy plan) among the Tools this conversation has, and asks only
 * for what is missing. Users don't run Tools by hand; "@" can still name one explicitly.
 */
export const chatKeyForChat = (chatId: string) => `chat:${chatId}`;
export const chatKeyForAsk = (conversationId: string) => `ask:${conversationId}`;

/** The "@" command of a Tool ("@exchange-rates"). */
export const toolCommand = (name: string) => `@${name.toLowerCase().replace(/\(.*?\)/g, "").trim().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`;

/**
 * "@" is a one-time, explicit invocation: a Tool named in this message that this person could add to
 * the chat (eligible scope, ready, not background) is used for this message only. It is never added
 * to the chat as a side effect; the Tools control is where Tools are added and removed.
 */
export function withExplicitInvocation(tools: readonly EffectiveTool[], text: string): EffectiveTool[] {
  const state = getConceptState();
  const lower = text.toLowerCase();
  if (!state || !lower.includes("@")) return [...tools];
  const present = new Set(tools.map((entry) => entry.tool.id));
  const named = chatAddableTools(state, present).filter((tool) => lower.includes(toolCommand(tool.name)));
  return [...tools, ...named.map((tool) => ({ tool, source: "chat" as const }))];
}

const scoreTriggers =(text: string, triggers: readonly string[]) =>
  triggers.reduce((best, word) => (text.includes(word) ? Math.max(best, word.length) : best), 0);

export interface ConceptAnswer {
  text: string;
  runId?: string;
}

function instructionsNote(chatKey: string): string {
  return getConceptState()?.chatInstructions[chatKey]?.trim() ? " Following this chat's instructions." : "";
}

/** Chooses and starts what answers `text` in a conversation that has `tools`. */
export function answerWithTools(input: { chatKey: string; text: string; tools: readonly EffectiveTool[] }): ConceptAnswer {
  const lower = input.text.toLowerCase();
  const behaviour = getConceptBehaviour();
  const note = instructionsNote(input.chatKey);
  // "@tool-name" names a Tool explicitly: only that Tool is considered.
  const named = input.tools.find((entry) => lower.includes(toolCommand(entry.tool.name)));
  const available = new Map((named ? [named] : input.tools).map((entry) => [entry.tool.id, entry]));
  if (named) {
    const operation = behaviour.operations
      .filter((entry) => entry.toolId === named.tool.id)
      .map((entry) => ({ entry, score: scoreTriggers(lower, entry.triggers) }))
      .sort((a, b) => b.score - a.score)[0]?.entry;
    if (operation) {
      const runId = startOperationRun({ chatKey: input.chatKey, toolId: named.tool.id, opId: operation.opId, source: named.source, text: input.text });
      return { text: `Using ${named.tool.name}, as you asked.${note}`, runId };
    }
  }

  const recipe = behaviour.recipes
    .filter((entry) => entry.parts.every((part) => available.has(part.toolId)))
    .map((entry) => ({ entry, score: scoreTriggers(lower, entry.triggers) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.entry;
  if (recipe) {
    const runId = startRecipeRun({ chatKey: input.chatKey, recipeId: recipe.id, text: input.text }) ?? undefined;
    const names = recipe.parts.map((part) => getConceptCatalog().get(part.toolId)?.name).filter(Boolean);
    return { text: `I'll combine ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} for this.${note}`, runId };
  }

  const operation = behaviour.operations
    .filter((entry) => available.has(entry.toolId))
    .map((entry) => ({ entry, score: scoreTriggers(lower, entry.triggers) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.entry;
  if (operation) {
    const effective = available.get(operation.toolId)!;
    const runId = startOperationRun({ chatKey: input.chatKey, toolId: operation.toolId, opId: operation.opId, source: effective.source, text: input.text });
    return { text: `I'll use ${effective.tool.name} for this.${note}`, runId };
  }
  return {
    text: input.tools.length
      ? `Concept answer: none of this conversation's Tools was needed for this question.${note}`
      : `Concept answer without Tools. Add a Tool to this chat to see how it works.${note}`,
  };
}

/** Galaxy: a Helios plan over the Project's Tools and Constellations. */
export function answerInGalaxy(input: { chatKey: string; projectId: string; text: string }): ConceptAnswer {
  const state = getConceptState();
  if (!state) return { text: "" };
  const lower = input.text.toLowerCase();
  const operations = getConceptBehaviour().operations;
  const pick = (toolIds: readonly string[]) => operations
    .filter((entry) => toolIds.includes(entry.toolId) && scoreTriggers(lower, entry.triggers) > 0)
    .slice(0, 1)
    .map((entry) => ({ toolId: entry.toolId, opId: entry.opId }));
  const projectTools = effectiveConceptTools(state, { projectId: input.projectId }).filter((entry) => entry.source === "project").map((entry) => entry.tool.id);
  const lanes = constellationsOfProject(input.projectId).slice(0, 3).map((constellation) => {
    const own = (state.activation.constellation[constellation.id] ?? []).filter((id) => !projectTools.includes(id));
    return { constellationId: constellation.id, label: constellation.name, ops: pick(own) };
  });
  const runId = startOrchestrationRun({
    chatKey: input.chatKey,
    text: input.text,
    mode: state.galaxyExecution[input.chatKey] ?? "parallel",
    direct: pick(projectTools),
    lanes,
  });
  return { text: `Helios is coordinating this across the Project.${instructionsNote(input.chatKey)}`, runId };
}

function addMessage(key: string, ownerUserId: string, message: Omit<ConceptMessage, "id" | "at">): void {
  updateConcept((s) => {
    const conversation = s.conversations[key] ?? { key, ownerUserId, messages: [], createdAt: Date.now() };
    return {
      ...s,
      conversations: { ...s.conversations, [key]: { ...conversation, messages: [...conversation.messages, { ...message, id: newConceptId("m"), at: Date.now() }] } },
    };
  });
}

/** A concept turn in an existing Project / Constellation / Galaxy Chat (kept in concept state only). */
export function sendConceptChatMessage(input: { key: string; ownerUserId: string; text: string; tools: readonly EffectiveTool[]; galaxyProjectId?: string }): void {
  const text = input.text.trim();
  if (!text) return;
  addMessage(input.key, input.ownerUserId, { role: "user", text });
  const answer = input.galaxyProjectId
    ? answerInGalaxy({ chatKey: input.key, projectId: input.galaxyProjectId, text })
    : answerWithTools({ chatKey: input.key, text, tools: input.tools });
  window.setTimeout(() => addMessage(input.key, input.ownerUserId, { role: "assistant", ...answer }), 350);
}

/** Suggested prompts that exercise the given Tools. */
export function samplePrompts(toolIds: readonly string[]): string[] {
  const prompts = getConceptBehaviour().prompts;
  return toolIds.map((id) => prompts[id]).filter((prompt): prompt is string => Boolean(prompt));
}

/**
 * Ask Luxia / Luxia AI workspace (concept): when this conversation has Tools (or "@" names one it may
 * use), a matching question runs a simulated Tool and its answer replaces the usual one. Null keeps
 * the usual answer.
 */
export function answerAskWithTools(chatKey: string, text: string): { text: string; toolRunId?: string } | null {
  const state = getConceptState();
  if (!state) return null;
  const tools = withExplicitInvocation(effectiveConceptTools(state, { chatKey }), text);
  if (tools.length === 0) return null;
  const answer = answerWithTools({ chatKey, text, tools });
  return answer.runId ? { text: answer.text, toolRunId: answer.runId } : null;
}
