import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown, CircleAlert, FoldVertical, Loader2, SquarePen } from "lucide-react";
import { LuxiaStarLogo } from "@/app/components/LuxiaStarLogo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { LuxiaAiIcon, LuxiaArrowRightIcon } from "@/assets/icons";
import {
  LUXIA_ASSISTANT_ACTION_LABELS,
  LUXIA_ASSISTANT_CONFIG,
  type LuxiaAssistantActionId,
  type LuxiaAssistantMessage,
} from "./luxiaAssistant";
import type { LuxiaAiCompaction } from "@/app/features/luxia-ai/conversationStore";

export type HomeAssistantView = "open" | "expanded" | "collapsed";
/** Compact conversation: idle (enabled or not, see `canCompact`), compacting, or the last try failed. */
export type HomeAssistantCompactState = "idle" | "compacting" | "error";

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
/** Shared with the Home Project Chat header so both conversations use identical controls. */
export const ICON_BUTTON = `inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] ${FOCUS_RING}`;

/**
 * Ask Luxia conversation toolbar: one treatment for the labelled New chat and the icon actions.
 * Compact 32px controls on desktop (8px radius, neutral border, no fill); 40px touch targets when the
 * header is phone-width or the pointer is coarse. Brand tint only on hover, press and focus.
 */
// Narrow phones (320px): the five 40px actions keep their size; only the gap between them tightens.
const TOUCH_SIZE = "@max-[440px]/askluxia:h-10 [@media(pointer:coarse)]:h-10";
const TOOLBAR_BUTTON = [
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[var(--luxia-radius-8)] border",
  TOUCH_SIZE,
  "border-[var(--luxia-border-default)] bg-transparent text-[var(--luxia-text-secondary)] transition-colors",
  "hover:border-[var(--luxia-opacity-brand-secondary-24)] hover:bg-[var(--luxia-opacity-brand-secondary-04)] hover:text-[var(--luxia-purple-70)]",
  "active:bg-[var(--luxia-opacity-brand-secondary-08)]",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");
const TOOLBAR_ICON_BUTTON = `${TOOLBAR_BUTTON} w-8 @max-[440px]/askluxia:w-10 [@media(pointer:coarse)]:w-10`;
const TOOLBAR_ICON = 16;

/** Describes a toolbar action on hover and on keyboard focus. */
function ToolbarTip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

interface HomeAssistantConversationProps {
  messages: readonly LuxiaAssistantMessage[];
  pending: boolean;
  view: HomeAssistantView;
  onViewChange: (view: HomeAssistantView) => void;
  onClear: () => void;
  /** Compact conversation (simulated): summarizes earlier messages. Nothing is deleted. */
  onCompact: () => void;
  /** Enough messages that no summary covers yet (three exchanges). */
  canCompact: boolean;
  compactState: HomeAssistantCompactState;
  /** This conversation's summaries (oldest first). */
  compactions?: readonly LuxiaAiCompaction[];
  /** Remove summary: drops the summaries, every message shows in full again. */
  onRemoveSummary?: () => void;
  /** Polite screen-reader announcement (e.g. after compacting). */
  announcement?: string;
  onFollowUp: (question: string) => void;
  canRun: (action: LuxiaAssistantActionId) => boolean;
  onRun: (action: LuxiaAssistantActionId) => void;
  /** Opens this saved conversation in the Luxia AI workspace. */
  onOpenWorkspace?: () => void;
  /**
   * Refined chat card (ENABLE_REFINED_HOME_CHAT_CARD): the header and the messages are separate regions
   * of the card (divider under the header, padded scroll area) and answers carry the Ask Luxia icon.
   */
  refined?: boolean;
  /**
   * The conversation's saved title, shown as the header's heading instead of "Ask Luxia · Demo"
   * (ENABLE_PERSISTENT_ASK_HEADING: the section heading then sits above the card).
   */
  title?: string | null;
}

/** Ask Luxia icon beside each answer (refined card): the approved assistant mark in a soft tile. */
const ANSWER_AVATAR = (
  <span
    aria-hidden
    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[10px]"
    style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}
    data-home-ai-avatar=""
  >
    <LuxiaAiIcon size={16} color="currentColor" />
  </span>
);

/** The Luxia AI conversation inside the Hero: scrolls on its own, collapses without losing messages. */
export function HomeAssistantConversation({
  messages,
  pending,
  view,
  onViewChange,
  onClear,
  onCompact,
  canCompact,
  compactState,
  compactions,
  onRemoveSummary,
  announcement = "",
  onFollowUp,
  canRun,
  onRun,
  onOpenWorkspace,
  refined = false,
  title = null,
}: HomeAssistantConversationProps) {
  const logRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const count = messages.length;

  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log || !stickToBottom.current) return;
    log.scrollTop = log.scrollHeight;
  }, [count, pending, view]);

  useEffect(() => {
    stickToBottom.current = true;
    if (view !== "expanded") return;
    // Expanded: keep the input reachable so the user can continue chatting right away.
    const frame = window.requestAnimationFrame(() => {
      logRef.current?.closest<HTMLElement>("[data-home-ask-composer]")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [view]);

  const last = messages[messages.length - 1];
  const compacting = compactState === "compacting";
  // Unavailable while an answer is pending or with too few new messages: aria-disabled, still focusable.
  const compactUnavailable = pending || !canCompact;
  const compactTip = compacting
    ? "Compacting conversation…"
    : pending
      ? "Compact conversation · available once the answer arrives"
      : !canCompact
        ? "Compact conversation · available after a few more messages"
        : "Compact conversation";

  return (
    <div className={refined ? "min-w-0" : "mb-2 min-w-0 border-b pb-2"} style={refined ? undefined : { borderColor: "var(--luxia-border-default)" }} data-home-ai-conversation={view} data-refined={refined ? "" : undefined}>
      {/* Narrow panels (phones): the actions wrap to a second, right-aligned row instead of crowding the name. */}
      {/* Header is a size container: on phone-width panels New chat becomes icon-only so the four actions keep one compact row. */}
      <div
        className={refined
          ? "@container/askluxia flex min-h-[60px] min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-4 py-2.5 sm:px-5"
          : "@container/askluxia flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 px-1 pb-1"}
        style={refined ? { borderColor: "var(--luxia-border-default)" } : undefined}
        data-home-ai-header=""
      >
        {title ? (
          // Persistent heading on: the section is named above the card, so this names the conversation.
          <h3 className="min-w-[min(100%,10rem)] flex-1 truncate luxia-type-title-card" style={{ color: "var(--luxia-purple-70)" }} title={title} data-home-ai-title="">
            <span className="sr-only">Conversation: </span>{title}
          </h3>
        ) : (<>
        {/* The one assistant identity mark in this panel: answers below carry no repeated avatar. */}
        <span className="flex min-w-0 items-center gap-1.5" data-home-ai-identity="">
          <span aria-hidden className="flex shrink-0" style={{ color: "var(--luxia-purple-60)" }}><LuxiaAiIcon size={15} color="currentColor" /></span>
          <span className="whitespace-nowrap luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{LUXIA_ASSISTANT_CONFIG.displayName}</span>
        </span>
        <span
          className="inline-flex h-5 items-center rounded-full px-1.5 text-[11px] font-bold leading-none"
          style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-text-secondary)" }}
          title={LUXIA_ASSISTANT_CONFIG.disclosure}
          data-home-ai-demo=""
        >
          Demo
        </span>
        </>)}
        <span className="sr-only">{LUXIA_ASSISTANT_CONFIG.disclosure}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 @max-[440px]/askluxia:gap-1.5 @max-[236px]/askluxia:-mr-1 @max-[236px]/askluxia:gap-0.5" data-home-ai-toolbar="">
          {/* The one way to start over from this panel: labelled, not icon-only. The current conversation stays saved. */}
          <ToolbarTip label="Start a new conversation. This one stays saved.">
            <button
              type="button"
              onClick={onClear}
              aria-label={`New chat: start a new ${LUXIA_ASSISTANT_CONFIG.displayName} conversation. The current one stays saved.`}
              className={`${TOOLBAR_BUTTON} px-2.5 luxia-type-label-small @max-[440px]/askluxia:w-10 @max-[440px]/askluxia:px-0`}
              data-home-ai-clear=""
            >
              <SquarePen size={TOOLBAR_ICON} aria-hidden />
              <span className="@max-[440px]/askluxia:hidden" data-home-ai-clear-label="">New chat</span>
            </button>
          </ToolbarTip>
          {/* Compact conversation: summarizes earlier messages in place. Non-destructive: nothing is deleted. */}
          <ToolbarTip label={compactTip}>
            <button
              type="button"
              onClick={() => { if (!compactUnavailable && !compacting) onCompact(); }}
              aria-disabled={compactUnavailable || compacting ? true : undefined}
              aria-busy={compacting ? true : undefined}
              aria-label="Compact conversation: summarize earlier messages. Nothing is deleted."
              className={`${TOOLBAR_ICON_BUTTON} aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-100`}
              data-home-ai-compact={compacting ? "compacting" : compactUnavailable ? "unavailable" : "ready"}
            >
              {compacting
                ? <Loader2 size={TOOLBAR_ICON} aria-hidden className="animate-spin motion-reduce:animate-none" />
                : <FoldVertical size={TOOLBAR_ICON} aria-hidden />}
            </button>
          </ToolbarTip>
          {view !== "collapsed" ? (
            <ToolbarTip label={view === "expanded" ? "Restore the chat to its normal size" : "Expand the chat here on Home"}>
              <button
                type="button"
                onClick={() => onViewChange(view === "expanded" ? "open" : "expanded")}
                aria-label={view === "expanded" ? "Restore the conversation to its normal size" : "Expand the conversation"}
                className={TOOLBAR_ICON_BUTTON}
                data-home-ai-expand=""
              >
                {/* Height only, in place: vertical chevrons, distinct from "open elsewhere" (arrow up-right)
                    and from Compact (the fold icon beside it). */}
                {view === "expanded" ? <ChevronsDownUp size={TOOLBAR_ICON} aria-hidden /> : <ChevronsUpDown size={TOOLBAR_ICON} aria-hidden />}
              </button>
            </ToolbarTip>
          ) : null}
          {onOpenWorkspace ? (
            <ToolbarTip label="Open in the Ask Luxia workspace, with all your conversations">
              <button
                type="button"
                onClick={onOpenWorkspace}
                aria-label="Open this conversation in the Ask Luxia workspace"
                className={TOOLBAR_ICON_BUTTON}
                data-home-ai-open-workspace=""
              >
                <ArrowUpRight size={TOOLBAR_ICON} aria-hidden />
              </button>
            </ToolbarTip>
          ) : null}
          <ToolbarTip label={view === "collapsed" ? "Show the conversation" : "Collapse the chat. Messages are kept."}>
            <button
              type="button"
              onClick={() => onViewChange(view === "collapsed" ? "open" : "collapsed")}
              aria-expanded={view !== "collapsed"}
              aria-controls="home-ai-log"
              aria-label={view === "collapsed" ? "Show the conversation" : "Collapse the conversation"}
              className={TOOLBAR_ICON_BUTTON}
              data-home-ai-collapse=""
            >
              {view === "collapsed" ? <ChevronDown size={TOOLBAR_ICON} aria-hidden /> : <ChevronUp size={TOOLBAR_ICON} aria-hidden />}
            </button>
          </ToolbarTip>
        </span>
      </div>
      <span role="status" aria-live="polite" className="sr-only" data-home-ai-announce="">{announcement}</span>
      {compactState === "error" && view !== "collapsed" ? (
        <div
          role="alert"
          className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 luxia-type-caption ${refined ? "mx-4 mt-3 sm:mx-5" : "mx-1 mt-2"} rounded-[10px] border px-3 py-2`}
          style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)", color: "var(--luxia-text-secondary)" }}
          data-home-ai-compact-error=""
        >
          <CircleAlert size={14} strokeWidth={2.25} aria-hidden className="shrink-0" style={{ color: "var(--luxia-error-70)" }} />
          <span className="min-w-0 flex-1">Couldn&rsquo;t compact this conversation. Nothing was changed.</span>
          <button
            type="button"
            onClick={onCompact}
            className={`inline-flex min-h-7 shrink-0 items-center rounded-[6px] px-1.5 font-bold hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
            style={{ color: "var(--luxia-purple-60)" }}
            data-home-ai-compact-retry=""
          >
            Retry
          </button>
        </div>
      ) : null}

      {view === "collapsed" ? (
        <button
          type="button"
          onClick={() => onViewChange("open")}
          className={`flex w-full min-w-0 items-center gap-2 rounded-[10px] px-2 py-1.5 text-left luxia-type-caption ${refined ? "mx-2 my-2 w-[calc(100%-16px)] sm:mx-3 sm:w-[calc(100%-24px)]" : ""} hover:bg-[var(--luxia-opacity-brand-secondary-04)] ${FOCUS_RING}`}
          style={{ color: "var(--luxia-text-secondary)" }}
          data-home-ai-collapsed-summary=""
        >
          <span className="min-w-0 flex-1 truncate">
            {`${count} ${count === 1 ? "message" : "messages"}`}
            {last ? ` · ${last.role === "user" ? "You" : LUXIA_ASSISTANT_CONFIG.displayName}: ${last.text}` : ""}
          </span>
          <span className="shrink-0 font-bold" style={{ color: "var(--luxia-purple-60)" }}>Show</span>
        </button>
      ) : null}

      <div
        id="home-ai-log"
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label={`Conversation with ${LUXIA_ASSISTANT_CONFIG.displayName}`}
        hidden={view === "collapsed"}
        onScroll={(event) => {
          const log = event.currentTarget;
          stickToBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
        }}
        // Phones (hero column below 520px): a taller chat, since the composer box there has no frame of its own.
        // Its own region below the header: 16px margin + the list's 4px top padding + the header's 4px
        // bottom padding = 24px from the header controls to the first message; the scrollbar starts here.
        className={`luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical min-w-0 overflow-y-auto overscroll-contain ${refined ? "px-4 py-4 sm:px-5" : "mt-4 px-1"} ${view === "expanded" ? "max-h-[min(560px,62vh)]" : "max-h-[min(280px,42vh)] @max-[519px]:max-h-[min(400px,50vh)]"}`}
        data-home-ai-log=""
      >
        {/* Follow-ups belong to the conversation: right under the latest answer, aligned with it. */}
        <LuxiaAiMessageList messages={messages} pending={pending} onFollowUp={onFollowUp} canRun={canRun} onRun={onRun} showAvatar={refined} avatar={refined ? ANSWER_AVATAR : undefined} compactions={compactions} onRemoveSummary={onRemoveSummary} />
      </div>
    </div>
  );
}

/**
 * Luxia AI messages, the "answering" line and the suggested follow-ups. Shared by the Home box and the
 * Luxia AI workspace so both show one conversation the same way.
 */
export function LuxiaAiMessageList({
  messages,
  pending,
  onFollowUp,
  canRun,
  onRun,
  showAvatar = true,
  showFollowUps = true,
  renderAnswerFooter,
  avatar,
  compactions,
  onRemoveSummary,
}: {
  messages: readonly LuxiaAssistantMessage[];
  pending: boolean;
  onFollowUp: (question: string) => void;
  canRun: (action: LuxiaAssistantActionId) => boolean;
  onRun: (action: LuxiaAssistantActionId) => void;
  /**
   * The star beside each answer. Home turns it off: its panel header already names the assistant, the
   * answer bubble's side and surface tell it apart from the person's, and screen readers hear the name.
   */
  showAvatar?: boolean;
  /** Suggested follow-ups under the last answer (on by default). */
  showFollowUps?: boolean;
  /** Optional actions under one answer (the Ask Luxia workspace adds "Open in Writing Assistant"). Home passes none. */
  renderAnswerFooter?: (message: LuxiaAssistantMessage) => ReactNode;
  /** Replaces the default star avatar (the refined Home card uses the Ask Luxia icon tile). */
  avatar?: ReactNode;
  /** Compact conversation summaries: the covered messages fold behind one summary card. */
  compactions?: readonly LuxiaAiCompaction[];
  /** "Remove summary" on that card (omitted = no remove action). */
  onRemoveSummary?: () => void;
}) {
  const avatarNode = avatar ?? (
    <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center" data-home-ai-avatar="">
      <LuxiaStarLogo size={18} />
    </span>
  );
  const last = messages[messages.length - 1];
  const lastAnswer = last?.role === "assistant" ? last : null;
  // Every summary folds the messages up to its last one; together they cover messages[0..folded).
  const latestSummary = compactions?.[compactions.length - 1];
  const folded = latestSummary ? messages.findIndex((message) => message.id === latestSummary.upToMessageId) + 1 : 0;
  // Expanded for one summary only: a new summary (or another conversation) starts folded again.
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const showEarlier = Boolean(latestSummary && expandedFor === latestSummary.id);
  const earlierId = useId();
  const visible = folded > 0 && !showEarlier ? messages.slice(folded) : messages;
  return (
    <>
      <ol className="flex min-w-0 flex-col gap-3 py-1">
        {folded > 0 && compactions ? (
          <li className="min-w-0" data-home-ai-summary="">
            <CompactionSummaryCard
              compactions={compactions}
              count={folded}
              expanded={showEarlier}
              controlsId={earlierId}
              onToggle={() => setExpandedFor(showEarlier ? null : latestSummary?.id ?? null)}
              onRemove={onRemoveSummary}
            />
          </li>
        ) : null}
        {visible.map((message, index) => (
          <li
            key={message.id}
            // The first earlier message carries the id the "Show earlier messages" toggle controls.
            id={folded > 0 && showEarlier && index === 0 ? earlierId : undefined}
            className={`flex min-w-0 ${message.role === "user" ? "justify-end" : "justify-start gap-2"}`}
            data-home-ai-message={message.role}
            data-home-ai-earlier={folded > 0 && showEarlier && index < folded ? "" : undefined}
          >
            {message.role === "assistant" && showAvatar ? avatarNode : null}
            <div
              className={`min-w-0 max-w-[min(100%,620px)] whitespace-pre-wrap break-words rounded-[14px] px-3.5 py-2.5 luxia-type-body-dense ${message.role === "user" ? "rounded-br-[6px]" : "rounded-tl-[6px]"}`}
              style={message.role === "user"
                ? { background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-text-primary)" }
                : { background: "var(--luxia-neutral-50, var(--luxia-surface))", color: "var(--luxia-text-primary)", border: "1px solid var(--luxia-border-default)" }}
            >
              <span className="sr-only">{message.role === "user" ? "You: " : `${LUXIA_ASSISTANT_CONFIG.displayName}: `}</span>
              {message.text}
              {message.role === "assistant" && message.actions?.some(canRun) ? (
                <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {message.actions.filter(canRun).map((action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => onRun(action)}
                      className={`group/cue inline-flex min-h-7 items-center gap-1 rounded-[6px] px-0.5 luxia-type-label-small hover:underline ${FOCUS_RING}`}
                      style={{ color: "var(--luxia-purple-60)" }}
                      data-home-ai-action={action}
                    >
                      {LUXIA_ASSISTANT_ACTION_LABELS[action]}
                      <LuxiaArrowRightIcon size={12} color="currentColor" aria-hidden />
                    </button>
                  ))}
                </span>
              ) : null}
              {message.role === "assistant" && renderAnswerFooter ? renderAnswerFooter(message) : null}
            </div>
          </li>
        ))}
        {pending ? (
          <li className="flex min-w-0 justify-start gap-2" data-home-ai-pending="">
            {showAvatar ? avatarNode : null}
            <span className="rounded-[14px] px-3.5 py-2.5 luxia-type-body-dense" style={{ color: "var(--luxia-text-muted)" }}>
              {`${LUXIA_ASSISTANT_CONFIG.displayName} is answering…`}
            </span>
          </li>
        ) : null}
      </ol>
      {showFollowUps && lastAnswer?.followUps?.length && !pending ? (
        <div className={`flex flex-wrap gap-1.5 pb-1 pt-1 ${showAvatar ? (avatar ? "pl-10" : "pl-9") : ""}`} aria-label="Suggested questions" role="group" data-home-ai-followups="">
          {lastAnswer.followUps.slice(0, 2).map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onFollowUp(question)}
              className={`inline-flex min-h-8 items-center rounded-full border px-3 luxia-type-caption font-semibold transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] ${FOCUS_RING}`}
              style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", color: "var(--luxia-purple-70)" }}
              data-home-ai-followup=""
            >
              {question}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

/**
 * Compact conversation summary: sits where the summarized messages were. One card for every summary
 * of this conversation (oldest group first); the originals stay saved and expand in place.
 */
function CompactionSummaryCard({
  compactions,
  count,
  expanded,
  controlsId,
  onToggle,
  onRemove,
}: {
  compactions: readonly LuxiaAiCompaction[];
  count: number;
  expanded: boolean;
  controlsId: string;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  return (
    <section
      aria-label="Summary of earlier messages"
      className="min-w-0 rounded-[14px] border px-3.5 py-3"
      style={{ borderColor: "var(--luxia-opacity-brand-secondary-16)", background: "var(--luxia-opacity-brand-secondary-04)" }}
      data-home-ai-summary-card=""
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <FoldVertical size={14} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
        <h4 className="min-w-0 luxia-type-label-small" style={{ color: "var(--luxia-purple-70)" }}>Earlier messages summarized</h4>
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              className={`inline-flex h-5 shrink-0 items-center rounded-full px-1.5 text-[11px] font-bold leading-none ${FOCUS_RING}`}
              style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-text-secondary)" }}
              data-home-ai-summary-demo=""
            >
              Demo
              <span className="sr-only">: Prototype summary. Ask Luxia answers each question on its own.</span>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">Prototype summary. Ask Luxia answers each question on its own.</TooltipContent>
        </Tooltip>
      </div>
      {compactions.map((compaction, index) => (
        <ul
          key={compaction.id}
          className={`mt-2 flex min-w-0 list-disc flex-col gap-0.5 pl-5 luxia-type-body-dense marker:text-[var(--luxia-purple-50,#8E63EB)] ${index > 0 ? "border-t pt-2" : ""}`}
          style={{ color: "var(--luxia-text-secondary)", borderColor: "var(--luxia-border-default)" }}
          data-home-ai-summary-group=""
        >
          {compaction.summary.map((line) => <li key={line} className="break-words">{line}</li>)}
        </ul>
      ))}
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={expanded ? controlsId : undefined}
          className={`-ml-1 inline-flex min-h-7 items-center gap-1 rounded-[6px] px-1 luxia-type-label-small hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
          style={{ color: "var(--luxia-purple-60)" }}
          data-home-ai-summary-toggle=""
        >
          {expanded ? "Hide earlier messages" : `Show ${count} earlier ${count === 1 ? "message" : "messages"}`}
          {expanded ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </button>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className={`inline-flex min-h-7 items-center rounded-[6px] px-1 luxia-type-label-small hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
            style={{ color: "var(--luxia-text-secondary)" }}
            data-home-ai-summary-remove=""
          >
            Remove summary
          </button>
        ) : null}
      </div>
    </section>
  );
}
