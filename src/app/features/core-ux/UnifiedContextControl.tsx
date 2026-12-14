import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { LuxiaConstellationIcon, LuxiaGalaxyIcon } from "@/assets/icons";
import type { KnowledgeContextOption } from "@/app/features/chat-context/ComposerContextRow";
import { HomeAskContextPicker } from "@/app/features/home/HomeAskContextPicker";
import type { HomeProjectCard } from "@/app/features/home/types";

/** Short explanation shown in every context picker. */
export const KNOWLEDGE_EXPLANATION = "Galaxy picks a suitable Constellation for each question. A Constellation answers only from its own data.";
/** The same choice in everyday words (Galaxy keeps its name). */
export function knowledgeExplanation(): string {
  return "Galaxy answers from all the knowledge you can access in this Project. A Constellation answers only from its own data.";
}

/**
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
  hasDraft = false,
}: {
  /** The composer holds unsent text (it moves with a switch that opens another chat). */
  hasDraft?: boolean;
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
  return (
    <span className="luxia-ctx-group" data-luxia-ctx-group="unified" data-core-ux-context="">
      {/* A permanent label, like "Assistant:", so the closed control says what it changes. */}
      <span className="luxia-ctx-label" data-core-ux-context-label="">Constellation:</span>
      <HomeAskContextPicker
        open={open}
        onOpenChange={setOpen}
        initialStep="knowledge"
        knowledgeOnly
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
        guidance={(id, withMessages) => {
          const lines = contextGuidance({ sameProject: id === projectId, withMessages, fromGalaxy: galaxy, hasDraft, projectName });
          if (!lines.length) return null;
          return (
            <div className="px-2.5 pb-1.5 pt-0.5" data-core-ux-context-guidance="">
              {lines.map((line) => (
                <p key={line} className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{line}</p>
              ))}
            </div>
          );
        }}
      >
        <button
          type="button"
          className="luxia-ctx-value"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-state={open ? "open" : "closed"}
          aria-label={`Constellation: ${knowledge?.label ?? "none chosen"}${knowledge?.source ? ` (${knowledge.source})` : ""}. Change Constellation`}
          title={`Knowledge: ${knowledge?.label ?? "Choose knowledge"}`}
          data-core-ux-context-trigger=""
        >
          {galaxy ? <LuxiaGalaxyIcon size={13} color="currentColor" /> : knowledge ? <LuxiaConstellationIcon size={13} color="currentColor" /> : null}
          <span className="luxia-ctx-name">{knowledge?.label ?? "Choose knowledge"}</span>
          {knowledge?.source ? <><span aria-hidden style={{ color: "var(--luxia-text-muted)" }}>·</span><span className="luxia-ctx-tag">{knowledge.source}</span></> : null}
          <ChevronDown size={12} strokeWidth={2.25} aria-hidden className="luxia-ctx-chevron" />
        </button>
      </HomeAskContextPicker>
    </span>
  );
}

/**
 * One short sentence, only when it says something the options don't: matching the existing switching rules, a chat
 * with messages moves to another chat (a new one, or the Project's Galaxy chat) and keeps its history; an empty chat
 * changes in place (nothing to say). The draft is mentioned only when there is one. Galaxy explains itself in its
 * own option.
 */
function contextGuidance({ sameProject, withMessages, hasDraft, projectName }: {
  sameProject: boolean;
  withMessages: boolean;
  fromGalaxy: boolean;
  hasDraft: boolean;
  projectName: string;
}): string[] {
  if (!sameProject) return [`Opens a chat in this Project. Your draft stays in ${projectName}.`];
  const draft = hasDraft ? " Your draft moves with you." : "";
  if (withMessages) return [`Starts a new chat. History is kept.${draft}`];
  return [];
}
