import { useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { LuxiaChatIcon, LuxiaConstellationIcon } from "@/assets/icons";
import { KnowledgeOptionsMenu, type KnowledgeContextOption } from "@/app/features/chat-context/ComposerContextRow";
import { ProjectModuleCard } from "@/app/features/project-overview/ProjectModuleShared";

/**
 * Simplified Core UX (preview): the Project Overview's one task-first entry. With usable knowledge,
 * "Start a conversation" opens the context picker's knowledge step (Galaxy or one Constellation);
 * the Chats module below lists the conversations to continue. Without usable knowledge, "Get this
 * Project ready" says what is missing and offers Add knowledge only to those who can add it.
 * Project Navigator stays available here as the secondary action.
 */
export function ProjectStartWorking({
  knowledgeOptions,
  totalConstellations,
  canAddKnowledge,
  onStartConversation,
  onAddKnowledge,
  onOpenNavigator,
}: {
  /** The Project's accessible knowledge (Galaxy and usable Constellations), from App. */
  knowledgeOptions: readonly KnowledgeContextOption[];
  /** Every Constellation in the Project, usable by this user or not. */
  totalConstellations: number;
  canAddKnowledge: boolean;
  onStartConversation: (option: KnowledgeContextOption) => void;
  onAddKnowledge?: () => void;
  onOpenNavigator?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const usableCount = knowledgeOptions.filter((option) => option.kind === "constellation").length;
  const navigator = onOpenNavigator ? (
    <Button type="button" variant="secondary" size="compact" onClick={onOpenNavigator} data-core-ux-open-navigator="">
      Open Project Navigator
    </Button>
  ) : <span />;

  if (usableCount === 0) {
    const restricted = totalConstellations > 0;
    const canAdd = !restricted && canAddKnowledge && Boolean(onAddKnowledge);
    return (
      <ProjectModuleCard
        icon={<LuxiaConstellationIcon size={20} aria-hidden color="currentColor" />}
        title="Get this Project ready"
        count={totalConstellations}
        countLabel={totalConstellations === 1 ? "Constellation" : "Constellations"}
        description={restricted
          ? "This Project has knowledge you can't use yet. Ask an admin for access to its Data Sources."
          : canAdd
            ? "Add documents or data as a Constellation. Then you can ask Luxia about them here."
            : "This Project has no knowledge yet. A Project Owner or Manager can add it; conversations start once it's there."}
        size="output"
        hideCount
        footer={(
          <>
            {navigator}
            {canAdd ? (
              <Button type="button" variant="primary" size="compact" onClick={onAddKnowledge} data-core-ux-add-knowledge="">
                Add knowledge
              </Button>
            ) : null}
          </>
        )}
      >
        <span />
      </ProjectModuleCard>
    );
  }

  return (
    <ProjectModuleCard
      icon={<LuxiaChatIcon size={20} aria-hidden color="currentColor" />}
      title="Start working"
      count={usableCount}
      countLabel={usableCount === 1 ? "Constellation" : "Constellations"}
      description="Ask about this Project's knowledge: the whole Project through Galaxy, or one Constellation."
      size="output"
        hideCount
      footer={(
        <>
          {navigator}
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="primary" size="compact" data-core-ux-start-conversation="">
                Start a conversation
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={8}
              collisionPadding={12}
              className="luxia-knowledge-menu max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-1"
              style={{ width: "min(320px, calc(100vw - 24px))", maxWidth: "min(320px, calc(100vw - 24px))" }}
              aria-label="Choose what the conversation answers from"
              data-core-ux-start-menu=""
            >
              <KnowledgeOptionsMenu
                variant="compact"
                options={[...knowledgeOptions]}
                value={null}
                onSelect={(option) => { setOpen(false); onStartConversation(option); }}
                onDismiss={() => setOpen(false)}
                hasMessages={false}
                chatLabel=""
              />
            </PopoverContent>
          </Popover>
        </>
      )}
    >
      <span />
    </ProjectModuleCard>
  );
}
