import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { BookOpen, Check, ChevronDown, FileText, ChevronLeft, ChevronRight, CircleAlert, Info, Layers, ListChecks, MessageSquare, Minus, MoreHorizontal, PanelRightClose, PanelRightOpen, Paperclip, Pencil, Plus, Sparkles, Trash2, Undo2, Wrench, X } from "lucide-react";
import { ENABLE_HOME_ASK_TOOLS, ENABLE_PERSISTENT_ASK_HEADING, ENABLE_REFINED_HOME_CHAT_CARD, ENABLE_UNIFIED_HOME_HISTORY } from "./homeAskLuxiaFlags";
import { SearchField } from "@/app/features/shared/SearchField";
import { formatHomeChatActivity } from "./homeBuilder/chatActivity";
import { Button } from "@/app/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import { luxiaToast } from "@/app/features/shared/luxiaToast";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/app/components/ui/command";
import { ChatSendButton } from "@/app/features/shared/ChatSendButton";
import { LuxiaAiIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { canCreateConstellation } from "@/app/features/permissions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { getConceptTools } from "@/app/features/tools-concept/demoMode";
import { isConceptToolUsable, setChatInstructions } from "@/app/features/tools-concept/conceptActions";
import { ConceptComposerChips, ConceptComposerPlus } from "@/app/features/tools-concept/ui/ConceptComposerPlus";
import { ChatInstructionsDialog } from "@/app/features/tools-concept/ui/ChatInstructionsDialog";
import { AgentDialog } from "@/app/features/tools-concept/ui/AgentDialog";
import { answerWithTools, chatKeyForAsk, toolCommand, withExplicitInvocation } from "@/app/features/tools-concept/conceptChat";
import { effectiveConceptTools } from "@/app/features/tools-concept/conceptActions";
import { getConceptState } from "@/app/features/tools-concept/conceptStore";
import { ConceptRunById } from "@/app/features/tools-concept/ui/ConceptRunById";
import { canCreateDashboard } from "@/app/features/project-overview/dashboardAccess";
import { ChatToolsControl } from "@/app/features/tools-concept/ui/ChatToolsControl";
import { HomeAssistantConversation, LuxiaDemoBadge, type HomeAssistantCompactState, type HomeAssistantView } from "./HomeAssistantConversation";
import {
  LUXIA_ASSISTANT_CONFIG,
  type LuxiaAssistantAbilities,
  type LuxiaAssistantActionId,
  type LuxiaAssistantMessage,
} from "./luxiaAssistant";
import {
  askLuxiaAi,
  compactLuxiaAiConversation,
  deleteLuxiaAiConversation,
  deleteLuxiaAiConversations,
  getLuxiaAiCompactAvailability,
  getLuxiaAiSummary,
  LUXIA_AI_ANSWER_DELAY_MS,
  matchesLuxiaAiConversation,
  removeLuxiaAiSummary,
  renameLuxiaAiConversation,
  restoreLuxiaAiSummary,
  setHomeLuxiaAiConversation,
  useLuxiaAiConversations,
} from "@/app/features/luxia-ai/conversationStore";
import { LuxiaAiDeleteDialog, LuxiaAiRenameDialog } from "@/app/features/luxia-ai/LuxiaAiDeleteDialog";
import type { HomeProjectCard } from "./types";
import { HomeProjectConversation, OpenFullChatButton, type HomeProjectChatController } from "./HomeProjectChat";
import { HomeAskContextIndicator, HomeAskContextPicker, type HomeAskPickerStep } from "./HomeAskContextPicker";
import type { KnowledgeContextOption } from "@/app/features/chat-context/ComposerContextRow";
import { ResponseActionButton } from "@/app/features/chat/ResponseActionsFooter";
import { isEligibleWritingAssistantContent } from "@/app/features/writing-assistant/chatHandoff";

export interface HomeContinueItem {
  id: string;
  /** Luxia AI conversations resume in the Home box; Project Chats and Galaxies open in their Project. */
  kind: "chat" | "galaxy" | "luxia-ai";
  /** Luxia AI only: the saved conversation to resume. */
  conversationId?: string;
  title: string;
  detail: string;
  /** Short time label shown on the chip; the full detail stays in its tooltip and label. */
  when?: string;
  projectName?: string;
  pinned?: boolean;
  onOpen: () => void;
}

interface HomeStartPanelProps {
  projects: HomeProjectCard[];
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  /** Projects to list first in the context menu (last chosen, then those of recent work). */
  recentProjectIds?: string[];
  /** Opens the existing New Chat flow scoped to the Project, carrying the typed question. */
  onAsk: (projectId: string, question: string) => void;
  /**
   * Inline Project Chat on Home (real chat state from App). When given, Project mode chats right
   * here — Project + Constellation/Galaxy selectors, real messages, "Open full chat" — and `onAsk`
   * is no longer used for sending.
   */
  projectChat?: (projectId: string) => HomeProjectChatController | null;
  onOpenConstellations?: (projectId: string) => void;
  continueItems: HomeContinueItem[];
  onViewAllWork: () => void;
  canCreateProject: boolean;
  onNewProject: () => void;
  /** Luxia AI: whose conversation this is, what this user may do, and the real destinations answers can open. */
  assistant: {
    sessionKey: string;
    abilities: LuxiaAssistantAbilities;
    actions: Partial<Record<Exclude<LuxiaAssistantActionId, "project-chat">, () => void>>;
  };
  /** Opens the Luxia AI workspace, on one saved conversation or a new one. */
  onOpenLuxiaAiWorkspace?: (conversationId: string | null) => void;
  /** The VerifAI access rule (a Project role + a usable Constellation). Gates VerifAI in the "+" menu. */
  canRunVerifai?: boolean;
  /** Project Chat's "Open in Writing Assistant" for Ask Luxia answers (the answer becomes a document). */
  onOpenInWritingAssistant?: (content: string) => void;
  /** [tools concept] The signed-in user, for saving a reusable configuration (Tools Concept Demo only). */
  conceptUserId?: string;
}

/** One "+" menu entry: runs `onSelect`, or shows why it isn't available (`hint` only = disabled). */
type PlusMenuAction = { onSelect?: () => void; hint: string };

const PLUS_ITEM = "items-start gap-2.5 py-2";
const REFINED_PLUS_ITEM = "items-center gap-2.5 rounded-[10px] px-2.5 py-2";

/**
 * The composer "+" menu (bottom-left, as in other chat apps): Attach file, then the Tools.
 * Built on the app's dropdown menu, so keyboard, Escape and focus return are the standard ones.
 */
function ComposerPlusMenu({ attachHint, askProject, verifai, onWritingAssistant, refined = false, className = "", conceptTools, onConceptTool }: {
  attachHint: string;
  /** "Ask Project": choose a Project, then its Galaxy or a Constellation, for this conversation. */
  askProject: PlusMenuAction;
  verifai: PlusMenuAction | null;
  onWritingAssistant?: () => void;
  /** Refined card: tinted round trigger, "Tools and attachments", one-line rows (hint only when unavailable). */
  refined?: boolean;
  /** Placement classes for the trigger (the narrow composer grid). */
  className?: string;
  /** [tools concept] Tools that can be added to a concept chat (Tools Concept Demo only). */
  conceptTools?: ReadonlyArray<{ id: string; name: string; summary: string }>;
  onConceptTool?: (toolId: string) => void;
}) {
  const row = (icon: ReactNode, label: string, hint: string, available = true) => refined ? (
    <>
      <span aria-hidden className="flex size-5 shrink-0 items-center justify-center" style={{ color: "var(--luxia-purple-60)" }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{label}</span>
        {available ? <span className="sr-only">{hint}</span> : <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{hint}</span>}
      </span>
    </>
  ) : (
    <>
      <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center" style={{ color: "var(--luxia-purple-60)" }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{label}</span>
        <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{hint}</span>
      </span>
    </>
  );
  // Ask Project and VerifAI open the context picker (or a dialog): focus goes there, not back to "+".
  const handOff = useRef(false);
  const handOffSelect = (action: PlusMenuAction) => (action.onSelect ? () => { handOff.current = true; action.onSelect?.(); } : undefined);
  return (
    <DropdownMenu>
      {/* Native tooltip (like the context chips): a Radix tooltip layer here would take Escape from the menu. */}
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={refined ? "Tools and attachments" : "Add files and tools"}
          title={refined ? "Tools and attachments" : "Add files and tools"}
          className={refined
            ? `inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-transparent bg-[var(--luxia-opacity-brand-secondary-08)] transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-12)] active:bg-[var(--luxia-opacity-brand-secondary-16)] data-[state=open]:border-[var(--luxia-opacity-brand-secondary-24)] data-[state=open]:bg-[var(--luxia-opacity-brand-secondary-12)] [@media(pointer:coarse)]:size-10 ${FOCUS_RING} ${className}`
            : `inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors hover:border-[var(--luxia-opacity-brand-secondary-24)] hover:bg-[var(--luxia-opacity-brand-secondary-08)] data-[state=open]:bg-[var(--luxia-opacity-brand-secondary-08)] @max-[519px]:size-9 [@media(pointer:coarse)]:size-10 ${FOCUS_RING}`}
          style={refined ? { color: "var(--luxia-purple-70)" } : { borderColor: "var(--luxia-border-default)", color: "var(--luxia-purple-70)" }}
          data-home-ask-plus=""
        >
          <Plus size={17} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} collisionPadding={16} className={refined ? "w-[min(240px,calc(100vw-32px))] rounded-[14px] p-1.5 shadow-[var(--luxia-shadow-md)]" : "w-[min(290px,calc(100vw-32px))] rounded-[14px] p-1.5"} data-home-ask-plus-menu=""
        onCloseAutoFocus={(event) => { if (handOff.current) { event.preventDefault(); handOff.current = false; } }}>
        <DropdownMenuItem disabled className={refined ? REFINED_PLUS_ITEM : PLUS_ITEM} data-home-ask-plus-item="attach">
          {row(<Paperclip size={16} />, "Attach files", attachHint, false)}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!askProject.onSelect} onSelect={handOffSelect(askProject)} className={refined ? REFINED_PLUS_ITEM : PLUS_ITEM} data-home-ask-plus-item="ask-project">
          {row(<LuxiaProjectsIcon size={16} color="currentColor" />, "Ask Project", askProject.hint, Boolean(askProject.onSelect))}
        </DropdownMenuItem>
        {verifai || onWritingAssistant ? (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuLabel className="px-2.5 pb-1 pt-1.5 luxia-type-caption font-bold uppercase tracking-[0.06em]" style={{ color: "var(--luxia-text-muted)" }} data-home-ask-plus-group="tools">
              Tools
            </DropdownMenuLabel>
          </>
        ) : null}
        {verifai ? (
          <DropdownMenuItem disabled={!verifai.onSelect} onSelect={handOffSelect(verifai)} className={refined ? REFINED_PLUS_ITEM : PLUS_ITEM} data-home-ask-plus-item="verifai">
            {row(<LuxiaToolIcon toolId="verifai" size={16} />, "VerifAI", verifai.hint, Boolean(verifai.onSelect))}
          </DropdownMenuItem>
        ) : null}
        {onWritingAssistant ? (
          <DropdownMenuItem onSelect={onWritingAssistant} className={refined ? REFINED_PLUS_ITEM : PLUS_ITEM} data-home-ask-plus-item="writing-assistant">
            {row(<LuxiaToolIcon toolId="writing-assistant" size={16} />, "Writing Assistant", "Opens the Writing Assistant workspace. Back returns here")}
          </DropdownMenuItem>
        ) : null}
        {conceptTools && conceptTools.length > 0 && onConceptTool ? (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuLabel className="px-2.5 pb-1 pt-1.5 luxia-type-caption font-bold uppercase tracking-[0.06em]" style={{ color: "var(--luxia-text-muted)" }} data-home-ask-plus-group="concept">
              Concept tools · this chat
            </DropdownMenuLabel>
            {conceptTools.map((tool) => (
              <DropdownMenuItem key={tool.id} onSelect={() => onConceptTool(tool.id)} className={refined ? REFINED_PLUS_ITEM : PLUS_ITEM} data-home-ask-plus-item={tool.id}>
                {row(<Wrench size={16} />, tool.name, tool.summary)}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const INK = "var(--luxia-purple-70)";
/** Refined composer box: a faint Luxia tint over the white surface (the typing field stays white). */
const COMPOSER_BOX_BG = "linear-gradient(var(--luxia-opacity-brand-secondary-04), var(--luxia-opacity-brand-secondary-04)), var(--luxia-surface)";
const SOFT_BORDER = "var(--luxia-opacity-brand-secondary-24)";
/** Composer focus motion: calm deceleration, no overshoot. */
const COMPOSER_EASE = "ease-[cubic-bezier(0.2,0,0,1)]";
/*
 * Wide layouts (hero area 900px and up): the Ask Luxia content column (identity row, conversation and
 * composer) is centred in the Ask Luxia card and takes the room available, up to the shared chat
 * maximum (--luxia-chat-content-max).
 * - History open: History takes 30% of the hero (280–420px), so the column keeps the composer's one-row
 *   width (520px and up) and fills the card beside it.
 * - History closed: the card spans the hero; the column widens up to the maximum, keeping 64px clear on
 *   each side for the History toggle in the card's corner, and the free space is shared evenly.
 * The column's width eases with the card (instant with reduced motion).
 */
const HOME_ASK_CONTENT_WIDTH = "@[900px]/homehero:mx-auto @[900px]/homehero:max-w-[min(var(--luxia-chat-content-max),100%)]";
const HOME_ASK_CONTENT_WIDTH_HISTORY_HIDDEN = "@[900px]/homehero:mx-auto @[900px]/homehero:max-w-[min(var(--luxia-chat-content-max),calc(100%-128px))]";
/*
 * Shared header geometry for the two Home columns (Ask Luxia hero, Conversations panel), so their headings
 * share one baseline: the same top inset on wide layouts and the same 40px row (the icon tile's height),
 * content vertically centred. The row's centre also meets the History toggle's (top-3, 32px tall).
 */
// 24px: the identity row breathes below the hero's top edge (the History toggle sits on the same row).
const HOME_HEADER_INSET = "@[900px]/homehero:pt-6";
const HOME_HEADER_ROW = "flex min-h-10 min-w-0 items-center gap-2.5";
/** One heading style for "Ask Luxia" and "Conversations". */
const HOME_HEADER_TITLE = "luxia-type-title-card";
const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
/** How long an Ask Luxia Undo stays available. */
const UNDO_TOAST_MS = 6000;

/** Phones: the composer and Send sit at the bottom of the screen, so Home Ask Luxia toasts show at the top. */
const TOAST_TOP_QUERY = "(max-width: 520px)";

/** Home Ask Luxia feedback in the Home Builder's toast style (Luxia-styled, Undo as the action). */
function homeAskToast({ id, title, description, undo }: { id: string; title: string; description?: string; undo?: () => void }) {
  const position = window.matchMedia(TOAST_TOP_QUERY).matches ? "top-center" as const : "bottom-right" as const;
  const common = { id, title, description, position, className: "luxia-home-undo-toast" };
  if (!undo) {
    luxiaToast.success(common);
    return;
  }
  luxiaToast.info({
    ...common,
    duration: UNDO_TOAST_MS,
    icon: <Undo2 size={16} strokeWidth={2.25} aria-hidden />,
    action: { label: "Undo", onClick: undo },
  });
}

/** Atmospheric light: a lavender-to-blue wash and a soft lower-left glow. Decorative only. */
function HeroBackdrop() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]" data-home-hero-backdrop="">
      <span
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(112deg, transparent 10%, var(--luxia-opacity-brand-tertiary-12) 42%, var(--luxia-opacity-brand-secondary-08) 62%, transparent 88%)",
        }}
      />
      <span
        className="absolute -bottom-48 -left-40 size-[480px] rounded-full"
        style={{ background: "radial-gradient(closest-side, var(--luxia-opacity-brand-secondary-12), transparent)" }}
      />
    </span>
  );
}

/** Starter-question icons, in the order of `suggestedQuestions` (what / how to start / tools). */
const STARTER_ICONS = [Sparkles, BookOpen, Layers] as const;

/**
 * The one Hide / Show history toggle. Same element, size and style in every state; anchored by the
 * caller to the hero area's top-right corner, so it never moves when History opens or closes and
 * keeps keyboard focus across toggles. Wide (two-column) layouts only: stacked layouts use the
 * "History (n)" disclosure instead.
 */
function HistoryToggle({ hidden, onToggle, className = "" }: { hidden: boolean; onToggle: () => void; className?: string }) {
  const label = hidden ? "Show history" : "Hide history";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!hidden}
      aria-controls="home-luxia-recents"
      aria-label={label}
      title={label}
      // One fixed size in both states (label always shown), so nothing shifts when it flips.
      className={`hidden h-8 w-[92px] shrink-0 items-center justify-center gap-1.5 rounded-[var(--luxia-radius-8)] border px-2.5 luxia-type-label-small transition-colors hover:border-[var(--luxia-opacity-brand-secondary-32)] @[900px]/homehero:inline-flex ${hidden ? 'border-[var(--luxia-border-default)] bg-[var(--luxia-surface)] text-[var(--luxia-text-secondary)] hover:bg-[var(--luxia-opacity-brand-secondary-04)] hover:text-[var(--luxia-purple-70)]' : 'border-[var(--luxia-opacity-brand-secondary-24)] bg-[var(--luxia-opacity-brand-secondary-08)] text-[var(--luxia-purple-70)] hover:bg-[var(--luxia-opacity-brand-secondary-12)]'} ${FOCUS_RING} ${className}`}
      data-home-history-toggle={hidden ? "show" : "hide"}
    >
      {hidden ? <PanelRightOpen size={16} aria-hidden /> : <PanelRightClose size={16} aria-hidden />}
      <span>History</span>
    </button>
  );
}

/** "No conversations yet": two overlapping chat bubbles in the brand tints. Decorative only. */
function RecentsEmptyIllustration() {
  return (
    <svg viewBox="0 0 120 96" aria-hidden focusable="false" className="h-[72px] w-auto @max-[519px]/homehero:h-12">
      <rect x="10" y="14" width="66" height="44" rx="12" style={{ fill: "var(--luxia-opacity-brand-secondary-08)", stroke: "var(--luxia-opacity-brand-secondary-32)" }} strokeWidth="2" />
      <path d="M24 58v12l12-12" style={{ fill: "var(--luxia-opacity-brand-secondary-08)", stroke: "var(--luxia-opacity-brand-secondary-32)" }} strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 30h40M22 42h26" style={{ stroke: "var(--luxia-opacity-brand-secondary-32)" }} strokeWidth="3" strokeLinecap="round" />
      <rect x="44" y="36" width="64" height="42" rx="12" style={{ fill: "var(--luxia-surface)", stroke: "var(--luxia-purple-50, #8E63EB)" }} strokeWidth="2" />
      <path d="M94 78v10l-10-10" style={{ fill: "var(--luxia-surface)", stroke: "var(--luxia-purple-50, #8E63EB)" }} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="64" cy="57" r="3" style={{ fill: "var(--luxia-purple-50, #8E63EB)" }} />
      <circle cx="76" cy="57" r="3" style={{ fill: "var(--luxia-purple-50, #8E63EB)" }} />
      <circle cx="88" cy="57" r="3" style={{ fill: "var(--luxia-purple-50, #8E63EB)" }} />
      <path d="M104 14l-4 10M114 22l-9 5" style={{ stroke: "var(--luxia-purple-50, #8E63EB)" }} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const SEGMENT =
  "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full border px-2.5 text-left transition-colors @max-[519px]:h-9 @max-[519px]:gap-1 @max-[519px]:px-2";
const SELECTED_CONTEXT = { background: "var(--luxia-opacity-brand-secondary-12)", borderColor: "var(--luxia-opacity-brand-secondary-24)", color: INK };
const OPTIONAL_CONTEXT = { background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" };
const OPTIONAL_HOVER = "hover:border-[var(--luxia-opacity-brand-secondary-24)] hover:bg-[var(--luxia-opacity-brand-secondary-04)]";
/*
 * Narrow composer (hero column below 520px, refined card): "+", the Ask Luxia mode and Send share one
 * row right under the input; the Project and Constellation/Galaxy chips get full-width rows below.
 * The wrappers become `contents`, so each control is placed in this grid directly.
 */
const NARROW_COMPOSER_GRID = "@max-[519px]:grid-cols-[auto_minmax(0,1fr)_auto] @max-[519px]:[grid-template-areas:'input_input_input'_'plus_mode_send'_'chips_chips_chips'_'chips2_chips2_chips2'_'status_status_status']";
const NARROW_MODE = "@max-[519px]:mt-2.5 @max-[519px]:justify-self-start @max-[519px]:[grid-area:mode]";
const NARROW_CHIP = "@max-[519px]:mt-2 @max-[519px]:w-full @max-[519px]:[grid-area:chips]";
const NARROW_CHIP_2 = "@max-[519px]:mt-2 @max-[519px]:w-full @max-[519px]:[grid-area:chips2]";
/** Narrow, with a conversation: the composer box loses its own frame (one nested surface fewer). */
const NARROW_COMPOSER_FLAT = "@max-[519px]:m-0! @max-[519px]:rounded-t-none! @max-[519px]:rounded-b-[19px]! @max-[519px]:border-x-0! @max-[519px]:border-b-0! @max-[519px]:px-3! @max-[519px]:pb-3! @max-[519px]:pt-3! @max-[519px]:shadow-none!";

/**
 * Fixed Home Hero: one question box. Luxia AI is the default and answers here on Home.
 * Ask Project (in the "+" menu) scopes the box to a Project's Galaxy or a Constellation,
 * answered by the real Project Chat inline.
 */
export function HomeStartPanel({
  projects,
  selectedProjectId,
  onSelectProject,
  recentProjectIds,
  onAsk,
  projectChat,
  onOpenConstellations,
  continueItems,
  onViewAllWork,
  canCreateProject,
  onNewProject,
  assistant,
  onOpenLuxiaAiWorkspace,
  canRunVerifai = false,
  onOpenInWritingAssistant,
  conceptUserId,
}: HomeStartPanelProps) {
  const project = projects.find((entry) => entry.id === selectedProjectId) ?? projects[0] ?? null;
  const [mode, setMode] = useState<"luxia-ai" | "project">("luxia-ai");
  const [question, setQuestion] = useState("");
  // The Home box shows one saved Luxia AI conversation (shared with the workspace and All conversations).
  const luxiaAi = useLuxiaAiConversations(assistant.sessionKey);
  const homeConversation = luxiaAi.homeConversationId
    ? luxiaAi.conversations.find((entry) => entry.id === luxiaAi.homeConversationId) ?? null
    : null;
  const messages: readonly LuxiaAssistantMessage[] = homeConversation?.messages ?? [];
  const pending = Boolean(homeConversation && luxiaAi.pendingIds.has(homeConversation.id));
  const [view, setView] = useState<HomeAssistantView>("open");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const aiMode = mode === "luxia-ai";
  const showStarters = aiMode && messages.length === 0 && !pending;
  const pc = !aiMode && project && projectChat ? projectChat(project.id) : null;
  const hasKnowledge = pc ? pc.options.length > 0 : Boolean(project && project.constellationCount > 0);
  const canAsk = aiMode
    ? Boolean(question.trim()) && !pending
    : pc ? Boolean(pc.knowledge && pc.draft.trim()) : Boolean(project && hasKnowledge);
  const inlineConversation = (aiMode && messages.length > 0) || Boolean(pc && pc.messageCount > 0);
  // [home refinements] see homeAskLuxiaFlags.ts
  const refined = ENABLE_REFINED_HOME_CHAT_CARD;
  const aiConversation = aiMode && messages.length > 0;
  const persistentHeading = ENABLE_PERSISTENT_ASK_HEADING && aiConversation;
  /** Refined card with an Ask Luxia conversation: header / messages / composer are full-bleed regions. */
  const cardRegions = refined && aiConversation;
  const canAddKnowledge = Boolean(project && onOpenConstellations && canCreateConstellation(project.viewerProjectRole));
  const sendLabel = aiMode
    ? LUXIA_ASSISTANT_CONFIG.displayName
    : pc && project ? `Send to ${project.name}`
    : !project ? "Ask" : question.trim() ? `Ask in ${project.name}` : `Start a Chat in ${project.name}`;

  // Below the composer: the starters, before the first message only. Follow-ups live in the conversation.
  const suggestions: readonly string[] = showStarters ? LUXIA_ASSISTANT_CONFIG.suggestedQuestions : [];

  /*
   * Ask Project (in the "+" menu): a two-step picker (Project, then its Galaxy or a Constellation).
   * Nothing is chosen for the user. Committing a context moves the composer onto the real Project Chat
   * pipeline for that Project (App's HomeProjectChatController); removing it returns to Luxia AI.
   * A pending Tool (VerifAI) runs once an eligible context is chosen.
   */
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<HomeAskPickerStep>("project");
  const [pendingTool, setPendingTool] = useState<"verifai" | null>(null);
  function openPicker(step: HomeAskPickerStep, tool: "verifai" | null = null) {
    setPickerStep(step);
    setPendingTool(tool);
    // Opened from the "+" menu: open after the menu has closed.
    window.setTimeout(() => setPickerOpen(true), 0);
  }
  function onPickerOpenChange(next: boolean) {
    setPickerOpen(next);
    if (!next) setPendingTool((tool) => (tool && !pickerCommitted.current ? null : tool));
    pickerCommitted.current = false;
  }
  const pickerCommitted = useRef(false);
  function commitContext(projectId: string, option: KnowledgeContextOption) {
    const target = projectChat ? projectChat(projectId) : null;
    // Access is re-checked by App (null = no explicit Project role); the option list is App's accessible one.
    if (!target || !target.options.some((entry) => entry.id === option.id && entry.kind === option.kind)) {
      homeAskToast({ id: "home-ask-context-unavailable", title: "That context isn't available", description: "Choose another Project or Constellation." });
      return;
    }
    // The draft follows the context once App has applied the new knowledge (see the effect below).
    const carried = aiMode ? question : pc && pc.projectId !== projectId ? pc.draft : "";
    onSelectProject(projectId);
    if (!(target.knowledge && target.knowledge.id === option.id && target.knowledge.kind === option.kind)) target.onSelectKnowledge(option);
    if (carried.trim()) {
      setCarriedDraft({ projectId, text: carried, from: aiMode ? "ai" : pc?.projectId ?? null });
    }
    setMode("project");
    pickerCommitted.current = true;
    setPickerOpen(false);
    window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }
  /** A draft moving into the newly chosen context; only into an empty draft, so nothing is overwritten. */
  const [carriedDraft, setCarriedDraft] = useState<{ projectId: string; text: string; from: string | null } | null>(null);
  useEffect(() => {
    if (!carriedDraft || !pc || pc.projectId !== carriedDraft.projectId || !pc.knowledge) return;
    const { text, from } = carriedDraft;
    setCarriedDraft(null);
    if (pc.draft.trim()) return;
    pc.onDraftChange(text);
    if (from === "ai") setQuestion("");
    else if (from && projectChat) projectChat(from)?.onDraftChange("");
  }, [carriedDraft, pc?.projectId, pc?.knowledge?.id, pc?.draft]);
  function removeContext() {
    if (pc && pc.draft.trim() && !question.trim()) {
      setQuestion(pc.draft);
      pc.onDraftChange("");
    }
    setMode("luxia-ai");
    setPendingTool(null);
    window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }
  // VerifAI chosen before a context: runs Project Chat's Verify Review here once knowledge is set.
  useEffect(() => {
    if (pendingTool !== "verifai" || pickerOpen || !pc?.knowledge || !pc.onVerify) return;
    setPendingTool(null);
    pc.onVerify();
  }, [pendingTool, pickerOpen, pc?.knowledge?.id, pc?.onVerify]);
  // The Project left this user's accessible list (or lost access): back to general Ask Luxia.
  useEffect(() => {
    if (!aiMode && (!project || !pc)) setMode("luxia-ai");
  }, [aiMode, project?.id, Boolean(pc)]);

  /*
   * The context and the Ask Luxia draft survive leaving Home (e.g. Writing Assistant, then Back) for
   * this user, this tab session only. Project Chat drafts already live in App's chat state.
   */
  const contextKey = `luxia-home-ask-context:v1:${assistant.sessionKey}`;
  const draftKey = `luxia-home-ask-draft:v1:${assistant.sessionKey}`;
  const restoredKey = useRef<string | null>(null);
  useEffect(() => {
    restoredKey.current = assistant.sessionKey;
    let storedProject: string | null = null;
    let storedDraft = "";
    try {
      storedProject = window.sessionStorage.getItem(contextKey);
      storedDraft = window.sessionStorage.getItem(draftKey) ?? "";
    } catch {
      // Storage unavailable: start fresh.
    }
    setQuestion(storedDraft);
    if (storedProject && projects.some((entry) => entry.id === storedProject) && projectChat?.(storedProject)) {
      onSelectProject(storedProject);
      setMode("project");
    } else {
      setMode("luxia-ai");
    }
  }, [assistant.sessionKey]);
  useEffect(() => {
    if (restoredKey.current !== assistant.sessionKey) return;
    try {
      if (!aiMode && project) window.sessionStorage.setItem(contextKey, project.id);
      else window.sessionStorage.removeItem(contextKey);
      if (question) window.sessionStorage.setItem(draftKey, question);
      else window.sessionStorage.removeItem(draftKey);
    } catch {
      // Storage unavailable: the context still applies to this page.
    }
  }, [aiMode, project?.id, question, contextKey, draftKey]);

  /*
   * "+" menu: what this context and this user can really do. VerifAI always runs here, in Project
   * Chat's Verify Review dialog for the chosen Project and Constellation/Galaxy (its own access rule);
   * without a context the user is guided to choose an eligible one first. Hidden when the user can't run it.
   */
  const plusAskProject: PlusMenuAction = projects.length > 0 && projectChat
    ? { onSelect: () => openPicker("project"), hint: "Choose a Project, then its Galaxy or a Constellation" }
    : { hint: canCreateProject ? "Create a Project first" : "Ask an admin to invite you to a Project" };
  // [tools concept] Tools Concept Demo: Chat-level concept Tools from "+" start a concept Ask Luxia session.
  const conceptState = useToolsConcept();
  const conceptPlusTools = conceptState
    ? getConceptTools().filter((tool) => tool.supportedScopes.includes("chat") && isConceptToolUsable(conceptState, tool.id))
    : [];
  // [tools concept] Universal composer (demo only): the same "+" and active-state chips as every chat.
  const conceptAskKey = chatKeyForAsk(homeConversation?.id ?? "home");
  const [conceptDialog, setConceptDialog] = useState<"instructions" | "save" | null>(null);
  const [conceptToolsOpen, setConceptToolsOpen] = useState(false);
  const conceptOriginName = (() => {
    const link = conceptState?.conversationAgents[conceptAskKey];
    if (!link || link.ref.kind !== "personal") return null;
    const agentId = link.ref.agentId;
    return conceptState?.agents.find((agent) => agent.id === agentId)?.name ?? null;
  })();
  const conceptSavePrefill = conceptState ? {
    name: homeConversation?.title ? `${homeConversation.title}` : "Ask Luxia configuration",
    tools: (conceptState.activation.chat[conceptAskKey] ?? []).map((toolId) => ({ toolId, guidance: conceptState.chatToolGuidance[conceptAskKey]?.[toolId] ?? "" })),
    instructions: conceptState.chatInstructions[conceptAskKey] ?? "",
    context: !aiMode && project && pc?.knowledge
      ? { projectId: project.id, kind: pc.knowledge.kind === "galaxy" ? "galaxy" as const : "constellation" as const, id: pc.knowledge.kind === "galaxy" ? project.id : pc.knowledge.id, label: pc.knowledge.label }
      : undefined,
    createdFrom: "ask-luxia" as const,
  } : undefined;
  /** "+" → a Tool: ask for it explicitly in the message ("@tool"), the same as typing "@". */
  const startConceptChatWithTool = (toolId: string) => {
    const tool = conceptPlusTools.find((entry) => entry.id === toolId);
    if (!tool) return;
    const current = pc ? pc.draft : question;
    const next = `${toolCommand(tool.name)} ${current}`.trimEnd() + " ";
    if (pc) pc.onDraftChange(next); else setQuestion(next);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const plusVerifai: PlusMenuAction | null = aiMode
    ? (canRunVerifai && projects.length > 0 && projectChat ? { onSelect: () => openPicker("project", "verifai"), hint: "Choose a Project and Constellation, then check a document here" } : null)
    : pc && pc.options.length > 0
      ? (pc.onVerify ? { onSelect: pc.onVerify, hint: "Check a document in this chat" } : { onSelect: () => openPicker("knowledge", "verifai"), hint: "Choose a Constellation or Galaxy first" })
      : null;

  /*
   * Compact conversation (simulated, non-destructive): after the usual answer delay the store replaces
   * the conversation's summary with one cumulative summary; every message stays. A failed save changes
   * nothing and offers Retry. Undo (compact) and Undo (remove) put back exactly the previous summary.
   */
  const [compactState, setCompactState] = useState<HomeAssistantCompactState>("idle");
  const [compactAnnouncement, setCompactAnnouncement] = useState("");
  /** Increases after each successful compaction (drives the brief inline status in the chat). */
  const [compactedKey, setCompactedKey] = useState(0);
  const compactTimer = useRef<number | null>(null);
  const homeConversationId = homeConversation?.id ?? null;
  const homeSummary = homeConversation ? getLuxiaAiSummary(homeConversation) : null;
  const compactAvailability = homeConversation ? getLuxiaAiCompactAvailability(homeConversation) : { ready: false, exchangesNeeded: 0 };
  useEffect(() => {
    // Another conversation in the box: any running compaction and its message belong to the old one.
    setCompactState("idle");
    setCompactAnnouncement("");
    return () => {
      if (compactTimer.current !== null) window.clearTimeout(compactTimer.current);
      compactTimer.current = null;
    };
  }, [homeConversationId]);
  function compactConversation(retry = false) {
    const conversationId = homeConversationId;
    if (!conversationId || compactTimer.current !== null) return;
    const owner = assistant.sessionKey;
    setCompactState(retry ? "retrying" : "compacting");
    setCompactAnnouncement("");
    compactTimer.current = window.setTimeout(() => {
      compactTimer.current = null;
      const result = compactLuxiaAiConversation(owner, conversationId);
      if (result.ok) {
        setCompactState("idle");
        setCompactedKey((key) => key + 1);
        setCompactAnnouncement("Conversation compacted. Earlier messages are summarized; all messages are kept.");
        homeAskToast({
          id: "luxia-ai-compacted",
          title: "Conversation compacted",
          description: "Earlier messages are summarized. Nothing was deleted.",
          undo: () => {
            if (!restoreLuxiaAiSummary(owner, conversationId, result.previous)) return;
            setCompactAnnouncement(result.previous ? "Previous summary restored." : "Summary removed. All messages are shown.");
          },
        });
        return;
      }
      if (result.reason === "save-failed") {
        setCompactState(retry ? "error-again" : "error");
        setCompactAnnouncement("");
        return;
      }
      setCompactState("idle");
    }, LUXIA_AI_ANSWER_DELAY_MS);
  }
  function removeSummary() {
    const conversationId = homeConversationId;
    if (!conversationId) return;
    const owner = assistant.sessionKey;
    const removed = removeLuxiaAiSummary(owner, conversationId);
    if (!removed) return;
    setCompactAnnouncement("Summary removed. All messages are shown.");
    homeAskToast({
      id: "luxia-ai-summary-removed",
      title: "Summary removed",
      description: "All messages are shown. Nothing was deleted.",
      undo: () => {
        if (restoreLuxiaAiSummary(owner, conversationId, removed)) setCompactAnnouncement("Summary restored.");
      },
    });
    // The button is gone: continue in the composer.
    window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  /** [tools concept] The conversation's Tools (its own, plus ones added before it started) answer when they match. */
  function conceptAskAnswer(question: string, conversationId: string): { text: string; toolRunId?: string } | null {
    const state = getConceptState();
    if (!state) return null;
    const context = { projectId: !aiMode && project ? project.id : null, constellationId: pc?.knowledge?.kind === "constellation" ? pc.knowledge.id : null };
    const seen = new Set<string>();
    const tools = [
      ...effectiveConceptTools(state, { ...context, chatKey: chatKeyForAsk(conversationId) }),
      ...effectiveConceptTools(state, { ...context, chatKey: chatKeyForAsk("home") }),
    ].filter((entry) => (seen.has(entry.tool.id) ? false : (seen.add(entry.tool.id), true)));
    const turnTools = withExplicitInvocation(tools, question);
    if (turnTools.length === 0) return null;
    const answer = answerWithTools({ chatKey: chatKeyForAsk(conversationId), text: question, tools: turnTools });
    return answer.runId ? { text: answer.text, toolRunId: answer.runId } : null;
  }

  function askAssistant(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    // A new question (typed or a follow-up) moves on from a failed compaction: its message no longer applies.
    setCompactState((state) => (state === "error" || state === "error-again" ? "idle" : state));
    // Continues the Home box's conversation (a fresh box starts a new one).
    askLuxiaAi(assistant.sessionKey, luxiaAi.homeConversationId, trimmed, assistant.abilities, {
      forHome: true,
      // [tools concept] With Tools in this conversation, a matching question runs a simulated Tool here.
      ...(conceptState ? { answer: conceptAskAnswer } : {}),
    });
    setQuestion("");
    setView((current) => (current === "collapsed" ? "open" : current));
    inputRef.current?.focus();
  }

  /**
   * "New conversation" starts a fresh box. The current conversation is saved (Luxia AI workspace,
   * All conversations, Continue), so nothing is lost; Undo brings it back into the box.
   */
  function requestNewConversation() {
    const previous = homeConversation?.id ?? null;
    setHomeLuxiaAiConversation(assistant.sessionKey, null);
    setView("open");
    inputRef.current?.focus();
    if (!previous) return;
    homeAskToast({
      id: "luxia-ai-new-conversation",
      title: "New chat started",
      description: `Your previous conversation is saved in ${ENABLE_UNIFIED_HOME_HISTORY ? "History" : "Recent Ask Luxia conversations"}.`,
      undo: () => { setHomeLuxiaAiConversation(assistant.sessionKey, previous); setView("open"); },
    });
  }

  /** Continue: a Luxia AI conversation resumes right here, in the Home box. */
  function resumeLuxiaAiConversation(conversationId: string) {
    setHomeLuxiaAiConversation(assistant.sessionKey, conversationId);
    setMode("luxia-ai");
    setView("open");
    window.requestAnimationFrame(() => {
      const composer = inputRef.current?.closest<HTMLElement>("[data-home-ask-composer]");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      composer?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      inputRef.current?.focus({ preventScroll: true });
    });
  }

  /*
   * Hide / Show history: collapses only the History panel (wide two-column layout only). A view
   * preference: nothing is deleted, the conversation and composer are untouched. An explicit choice
   * is remembered per user in this browser ("1" hidden, "0" shown) and always wins. Without one,
   * History starts hidden while there are no Ask Luxia conversations and shows from the first one.
   */
  const historyKey = `luxia-home-history-hidden:v1:${assistant.sessionKey}`;
  const readHistoryPref = (): "hidden" | "shown" | null => {
    try {
      const stored = window.localStorage.getItem(historyKey);
      return stored === "1" ? "hidden" : stored === "0" ? "shown" : null;
    } catch {
      return null;
    }
  };
  const [historyPref, setHistoryPref] = useState(readHistoryPref);
  // Another user's Home: their own stored choice applies.
  useEffect(() => { setHistoryPref(readHistoryPref()); }, [historyKey]);
  const conversationCount = luxiaAi.conversations.length;
  const historyHidden = historyPref ? historyPref === "hidden" : conversationCount === 0;
  /** Stacked layouts (below 900px): History is a "History (n)" disclosure, closed by default. */
  const [stackedHistoryOpen, setStackedHistoryOpen] = useState(false);
  // Toggling History eases the hero card's and the content column's widths together (instant with reduced
  // motion). Nothing remounts: focus and draft are kept; the conversation keeps the reader's place.
  function setHistoryVisibility(hidden: boolean) {
    setHistoryPref(hidden ? "hidden" : "shown");
    try {
      window.localStorage.setItem(historyKey, hidden ? "1" : "0");
    } catch {
      // Storage unavailable: the choice still applies to this page.
    }
    // One persistent toggle: it keeps keyboard focus itself, nothing to move.
  }

  /*
   * History panel modes, on Home: "recent" = the latest five (Home's existing list); "all" = every
   * saved Ask Luxia conversation with search over titles and messages (the store's own matcher).
   * Same store as the Ask Luxia workspace, so open/rename/delete here show up there too.
   */
  const [historyAll, setHistoryAll] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  function setHistoryMode(all: boolean) {
    setHistoryAll(all);
    if (!all) {
      setHistoryQuery("");
      exitSelection();
    }
  }

  /*
   * Select mode (All conversations): a set of conversation IDs. Selections survive search changes, so
   * the count includes selected conversations the current search hides (and says so). "Select all"
   * acts on the current results only; "Deselect all" clears everything, hidden ones included. Bulk
   * delete removes exactly these IDs, after one confirmation.
   */
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  function exitSelection() {
    setSelecting(false);
    setSelectedIds(new Set());
  }
  function toggleSelected(conversationId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(conversationId)) next.delete(conversationId);
      else next.add(conversationId);
      return next;
    });
  }
  const allConversationItems = (() => {
    const query = historyQuery.trim();
    const items = luxiaAi.conversations
      .filter((conversation) => matchesLuxiaAiConversation(conversation, query))
      .map((conversation) => ({
        conversationId: conversation.id,
        title: conversation.title,
        when: formatHomeChatActivity(conversation.updatedAt, undefined)?.short,
      }));
    return { items, total: luxiaAi.conversations.length };
  })();
  // Unified history: one list of every saved conversation (newest activity first, the store's order).
  const showAll = ENABLE_UNIFIED_HOME_HISTORY || historyAll;
  /** One or two saved conversations, no search or selection: the panel shows a quiet note below them. */
  const fewHistoryItems = luxiaAi.conversations.length > 0 && luxiaAi.conversations.length <= 2 && !historyQuery.trim() && !selecting;
  const panelItems = showAll
    ? allConversationItems.items
    : continueItems.map((item) => ({ conversationId: item.conversationId ?? item.id, title: item.title, when: item.when }));
  // Only IDs that still exist count (a conversation deleted elsewhere drops out of the selection).
  const existingIds = new Set(luxiaAi.conversations.map((conversation) => conversation.id));
  const selected = [...selectedIds].filter((conversationId) => existingIds.has(conversationId));
  const visibleIds = allConversationItems.items.map((item) => item.conversationId);
  const visibleIdSet = new Set(visibleIds);
  const selectedHidden = selected.filter((conversationId) => !visibleIdSet.has(conversationId)).length;
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((conversationId) => selectedIds.has(conversationId));
  const someVisibleSelected = visibleIds.some((conversationId) => selectedIds.has(conversationId));
  function toggleSelectAllVisible() {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (allVisibleSelected) visibleIds.forEach((conversationId) => next.delete(conversationId));
      else visibleIds.forEach((conversationId) => next.add(conversationId));
      return next;
    });
  }
  function confirmBulkDelete() {
    const count = selected.length;
    deleteLuxiaAiConversations(assistant.sessionKey, selected);
    setBulkDeleteOpen(false);
    exitSelection();
    homeAskToast({ id: "luxia-ai-bulk-deleted", title: `${count} ${count === 1 ? "conversation" : "conversations"} deleted` });
    window.requestAnimationFrame(() => {
      const nav = recentsRef.current;
      // Never onto a control that changes state (View all / Show recent, Select): a repeated Enter or
      // Space there would switch the panel. Next card, else the panel heading (focusable, inert).
      (nav?.querySelector<HTMLElement>("[data-home-continue-item]") ?? document.getElementById("home-continue-title"))?.focus();
    });
  }

  /** Rename from Home: the store's rename (same as the workspace), with its dialog's rules. */
  const [renamingRecent, setRenamingRecent] = useState<{ id: string; title: string } | null>(null);
  /** Set by a ⋯ menu item that opens a dialog, so the closing menu doesn't pull focus back to ⋯. */
  const menuOpenedDialogRef = useRef(false);
  const [renameValue, setRenameValue] = useState("");
  function confirmRenameRecent() {
    if (!renamingRecent || !renameValue.trim()) return;
    renameLuxiaAiConversation(assistant.sessionKey, renamingRecent.id, renameValue);
    setRenamingRecent(null);
    homeAskToast({ id: "luxia-ai-renamed", title: "Conversation renamed" });
  }

  /** Recent conversations: Delete asks with the workspace's own confirmation, then uses its delete. */
  const [deletingRecent, setDeletingRecent] = useState<{ id: string; title: string } | null>(null);
  const recentsRef = useRef<HTMLElement>(null);
  function confirmDeleteRecent() {
    if (!deletingRecent) return;
    deleteLuxiaAiConversation(assistant.sessionKey, deletingRecent.id);
    setDeletingRecent(null);
    homeAskToast({ id: "luxia-ai-deleted", title: "Conversation deleted" });
    // The X that opened the dialog is gone: continue from the first remaining card, or "View all".
    window.requestAnimationFrame(() => {
      const nav = recentsRef.current;
      (nav?.querySelector<HTMLElement>("[data-home-continue-item]") ?? document.getElementById("home-continue-title"))?.focus();
    });
  }

  function canRun(action: LuxiaAssistantActionId) {
    return action === "project-chat" ? projects.length > 0 : Boolean(assistant.actions[action]);
  }

  function run(action: LuxiaAssistantActionId) {
    if (action === "project-chat") {
      openPicker("project");
      return;
    }
    assistant.actions[action]?.();
  }

  const draft = pc ? pc.draft : question;
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    // Short drafts keep height:auto so the CSS min-height (compact or focused) sets the size and
    // animates; a px height is only locked in once the text is taller than that.
    input.style.height = "auto";
    if (input.scrollHeight > input.clientHeight) input.style.height = `${Math.min(input.scrollHeight, 168)}px`;
  }, [draft, showStarters, aiMode]);

  /*
   * Focus state of the composer. Radix popovers render outside the card, but React focus events
   * still bubble to it, so moving into them keeps the composer active. When focus really leaves,
   * the collapse waits for the pointer or key to be released, so the content below never moves
   * between press and release (a click on a Recent conversation lands where it was aimed).
   */
  const [composerActive, setComposerActive] = useState(false);
  const releaseCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => releaseCleanup.current?.(), []);
  const insideComposer = (node: Element | null, card: HTMLElement) =>
    Boolean(node && (card.contains(node) || node.closest("[data-radix-popper-content-wrapper]")));
  function onComposerFocus() {
    releaseCleanup.current?.();
    setComposerActive(true);
  }
  function onComposerBlur(event: FocusEvent<HTMLDivElement>) {
    const card = event.currentTarget;
    if (insideComposer(event.relatedTarget as Element | null, card)) return;
    releaseCleanup.current?.();
    const settle = () => {
      releaseCleanup.current?.();
      setComposerActive(insideComposer(document.activeElement, card));
    };
    // Keyboard (Tab), programmatic blur, closing the mobile keyboard: nothing is pressed, settle now.
    if (!document.querySelector(":active")) {
      setComposerActive(false);
      return;
    }
    const events = ["mouseup", "touchend"] as const;
    events.forEach((type) => document.addEventListener(type, settle, true));
    releaseCleanup.current = () => {
      events.forEach((type) => document.removeEventListener(type, settle, true));
      releaseCleanup.current = null;
    };
  }
  const inputEnabled = aiMode || Boolean(project);
  const composerHighlighted = composerActive && inputEnabled;
  // The writing area grows on focus and keeps that size while a draft exists. Not while an inline
  // conversation is open: there the space belongs to the messages.
  const composerExpanded = (composerActive || draft.length > 0) && inputEnabled && !inlineConversation;

  function ask() {
    if (aiMode) {
      askAssistant(question);
      return;
    }
    if (!project || !canAsk) return;
    if (pc) {
      pc.onSend();
      inputRef.current?.focus();
      return;
    }
    onAsk(project.id, question.trim());
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask();
    }
  }

  const placeholder = aiMode
    ? `${LUXIA_ASSISTANT_CONFIG.displayName} about using Luxia…`
    : !project
      ? "Projects hold the documents and data Luxia answers from."
      : pc && hasKnowledge && !pc.knowledge
        ? "Choose a Constellation or Galaxy, then ask your question"
        : hasKnowledge
        ? `Ask a question about ${project.name}…`
        : "Type your question";

  return (
    <section
      aria-labelledby="home-start-title"
      data-home-start-panel=""
      data-home-hero="composer"
      className="@container/homehero relative mb-8 min-w-0"
    >
      {/* Two columns on wide panels (Ask Luxia, History at 30% within 280–420px), stacked below 900px. */}
      {/* History hidden (wide only): the right track eases to zero and the hero card takes the full width;
          its content column widens up to the shared chat maximum, centred (HOME_ASK_CONTENT_WIDTH). */}
      <div
        className={`grid min-w-0 items-stretch gap-5 transition-[grid-template-columns,column-gap] duration-300 ${COMPOSER_EASE} motion-reduce:transition-none ${historyHidden
          ? "@[900px]/homehero:grid-cols-[minmax(0,1fr)_minmax(0,0px)] @[900px]/homehero:gap-x-0"
          : "@[900px]/homehero:grid-cols-[minmax(0,1fr)_minmax(0,clamp(280px,30%,420px))] @[900px]/homehero:gap-x-6"}`}
        data-home-hero-grid=""
        data-history-hidden={historyHidden ? "" : undefined}
      >
      <div
        className={`relative isolate min-w-0 rounded-[24px] border px-4 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-7 @[900px]/homehero:px-10 ${HOME_HEADER_INSET}`}
        style={{
          borderColor: SOFT_BORDER,
          background: [
            "radial-gradient(110% 130% at 100% 0%, var(--luxia-opacity-brand-tertiary-24) 0%, transparent 50%)",
            "radial-gradient(90% 120% at 0% 100%, var(--luxia-opacity-brand-secondary-16) 0%, transparent 58%)",
            "linear-gradient(var(--luxia-opacity-brand-secondary-04), var(--luxia-opacity-brand-secondary-04))",
            "var(--luxia-surface)",
          ].join(", "),
          boxShadow: "var(--luxia-shadow-sm)",
        }}
        data-home-hero-main=""
      >
      <HeroBackdrop />
      <div
        className={`@container relative min-w-0 transition-[max-width] duration-300 ${COMPOSER_EASE} motion-reduce:transition-none ${historyHidden ? HOME_ASK_CONTENT_WIDTH_HISTORY_HIDDEN : HOME_ASK_CONTENT_WIDTH}`}
        data-home-hero-column=""
      >
        {/* Empty state: name, heading and one line of guidance lead. Once a conversation shows, its own
            header names the chat and these step aside (the heading stays for screen readers). */}
        {persistentHeading ? (
          // Active conversation: a compact section heading stays above the card (the card names the chat).
          // Same row as the empty state's identity (icon · heading · Demo, centred); the description sits
          // under the heading in the second column of the grid.
          <div className="mb-4 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2.5" data-home-hero-compact="">
            <span
              aria-hidden
              className="row-span-1 flex size-10 shrink-0 items-center justify-center self-center rounded-[12px] border"
              style={{ background: "var(--luxia-opacity-brand-secondary-08)", borderColor: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}
            >
              <LuxiaAiIcon size={20} color="currentColor" />
            </span>
            <div className="contents">
              <div className={`${HOME_HEADER_ROW} gap-x-2`} data-home-header-row="hero">
                <h2 id="home-start-title" className={HOME_HEADER_TITLE} style={{ color: INK }} data-home-header-title="">{LUXIA_ASSISTANT_CONFIG.displayName}</h2>
                <LuxiaDemoBadge disclosure={LUXIA_ASSISTANT_CONFIG.disclosure} data-home-hero-demo="" />
              </div>
              <p className="col-start-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }} data-home-hero-description="">
                Your guide to exploring and using Luxia.
              </p>
            </div>
          </div>
        ) : null}
        {!inlineConversation ? (
          <div className={`mb-4 ${HOME_HEADER_ROW}`} data-home-hero-identity="" data-home-header-row="hero">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border"
              style={{ background: "var(--luxia-opacity-brand-secondary-08)", borderColor: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}
            >
              <LuxiaAiIcon size={20} color="currentColor" />
            </span>
            <span className={HOME_HEADER_TITLE} style={{ color: INK }} data-home-header-title="">{LUXIA_ASSISTANT_CONFIG.displayName}</span>
            {aiMode ? <LuxiaDemoBadge disclosure={LUXIA_ASSISTANT_CONFIG.disclosure} data-home-hero-demo="" /> : null}
          </div>
        ) : null}
        {persistentHeading ? null : <h2
          id="home-start-title"
          className={inlineConversation ? "sr-only" : "luxia-type-heading-h2 max-w-[640px]"}
          style={inlineConversation ? undefined : { color: INK, fontSize: "clamp(24px, 1vw + 16px, 32px)", lineHeight: 1.2, letterSpacing: "-0.01em" }}
        >
          {aiMode || project ? "What would you like to find out?" : "You're not in a Project yet"}
        </h2>}
        {!inlineConversation ? (
          <p className="mt-2 max-w-[600px] luxia-type-body-default" style={{ color: "var(--luxia-text-secondary)" }} data-home-hero-description="">
            {aiMode
              ? "Get instant answers, explore capabilities, and learn how to make the most of Luxia."
              : project
                ? "Ask about a Project's documents and data. Answers only use the knowledge of the Project you choose."
                : "Projects hold the documents and data Luxia answers from."}
          </p>
        ) : null}

        {(
        <HomeAskContextPicker
          open={pickerOpen}
          onOpenChange={onPickerOpenChange}
          initialStep={pickerStep}
          projects={projects}
          recentProjectIds={recentProjectIds}
          activeProjectId={!aiMode && project ? project.id : null}
          activeKnowledgeId={pc?.knowledge?.id ?? null}
          projectChat={(projectId) => (projectChat ? projectChat(projectId) : null)}
          canAddKnowledge={(projectId) => Boolean(onOpenConstellations && canCreateConstellation(projects.find((entry) => entry.id === projectId)?.viewerProjectRole))}
          onAddKnowledge={onOpenConstellations}
          onCommit={commitContext}
        >
        <div
          // scroll-mt: when the app scrolls the chat into view (resume, expand), phones (< 768px, where the
          // shared navigation opener floats top-left) stop it below that button instead of under it.
          className={`${inlineConversation ? "" : "mt-6 "}min-w-0 scroll-mt-4 rounded-[20px] border transition-[border-color,box-shadow] duration-200 ${COMPOSER_EASE} motion-reduce:transition-none max-md:scroll-mt-[68px] ${cardRegions ? "p-0" : refined ? "p-2.5 sm:p-3" : "px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-4"}`}
          style={{
            // Refined, no conversation: the card IS the composer box (tinted), so there is one border only.
            background: refined && !inlineConversation ? COMPOSER_BOX_BG : "var(--luxia-surface)",
            borderColor: composerHighlighted && !cardRegions ? "var(--luxia-border-focus)" : SOFT_BORDER,
            boxShadow: composerHighlighted && !cardRegions
              ? "0 0 0 3px var(--luxia-opacity-brand-secondary-12), var(--luxia-shadow-md)"
              : "var(--luxia-shadow-md)",
            }}
          onFocus={onComposerFocus}
          onBlur={onComposerBlur}
          data-home-ask-composer=""
          data-focused={composerHighlighted ? "" : undefined}
          data-expanded={composerExpanded ? "" : undefined}
        >
          {pc && (pc.messageCount > 0 || pc.notice) ? <HomeProjectConversation chat={pc} /> : null}
          {aiMode && messages.length > 0 ? (
            <HomeAssistantConversation
              messages={messages}
              pending={pending}
              view={view}
              onViewChange={setView}
              onClear={requestNewConversation}
              onCompact={() => compactConversation()}
              onRetryCompact={() => compactConversation(true)}
              canCompact={compactAvailability.ready}
              compactExchangesNeeded={compactAvailability.exchangesNeeded}
              compactState={compactState}
              summary={homeSummary}
              compactedKey={compactedKey}
              onRemoveSummary={removeSummary}
              announcement={compactAnnouncement}
              onFollowUp={askAssistant}
              canRun={canRun}
              onRun={run}
              onOpenWorkspace={onOpenLuxiaAiWorkspace && homeConversation
                ? () => onOpenLuxiaAiWorkspace(homeConversation.id)
                : undefined}
              refined={refined}
              title={persistentHeading ? homeConversation?.title || "New conversation" : null}
              // Project Chat's answer action (same button, label and eligibility rule); only this answer's text.
              renderAnswerFooter={conceptState
                // [tools concept] the Tool run card sits under its answer, inside the real conversation.
                ? (message) => (
                  <>
                    {message.toolRunId ? <ConceptRunById runId={message.toolRunId} userId={assistant.sessionKey} dashboardProjects={projects.filter((entry) => canCreateDashboard(entry.viewerProjectRole)).map((entry) => ({ id: entry.id, name: entry.name }))} /> : null}
                    {onOpenInWritingAssistant && isEligibleWritingAssistantContent(message.text) ? (
                      <span className="-ml-2 mt-1.5 flex" data-home-ai-open-wa={message.id}>
                        <ResponseActionButton icon={FileText} label="Open in Writing Assistant" showLabel onClick={() => onOpenInWritingAssistant(message.text)} />
                      </span>
                    ) : null}
                  </>
                )
                : onOpenInWritingAssistant ? (message) => (isEligibleWritingAssistantContent(message.text) ? (
                <span className="-ml-2 mt-1.5 flex" data-home-ai-open-wa={message.id}>
                  <ResponseActionButton icon={FileText} label="Open in Writing Assistant" showLabel onClick={() => onOpenInWritingAssistant(message.text)} />
                </span>
              ) : null) : undefined}
            />
          ) : null}
          <label htmlFor="home-ask-input" className="sr-only">
            {aiMode ? `Your question for ${LUXIA_ASSISTANT_CONFIG.displayName}` : project ? `Your question for ${project.name}` : "Your question"}
          </label>
          <div
            className={refined
              // Refined: one composer box — typing field on top, Tools + modes + Send on one row below.
              ? `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 [grid-template-areas:'input_input'_'context_send'_'status_status'] ${NARROW_COMPOSER_GRID} ${cardRegions ? `m-3 rounded-[16px] border p-2.5 transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none sm:m-4 sm:mt-1 ${NARROW_COMPOSER_FLAT}` : ""}`
              : `grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 [grid-template-areas:'input_send'_'context_context'_'status_status'] ${inlineConversation ? "" : "@[520px]:[grid-template-areas:'input_input'_'context_send'_'status_status']"}`}
            style={cardRegions ? {
              background: COMPOSER_BOX_BG,
              borderColor: composerHighlighted ? "var(--luxia-border-focus)" : SOFT_BORDER,
              boxShadow: composerHighlighted ? "0 0 0 3px var(--luxia-opacity-brand-secondary-12)" : "none",
            } : undefined}
            data-home-ask-layout=""
            data-refined={refined ? "" : undefined}
          >
            <textarea
              id="home-ask-input"
              ref={inputRef}
              rows={aiMode ? 1 : 2}
              value={pc ? pc.draft : question}
              onChange={(event) => (pc ? pc.onDraftChange(event.target.value) : setQuestion(event.target.value))}
              onKeyDown={onKeyDown}
              disabled={!aiMode && !project}
              placeholder={placeholder}
              data-home-ask-input=""
              className={refined
                // Refined: a defined writing field (white, subtle border) inside the tinted composer box.
                ? `block w-full resize-none rounded-[12px] border bg-[var(--luxia-surface)] ${aiMode ? (composerExpanded ? "min-h-[84px]" : "min-h-[60px]") : (composerExpanded ? "min-h-[96px]" : "min-h-[76px]")} transition-[min-height,border-color] duration-200 ${COMPOSER_EASE} motion-reduce:transition-none px-3.5 py-2.5 text-[16px] leading-[24px] outline-none [grid-area:input] placeholder:text-[var(--luxia-text-muted)] disabled:cursor-not-allowed`
                : `block w-full resize-none ${aiMode ? (composerExpanded ? "min-h-[62px]" : "min-h-[38px]") : (composerExpanded ? "min-h-[76px]" : "min-h-[52px]")} transition-[min-height] duration-200 ${COMPOSER_EASE} motion-reduce:transition-none bg-transparent px-1.5 pb-2 pt-1 text-[17px] leading-[26px] outline-none [grid-area:input] placeholder:text-[var(--luxia-text-muted)] disabled:cursor-not-allowed`}
              style={refined ? { color: "var(--luxia-text-primary)", borderColor: "var(--luxia-border-default)" } : { color: "var(--luxia-text-primary)" }}
            />
            <div className={refined ? "mt-2.5 flex min-w-0 items-center gap-2 justify-self-stretch [grid-area:context] @max-[519px]:contents [&_[data-context-kind]]:h-9 [&_[data-context-kind]]:flex-none [&_[data-context-kind]]:px-3 [&_[data-home-ask-contexts]]:flex-wrap [&_[data-home-ask-contexts]]:gap-y-2" : "mt-1 flex min-w-0 items-center gap-2 justify-self-stretch [grid-area:context] @[520px]:justify-self-start"}>
            {/* "+" menu: Attach (not available yet), Ask Project and the Tools. */}
            {inputEnabled && (!aiMode || ENABLE_HOME_ASK_TOOLS) ? (
              conceptState ? (
                <ConceptComposerPlus
                  askProject={plusAskProject}
                  verifai={plusVerifai}
                  onWritingAssistant={assistant.actions["writing-assistant"]}
                  onManageTools={() => setConceptToolsOpen(true)}
                  onInstructions={() => setConceptDialog("instructions")}
                  onSaveForReuse={conceptUserId ? { onSelect: () => setConceptDialog("save"), hint: "Context, instructions and Tools; never messages" } : undefined}
                  className={refined ? "@max-[519px]:mt-2.5 @max-[519px]:[grid-area:plus]" : ""}
                />
              ) : <ComposerPlusMenu
                refined={refined}
                attachHint="Not available in chat yet"
                askProject={plusAskProject}
                verifai={plusVerifai}
                onWritingAssistant={assistant.actions["writing-assistant"]}
                conceptTools={conceptPlusTools}
                onConceptTool={startConceptChatWithTool}
                className={refined ? "@max-[519px]:mt-2.5 @max-[519px]:[grid-area:plus]" : ""}
              />
            ) : null}
            <div
              role="group"
              aria-label="Conversation context"
              className={`flex min-w-0 flex-1 items-center gap-2${pc ? " flex-wrap" : ""} ${refined ? "@max-[519px]:contents" : ""}`}
              data-home-ask-contexts=""
            >
              {!aiMode && project && pc ? (
                <HomeAskContextIndicator
                  projectName={project.name}
                  knowledge={pc.knowledge}
                  onChange={() => openPicker("knowledge")}
                  onRemove={removeContext}
                  className={refined ? "@max-[519px]:mt-2.5 @max-[519px]:w-full @max-[519px]:[grid-area:mode]" : ""}
                />
              ) : null}
              {conceptState ? (
                // [tools concept] Tools for this conversation, right-aligned under the typing bar (shared picker).
                <span className="ml-auto flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-1.5" data-home-ask-tools="">
                  <ConceptComposerChips
                    origin={conceptOriginName}
                    instructions={conceptState.chatInstructions[conceptAskKey] || null}
                    onEditInstructions={() => setConceptDialog("instructions")}
                    onClearInstructions={() => setChatInstructions(conceptAskKey, "")}
                  />
                  <ChatToolsControl
                    compact
                    open={conceptToolsOpen}
                    onOpenChange={setConceptToolsOpen}
                    context={{
                      projectId: !aiMode && project ? project.id : null,
                      constellationId: pc?.knowledge?.kind === "constellation" ? pc.knowledge.id : null,
                      chatKey: conceptAskKey,
                    }}
                  />
                  <ChatInstructionsDialog open={conceptDialog === "instructions"} onClose={() => setConceptDialog(null)} chatKey={conceptAskKey} />
                  {conceptUserId ? (
                    <AgentDialog
                      open={conceptDialog === "save"}
                      onClose={() => setConceptDialog(null)}
                      userId={conceptUserId}
                      projects={projects.map((entry) => ({ id: entry.id, name: entry.name }))}
                      prefill={conceptSavePrefill}
                    />
                  ) : null}
                </span>
              ) : null}
            </div>
            </div>
            <span className={refined ? "mt-2.5 shrink-0 self-center [grid-area:send]" : "shrink-0 self-end [grid-area:send]"} title={canAsk ? sendLabel : undefined} data-home-ask-send="">
              <ChatSendButton canSend={canAsk} onClick={ask} aria-label={sendLabel} className={refined ? "h-10 w-10 focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] focus-visible:ring-offset-2" : "h-11 w-11"} />
            </span>

            {!aiMode && project && hasKnowledge ? (
              <p
                data-home-ask-hint="project-chat"
                className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t px-1 pt-2 luxia-type-caption [grid-area:status]"
                style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}
              >
                <Info size={14} strokeWidth={2.25} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
                {pc ? (
                  pc.knowledge ? (
                    <>
                      <span className="min-w-0 flex-1">
                        {pc.knowledge.kind === "galaxy"
                          ? <>Answers come from this Project&rsquo;s Constellations, chosen per question.</>
                          : <>Answers come only from <span className="font-semibold">{pc.knowledge.label}</span>.</>}
                      </span>
                      {pc.messageCount === 0 ? <OpenFullChatButton chat={pc} /> : null}
                    </>
                  ) : (
                    <span data-home-ask-choose="">Choose a Constellation or Galaxy to start.</span>
                  )
                ) : (
                  <span>Opens a separate Project Chat. Answers come only from this Project's knowledge.</span>
                )}
              </p>
            ) : null}

            {!aiMode && project && !hasKnowledge ? (
              <p
                role="status"
                data-home-ask-hint="no-knowledge"
                className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t px-1 pt-2 luxia-type-caption [grid-area:status]"
                style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}
              >
                <CircleAlert size={14} strokeWidth={2.25} aria-hidden className="shrink-0" style={{ color: "var(--luxia-warning-70)" }} />
                <span className="font-semibold" style={{ color: "var(--luxia-warning-90)" }}>No knowledge available</span>
                <span aria-hidden style={{ color: "var(--luxia-text-muted)" }}>·</span>
                {canAddKnowledge && onOpenConstellations ? (
                  <button
                    type="button"
                    onClick={() => onOpenConstellations(project.id)}
                    className={`inline-flex min-h-7 items-center rounded-[6px] px-0.5 font-bold underline-offset-2 hover:underline ${FOCUS_RING}`}
                    style={{ color: "var(--luxia-purple-60)" }}
                  >
                    Add knowledge
                  </button>
                ) : (
                  <span>Switch Project or ask a Project admin.</span>
                )}
              </p>
            ) : null}

            {!aiMode && !project ? (
              <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-1 [grid-area:status]" data-home-ask-hint="no-project">
                {canCreateProject ? (
                  <Button type="button" variant="primary" size="compact" onClick={onNewProject}>New Project</Button>
                ) : null}
                <span className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                  {canCreateProject ? "or ask an admin to invite you to one." : "Ask an admin to invite you to a Project."}
                </span>
              </div>
            ) : null}
          </div>
        </div>
        </HomeAskContextPicker>
        )}

        {/* Starter questions: below the composer, before the first message only. They wrap on narrow
            screens (never scroll sideways). Follow-ups later sit under each answer. */}
        {suggestions.length > 0 ? (
          <div
            role="group"
            aria-label="Suggested questions"
            className="mt-5 flex min-w-0 flex-wrap gap-2.5 sm:gap-3"
            data-home-ai-starters=""
          >
            {suggestions.map((suggestion, index) => {
              const Icon = STARTER_ICONS[index % STARTER_ICONS.length];
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => askAssistant(suggestion)}
                  className={`inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-[var(--luxia-opacity-brand-secondary-16)] bg-[var(--luxia-surface)] px-4 text-left luxia-type-body-dense font-medium shadow-[0_1px_3px_rgba(48,33,78,0.06)] transition-[border-color,background-color,box-shadow] hover:border-[var(--luxia-opacity-brand-secondary-32)] hover:shadow-[var(--luxia-shadow-sm)] active:bg-[var(--luxia-opacity-brand-secondary-04)] sm:min-h-11 sm:gap-2 sm:px-4 sm:text-[14px] ${FOCUS_RING}`}
                  style={{ color: INK }}
                  data-home-ai-starter=""
                >
                  <Icon size={17} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
                  {suggestion}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      </div>

        {/* Recent Luxia AI conversations only. Project Chats and Galaxies keep their own Project history.
            Two-column: the panel fills its cell absolutely, so the row height comes from Ask Luxia alone
            (never from this list); a longer list scrolls inside the panel. */}
        {/* The one History toggle: pinned to the hero area's top-right corner (12px in), outside both
            columns, so it stays put when History opens or closes. Space is reserved for it: the Recents
            panel content starts below it, and the hidden-History hero keeps equal side padding (content stays centred). */}
        <HistoryToggle hidden={historyHidden} onToggle={() => setHistoryVisibility(!historyHidden)} className="absolute right-3 top-7 z-[2]" />
        {/* Stacked: no conversations = no History row at all (nothing large and empty above Search). */}
        <div className={`relative min-w-0 ${conversationCount === 0 ? "@max-[899px]/homehero:hidden" : ""}`} data-home-recents-cell="">
        {conversationCount > 0 ? (
          <button
            type="button"
            onClick={() => setStackedHistoryOpen((open) => !open)}
            aria-expanded={stackedHistoryOpen}
            aria-controls="home-luxia-recents"
            className={`flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-[16px] border px-4 text-left transition-colors hover:border-[var(--luxia-opacity-brand-secondary-32)] hover:bg-[var(--luxia-opacity-brand-secondary-04)] @[900px]/homehero:hidden ${FOCUS_RING}`}
            style={{ borderColor: SOFT_BORDER, background: "var(--luxia-surface)", color: INK }}
            data-home-history-disclosure={stackedHistoryOpen ? "open" : "closed"}
          >
            <MessageSquare size={16} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
            <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong">History ({conversationCount})</span>
            <ChevronDown size={16} aria-hidden className={`shrink-0 transition-transform motion-reduce:transition-none ${stackedHistoryOpen ? "rotate-180" : ""}`} style={{ color: "var(--luxia-purple-60)" }} />
          </button>
        ) : null}
        <nav
          id="home-luxia-recents"
          ref={recentsRef}
          aria-labelledby="home-continue-title"
          // Hidden history (wide only): fades out and leaves the tab order (visibility), never unmounted,
          // so its list and any open confirmation keep their state. Stacked layouts: the disclosure above.
          className={`luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical ${stackedHistoryOpen && conversationCount > 0 ? "mt-2 flex" : "hidden"} @[900px]/homehero:mt-0 @[900px]/homehero:flex min-w-0 flex-col overflow-hidden rounded-[24px] border p-4 transition-[opacity,visibility] duration-200 motion-reduce:transition-none sm:p-6 ${HOME_HEADER_INSET} @[900px]/homehero:absolute @[900px]/homehero:inset-0 ${historyHidden ? "@[900px]/homehero:invisible @[900px]/homehero:opacity-0" : ""}`}
          style={{
            borderColor: SOFT_BORDER,
            background: "linear-gradient(180deg, color-mix(in srgb, var(--luxia-surface) 92%, transparent), color-mix(in srgb, var(--luxia-surface) 78%, transparent))",
            boxShadow: "var(--luxia-shadow-sm)",
          }}
          data-home-continue=""
          data-home-luxia-recents=""
        >
          {/* Heading row shares the History toggle's row (32px, toggle pinned top-right, its space reserved);
              View all / Show recent sits on its own row below, aligned right. */}
          <div className={`flex min-w-0 shrink-0 flex-col gap-1 ${ENABLE_UNIFIED_HOME_HISTORY ? "mb-3" : "mb-3 sm:mb-4"}`}>
            <div className={`${HOME_HEADER_ROW} @[900px]/homehero:pr-[84px]`} data-home-header-row="history">
            {/* First line centred on the 32px toggle row (4px + 24px line); a wrapped title grows downward. */}
            <h3 id="home-continue-title" tabIndex={-1} className={`min-w-0 rounded-[6px] ${HOME_HEADER_TITLE} outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]`} style={{ color: INK }} data-home-header-title="">
              {ENABLE_UNIFIED_HOME_HISTORY ? `${LUXIA_ASSISTANT_CONFIG.displayName} history` : historyAll ? "All conversations" : `Recent ${LUXIA_ASSISTANT_CONFIG.displayName} conversations`}
            </h3>
            </div>
            {ENABLE_UNIFIED_HOME_HISTORY ? null : <div className="flex min-w-0 justify-end">
            {/* View all / Show recent: switches THIS panel between the latest five and the full,
                searchable history. Not the same action as Hide history (which hides the panel). */}
            <button
              type="button"
              onClick={() => setHistoryMode(!historyAll)}
              aria-label={historyAll ? "Show recent conversations" : "View all conversations"}
              title={historyAll ? "Show recent conversations" : "View all conversations"}
              aria-controls="home-luxia-recents-list"
              aria-expanded={historyAll}
              data-home-continue-all=""
              data-history-mode={historyAll ? "all" : "recent"}
              className={`-mr-1 inline-flex min-h-7 shrink-0 items-center gap-0.5 rounded-[8px] px-1.5 luxia-type-body-dense-strong hover:underline [@media(pointer:coarse)]:min-h-10 ${FOCUS_RING}`}
              style={{ color: "var(--luxia-purple-60)" }}
            >
              {historyAll ? <><ChevronLeft size={15} aria-hidden />Show recent</> : <>View all<ChevronRight size={15} aria-hidden /></>}
            </button>
            </div>}
          </div>
          {showAll && allConversationItems.total > 0 ? (
            <div className="mb-3 flex min-w-0 flex-none items-center gap-2">
              <SearchField
                value={historyQuery}
                onChange={setHistoryQuery}
                density="page"
                placeholder="Search history"
                aria-label="Search Ask Luxia history"
                clearable
                className="min-w-0 flex-1 [&_input]:rounded-[12px]"
              />
              {selecting ? null : (
                <button
                  type="button"
                  onClick={() => setSelecting(true)}
                  title="Select conversations to delete several at once"
                  data-home-history-select-start=""
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[12px] border px-3 luxia-type-body-dense-strong transition-colors hover:border-[var(--luxia-opacity-brand-secondary-24)] hover:bg-[var(--luxia-opacity-brand-secondary-04)] ${FOCUS_RING}`}
                  style={{ borderColor: "var(--luxia-border-default)", color: INK }}
                >
                  {ENABLE_UNIFIED_HOME_HISTORY ? <ListChecks size={16} aria-hidden /> : null}
                  Select
                </button>
              )}
            </div>
          ) : null}
          {showAll && selecting && allConversationItems.total > 0 ? (
            // One compact row, no container: [master checkbox + "Select all" / "N selected"] … [Delete] [X].
            // The master box is unchecked / indeterminate / checked for the current results and toggles them.
            <div className="mb-3 flex min-w-0 flex-none flex-wrap items-center gap-x-1.5 gap-y-1 pl-3 pr-0.5" data-home-history-selection="">
                <label className="inline-flex min-h-8 min-w-0 cursor-pointer items-center gap-2 luxia-type-body-dense-strong [@media(pointer:coarse)]:min-h-10" style={{ color: INK }}>
                  <span className="relative flex size-5 shrink-0 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      ref={(element) => { if (element) element.indeterminate = !allVisibleSelected && someVisibleSelected; }}
                      onChange={toggleSelectAllVisible}
                      disabled={visibleIds.length === 0}
                      aria-label={historyQuery.trim() ? "Select all matching conversations" : "Select all conversations"}
                      className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                      data-home-history-select-all=""
                    />
                    <span
                      aria-hidden
                      className="pointer-events-none flex size-5 items-center justify-center rounded-[6px] border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--luxia-border-focus)]"
                      style={allVisibleSelected || someVisibleSelected
                        ? { background: "var(--luxia-purple-60)", borderColor: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse, #fff)" }
                        : { background: "var(--luxia-surface)", borderColor: "var(--luxia-neutral-400, #94A3B8)" }}
                    >
                      {allVisibleSelected ? <Check size={14} strokeWidth={3} /> : someVisibleSelected ? <Minus size={14} strokeWidth={3} /> : null}
                    </span>
                  </span>
                  <span role="status" aria-live="polite" className="min-w-0 truncate" data-home-history-selected-count="">
                    {selected.length > 0 ? `${selected.length} selected` : historyQuery.trim() ? "Select all matches" : "Select all"}
                  </span>
                </label>
                {/* Selections the search hides: one compact chip that says so and clears everything. */}
                {selectedHidden > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    aria-label={`${selectedHidden} selected ${selectedHidden === 1 ? "conversation is" : "conversations are"} hidden by the search. Clear all selections`}
                    title="Hidden by the search · click to clear all selections"
                    data-home-history-deselect-all=""
                    data-home-history-hidden-count=""
                    className={`inline-flex h-6 shrink-0 items-center gap-0.5 rounded-full px-2 luxia-type-caption font-semibold transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-12)] [@media(pointer:coarse)]:h-8 ${FOCUS_RING}`}
                    style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-70)" }}
                  >
                    {selectedHidden} hidden
                    <X size={12} aria-hidden />
                  </button>
                ) : null}
                <span className="ml-auto flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="destructiveGhost"
                    size="compact"
                    disabled={selected.length === 0}
                    onClick={() => setBulkDeleteOpen(true)}
                    aria-label={selected.length > 0 ? `Delete ${selected.length} selected ${selected.length === 1 ? "conversation" : "conversations"}` : "Delete selected conversations"}
                    className="px-2 [@media(pointer:coarse)]:h-10! [@media(pointer:coarse)]:min-h-10!"
                    data-home-history-delete-selected=""
                  >
                    <Trash2 size={15} aria-hidden />
                    Delete
                  </Button>
                  <button
                    type="button"
                    onClick={exitSelection}
                    aria-label="Exit selection mode"
                    title="Exit selection mode"
                    data-home-history-select-cancel=""
                    className={`inline-flex size-8 items-center justify-center rounded-full text-[var(--luxia-text-secondary)] transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] [@media(pointer:coarse)]:size-10 ${FOCUS_RING}`}
                  >
                    <X size={16} aria-hidden />
                  </button>
                </span>
            </div>
          ) : null}
          {panelItems.length === 0 && showAll && allConversationItems.total > 0 ? (
            <p role="status" className="px-1 py-6 text-center luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }} data-home-history-no-results="">
              No conversations match &ldquo;{historyQuery.trim()}&rdquo;.
            </p>
          ) : panelItems.length === 0 ? (
            <div
              className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 px-2 py-6 text-center @max-[519px]/homehero:py-1"
              data-home-luxia-recents-empty=""
            >
              <RecentsEmptyIllustration />
              <p className="mt-2 luxia-type-title-card" style={{ color: INK }}>No conversations yet</p>
              <p className="max-w-[280px] luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                Your questions to {LUXIA_ASSISTANT_CONFIG.displayName} are saved automatically and will appear here.
              </p>
            </div>
          ) : (<>
            {/* Only this list scrolls: inside the panel on wide layouts, capped on stacked ones (All). */}
            <ul
              id="home-luxia-recents-list"
              className={`luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical -m-1 flex min-h-0 min-w-0 flex-col gap-2.5 overflow-y-auto p-1 ${fewHistoryItems ? "" : "@[900px]/homehero:flex-1"} ${showAll ? "max-h-[360px] @[900px]/homehero:max-h-none" : ""}`}
              data-home-history-list={showAll ? "all" : "recent"}
            >
              {panelItems.map((item) => {
                const conversationId = item.conversationId;
                const current = conversationId === homeConversation?.id;
                const meta = current ? "Open above" : item.when ?? "";
                if (showAll && selecting) {
                  const checked = selectedIds.has(conversationId);
                  // Select mode: same card size; the chat icon's slot holds the checkbox, no chevron or ⋯
                  // menu, and the whole card is its label (a click toggles, it never opens the chat).
                  // Selected = purple fill + border + checked box; the open conversation keeps its own
                  // "Open above" marker, so being open never looks like being selected.
                  return (
                    <li key={conversationId} className="relative min-w-0">
                      <label
                        title={item.title}
                        data-home-continue-item=""
                        data-selected={checked ? "" : undefined}
                        data-current={current ? "" : undefined}
                        className="flex min-h-[60px] w-full min-w-0 cursor-pointer items-center gap-3 rounded-[14px] border py-2.5 pl-3 pr-11 text-left shadow-[0_1px_3px_rgba(48,33,78,0.05)] transition-colors hover:border-[var(--luxia-opacity-brand-secondary-32)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--luxia-border-focus)]"
                        style={{
                          borderColor: checked ? "var(--luxia-purple-50, #8E63EB)" : "var(--luxia-border-default)",
                          background: checked ? "var(--luxia-opacity-brand-secondary-08)" : "var(--luxia-surface)",
                          color: INK,
                        }}
                      >
                        <span className="relative flex size-9 shrink-0 items-center justify-center" data-home-history-checkbox-slot="">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelected(conversationId)}
                            aria-label={`Select conversation ${item.title}`}
                            className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                            data-home-history-select=""
                          />
                          <span
                            aria-hidden
                            className="pointer-events-none flex size-5 items-center justify-center rounded-[6px] border-2 transition-colors"
                            style={checked
                              ? { background: "var(--luxia-purple-60)", borderColor: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse, #fff)" }
                              : { background: "var(--luxia-surface)", borderColor: "var(--luxia-neutral-400, #94A3B8)" }}
                            data-home-history-checkbox={checked ? "checked" : "unchecked"}
                          >
                            {checked ? <Check size={14} strokeWidth={3} /> : null}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate luxia-type-body-dense-strong">{item.title}</span>
                          <span className="block truncate luxia-type-caption leading-4" style={{ color: current ? "var(--luxia-purple-60)" : "var(--luxia-text-muted)" }}>{meta}</span>
                        </span>
                      </label>
                    </li>
                  );
                }
                return (
                  <li key={conversationId} className="group/recent relative min-w-0">
                    <button
                      type="button"
                      onClick={() => resumeLuxiaAiConversation(conversationId)}
                      aria-label={`Resume ${LUXIA_ASSISTANT_CONFIG.displayName} conversation ${item.title}${item.when ? `, ${item.when}` : ""}`}
                      aria-current={current ? "true" : undefined}
                      title={`${item.title}${item.when ? ` · ${item.when}` : ""}`}
                      data-home-continue-item=""
                      data-kind="luxia-ai"
                      data-current={current ? "" : undefined}
                      className={`flex min-h-[60px] w-full min-w-0 items-center gap-3 rounded-[14px] border py-2.5 pl-3 pr-11 text-left shadow-[0_1px_3px_rgba(48,33,78,0.05)] transition-[border-color,background-color,box-shadow] hover:border-[var(--luxia-opacity-brand-secondary-32)] hover:bg-[var(--luxia-opacity-brand-secondary-04)] hover:shadow-[var(--luxia-shadow-sm)] ${FOCUS_RING}`}
                      style={{
                        borderColor: current ? "var(--luxia-opacity-brand-secondary-32)" : "var(--luxia-border-default)",
                        background: current ? "var(--luxia-opacity-brand-secondary-04)" : "var(--luxia-surface)",
                        color: INK,
                      }}
                    >
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-[10px]"
                        style={{ background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" }}
                        data-home-continue-icon=""
                      >
                        <MessageSquare size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate luxia-type-body-dense-strong">{item.title}</span>
                        <span className="block truncate luxia-type-caption leading-4" style={{ color: "var(--luxia-text-muted)" }}>{meta}</span>
                      </span>
                      {/* Opens the conversation; the ⋯ menu takes this spot on hover, focus and touch. */}
                      <ChevronRight size={16} aria-hidden className="absolute right-4 top-1/2 -translate-y-1/2 transition-opacity group-focus-within/recent:opacity-0 group-hover/recent:opacity-0 group-has-[[data-state=open]]/recent:opacity-0 [@media(pointer:coarse)]:hidden" style={{ color: "var(--luxia-text-muted)" }} />
                    </button>
                    {/* Rename and Delete in one compact menu, a sibling of the card (never nested), so neither
                        opens the conversation. Delete uses the existing confirmation. */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`More actions for ${LUXIA_ASSISTANT_CONFIG.displayName} conversation ${item.title}`}
                          title="More actions"
                          data-home-continue-menu=""
                          className={`absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--luxia-text-secondary)] opacity-0 transition-[opacity,background-color] hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:opacity-100 group-hover/recent:opacity-100 data-[state=open]:bg-[var(--luxia-opacity-brand-secondary-08)] data-[state=open]:opacity-100 [@media(pointer:coarse)]:size-10 [@media(pointer:coarse)]:opacity-100 ${FOCUS_RING}`}
                        >
                          <MoreHorizontal size={17} aria-hidden />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        sideOffset={6}
                        collisionPadding={12}
                        className="w-44"
                        // An item that opens a dialog keeps focus there (on Cancel); otherwise focus returns to ⋯.
                        onCloseAutoFocus={(event) => { if (menuOpenedDialogRef.current) { event.preventDefault(); menuOpenedDialogRef.current = false; } }}
                        data-home-continue-menu-content=""
                      >
                        <DropdownMenuItem onSelect={() => { menuOpenedDialogRef.current = true; setRenamingRecent({ id: conversationId, title: item.title }); setRenameValue(item.title); }} data-home-continue-rename="">
                          <Pencil size={14} aria-hidden />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onSelect={() => { menuOpenedDialogRef.current = true; setDeletingRecent({ id: conversationId, title: item.title }); }} data-home-continue-delete="">
                          <Trash2 size={14} aria-hidden />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                );
              })}
            </ul>
            {fewHistoryItems ? (
              // Wide layouts with one or two conversations: the panel matches the hero's height, so the
              // free space below the list explains what collects here instead of staying empty.
              <div
                className="hidden min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 px-2 py-4 text-center @[900px]/homehero:flex"
                data-home-history-few=""
              >
                <RecentsEmptyIllustration />
                <p className="mt-1 max-w-[260px] luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                  Every {LUXIA_ASSISTANT_CONFIG.displayName} conversation is saved here automatically. Open one to continue it.
                </p>
              </div>
            ) : null}
          </>)}
        </nav>
        </div>
      </div>
      <LuxiaAiDeleteDialog conversation={deletingRecent} onCancel={() => setDeletingRecent(null)} onConfirm={confirmDeleteRecent} />
      <LuxiaAiDeleteDialog conversation={null} count={bulkDeleteOpen ? selected.length : 0} onCancel={() => setBulkDeleteOpen(false)} onConfirm={confirmBulkDelete} />
      <LuxiaAiRenameDialog
        open={Boolean(renamingRecent)}
        value={renameValue}
        onChange={setRenameValue}
        onCancel={() => setRenamingRecent(null)}
        onConfirm={confirmRenameRecent}
      />
    </section>
  );
}
