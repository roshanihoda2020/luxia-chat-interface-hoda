import { isExpertLayout } from "./previewMode";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { LuxiaConstellationIcon, LuxiaGalaxyIcon } from "@/assets/icons";
import type { KnowledgeContextOption } from "@/app/features/chat-context/ComposerContextRow";
import { HomeAskContextPicker } from "@/app/features/home/HomeAskContextPicker";
import type { HomeProjectCard } from "@/app/features/home/types";

/** Short explanation shown in every context picker of the Simplified Core UX. */
export const KNOWLEDGE_EXPLANATION = "Galaxy picks a suitable Constellation for each question. A Constellation answers only from its own data.";
/** Refined R: the same choice in everyday words (Galaxy keeps its name). */
export function knowledgeExplanation(): string {
  return isExpertLayout()
    ? "Galaxy answers from all the knowledge you can access in this Project. A Constellation answers only from its own data."
    : KNOWLEDGE_EXPLANATION;
}

/**
 * Simplified Core UX · one context control under the Project Chat message box:
 * "Project / Constellation ▾" (or "/ Galaxy"). It opens the same two-step picker as Home, at the
 * current Project's knowledge. The picker only reports a choice; the caller applies it with the
 * app's existing chat rules (new chat when the chat has messages, Galaxy chat, other Project).
 */
export function UnifiedContextControl({
  projects,
  projectId,
  projectName,
  knowledge,
  knowledgeOptionsFor,
  hasMessages,
  chatLabel,
  canAddKnowledge,
  onAddKnowledge,
  onCommit,
  knowledgeOnly = false,
}: {
  /** Refined chat variants: the picker changes knowledge only; the sidebar changes the Project. */
  knowledgeOnly?: boolean;
  projects: HomeProjectCard[];
  projectId: string;
  projectName: string;
  knowledge: KnowledgeContextOption | null;
  knowledgeOptionsFor: (projectId: string) => KnowledgeContextOption[];
  hasMessages: boolean;
  chatLabel: string;
  canAddKnowledge: (projectId: string) => boolean;
  onAddKnowledge?: (projectId: string) => void;
  onCommit: (projectId: string, option: KnowledgeContextOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const galaxy = knowledge?.kind === "galaxy";
  const kindLabel = galaxy ? "Galaxy" : "Constellation";
  return (
    <span className="luxia-ctx-group" data-luxia-ctx-group="unified" data-core-ux-context="">
      <HomeAskContextPicker
        open={open}
        onOpenChange={setOpen}
        initialStep="knowledge"
        knowledgeOnly={knowledgeOnly}
        anchorSelector="[data-core-ux-context-trigger]"
        projects={projects}
        activeProjectId={projectId}
        activeKnowledgeId={knowledge?.id ?? null}
        projectChat={(id) => (projects.some((entry) => entry.id === id)
          ? {
            projectId: id,
            options: knowledgeOptionsFor(id),
            messageCount: id === projectId && hasMessages ? 1 : 0,
            chatLabel: id === projectId ? chatLabel : null,
          }
          : null)}
        canAddKnowledge={canAddKnowledge}
        onAddKnowledge={onAddKnowledge}
        onCommit={(id, option) => { setOpen(false); onCommit(id, option); }}
        guidance={(id, withMessages) => (
          <div className="px-2.5 pb-1.5 pt-0.5" data-core-ux-context-guidance="">
            <p className="luxia-type-caption" style={{ color: id === projectId && withMessages ? "var(--luxia-purple-70)" : "var(--luxia-text-muted)" }}>
              {id !== projectId
                ? `Opens a chat in this Project. Your unsent text stays in ${projectName}.`
                : withMessages
                  ? `Switching starts a new chat. "${chatLabel}" keeps its messages; your unsent text goes with you.`
                  : knowledgeOnly
                    ? "This chat has no messages yet, so its knowledge changes in place."
                    : "Choose what this chat answers from."}
            </p>
            {knowledgeOnly ? null : <p className="mt-0.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{knowledgeExplanation()}</p>}
          </div>
        )}
      >
        <button
          type="button"
          className="luxia-ctx-value"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-state={open ? "open" : "closed"}
          aria-label={knowledgeOnly
            ? `Knowledge: ${galaxy ? "Galaxy" : knowledge?.label ?? "none chosen"}. Change knowledge: Galaxy or a Constellation`
            : `Context: ${projectName}, ${kindLabel}${knowledge && !galaxy ? ` ${knowledge.label}` : ""}. Change Project, Constellation or Galaxy`}
          title={knowledgeOnly ? `Knowledge: ${knowledge?.label ?? "Choose knowledge"}` : `${projectName} / ${knowledge?.label ?? "Choose knowledge"}`}
          data-core-ux-context-trigger=""
        >
          {knowledgeOnly ? null : <span className="luxia-ctx-name">{projectName}</span>}
          {knowledgeOnly ? null : <span aria-hidden style={{ color: "var(--luxia-text-muted)" }}>/</span>}
          {galaxy ? <LuxiaGalaxyIcon size={13} color="currentColor" /> : knowledge ? <LuxiaConstellationIcon size={13} color="currentColor" /> : null}
          <span className="luxia-ctx-name">{knowledge?.label ?? "Choose knowledge"}</span>
          {knowledge?.source ? <span className="luxia-ctx-tag">{knowledge.source}</span> : null}
          <ChevronDown size={12} strokeWidth={2.25} aria-hidden className="luxia-ctx-chevron" />
        </button>
      </HomeAskContextPicker>
    </span>
  );
}
