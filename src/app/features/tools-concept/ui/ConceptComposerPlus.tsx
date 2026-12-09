import { useRef, type ReactNode } from "react";
import { Bookmark, Check, MessageSquareText, NotebookPen, Paperclip, Plus, Share2, Wrench, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { LuxiaProjectsIcon } from "@/assets/icons";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import { REUSE_COPY } from "../copy";
import "./conceptComposer.css";

/** One "+" entry: runs `onSelect`, or shows why it isn't available (no `onSelect` = disabled). */
export type ConceptPlusAction = { onSelect?: () => void; hint: string };

const ITEM = "items-center gap-2.5 rounded-[10px] px-2.5 py-2";
const GROUP_LABEL = "px-2.5 pb-1 pt-1.5 luxia-type-caption font-bold uppercase tracking-[0.06em]";

function Row({ icon, label, hint, available = true }: { icon: ReactNode; label: string; hint: string; available?: boolean }) {
  return (
    <>
      <span aria-hidden className="flex size-5 shrink-0 items-center justify-center" style={{ color: "var(--luxia-purple-60)" }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{label}</span>
        {available ? <span className="sr-only">{hint}</span> : <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{hint}</span>}
      </span>
    </>
  );
}

/**
 * The composer "+" (Tools Concept Demo only), the same on every chat surface: secondary actions,
 * never state that must stay visible (context, Tools and active instructions stay in the row under
 * the typing bar). Groups: Add (attach, ask a Project), Tools (workspaces and the Tools of this
 * chat), This chat (instructions, answer style, save for reuse, update the shared Constellation).
 */
export function ConceptComposerPlus({
  attachHint = "Not available in chat yet",
  askProject,
  verifai,
  onWritingAssistant,
  onManageTools,
  onInstructions,
  assistant,
  onSaveForReuse,
  onUpdateShared,
  className = "",
}: {
  attachHint?: string;
  /** Home only: choose a Project, then its Galaxy or a Constellation. */
  askProject?: ConceptPlusAction;
  verifai?: ConceptPlusAction | null;
  onWritingAssistant?: () => void;
  /** Opens the Tools control of this chat (Tools are managed there, in one place). */
  onManageTools?: () => void;
  onInstructions?: () => void;
  /** The existing Assistant choice of Project chats, moved here in the demo (same state, same options). */
  assistant?: { mode: string; options: readonly string[]; onChange: (mode: string) => void };
  onSaveForReuse?: ConceptPlusAction;
  /** Constellation chats, for people who may configure the Constellation. */
  onUpdateShared?: () => void;
  className?: string;
}) {
  // Actions that open a dialog or popover keep focus there instead of returning it to "+".
  const handOff = useRef(false);
  const hand = (run?: () => void) => (run ? () => { handOff.current = true; window.setTimeout(run, 0); } : undefined);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Add and more"
          title="Add and more"
          className={`luxia-concept-plus inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-transparent bg-[var(--luxia-opacity-brand-secondary-08)] outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-12)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] data-[state=open]:border-[var(--luxia-opacity-brand-secondary-24)] data-[state=open]:bg-[var(--luxia-opacity-brand-secondary-12)] [@media(pointer:coarse)]:size-10 ${className}`}
          style={{ color: "var(--luxia-purple-70)" }}
          data-concept-plus=""
        >
          <Plus size={17} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="w-[min(268px,calc(100vw-32px))] rounded-[14px] p-1.5 shadow-[var(--luxia-shadow-md)]"
        data-concept-plus-menu=""
        onCloseAutoFocus={(event) => { if (handOff.current) { event.preventDefault(); handOff.current = false; } }}
      >
        <DropdownMenuItem disabled className={ITEM} data-concept-plus-item="attach">
          <Row icon={<Paperclip size={16} />} label="Attach files" hint={attachHint} available={false} />
        </DropdownMenuItem>
        {askProject ? (
          <DropdownMenuItem disabled={!askProject.onSelect} onSelect={hand(askProject.onSelect)} className={ITEM} data-concept-plus-item="ask-project">
            <Row icon={<LuxiaProjectsIcon size={16} color="currentColor" />} label="Ask Project" hint={askProject.hint} available={Boolean(askProject.onSelect)} />
          </DropdownMenuItem>
        ) : null}

        {verifai || onWritingAssistant || onManageTools ? (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuLabel className={GROUP_LABEL} style={{ color: "var(--luxia-text-muted)" }}>Tools</DropdownMenuLabel>
          </>
        ) : null}
        {verifai ? (
          <DropdownMenuItem disabled={!verifai.onSelect} onSelect={hand(verifai.onSelect)} className={ITEM} data-concept-plus-item="verifai">
            <Row icon={<LuxiaToolIcon toolId="verifai" size={16} />} label="VerifAI" hint={verifai.hint} available={Boolean(verifai.onSelect)} />
          </DropdownMenuItem>
        ) : null}
        {onWritingAssistant ? (
          <DropdownMenuItem onSelect={onWritingAssistant} className={ITEM} data-concept-plus-item="writing-assistant">
            <Row icon={<LuxiaToolIcon toolId="writing-assistant" size={16} />} label="Writing Assistant" hint="Opens the Writing Assistant workspace" />
          </DropdownMenuItem>
        ) : null}
        {onManageTools ? (
          <DropdownMenuItem onSelect={hand(onManageTools)} className={ITEM} data-concept-plus-item="tools">
            <Row icon={<Wrench size={16} />} label="Tools in this chat…" hint="See, add or remove the Tools Luxia can use here" />
          </DropdownMenuItem>
        ) : null}

        {onInstructions || assistant || onSaveForReuse || onUpdateShared ? (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuLabel className={GROUP_LABEL} style={{ color: "var(--luxia-text-muted)" }}>This chat</DropdownMenuLabel>
          </>
        ) : null}
        {onInstructions ? (
          <DropdownMenuItem onSelect={hand(onInstructions)} className={ITEM} data-concept-plus-item="instructions">
            <Row icon={<NotebookPen size={16} />} label={REUSE_COPY.chatInstructions} hint="Guidance for this chat only" />
          </DropdownMenuItem>
        ) : null}
        {assistant ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={ITEM} data-concept-plus-item="assistant">
              <Row icon={<MessageSquareText size={16} />} label={`Assistant: ${assistant.mode}`} hint="Choose the assistant for this chat" />
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="rounded-[12px] p-1.5">
              {assistant.options.map((option) => (
                <DropdownMenuItem key={option} onSelect={() => assistant.onChange(option)} className={ITEM} data-concept-assistant-option={option}>
                  <span className="flex size-4 items-center justify-center" aria-hidden>{option === assistant.mode ? <Check size={14} /> : null}</span>
                  <span className="luxia-type-body-dense">{option}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        {onSaveForReuse ? (
          <DropdownMenuItem disabled={!onSaveForReuse.onSelect} onSelect={hand(onSaveForReuse.onSelect)} className={ITEM} data-concept-plus-item="save-for-reuse">
            <Row icon={<Bookmark size={16} />} label={REUSE_COPY.saveForReuse} hint={onSaveForReuse.hint} available={Boolean(onSaveForReuse.onSelect)} />
          </DropdownMenuItem>
        ) : null}
        {onUpdateShared ? (
          <DropdownMenuItem onSelect={hand(onUpdateShared)} className={ITEM} data-concept-plus-item="update-shared">
            <Row icon={<Share2 size={16} />} label={REUSE_COPY.updateSharedConstellation} hint="Apply this chat's Tools and instructions to the shared Constellation" />
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Active-state chips in the row under the typing bar (Tools Concept Demo only): where this chat was
 * started from, and whether chat instructions are on (click to edit, × to clear). Shown only when set.
 */
export function ConceptComposerChips({ origin, instructions, onEditInstructions, onClearInstructions }: {
  origin?: string | null;
  instructions?: string | null;
  onEditInstructions?: () => void;
  onClearInstructions?: () => void;
}) {
  if (!origin && !instructions) return null;
  const chip = "inline-flex h-8 max-w-[14rem] min-w-0 items-center gap-1.5 rounded-full px-2.5 luxia-type-label-small";
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1.5" data-concept-composer-chips="">
      {origin ? (
        <span className={chip} style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-70)" }} title={REUSE_COPY.startedFrom(origin)} data-concept-chip="origin">
          <Bookmark size={13} aria-hidden className="shrink-0" />
          <span className="truncate">{REUSE_COPY.startedFrom(origin)}</span>
        </span>
      ) : null}
      {instructions ? (
        <span className={`${chip} border pr-1`} style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", color: "var(--luxia-purple-70)", background: "var(--luxia-surface)" }} data-concept-chip="instructions">
          <button type="button" onClick={onEditInstructions} className="inline-flex min-w-0 items-center gap-1.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" aria-label="Chat instructions are on. Edit them" title={instructions}>
            <NotebookPen size={13} aria-hidden className="shrink-0" />
            <span className="truncate max-[389px]:sr-only">{REUSE_COPY.chatInstructionsOn}</span>
          </button>
          {onClearInstructions ? (
            <button type="button" onClick={onClearInstructions} className="flex size-6 shrink-0 items-center justify-center rounded-full outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" aria-label="Turn off chat instructions">
              <X size={12} aria-hidden />
            </button>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
