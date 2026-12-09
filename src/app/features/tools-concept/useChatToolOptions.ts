import { useMemo } from "react";
import type { EffectiveTool, ToolCapability, ToolContext } from "@/app/features/tools/scope";
import { blockedConceptTools, conceptCatalogList, effectiveConceptTools, isConceptToolUsable } from "./conceptActions";
import { useToolsConcept } from "./conceptStore";

export interface ChatToolOptions {
  /** Tools in effect, with their source (Organization / Project / Constellation / This chat). */
  effective: EffectiveTool[];
  /** Tools that can be added to this chat only. */
  addable: ToolCapability[];
  /** Chat-capable Tools that can't be used yet, with the reason. */
  blocked: Array<{ tool: ToolCapability; reason: string }>;
}

const EMPTY: ChatToolOptions = { effective: [], addable: [], blocked: [] };

/**
 * One source for every Tool entry point of a chat (the Tools control, "+" on Home and "@" in the
 * composer). Empty when the Tools Concept Demo is off.
 */
export function useChatToolOptions(context: ToolContext): ChatToolOptions {
  const state = useToolsConcept();
  return useMemo(() => {
    if (!state) return EMPTY;
    const effective = effectiveConceptTools(state, context);
    const present = new Set(effective.map((entry) => entry.tool.id));
    const addable = context.chatKey
      ? conceptCatalogList().filter((tool) => tool.supportedScopes.includes("chat") && tool.kind !== "background" && isConceptToolUsable(state, tool.id) && !present.has(tool.id))
      : [];
    const blocked = blockedConceptTools(state, "chat").filter((entry) => !present.has(entry.tool.id));
    return { effective, addable, blocked };
  }, [state, context.chatKey, context.constellationId, context.projectId]);
}
