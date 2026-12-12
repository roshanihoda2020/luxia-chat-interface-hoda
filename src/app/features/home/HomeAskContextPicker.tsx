import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, CircleAlert, X } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/app/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/app/components/ui/command";
import { LuxiaConstellationIcon, LuxiaGalaxyIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { KnowledgeOptionsMenu, type KnowledgeContextOption } from "@/app/features/chat-context/ComposerContextRow";
import type { HomeProjectChatController } from "./HomeProjectChat";
import { isExpertLayout } from "@/app/features/core-ux/previewMode";
import type { HomeProjectCard } from "./types";

/**
 * Ask Luxia › "Ask Project": a two-step picker (Project, then its Galaxy or a Constellation) and the
 * compact context indicator shown in the composer once a context is chosen. Only Projects passed in
 * (the user's accessible ones) and the knowledge App reports as accessible for that Project are listed.
 * The chosen context drives the real Project Chat pipeline (HomeProjectChatController); nothing here
 * sends or stores messages.
 */

export type HomeAskPickerStep = "project" | "knowledge";

const INK = "var(--luxia-purple-70)";
const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
/** Menus with at least this many Projects show a Recent group first. */
const RECENT_GROUP_MIN_PROJECTS = 6;

function knowledgeLabel(project: HomeProjectCard): string {
  if (project.constellationCount === 0) return "No knowledge available";
  return `${project.constellationCount} Constellation${project.constellationCount === 1 ? "" : "s"}`;
}

export function HomeAskContextPicker({
  open,
  onOpenChange,
  initialStep,
  projects,
  recentProjectIds = [],
  activeProjectId,
  activeKnowledgeId,
  projectChat,
  canAddKnowledge,
  onAddKnowledge,
  onCommit,
  guidance,
  general,
  side = "bottom",
  anchorSelector,
  knowledgeOnly = false,
  children,
}: {
  /** Inside a chat: only the knowledge of this Project (no "Change Project" step). */
  knowledgeOnly?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where the picker opens: the Project list, or the active Project's knowledge. */
  initialStep: HomeAskPickerStep;
  projects: HomeProjectCard[];
  recentProjectIds?: string[];
  /** The Project currently in context (null in general Ask Luxia). */
  activeProjectId: string | null;
  activeKnowledgeId: string | null;
  projectChat: (projectId: string) => Pick<HomeProjectChatController, "projectId" | "options" | "messageCount" | "chatLabel"> | null;
  canAddKnowledge: (projectId: string) => boolean;
  onAddKnowledge?: (projectId: string) => void;
  onCommit: (projectId: string, option: KnowledgeContextOption) => void;
  /** Optional explanatory text above the knowledge list (Simplified Core UX). */
  guidance?: (projectId: string, hasMessages: boolean) => ReactNode;
  /** Optional first row in step 1 for general Ask Luxia (no Project). */
  general?: { label: string; description: string; selected: boolean; onSelect: () => void };
  side?: "top" | "bottom";
  /** Simplified Core UX: anchor to this element (the context control) instead of the whole composer. */
  anchorSelector?: string;
  /** The anchor the picker opens against (the composer). */
  children: ReactNode;
}) {
  const virtualAnchor = useMemo(() => ({
    current: anchorSelector
      ? { getBoundingClientRect: () => (document.querySelector(anchorSelector) ?? document.body).getBoundingClientRect() }
      : null,
  }), [anchorSelector, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<HomeAskPickerStep>(initialStep);
  const [projectId, setProjectId] = useState<string | null>(activeProjectId);
  // Each opening starts where the caller asked (a fresh "Ask Project" never preselects a Project).
  useEffect(() => {
    if (!open) return;
    const start = initialStep === "knowledge" && activeProjectId ? "knowledge" : "project";
    setStep(start);
    setProjectId(start === "knowledge" ? activeProjectId : null);
  }, [open, initialStep, activeProjectId]);

  const recent = projects.length >= RECENT_GROUP_MIN_PROJECTS
    ? recentProjectIds
      .map((id) => projects.find((entry) => entry.id === id))
      .filter((entry): entry is HomeProjectCard => Boolean(entry))
      .slice(0, 3)
    : [];
  const rest = (recent.length > 0 ? projects.filter((entry) => !recent.includes(entry)) : projects)
    // Refined R: Projects that cannot answer yet stay listed (with how to add knowledge) but come last.
    .slice()
    .sort((a, b) => (isExpertLayout() ? Number(a.constellationCount === 0) - Number(b.constellationCount === 0) : 0));
  const chosen = projectId ? projects.find((entry) => entry.id === projectId) ?? null : null;
  const chat = chosen ? projectChat(chosen.id) : null;

  function renderProject(entry: HomeProjectCard) {
    const selected = entry.id === activeProjectId;
    return (
      <CommandItem
        key={entry.id}
        value={`${entry.name} ${entry.id}`}
        onSelect={() => { setProjectId(entry.id); setStep("knowledge"); }}
        data-home-ask-context-option={entry.id}
        className="min-h-[44px] gap-2.5 rounded-[10px] px-2 py-1.5 data-[selected=true]:bg-[var(--luxia-opacity-brand-secondary-08)]"
      >
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-[9px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}>
          <LuxiaProjectsIcon size={16} color="currentColor" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-body-dense-strong" style={{ color: INK }}>{entry.name}</span>
          <span className="block truncate luxia-type-caption" style={{ color: entry.constellationCount === 0 ? "var(--luxia-warning-70)" : "var(--luxia-text-muted)" }}>
            {knowledgeLabel(entry)}
          </span>
        </span>
        {selected ? <Check size={16} aria-label="Current Project" className="text-[var(--luxia-purple-60)]" /> : null}
      </CommandItem>
    );
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {anchorSelector ? (
        <>
          <PopoverAnchor virtualRef={virtualAnchor as React.RefObject<{ getBoundingClientRect: () => DOMRect }>} />
          {children}
        </>
      ) : <PopoverAnchor asChild>{children}</PopoverAnchor>}
      <PopoverContent
        align="start"
        side={side}
        sideOffset={8}
        collisionPadding={12}
        className={`w-[min(360px,calc(100vw-24px))] rounded-[16px] p-1.5${anchorSelector ? " max-h-[var(--radix-popover-content-available-height)] overflow-y-auto" : ""}`}
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)", boxShadow: "var(--luxia-shadow-lg)" }}
        aria-label="Ask Project: choose the conversation context"
        data-home-ask-context-menu=""
        data-step={step}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const menu = event.currentTarget as HTMLElement | null;
          window.requestAnimationFrame(() => menu?.querySelector<HTMLElement>("[cmdk-input], [data-luxia-knowledge-search], [data-home-ask-picker-focus]")?.focus({ preventScroll: true }));
        }}
        // A virtual anchor has no trigger for Radix to return focus to: return it to the control that
        // opened the picker (a choice then moves focus on to the composer).
        onCloseAutoFocus={anchorSelector ? (event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>(anchorSelector)?.focus({ preventScroll: true });
        } : undefined}
      >
        {step === "project" || !chosen ? (
          <Command
            loop
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-[var(--luxia-text-muted)]"
          >
            <p className="px-2 pb-1.5 pt-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-home-ask-picker-step="1">
              Step 1 of 2 · Choose a Project
            </p>
            <CommandInput placeholder="Find a Project" aria-label="Find a Project" />
            <CommandList className="max-h-[320px] pt-1">
              <CommandEmpty>No Projects found</CommandEmpty>
              {general ? (
                <CommandGroup>
                  <CommandItem
                    value={general.label}
                    onSelect={() => { onOpenChange(false); general.onSelect(); }}
                    data-home-ask-context-option="general"
                    className="min-h-[44px] gap-2.5 rounded-[10px] px-2 py-1.5 data-[selected=true]:bg-[var(--luxia-opacity-brand-secondary-08)]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate luxia-type-body-dense-strong" style={{ color: INK }}>{general.label}</span>
                      <span className="block truncate luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{general.description}</span>
                    </span>
                    {general.selected ? <Check size={16} aria-label="Current" className="text-[var(--luxia-purple-60)]" /> : null}
                  </CommandItem>
                </CommandGroup>
              ) : null}
              {recent.length > 0 ? <CommandGroup heading="Recent">{recent.map(renderProject)}</CommandGroup> : null}
              <CommandGroup heading={recent.length > 0 ? "All Projects" : "Your Projects"}>{rest.map(renderProject)}</CommandGroup>
            </CommandList>
          </Command>
        ) : (
          <div data-home-ask-picker-knowledge="">
            {knowledgeOnly ? (
              <p className="truncate px-2.5 pb-1 pt-1.5 luxia-type-overline-form" style={{ color: "var(--luxia-text-secondary)" }} data-home-ask-picker-title="">
                Knowledge in {chosen.name}
              </p>
            ) : (
            <div className="flex min-w-0 items-center gap-1 px-1 pb-1 pt-0.5">
              <button
                type="button"
                onClick={() => setStep("project")}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-[8px] px-1.5 luxia-type-caption font-bold transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] ${FOCUS_RING}`}
                style={{ color: "var(--luxia-purple-60)" }}
                aria-label={`Change Project (now ${chosen.name})`}
                data-home-ask-picker-back=""
              >
                <ChevronLeft size={15} aria-hidden />
                Change Project
              </button>
              <span className="ml-auto min-w-0 truncate pr-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-home-ask-picker-step="2">
                Step 2 of 2 · {chosen.name}
              </span>
            </div>
            )}
            {!chat ? (
              <p role="status" className="flex items-start gap-1.5 px-2.5 py-3 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }} data-home-ask-picker-empty="unavailable" data-home-ask-picker-focus="" tabIndex={-1}>
                <CircleAlert size={15} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--luxia-warning-70)" }} />
                This Project isn&rsquo;t available to you.
              </p>
            ) : chat.options.length === 0 ? (
              <div role="status" className="px-2.5 py-3" data-home-ask-picker-empty="no-knowledge" data-home-ask-picker-focus="" tabIndex={-1}>
                <p className="flex items-center gap-1.5 luxia-type-body-dense-strong" style={{ color: "var(--luxia-warning-90)" }}>
                  <CircleAlert size={15} aria-hidden className="shrink-0" style={{ color: "var(--luxia-warning-70)" }} />
                  No knowledge available
                </p>
                <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                  {canAddKnowledge(chat.projectId) && onAddKnowledge
                    ? "This Project has no Constellation you can use yet."
                    : "This Project has no Constellation you can use. Ask a Project Owner or Manager, or choose another Project."}
                </p>
                {canAddKnowledge(chat.projectId) && onAddKnowledge ? (
                  <button
                    type="button"
                    onClick={() => { onOpenChange(false); onAddKnowledge(chat.projectId); }}
                    className={`mt-1.5 inline-flex min-h-8 items-center rounded-[6px] px-0.5 luxia-type-caption font-bold underline-offset-2 hover:underline ${FOCUS_RING}`}
                    style={{ color: "var(--luxia-purple-60)" }}
                  >
                    Add knowledge
                  </button>
                ) : null}
              </div>
            ) : (
              <>
              {guidance ? guidance(chat.projectId, chat.messageCount > 0) : null}
              <KnowledgeOptionsMenu
                variant="compact"
                options={chat.options}
                // Another Project (or none yet): nothing is preselected, every choice commits.
                value={chosen.id === activeProjectId ? activeKnowledgeId : null}
                onSelect={(option) => onCommit(chat.projectId, option)}
                onDismiss={() => onOpenChange(false)}
                hasMessages={chat.messageCount > 0}
                chatLabel={chat.chatLabel ?? ""}
              />
              </>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** The active context in the composer: "Project / Galaxy" or "Project / Constellation", with Change and Remove. */
export function HomeAskContextIndicator({
  projectName,
  knowledge,
  onChange,
  onRemove,
  className = "",
  style,
}: {
  projectName: string;
  knowledge: KnowledgeContextOption | null;
  onChange: () => void;
  onRemove: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  const galaxy = knowledge?.kind === "galaxy";
  const knowledgeName = knowledge ? knowledge.label : "Choose…";
  return (
    <span
      className={`inline-flex h-9 min-w-0 max-w-full items-center rounded-full border pl-1 pr-0.5 ${className}`}
      style={{ background: "var(--luxia-opacity-brand-secondary-12)", borderColor: knowledge ? "var(--luxia-opacity-brand-secondary-24)" : "var(--luxia-opacity-brand-secondary-32)", borderStyle: knowledge ? "solid" : "dashed", color: INK, ...style }}
      data-home-ask-context-indicator=""
      data-context-project={projectName}
      data-knowledge-kind={knowledge?.kind ?? "none"}
    >
      <button
        type="button"
        onClick={onChange}
        className={`inline-flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-full px-2 text-left transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] ${FOCUS_RING}`}
        aria-label={`Context: ${projectName} / ${knowledge ? `${galaxy ? "Galaxy" : `Constellation ${knowledge.label}`}` : "no Constellation or Galaxy chosen"}. Change context`}
        title={`${projectName} / ${knowledgeName}`}
        data-home-ask-context-change=""
      >
        <span aria-hidden className="flex shrink-0 @max-[519px]:hidden"><LuxiaProjectsIcon size={15} color="var(--luxia-purple-60)" /></span>
        <span className="min-w-[24px] max-w-[45%] shrink truncate luxia-type-body-dense-strong @max-[519px]:max-w-[40%]">{projectName}</span>
        <span aria-hidden className="shrink-0" style={{ color: "var(--luxia-text-muted)" }}>/</span>
        <span aria-hidden className="flex shrink-0" style={{ color: "var(--luxia-purple-60)" }}>
          {galaxy ? <LuxiaGalaxyIcon size={14} color="currentColor" /> : <LuxiaConstellationIcon size={14} color="currentColor" />}
        </span>
        <span className="min-w-[56px] flex-1 truncate luxia-type-body-dense-strong">{knowledgeName}</span>
        <ChevronDown size={14} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
      </button>
      <button
        type="button"
        onClick={onRemove}
        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-16)] ${FOCUS_RING}`}
        style={{ color: "var(--luxia-purple-60)" }}
        aria-label={`Remove ${projectName} context and return to general Ask Luxia`}
        title="Remove context"
        data-home-ask-context-remove=""
      >
        <X size={15} aria-hidden />
      </button>
    </span>
  );
}
