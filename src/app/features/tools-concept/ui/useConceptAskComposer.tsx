import { useState, type ReactNode } from "react";
import { setChatInstructions } from "../conceptActions";
import { useToolsConcept } from "../conceptStore";
import { AgentDialog } from "./AgentDialog";
import { ChatInstructionsDialog } from "./ChatInstructionsDialog";
import { ChatToolsControl } from "./ChatToolsControl";
import { ConceptComposerChips, ConceptComposerPlus, type ConceptPlusAction } from "./ConceptComposerPlus";

/**
 * The universal composer parts for a conversation without Project context (Luxia AI workspace),
 * Tools Concept Demo only: "+", the active-state row (origin, instructions, Tools) and its dialogs.
 * Returns null outside the demo, so the caller renders exactly as before.
 */
export function useConceptAskComposer(input: {
  chatKey: string;
  ownerUserId?: string;
  projects?: ReadonlyArray<{ id: string; name: string }>;
  title?: string;
  verifai?: ConceptPlusAction | null;
  onWritingAssistant?: () => void;
}): { plus: ReactNode; row: ReactNode; dialogs: ReactNode } | null {
  const state = useToolsConcept();
  const [dialog, setDialog] = useState<"instructions" | "save" | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  if (!state || !input.ownerUserId) return null;
  const { chatKey } = input;
  const link = state.conversationAgents[chatKey];
  const originId = link?.ref.kind === "personal" ? link.ref.agentId : null;
  const origin = originId ? state.agents.find((agent) => agent.id === originId)?.name ?? null : null;
  return {
    plus: (
      <ConceptComposerPlus
        verifai={input.verifai}
        onWritingAssistant={input.onWritingAssistant}
        onManageTools={() => setToolsOpen(true)}
        onInstructions={() => setDialog("instructions")}
        onSaveForReuse={{ onSelect: () => setDialog("save"), hint: "Instructions and Tools; never messages" }}
      />
    ),
    row: (
      <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5" data-concept-ask-row="">
        <ConceptComposerChips
          origin={origin}
          instructions={state.chatInstructions[chatKey] || null}
          onEditInstructions={() => setDialog("instructions")}
          onClearInstructions={() => setChatInstructions(chatKey, "")}
        />
        <ChatToolsControl compact open={toolsOpen} onOpenChange={setToolsOpen} context={{ projectId: null, constellationId: null, chatKey }} />
      </span>
    ),
    dialogs: (
      <>
        <ChatInstructionsDialog open={dialog === "instructions"} onClose={() => setDialog(null)} chatKey={chatKey} />
        <AgentDialog
          open={dialog === "save"}
          onClose={() => setDialog(null)}
          userId={input.ownerUserId}
          projects={input.projects ?? []}
          prefill={{
            name: input.title || "Luxia AI configuration",
            tools: (state.activation.chat[chatKey] ?? []).map((toolId) => ({ toolId, guidance: state.chatToolGuidance[chatKey]?.[toolId] ?? "" })),
            instructions: state.chatInstructions[chatKey] ?? "",
            createdFrom: "ask-luxia",
          }}
        />
      </>
    ),
  };
}
