import { useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { ArrowUp, ArrowUpRight, Check, ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown, CircleAlert, FoldVertical, Loader2, SquarePen } from "lucide-react";
import { LuxiaStarLogo } from "@/app/components/LuxiaStarLogo";
import { badgeVariants } from "@/app/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { LuxiaAiIcon, LuxiaArrowRightIcon } from "@/assets/icons";
import {
  LUXIA_ASSISTANT_ACTION_LABELS,
  LUXIA_ASSISTANT_CONFIG,
  type LuxiaAssistantActionId,
  type LuxiaAssistantMessage,
} from "./luxiaAssistant";
import type { LuxiaAiConversationSummary } from "@/app/features/luxia-ai/conversationStore";

export type HomeAssistantView = "open" | "expanded" | "collapsed";
/**
 * Compact conversation: idle (enabled or not, see `canCompact`), compacting, retrying after a failure,
 * failed once ("error") or failed again on Retry ("error-again").
 */
export type HomeAssistantCompactState = "idle" | "compacting" | "retrying" | "error" | "error-again";

/**
 * The one "Demo" badge for Ask Luxia (hero heading, chat header, summary card, workspace): the shared
 * secondary Badge, with its disclosure in the shared Tooltip on hover and keyboard focus.
 */
export function LuxiaDemoBadge({ disclosure, className = "", ...rest }: { disclosure: string; className?: string } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* The shared Badge's classes on a plain span: the tooltip trigger needs a ref-forwarding element. */}
        <span tabIndex={0} className={`${badgeVariants({ variant: "secondary" })} cursor-default ${FOCUS_RING} ${className}`} data-luxia-demo-badge="" {...rest}>
          Demo
          <span className="sr-only">: {disclosure}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[260px]">{disclosure}</TooltipContent>
    </Tooltip>
  );
}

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
  /** Optional actions under one answer (Project Chat's "Open in Writing Assistant"). */
  renderAnswerFooter?: (message: LuxiaAssistantMessage) => ReactNode;
  pending: boolean;
  view: HomeAssistantView;
  onViewChange: (view: HomeAssistantView) => void;
  onClear: () => void;
  /** Compact conversation (simulated): summarizes earlier messages. Nothing is deleted. */
  onCompact: () => void;
  /** Retry after a failed compaction (same action, with its own "Retrying…" feedback). */
  onRetryCompact?: () => void;
  /** Enough messages that no summary covers yet (three exchanges beyond the kept ones). */
  canCompact: boolean;
  /** When Compact is unavailable: how many more exchanges it needs (for a precise tooltip). */
  compactExchangesNeeded?: number;
  compactState: HomeAssistantCompactState;
  /** This conversation's one cumulative summary. */
  summary?: LuxiaAiConversationSummary | null;
  /** Changes after each successful compaction: shows the brief inline "summarized" status. */
  compactedKey?: number;
  /** Remove summary: drops the summary, every message shows in full again. */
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
  onRetryCompact,
  canCompact,
  compactExchangesNeeded = 0,
  compactState,
  summary = null,
  compactedKey = 0,
  onRemoveSummary,
  announcement = "",
  onFollowUp,
  canRun,
  onRun,
  onOpenWorkspace,
  refined = false,
  title = null,
  renderAnswerFooter,
}: HomeAssistantConversationProps) {
  const logRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  /** The log's distance from its bottom after the last render or scroll (anchors the latest message). */
  const fromBottom = useRef(0);
  const count = messages.length;
  const summaryKey = summary ? `${summary.id}:${summary.coveredCount}` : "";
  const summaryKeyRef = useRef(summaryKey);

  /*
   * A summary added, replaced or removed changes what sits ABOVE the latest messages. Keep the latest
   * message exactly where it was (same distance from the log's bottom), so nothing jumps.
   */
  useLayoutEffect(() => {
    if (summaryKeyRef.current === summaryKey) return;
    summaryKeyRef.current = summaryKey;
    const log = logRef.current;
    if (!log) return;
    log.scrollTop = Math.max(0, log.scrollHeight - log.clientHeight - fromBottom.current);
  }, [summaryKey]);

  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log || !stickToBottom.current) return;
    log.scrollTop = log.scrollHeight;
  }, [count, pending, view]);

  /*
   * Width changes (History opened or closed, window resized) re-wrap every message. Keep the reader's
   * place: at the bottom stays at the bottom; otherwise the first visible message keeps its offset.
   */
  const readingAnchor = useRef<{ element: Element; offset: number } | null>(null);
  const recordReadingAnchor = (log: HTMLElement) => {
    const top = log.getBoundingClientRect().top;
    const items = log.childElementCount === 1 && log.firstElementChild ? log.firstElementChild.children : log.children;
    for (const element of Array.from(items)) {
      const box = element.getBoundingClientRect();
      if (box.bottom > top + 1) {
        readingAnchor.current = { element, offset: box.top - top };
        return;
      }
    }
    readingAnchor.current = null;
  };
  useEffect(() => {
    const log = logRef.current;
    if (!log || typeof ResizeObserver === "undefined") return;
    let width = log.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(log.clientWidth - width) < 1) return;
      width = log.clientWidth;
      const anchor = readingAnchor.current;
      if (stickToBottom.current) {
        log.scrollTop = log.scrollHeight;
      } else if (anchor && log.contains(anchor.element)) {
        log.scrollTop += anchor.element.getBoundingClientRect().top - log.getBoundingClientRect().top - anchor.offset;
      }
      fromBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight;
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, [view]);

  // Declared last: records the position this render ends with, for the next summary or width change.
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    fromBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight;
    recordReadingAnchor(log);
  });

  /*
   * Brief inline status after a compaction, when the summary card is above the visible part of the log:
   * tells the user what changed and takes them to it. Hidden again after a few seconds, on use, or
   * once the card scrolls into view.
   */
  const [summaryNotice, setSummaryNotice] = useState(false);
  useEffect(() => {
    if (!compactedKey) return;
    const log = logRef.current;
    const card = log?.querySelector<HTMLElement>("[data-home-ai-summary-card]");
    if (!log || !card) return;
    // Only when the card is entirely above the visible part of the log; otherwise it is already in view.
    if (card.getBoundingClientRect().bottom > log.getBoundingClientRect().top + 4) return;
    setSummaryNotice(true);
    const timer = window.setTimeout(() => setSummaryNotice(false), 6000);
    return () => window.clearTimeout(timer);
  }, [compactedKey]);
  function showSummary() {
    setSummaryNotice(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    logRef.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    logRef.current?.querySelector<HTMLElement>("[data-home-ai-summary-toggle]")?.focus({ preventScroll: true });
  }

  const previousView = useRef(view);
  useEffect(() => {
    stickToBottom.current = true;
    const from = previousView.current;
    previousView.current = view;
    // Expand or Restore: keep the composer's input and Send row reachable so the user can continue
    // right away. Short screens can't fit the whole card, so the row itself is brought into view.
    if (view === "collapsed" || from === view || (view === "open" && from !== "expanded")) return;
    const frame = window.requestAnimationFrame(() => {
      const composer = logRef.current?.closest<HTMLElement>("[data-home-ask-composer]");
      const target = composer?.querySelector<HTMLElement>("[data-home-ask-send]") ?? composer?.querySelector<HTMLElement>("[data-home-ask-input]") ?? composer;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [view]);

  const last = messages[messages.length - 1];
  const compacting = compactState === "compacting" || compactState === "retrying";
  const compactFailed = compactState === "error" || compactState === "error-again" || compactState === "retrying";
  // Unavailable while an answer is pending or with too few new messages: aria-disabled, still focusable.
  const compactUnavailable = pending || !canCompact;
  const needed = Math.max(1, compactExchangesNeeded);
  const compactTip = compacting
    ? "Compacting conversation…"
    : pending
      ? "Compact conversation · available once the answer arrives"
      : !canCompact
        ? `Compact conversation · available after ${needed} more ${needed === 1 ? "question" : "questions"}`
        : summary
          ? "Compact conversation · update the summary of earlier messages"
          : "Compact conversation · summarize earlier messages";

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
        <LuxiaDemoBadge disclosure={LUXIA_ASSISTANT_CONFIG.disclosure} data-home-ai-demo="" />
        </>)}
        {title ? <span className="sr-only">{LUXIA_ASSISTANT_CONFIG.disclosure}</span> : null}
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
      {compactFailed && view !== "collapsed" ? (
        <div
          role="alert"
          className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 luxia-type-caption ${refined ? "mx-4 mt-3 sm:mx-5" : "mx-1 mt-2"} rounded-[10px] border px-3 py-2`}
          style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)", color: "var(--luxia-text-secondary)" }}
          data-home-ai-compact-error={compactState}
        >
          {compactState === "retrying"
            ? <Loader2 size={14} aria-hidden className="shrink-0 animate-spin motion-reduce:animate-none" style={{ color: "var(--luxia-purple-60)" }} />
            : <CircleAlert size={14} strokeWidth={2.25} aria-hidden className="shrink-0" style={{ color: "var(--luxia-error-70)" }} />}
          <span className="min-w-0 flex-1" data-home-ai-compact-error-text="">
            {compactState === "retrying"
              ? "Retrying…"
              : compactState === "error-again"
                ? "Still couldn’t compact. Nothing was changed."
                : "Couldn’t compact this conversation. Nothing was changed."}
          </span>
          <button
            type="button"
            onClick={() => { if (compactState !== "retrying") (onRetryCompact ?? onCompact)(); }}
            aria-disabled={compactState === "retrying" ? true : undefined}
            className={`inline-flex min-h-7 shrink-0 items-center rounded-[6px] px-1.5 font-bold hover:underline aria-disabled:cursor-progress aria-disabled:opacity-60 aria-disabled:hover:no-underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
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

      <div className="relative min-w-0" hidden={view === "collapsed"}>
      {summaryNotice ? (
        // Overlays the top of the log (no layout shift); the polite announcement covers screen readers.
        <button
          type="button"
          onClick={showSummary}
          className={`absolute left-1/2 top-2 z-[1] inline-flex min-h-8 max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 luxia-type-label-small shadow-[var(--luxia-shadow-sm)] [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
          style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", background: "var(--luxia-surface)", color: "var(--luxia-purple-70)" }}
          data-home-ai-summary-notice=""
        >
          <Check size={14} strokeWidth={2.5} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
          <span className="truncate">Earlier messages summarized</span>
          <ArrowUp size={14} aria-hidden className="shrink-0" />
          <span className="sr-only">: show the summary</span>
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
          const distance = log.scrollHeight - log.scrollTop - log.clientHeight;
          fromBottom.current = distance;
          stickToBottom.current = distance < 48;
          recordReadingAnchor(log);
          if (summaryNotice) {
            const card = log.querySelector<HTMLElement>("[data-home-ai-summary-card]");
            if (!card || card.getBoundingClientRect().bottom > log.getBoundingClientRect().top + 4) setSummaryNotice(false);
          }
        }}
        // Phones (hero column below 520px): a taller chat, since the composer box there has no frame of its own.
        // Its own region below the header: 16px margin + the list's 4px top padding + the header's 4px
        // bottom padding = 24px from the header controls to the first message; the scrollbar starts here.
        className={`luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical min-w-0 overflow-y-auto overscroll-contain [overflow-anchor:none] ${refined ? "px-4 py-4 sm:px-5" : "mt-4 px-1"} ${view === "expanded" ? "max-h-[min(560px,62vh)]" : "max-h-[min(280px,42vh)] @max-[519px]:max-h-[min(400px,50vh)]"}`}
        data-home-ai-log=""
      >
        {/* Follow-ups belong to the conversation: right under the latest answer, aligned with it. */}
        <LuxiaAiMessageList messages={messages} pending={pending} onFollowUp={onFollowUp} canRun={canRun} onRun={onRun} showAvatar={refined} avatar={refined ? ANSWER_AVATAR : undefined} summary={summary} onRemoveSummary={onRemoveSummary} renderAnswerFooter={renderAnswerFooter} />
      </div>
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
  summary = null,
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
  /** Optional actions under one answer (Project Chat's "Open in Writing Assistant", in the workspace and on Home). */
  renderAnswerFooter?: (message: LuxiaAssistantMessage) => ReactNode;
  /** Replaces the default star avatar (the refined Home card uses the Ask Luxia icon tile). */
  avatar?: ReactNode;
  /** Compact conversation: the covered messages fold behind this one summary card. */
  summary?: LuxiaAiConversationSummary | null;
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
  // The summary is cumulative: it folds messages[0..folded).
  const folded = summary ? Math.min(summary.coveredCount, messages.length) : 0;
  // Expanded for one summary only: a new summary (or another conversation) starts folded again.
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const showEarlier = Boolean(summary && expandedFor === summary.id);
  const earlierId = useId();
  const visible = folded > 0 && !showEarlier ? messages.slice(folded) : messages;
  return (
    <>
      <ol className="flex min-w-0 flex-col gap-3 py-1">
        {folded > 0 && summary ? (
          <li className="min-w-0" data-home-ai-summary="">
            <CompactionSummaryCard
              lines={summary.lines}
              count={folded}
              expanded={showEarlier}
              controlsId={earlierId}
              onToggle={() => setExpandedFor(showEarlier ? null : summary.id)}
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
 * Compact conversation summary: sits where the summarized messages were. One cumulative summary per
 * conversation, at most three one-line points, so the card stays short (about 120px); the original
 * messages stay saved and expand in place.
 */
function CompactionSummaryCard({
  lines,
  count,
  expanded,
  controlsId,
  onToggle,
  onRemove,
}: {
  lines: readonly string[];
  count: number;
  expanded: boolean;
  controlsId: string;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  return (
    <section
      aria-label="Summary of earlier messages"
      // A size container: on phone-width cards the two actions drop their last word to keep one row.
      className="@container/summary min-w-0 rounded-[14px] border px-3.5 py-2.5"
      style={{ borderColor: "var(--luxia-opacity-brand-secondary-16)", background: "var(--luxia-opacity-brand-secondary-04)" }}
      data-home-ai-summary-card=""
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <FoldVertical size={14} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
        <h4 className="min-w-0 truncate luxia-type-label-small" style={{ color: "var(--luxia-purple-70)" }}>Earlier messages summarized</h4>
        <LuxiaDemoBadge
          disclosure="Prototype summary, not written by a language model. Ask Luxia answers each question on its own."
          data-home-ai-summary-demo=""
        />
      </div>
      <ul
        className="mt-1 flex min-w-0 list-disc flex-col pl-5 luxia-type-body-dense marker:text-[var(--luxia-purple-50,#8E63EB)]"
        style={{ color: "var(--luxia-text-secondary)" }}
        data-home-ai-summary-group=""
      >
        {/* One line each (full text on hover and for screen readers): the card never grows tall. */}
        {lines.slice(0, 3).map((line) => <li key={line} className="truncate" title={line}>{line}</li>)}
      </ul>
      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={expanded ? controlsId : undefined}
          aria-label={expanded ? "Hide earlier messages" : `Show ${count} earlier ${count === 1 ? "message" : "messages"}`}
          className={`-ml-1 inline-flex min-h-7 items-center gap-1 whitespace-nowrap rounded-[6px] px-1 luxia-type-label-small hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
          style={{ color: "var(--luxia-purple-60)" }}
          data-home-ai-summary-toggle=""
        >
          {expanded ? "Hide earlier" : `Show ${count} earlier`}
          <span className="@max-[300px]/summary:hidden">{expanded || count !== 1 ? " messages" : " message"}</span>
          {expanded ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </button>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className={`inline-flex min-h-7 items-center whitespace-nowrap rounded-[6px] px-1 luxia-type-label-small hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
            style={{ color: "var(--luxia-text-secondary)" }}
            aria-label="Remove summary"
            data-home-ai-summary-remove=""
          >
            Remove<span className="@max-[220px]/summary:hidden">&nbsp;summary</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
