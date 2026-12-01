import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Clock3, Pin, Plus } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaArrowRightIcon, LuxiaChatIcon, LuxiaConstellationIcon, LuxiaProjectsIcon } from "@/assets/icons";
import { ENABLE_REFINED_HOME_CHAT_TILES } from "../homeAskLuxiaFlags";
import type { HomeChatActivity } from "./chatActivity";
import {
  CollectionHomeTile,
  useFittingCount,
  type HomeCollectionDensity,
  type HomeCollectionEmptyState,
} from "./CollectionHomeTile";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileSurface,
  HomeTileTitleAction,
} from "./HomeTileSurface";
import {
  isNarrowCollection,
  CardArrow,
  GlyphChip,
  HOME_TILE_FOCUS_RING,
  HOME_TILE_PANEL_BUTTON,
  HOME_TILE_ROW,
  HOME_TILE_CTA_FOOTER,
  HomeTilePrimaryAction,
  KnowledgeGlyph,
  OpenCue,
  knowledgeKindOf,
} from "./homeTileVisuals";

/**
 * Chat Home Tiles: one specific Chat (Small / Medium) and the Chats collection
 * (Small / Medium / Large / Full width). Every value comes from the Chat's
 * real record — name, Project, Constellation (name, type, description), last
 * opened time and pin state. Message previews are not shown: Chat records on
 * Home carry none.
 */
export interface HomeChatTileItem {
  id: string;
  title: string;
  projectName?: string;
  constellationName?: string;
  /** Constellation type label ("Database", "CSV", "PDF"). */
  constellationType?: string;
  /** The Constellation's own description (Specific Chat, Medium). */
  description?: string;
  activity?: HomeChatActivity;
  pinned?: boolean;
  /** Accessible name of the open action (e.g. "Continue Chat Chat name 01"). */
  openLabel: string;
  onOpen: () => void;
  /** Opens the Chat's Project Overview (existing Open Project navigation); absent without access. */
  openProject?: { ariaLabel: string; onClick: () => void };
  /** Opens the Chat's Constellation (existing Open Constellation navigation); absent without access. */
  openConstellation?: { ariaLabel: string; onClick: () => void };
}

const chatIcon = (size: number) => <LuxiaChatIcon size={size} color="currentColor" />;
const CORNER = { icon: chatIcon };

function TypeBadge({ children }: { children: ReactNode }) {
  return (
    <span
      className="shrink-0 rounded-[6px] px-1.5 py-px luxia-type-caption"
      style={{ color: HT.secondary, background: HT.chipBg, border: `1px solid ${HT.chipBorder}` }}
    >
      {children}
    </span>
  );
}

function ActivityText({ activity, form, className = "" }: { activity: HomeChatActivity; form: "short" | "long"; className?: string }) {
  return (
    <span className={`shrink-0 luxia-type-caption ${className}`} style={{ color: HT.muted }} title={activity.exact ?? activity[form]}>
      {activity[form]}
    </span>
  );
}

// Specific Chat

export interface ChatHomeTileProps {
  density: "small" | "medium";
  chat: HomeChatTileItem;
  openProject?: { ariaLabel: string; onClick: () => void };
}

/**
 * Small — name, Constellation and Project; the whole card continues the Chat.
 * Medium — three areas spread over the card: the Chat (name, Project) at the
 * top, its Constellation context in a panel, activity and actions at the
 * bottom. With little real context the gaps stay as quiet whitespace.
 */
function LegacyChatHomeTile({ density, chat, openProject }: ChatHomeTileProps) {
  const label = `Chat ${chat.title}`;

  if (density === "small") {
    // The Chat's name leads; its Constellation (type, name) and last opened time anchor the foot.
    return (
      <HomeTileSurface density="small" label={label} corner={CORNER}>
        <div className={HOME_TILE_CORNER_CLEARANCE.small}>
          <HomeTileTitleAction title={chat.title} onOpen={chat.onOpen} ariaLabel={chat.openLabel} stretched size="dense" lines={2} />
          {chat.projectName ? (
            <p className="truncate luxia-type-caption" style={{ color: HT.muted }} title={chat.projectName}>{chat.projectName}</p>
          ) : null}
        </div>
        <div className="mt-auto flex min-w-0 items-center gap-2.5 rounded-[10px] py-1.5 pl-1.5 pr-1" style={{ background: HT.panel }}>
          {chat.constellationType ? <KnowledgeGlyph kind={knowledgeKindOf(chat.constellationType)} size={26} tone="strong" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.text, fontSize: 12, lineHeight: "16px" }} title={chat.constellationName}>
              {chat.constellationName ?? "Constellation Chat"}
            </span>
            {chat.activity ? (
              <span className="block truncate luxia-type-caption" style={{ color: HT.muted }} title={chat.activity.exact}>{chat.activity.long}</span>
            ) : null}
          </span>
          <CardArrow />
        </div>
      </HomeTileSurface>
    );
  }

  const hasContext = Boolean(chat.constellationName || chat.projectName);
  const activityLine = chat.activity || chat.pinned ? (
    <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 luxia-type-caption" style={{ color: HT.muted }}>
      {chat.activity ? (
        <span className="inline-flex min-w-0 items-center gap-1.5" title={chat.activity.exact}>
          <Clock3 size={13} strokeWidth={2} aria-hidden />
          <span className="truncate">{chat.activity.long}</span>
        </span>
      ) : null}
      {chat.pinned ? (
        <span className="inline-flex items-center gap-1">
          <Pin size={12} strokeWidth={2} aria-hidden />
          Pinned
        </span>
      ) : null}
    </p>
  ) : null;

  return (
    <HomeTileSurface density="medium" label={label} corner={CORNER}>
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-4" data-home-chat-layout="medium">
        {/* The Chat itself: name and when it was last opened */}
        <div className={`min-w-0 space-y-1.5 ${HOME_TILE_CORNER_CLEARANCE.medium}`}>
          <HomeTileTitleAction title={chat.title} onOpen={chat.onOpen} ariaLabel={chat.openLabel} lines={2} />
          {activityLine}
        </div>

        {/* Where it lives: the Constellation it answers from, and its Project */}
        {hasContext ? (
          <dl className="min-w-0 rounded-[10px] px-3.5 py-3" style={{ background: HT.panel }} data-home-chat-context="">
            {chat.constellationName ? (
              <div className="min-w-0">
                <dt className="flex min-w-0 items-center justify-between gap-2">
                  <span className="truncate luxia-type-overline-data" style={{ color: HT.muted }}>Constellation</span>
                  {chat.constellationType ? <TypeBadge>{chat.constellationType}</TypeBadge> : null}
                </dt>
                <dd className="mt-1.5 min-w-0">
                  <p className="flex min-w-0 items-center gap-2 luxia-type-body-dense-strong" style={{ color: HT.text }} title={chat.constellationName}>
                    {chat.constellationType ? <KnowledgeGlyph kind={knowledgeKindOf(chat.constellationType)} size={24} /> : null}
                    <span className="min-w-0 truncate">{chat.constellationName}</span>
                  </p>
                  {chat.description ? (
                    <p className="mt-0.5 line-clamp-2 luxia-type-caption" style={{ color: HT.secondary, overflowWrap: "anywhere" }} title={chat.description}>
                      {chat.description}
                    </p>
                  ) : null}
                </dd>
              </div>
            ) : null}
            {chat.projectName ? (
              <div
                className={`min-w-0 ${chat.constellationName ? "mt-2.5 border-t pt-2.5" : ""}`}
                style={{ borderColor: HT.divider }}
              >
                <dt className="truncate luxia-type-overline-data" style={{ color: HT.muted }}>Project</dt>
                <dd className="mt-1 flex min-w-0 items-center gap-1.5 luxia-type-body-dense-strong" style={{ color: HT.text }}>
                  <span className="shrink-0" style={{ color: HT.icon }} aria-hidden>
                    <LuxiaProjectsIcon size={13} color="currentColor" />
                  </span>
                  <span className="min-w-0 truncate" title={chat.projectName}>{chat.projectName}</span>
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button type="button" variant="primary" size="compact" onClick={chat.onOpen} aria-label={chat.openLabel}>
            Continue Chat
          </Button>
          {openProject ? (
            <Button type="button" variant="secondary" size="compact" onClick={openProject.onClick} aria-label={openProject.ariaLabel}>
              Open Project
            </Button>
          ) : null}
        </div>
      </div>
    </HomeTileSurface>
  );
}

// Chats collection

/** Most Chats each size offers besides the lead; the tile shows only as many as fit its slot. */
const OFFER: Record<HomeCollectionDensity, number> = { small: 2, medium: 5, large: 6, wide: 6 };

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";

function contextLine(chat: HomeChatTileItem) {
  return [chat.constellationName, chat.projectName].filter(Boolean).join(" · ");
}

function ChatGlyph({ chat, size, tone }: { chat: HomeChatTileItem; size: number; tone?: "default" | "strong" }) {
  return <KnowledgeGlyph kind={knowledgeKindOf(chat.constellationType)} size={size} tone={tone} />;
}

/** Small: one compact line — a marker, the name and how recently it was opened. */
function SmallRow({ chat }: { chat: HomeChatTileItem }) {
  return (
    <button
      type="button"
      onClick={chat.onOpen}
      aria-label={chat.openLabel}
      title={[chat.title, contextLine(chat)].filter(Boolean).join(" — ")}
      className={`flex w-full min-w-0 items-center gap-2 rounded-[6px] px-1.5 py-[3px] text-left hover:bg-[var(--home-tile-row-hover)] ${FOCUS_RING}`}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: HT.accent }} />
      <span className="min-w-0 flex-1 truncate luxia-type-body-dense" style={{ color: HT.title }}>{chat.title}</span>
      {chat.activity ? <ActivityText activity={chat.activity} form="short" /> : null}
    </button>
  );
}

/** Medium / Large: a timeline row — the Constellation type, name, context and time. */
function ListRow({ chat }: { chat: HomeChatTileItem }) {
  const context = contextLine(chat);
  return (
    <button type="button" onClick={chat.onOpen} aria-label={chat.openLabel} className={HOME_TILE_ROW}>
      <ChatGlyph chat={chat} size={28} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline justify-between gap-3">
          <span className="min-w-0 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={chat.title}>{chat.title}</span>
          {chat.activity ? <ActivityText activity={chat.activity} form="short" /> : null}
        </span>
        {context ? (
          <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={context}>{context}</span>
        ) : null}
      </span>
    </button>
  );
}

/**
 * The most recently opened Chat, larger: where it answers from, when it was
 * opened and a Continue cue. `detail` adds the Constellation's own description.
 */
function LeadChat({ chat, compact = false, detail = false }: { chat: HomeChatTileItem; compact?: boolean; detail?: boolean }) {
  return (
    <button
      type="button"
      onClick={chat.onOpen}
      aria-label={chat.openLabel}
      className={`group/chat ${HOME_TILE_PANEL_BUTTON} h-full flex-col gap-2 ${compact ? "px-3 py-2.5" : "p-3.5"}`}
      data-home-chat-lead=""
    >
      <span className="flex min-w-0 items-center gap-3">
        <ChatGlyph chat={chat} size={compact ? 32 : 36} tone="strong" />
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-overline-data" style={{ color: HT.muted }}>Latest</span>
          <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.title, fontSize: compact ? 14 : 15, lineHeight: "20px" }} title={chat.title}>
            {chat.title}
          </span>
        </span>
      </span>
      {detail && chat.description ? (
        <span className="line-clamp-3 luxia-type-body-dense" style={{ color: HT.secondary, overflowWrap: "anywhere" }} title={chat.description}>
          {chat.description}
        </span>
      ) : null}
      {detail ? (
        <span className="mt-auto grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 border-t pt-2.5 luxia-type-caption" style={{ borderColor: HT.divider }}>
          {chat.constellationName ? (
            <>
              <span style={{ color: HT.muted }}>Constellation</span>
              <span className="min-w-0 truncate text-right luxia-type-body-dense-strong" style={{ color: HT.text, fontSize: 12, lineHeight: "16px" }} title={chat.constellationName}>
                {chat.constellationName}
              </span>
            </>
          ) : null}
          {chat.projectName ? (
            <>
              <span style={{ color: HT.muted }}>Project</span>
              <span className="min-w-0 truncate text-right luxia-type-body-dense-strong" style={{ color: HT.text, fontSize: 12, lineHeight: "16px" }} title={chat.projectName}>{chat.projectName}</span>
            </>
          ) : null}
        </span>
      ) : null}
      <span className={`flex w-full min-w-0 items-center gap-3 ${detail ? "justify-end" : "justify-between"}`}>
        {detail ? null : (
          <span className="min-w-0 truncate luxia-type-caption" style={{ color: HT.secondary }} title={contextLine(chat)}>
            {contextLine(chat)}
          </span>
        )}
        <span className="inline-flex shrink-0 items-center gap-1.5 luxia-type-caption">
          {chat.activity ? <ActivityText activity={chat.activity} form="short" /> : null}
          <span className="inline-flex items-center gap-1 luxia-type-label-small" style={{ color: HT.link }} aria-hidden>
            {compact ? null : "Continue"}
            <LuxiaArrowRightIcon size={12} color="currentColor" className="transition-transform duration-150 group-hover/chat:translate-x-0.5" />
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * Full width: one conversation card per Chat — its Constellation (type and
 * name), Project, and when it was opened, with a Continue cue at the foot.
 */
function ChatCard({ chat }: { chat: HomeChatTileItem }) {
  return (
    <button
      type="button"
      onClick={chat.onOpen}
      aria-label={chat.openLabel}
      className={`group/chat ${HOME_TILE_PANEL_BUTTON} h-full flex-col justify-between gap-2 px-3.5 py-3`}
    >
      <span className="flex min-w-0 items-start gap-3">
        <ChatGlyph chat={chat} size={32} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.title }} title={chat.title}>{chat.title}</span>
            {chat.pinned ? <Pin size={12} strokeWidth={2} aria-label="Pinned" style={{ color: HT.icon }} /> : null}
          </span>
          {chat.constellationName ? (
            <span className="block truncate luxia-type-caption" style={{ color: HT.secondary }} title={chat.constellationName}>
              {[chat.constellationName, chat.constellationType].filter(Boolean).join(" · ")}
            </span>
          ) : null}
          {chat.projectName ? (
            <span className="block truncate luxia-type-caption" style={{ color: HT.muted }} title={chat.projectName}>{chat.projectName}</span>
          ) : null}
        </span>
      </span>
      <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-2" style={{ borderColor: HT.divider }}>
        {chat.activity ? <ActivityText activity={chat.activity} form="long" className="truncate" /> : <span />}
        <span className="inline-flex shrink-0 items-center gap-1 luxia-type-label-small" style={{ color: HT.link }} aria-hidden>
          Continue
          <LuxiaArrowRightIcon size={12} color="currentColor" className="transition-transform duration-150 group-hover/chat:translate-x-0.5" />
        </span>
      </span>
    </button>
  );
}

/** Fills the rest of a sparse card grid with a real action instead of empty space. */
function NewChatCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full min-h-[72px] w-full min-w-0 flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed px-3 py-3 text-center transition-colors hover:bg-[var(--home-tile-row-hover)] ${FOCUS_RING}`}
      style={{ borderColor: HT.chipBorder, color: HT.link }}
      data-home-chat-new=""
    >
      <Plus size={16} strokeWidth={2} aria-hidden />
      <span className="luxia-type-body-dense-strong">New Chat</span>
    </button>
  );
}

export interface ChatsCollectionHomeTileProps {
  density: HomeCollectionDensity | "two-thirds";
  /** Accessible Chats, already ordered (most recently opened first). */
  chats: readonly HomeChatTileItem[];
  label: string;
  /** Full count line (e.g. "6 Chats · most recently opened first"). */
  summary: string;
  /** Count only (e.g. "6 Chats"). */
  count: string;
  empty: HomeCollectionEmptyState;
  viewAll?: { label: string; shortLabel?: string; ariaLabel?: string; onClick: () => void };
  onNewChat?: () => void;
}

/**
 * Small — the latest Chat as a lead (Constellation type, name, time), then the
 *   next Chats as compact lines.
 * Medium — the latest Chat as a lead panel, then a timeline of the next ones.
 * Large — lead panel with the Constellation's description beside the timeline.
 * Full width — three columns of conversation cards; two rows share the card's
 *   height. With fewer than three Chats a New Chat card takes the rest of the row.
 */
function LegacyChatsCollectionHomeTile({ density, chats, label, summary, count, empty, viewAll, onNewChat }: ChatsCollectionHomeTileProps & { density: HomeCollectionDensity }) {
  const wide = density === "wide";
  const rest = wide ? chats : chats.slice(1);
  const candidate = Math.min(rest.length, OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `chats|${density}|${chats.map((chat) => chat.id).join(",")}`);

  if (chats.length === 0) {
    return (
      <CollectionHomeTile density={density} label={label} icon={chatIcon} items={[]} summary={summary} empty={empty} />
    );
  }

  const lead = chats[0];
  const shown = rest.slice(0, fitting);
  const hidden = rest.length - shown.length;

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label} corner={CORNER}>
        <button
          type="button"
          onClick={lead.onOpen}
          aria-label={lead.openLabel}
          title={[lead.title, contextLine(lead)].filter(Boolean).join(" — ")}
          className={`-mx-1 -mt-0.5 flex min-w-0 items-center gap-2.5 rounded-[8px] px-1 py-0.5 text-left hover:bg-[var(--home-tile-row-hover)] ${FOCUS_RING} ${HOME_TILE_CORNER_CLEARANCE.small}`}
        >
          <ChatGlyph chat={lead} size={32} tone="strong" />
          <span className="min-w-0 flex-1">
            <span className="block truncate luxia-type-body-dense-strong" style={{ color: HT.title }}>{lead.title}</span>
            <span className="block truncate luxia-type-caption" style={{ color: HT.muted }}>
              {[lead.activity?.short, lead.constellationName].filter(Boolean).join(" · ")}
            </span>
          </span>
        </button>
        <div ref={areaRef} className="mt-1.5 min-h-0 flex-1 overflow-hidden border-t pt-1" style={{ borderColor: HT.divider }}>
          <ul ref={listRef} className="-mx-1.5 min-w-0" aria-label={`${label}, ${count}`}>
            {shown.map((chat) => (
              <li key={chat.id} className="min-w-0"><SmallRow chat={chat} /></li>
            ))}
          </ul>
        </div>
      </HomeTileSurface>
    );
  }

  const surfaceDensity = wide ? "large" : density;
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[surfaceDensity]}`}>
      <p className="min-w-0 truncate luxia-type-caption" style={{ color: HT.muted }} title={summary}>{summary}</p>
      {viewAll ? <OpenCue label="View all" ariaLabel={viewAll.ariaLabel ?? viewAll.label} onClick={viewAll.onClick} /> : null}
    </div>
  );
  const moreLine = hidden > 0 && !viewAll ? (
    <p className="mt-1 px-1.5 luxia-type-caption" style={{ color: HT.muted }}>{`+${hidden} more`}</p>
  ) : null;

  if (wide) {
    const fillWithNewChat = Boolean(onNewChat) && shown.length < 3;
    const rowsFill = shown.length + (fillWithNewChat ? 1 : 0) > 3 ? "h-full auto-rows-fr" : "content-start";
    return (
      <HomeTileSurface density="large" label={label} corner={CORNER} className="@container">
        {header}
        <div ref={areaRef} className="mt-3 min-h-0 flex-1 overflow-hidden" data-home-chat-layout="wide">
          <ul ref={listRef} className={`grid min-w-0 ${rowsFill} grid-cols-1 gap-3 @sm:grid-cols-2 @3xl:grid-cols-3`} aria-label={label}>
            {shown.map((chat) => (
              <li key={chat.id} className="min-w-0"><ChatCard chat={chat} /></li>
            ))}
            {fillWithNewChat && onNewChat ? (
              <li className={`min-w-0 ${shown.length === 1 ? "@3xl:col-span-2" : ""}`}>
                <NewChatCard onClick={onNewChat} />
              </li>
            ) : null}
          </ul>
        </div>
        {moreLine}
      </HomeTileSurface>
    );
  }

  const list = (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className="-mx-1.5 flex min-w-0 flex-col" aria-label={`Earlier ${label.toLowerCase()}`}>
        {shown.map((chat) => (
          <li key={chat.id} className="min-w-0"><ListRow chat={chat} /></li>
        ))}
      </ul>
      {shown.length === 0 && onNewChat ? (
        <div className="pt-1"><NewChatCard onClick={onNewChat} /></div>
      ) : null}
    </div>
  );

  if (density === "large") {
    return (
      <HomeTileSurface density="large" label={label} corner={CORNER} className="@container">
        {header}
        <div className="mt-3 grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 @sm:grid-cols-2" data-home-chat-layout="large">
          <div className="min-h-0 min-w-0"><LeadChat chat={lead} detail /></div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {list}
            {moreLine}
          </div>
        </div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label={label} corner={CORNER}>
      {header}
      <div className="mt-3 flex min-h-0 min-w-0 flex-1 flex-col gap-2" data-home-chat-layout="medium">
        <div className="shrink-0"><LeadChat chat={lead} compact /></div>
        {list}
        {moreLine}
      </div>
    </HomeTileSurface>
  );
}


// =============================================================================================
// Refined Chat tiles (ENABLE_REFINED_HOME_CHAT_TILES). One family across every size: bold
// conversation titles in the primary text colour, the approved chat illustration where there is
// room (single Chat, the featured latest Chat), icon-led context, readable timestamps.
//
// Visual language (one meaning per element):
// - Chat icon: identifies a conversation (never a button).
// - Chevron: opens the conversation. Cards / rows are a container whose stretched title link
//   opens the Chat; there is exactly one Chat navigation per card.
// - Constellation and Project: one metadata group, information only (muted icons, plain text).
//   Rows never carry Project information: a row has one destination, the Chat.
// - Action area (featured and single Chat cards): Continue chat (primary) and a labelled
//   "Open project" (secondary, existing Open Project navigation, only with access), grouped
//   below the metadata. No icon-only buttons.
// - Clock, pin: context only (not interactive). Full-title tooltips only when a title is cut off.
// - Collections adapt to their size and to how many Chats there are (chatComposition).
// - Illustration: decorative (aria-hidden).
//
// Chat identity: Chats can be renamed ("Annual Report"), so cards that stand alone carry a small
// "CHAT" overline above the real saved title. In collections the Recent chats heading and count
// give the context, so rows don't repeat the word. Saved titles are shown exactly as stored.
// =============================================================================================

/** Two overlapping speech bubbles on a soft halo: the approved chat illustration (decorative). */
function ChatBubblesArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-home-chat-art="">
      <circle cx="90" cy="54" r="48" fill="var(--home-chat-art-halo, var(--luxia-opacity-brand-secondary-12))" />
      <rect x="26" y="14" width="80" height="54" rx="13" fill="var(--luxia-purple-60)" />
      <path d="M40 66 L35 85 L57 66 Z" fill="var(--luxia-purple-60)" />
      <rect x="39" y="28" width="52" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.94" />
      <rect x="39" y="39" width="40" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.94" />
      <rect x="39" y="50" width="46" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.94" />
      <rect x="70" y="54" width="60" height="36" rx="10" fill="var(--luxia-purple-10)" stroke="var(--luxia-purple-30)" strokeWidth="1.2" />
      <path d="M110 89.4 L121 101 L118 89.4" fill="var(--luxia-purple-10)" stroke="var(--luxia-purple-30)" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="81" y="65" width="38" height="4" rx="2" fill="var(--luxia-purple-60)" />
      <rect x="81" y="75" width="25" height="4" rx="2" fill="var(--luxia-purple-60)" />
    </svg>
  );
}

/** Titles use the primary text colour (not the purple link colour). */
const CHAT_TITLE = HT.text;

/**
 * Chat tiles soften the Featured surface's shadow (the Galaxy shell shadow is heavier than
 * these cards need) and give the illustration halo a lighter tone on the dark surface.
 */
const CHAT_TILE_CLASS = [
  "data-[home-tile-surface=featured]:[--home-tile-shadow:0_2px_10px_rgba(16,5,32,0.16)]!",
  "data-[home-tile-surface=featured]:[--home-tile-hover-shadow:0_4px_16px_rgba(16,5,32,0.22),0_0_0_1px_rgba(198,177,245,0.24)]!",
  "data-[home-tile-surface=featured]:[--home-chat-art-halo:rgba(198,177,245,0.14)]",
].join(" ");

/** Card / row container: the stretched Chat link makes it clickable; focus shows on the container. */
const STRETCH_CONTAINER = "relative has-[[data-chat-link]:focus-visible]:ring-2 has-[[data-chat-link]:focus-visible]:ring-[var(--luxia-border-focus)]";
const STRETCH_LINK = "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";

/** The chat identity chip (Luxia chat icon). Same chip everywhere; size depends on the tile. */
function ChatMark({ size = 32, tone = "default" }: { size?: number; tone?: "default" | "strong" }) {
  return (
    <GlyphChip size={size} tone={tone}>
      <LuxiaChatIcon size={Math.round(size * 0.52)} color="currentColor" />
    </GlyphChip>
  );
}

const constellationIcon = (size = 14) => <LuxiaConstellationIcon size={size} color="currentColor" />;
const projectIcon = (size = 14) => <LuxiaProjectsIcon size={size} color="currentColor" />;

/** Small "CHAT" overline above a stand-alone card title: the entity type, secondary to the name. */
function ChatOverline() {
  return (
    <span className="block uppercase" style={{ fontSize: 11, lineHeight: "14px", letterSpacing: "0.08em", fontWeight: 600, color: HT.secondary }}>
      Chat
    </span>
  );
}

type MetaSize = "sm" | "md" | "lg";
const META_TEXT: Record<MetaSize, { fontSize: number; lineHeight: string }> = {
  sm: { fontSize: 12, lineHeight: "16px" },
  md: { fontSize: 13, lineHeight: "18px" },
  lg: { fontSize: 15, lineHeight: "22px" },
};
const META_ICON: Record<MetaSize, number> = { sm: 12, md: 14, lg: 18 };

/**
 * Full text as a tooltip only when it is actually cut off (truncated or line-clamped). A fully
 * visible title or name gets no redundant tooltip.
 */
function tooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    // A few pixels of glyph overhang (large display type) is not a cut-off line.
    const cut = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4;
    if (cut) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

/**
 * Icon-led context line (icon first, then text). Information only: muted icon, plain text, no
 * underline, no hover state, so it never reads as a button or link.
 */
function Meta({ icon, children, size = "sm" }: { icon: ReactNode; children: string; size?: MetaSize }) {
  const showFull = tooltipIfCut(children);
  return (
    <span className={`flex min-w-0 items-center ${size === "lg" ? "gap-2.5" : "gap-1.5"}`}>
      <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{icon}</span>
      <span
        className="min-w-0 truncate"
        style={{ ...META_TEXT[size], color: size === "lg" ? HT.text : HT.secondary }}
        onPointerEnter={showFull}
      >
        {children}
      </span>
    </span>
  );
}

/** Constellation and Project as one metadata group (never interactive). */
function ChatContext({ chat, size = "sm", project = true }: { chat: HomeChatTileItem; size?: MetaSize; project?: boolean }) {
  const showProject = project && Boolean(chat.projectName);
  if (!chat.constellationName && !showProject) return null;
  return (
    <span className={`flex min-w-0 flex-col ${size === "lg" ? "gap-3" : size === "md" ? "gap-1" : "gap-0.5"}`} data-home-chat-context="">
      {chat.constellationName ? <Meta icon={constellationIcon(META_ICON[size])} size={size}>{chat.constellationName}</Meta> : null}
      {showProject ? <Meta icon={projectIcon(META_ICON[size])} size={size}>{chat.projectName!}</Meta> : null}
    </span>
  );
}

const ACTION_SIZE = {
  lg: { height: "h-11", text: "text-[15px] leading-5" },
  md: { height: "h-10", text: "text-[14px] leading-5" },
  sm: { height: "h-9", text: "text-[13px] leading-[18px]" },
} as const;

/**
 * Continue chat: the primary action, full width. `primaryIsButton` false: the card's stretched
 * title link is the Chat control and this is its visible label (one Chat destination per card).
 */
function ContinueChat({ chat, primaryIsButton = false }: { chat: HomeChatTileItem; size?: keyof typeof ACTION_SIZE; primaryIsButton?: boolean }) {
  // The shared Home primary action (same button, size and states on every tile family).
  return (
    <HomeTilePrimaryAction
      label="Continue chat"
      onClick={primaryIsButton ? chat.onOpen : undefined}
      ariaLabel={chat.openLabel}
      proxy={!primaryIsButton}
      data="data-home-chat-continue"
    />
  );
}

type NavLayout = "stacked" | "inline";

/**
 * A labelled destination row: "Constellation" or "Project", its name, and a chevron. With access
 * the whole row is one button that opens exactly that destination (existing navigation); without
 * access it is plain information with no chevron. Layered above the card's stretched Chat link.
 */
function NavRow({ kind, name, nav, layout, size }: {
  kind: "Constellation" | "Project";
  name: string;
  nav?: { ariaLabel: string; onClick: () => void };
  layout: NavLayout;
  size: MetaSize;
}) {
  const icon = kind === "Project" ? projectIcon(META_ICON[size]) : constellationIcon(META_ICON[size]);
  const nameStyle = { ...META_TEXT[size], color: HT.text, fontWeight: 600 };
  const kindStyle = { fontSize: 11, lineHeight: "14px", letterSpacing: "0.02em", color: HT.secondary };
  const inner = (
    <>
      <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.muted }}>{icon}</span>
      {layout === "stacked" ? (
        <span className="flex min-w-0 flex-1 flex-col text-left">
          <span style={kindStyle}>{kind}</span>
          <span className="truncate" style={nameStyle} onPointerEnter={tooltipIfCut(name)}>{name}</span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-1 items-baseline gap-2 text-left">
          <span className="shrink-0" style={kindStyle}>{kind}</span>
          <span className="min-w-0 truncate" style={nameStyle} onPointerEnter={tooltipIfCut(name)}>{name}</span>
        </span>
      )}
      {nav ? <ChevronRight size={size === "lg" ? 18 : 15} strokeWidth={2.2} aria-hidden className="shrink-0" style={{ color: HT.link }} /> : null}
    </>
  );
  const box = `flex w-full min-w-0 items-center ${size === "lg" ? "gap-3 px-2 py-1.5" : "gap-2 px-1.5 py-1"} rounded-[10px]`;
  return nav ? (
    <button
      type="button"
      onClick={nav.onClick}
      aria-label={nav.ariaLabel}
      className={`relative z-[1] -mx-1.5 w-[calc(100%+0.75rem)] ${box} transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      data-home-chat-nav={kind.toLowerCase()}
    >
      {inner}
    </button>
  ) : (
    <span className={`-mx-1.5 w-[calc(100%+0.75rem)] ${box}`} data-home-chat-info={kind.toLowerCase()}>{inner}</span>
  );
}

/** The Chat's Constellation and Project as labelled destination rows (larger cards only). */
function ChatNavRows({ chat, layout, size }: { chat: HomeChatTileItem; layout: NavLayout; size: MetaSize }) {
  if (!chat.constellationName && !chat.projectName) return null;
  return (
    <div className={`flex min-w-0 flex-col ${layout === "stacked" ? "gap-1" : "gap-0.5"}`} data-home-chat-destinations="">
      {chat.constellationName ? <NavRow kind="Constellation" name={chat.constellationName} nav={chat.openConstellation} layout={layout} size={size} /> : null}
      {chat.projectName ? <NavRow kind="Project" name={chat.projectName} nav={chat.openProject} layout={layout} size={size} /> : null}
    </div>
  );
}

/** Clock + relative time; pin as a status icon (labelled). Not interactive. */
function When({ chat, form = "short", size = "sm", showPin = true }: { chat: HomeChatTileItem; form?: "short" | "long"; size?: "sm" | "md"; showPin?: boolean }) {
  if (!chat.activity && !(showPin && chat.pinned)) return null;
  const text = size === "md" ? { fontSize: 14, lineHeight: "20px" } : { fontSize: 12, lineHeight: "16px" };
  return (
    <span className="flex min-w-0 items-center gap-2" style={{ ...text, color: HT.secondary }}>
      {chat.activity ? (
        <span className="inline-flex min-w-0 items-center gap-1.5" title={chat.activity.exact}>
          <Clock3 size={size === "md" ? 14 : 12} strokeWidth={2} aria-hidden style={{ color: HT.muted }} />
          <span className="truncate">{chat.activity[form]}</span>
        </span>
      ) : null}
      {showPin && chat.pinned ? <PinMark /> : null}
    </span>
  );
}

function PinMark({ size = 13 }: { size?: number }) {
  return (
    <span className="inline-flex shrink-0" style={{ color: HT.muted }} aria-label="Pinned" role="img">
      <Pin size={size} strokeWidth={2} aria-hidden />
    </span>
  );
}

const TITLE_SIZE = {
  hero: { fontSize: 30, lineHeight: "36px" },
  lg: { fontSize: 20, lineHeight: "26px" },
  md: { fontSize: 17, lineHeight: "22px" },
  sm: { fontSize: 14, lineHeight: "19px" },
  xs: { fontSize: 13, lineHeight: "18px" },
} as const;

const titleStyle = (size: keyof typeof TITLE_SIZE) => ({ ...TITLE_SIZE[size], color: CHAT_TITLE, letterSpacing: size === "hero" ? "-0.02em" : "-0.005em", overflowWrap: "anywhere" as const });

/** The conversation title as the card's one Chat link, stretched over the whole card / row. */
function ChatTitleLink({ chat, size, lines = 1 }: { chat: HomeChatTileItem; size: keyof typeof TITLE_SIZE; lines?: 1 | 2 }) {
  return (
    <button
      type="button"
      onClick={chat.onOpen}
      aria-label={chat.openLabel}
      onPointerEnter={tooltipIfCut(chat.title)}
      className={`max-w-full min-w-0 text-left font-bold ${lines === 2 ? "line-clamp-2" : "block truncate"} ${STRETCH_LINK}`}
      style={titleStyle(size)}
      data-chat-link=""
    >
      {chat.title}
    </button>
  );
}

/** The conversation title as text (when a separate Continue chat button is the Chat action). */
function ChatTitleText({ chat, size, lines = 2 }: { chat: HomeChatTileItem; size: keyof typeof TITLE_SIZE; lines?: 1 | 2 }) {
  return (
    <h3 className={`min-w-0 font-bold ${lines === 2 ? "line-clamp-2" : "truncate"}`} style={titleStyle(size)} onPointerEnter={tooltipIfCut(chat.title)}>
      {chat.title}
    </h3>
  );
}

/** Chevron: "opens the conversation" (decorative; the stretched title link is the control). */
function Chevron({ size = 14 }: { size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2.2} className="transition-transform duration-150 group-hover/chat:translate-x-0.5" />
    </span>
  );
}

/** "View all" with a comfortable click target. */
function ViewAll({ viewAll, compact = false }: { viewAll?: ChatsCollectionHomeTileProps["viewAll"]; compact?: boolean }) {
  if (!viewAll) return null;
  return (
    <OpenCue
      label={compact ? viewAll.shortLabel ?? "View all" : viewAll.label}
      ariaLabel={viewAll.ariaLabel ?? viewAll.label}
      onClick={viewAll.onClick}
      className="-my-1 min-h-8 rounded-[8px] px-2 hover:bg-[var(--home-tile-row-hover)]"
    />
  );
}

// Specific Chat (refined)

function RefinedChatHomeTile({ density, chat, openProject }: ChatHomeTileProps) {
  const label = `Chat ${chat.title}`;
  // The tile's own Open Project (same navigation) wins over the item's.
  const item: HomeChatTileItem = openProject ? { ...chat, openProject } : chat;

  if (density === "small") {
    // A shortcut to one conversation: CHAT overline, title, time (and pin) beside the
    // illustration, then "Continue chat" and its chevron. The whole card opens the Chat; nothing
    // on it describes another destination.
    return (
      <HomeTileSurface density="small" label={label} className={CHAT_TILE_CLASS}>
        <div className={`group/chat ${STRETCH_CONTAINER} -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-center rounded-[10px] p-1`} data-home-chat-layout="small">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <ChatOverline />
              <ChatTitleLink chat={item} size="md" />
              <When chat={item} />
            </div>
            <ChatBubblesArt className="-mr-1 w-[80px]" />
          </div>
          <div className="mt-2 flex min-w-0 items-center justify-between gap-2 border-t pt-2" style={{ borderColor: HT.divider }}>
            <span className="font-semibold" style={{ fontSize: 13, lineHeight: "18px", color: HT.link }}>Continue chat</span>
            <Chevron size={16} />
          </div>
        </div>
      </HomeTileSurface>
    );
  }

  // Medium: the approved reference. Header (CHAT overline, large title, time, illustration),
  // divider, the labelled Constellation and Project destinations, then Continue chat.
  return (
    <HomeTileSurface density="medium" label={label} className={CHAT_TILE_CLASS}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col" data-home-chat-layout="medium">
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <ChatOverline />
            <ChatTitleText chat={item} size="hero" lines={2} />
            <When chat={item} form="long" size="md" />
          </div>
          <ChatBubblesArt className="-mr-2 w-[128px]" />
        </div>
        {item.constellationName || item.projectName ? (
          <div className="mt-4 border-t pt-3" style={{ borderColor: HT.divider }}>
            <ChatNavRows chat={item} layout="stacked" size="lg" />
          </div>
        ) : null}
        <div className={`mt-auto pt-4 ${HOME_TILE_CTA_FOOTER}`}>
          <ContinueChat chat={item} size="lg" primaryIsButton />
        </div>
      </div>
    </HomeTileSurface>
  );
}

// Chats collection (refined)

/** The Recent chats size this tile renders (Two-thirds is a separate composition). */
export type ChatsCollectionDensity = HomeCollectionDensity | "two-thirds";

/** Most Chats a list composition offers (the tile shows only as many as fit). */
const REFINED_OFFER: Record<ChatsCollectionDensity, number> = { small: 3, medium: 5, large: 5, "two-thirds": 4, wide: 8 };

/**
 * How a collection lays out its Chats, from its size and how many Chats there are. Sparse
 * collections get a composition made for that count instead of a half-empty list.
 * - single: one Chat in a Small tile, as a compact card.
 * - featured: one Chat, the vertical featured card (Medium).
 * - spotlight: one Chat, a horizontal featured card (Large, Two-thirds, Full width).
 * - stack: 2–3 Chats as stacked cards sharing the height (Medium).
 * - row: 2–3 Chats as tall cards side by side (Large: 2, Two-thirds: 2–3).
 * - featured-stack: the latest Chat featured, the next 2–3 as stacked cards.
 * - featured-list: the latest Chat featured, then a list of as many rows as fit.
 * - grid: Full width; one row of tall cards, or two balanced rows (3+2, 3+3, 4+3, 4+4).
 * - list: rows (Small, Medium with 4+).
 */
type ChatComposition = "single" | "featured" | "spotlight" | "stack" | "row" | "featured-stack" | "featured-list" | "grid" | "list";

function chatComposition(density: ChatsCollectionDensity, n: number): ChatComposition {
  switch (density) {
    case "small":
      return n === 1 ? "single" : "list";
    case "medium":
      return n === 1 ? "featured" : n <= 3 ? "stack" : "list";
    case "large":
      return n === 1 ? "spotlight" : n === 2 ? "row" : n <= 4 ? "featured-stack" : "featured-list";
    case "two-thirds":
      return n === 1 ? "spotlight" : n <= 3 ? "row" : n === 4 ? "featured-stack" : "featured-list";
    case "wide":
      return n === 1 ? "spotlight" : "grid";
  }
}

/** Live size of an element (ResizeObserver). */
function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

/** Full width rows: as many columns as keep a card readable, then one or two balanced rows. */
const WIDE_CARD_MIN_PX = 212;
const WIDE_GAP_PX = 12;
function wideRows(n: number, width: number): number[] {
  const columns = Math.max(1, Math.min(4, Math.floor((width + WIDE_GAP_PX) / (WIDE_CARD_MIN_PX + WIDE_GAP_PX)) || 4));
  if (n <= columns) return [n];
  const total = Math.min(n, columns * 2);
  const top = Math.min(columns, Math.ceil(total / 2));
  return [top, total - top];
}

/**
 * One list-row anatomy for every collection size: chat chip, bold title, one context line
 * (Constellation), aligned timestamp, chevron. The whole row has one destination: the Chat.
 * `highlight` adds only a subtle background (most recent).
 * - compact (Small): no context line.
 * - narrow (beside the featured card in Large): context line is the time; no time column.
 */
function ChatRow({ chat, variant, highlight = false }: { chat: HomeChatTileItem; variant: "compact" | "regular" | "narrow"; highlight?: boolean }) {
  const compact = variant === "compact";
  const narrow = variant === "narrow";
  return (
    <div
      className={`group/chat ${STRETCH_CONTAINER} flex w-full min-w-0 items-center transition-colors ${
        compact ? "gap-2 rounded-[8px] px-1.5 py-px" : narrow ? "gap-2.5 rounded-[12px] px-2 py-1.5" : "gap-3 rounded-[12px] px-2.5 py-2"
      } ${highlight ? "bg-[var(--home-tile-panel)] hover:bg-[var(--home-tile-panel-hover)]" : "hover:bg-[var(--home-tile-row-hover)]"}`}
      data-home-chat-lead={highlight ? "" : undefined}
    >
      <ChatMark size={compact ? 18 : narrow ? 32 : 36} tone={highlight ? "strong" : "default"} />
      <span className="min-w-0 flex-1">
        <ChatTitleLink chat={chat} size={compact ? "xs" : "sm"} />
        {narrow ? (
          chat.activity ? <span className="mt-0.5 block"><When chat={chat} showPin={false} /></span> : null
        ) : !compact ? (
          <span className="mt-0.5 block"><ChatContext chat={chat} project={false} /></span>
        ) : null}
      </span>
      {chat.activity && !narrow ? (
        <span className={`${compact ? "" : "w-[60px]"} shrink-0 text-right tabular-nums`} style={{ fontSize: 12, lineHeight: "16px", color: HT.secondary }} title={chat.activity.exact}>
          {chat.activity.short}
        </span>
      ) : null}
      <Chevron size={compact ? 12 : 14} />
    </div>
  );
}

const PANEL_CARD = "group/chat relative flex h-full w-full min-w-0 rounded-[14px] bg-[var(--home-tile-panel)] transition-colors hover:bg-[var(--home-tile-panel-hover)]";

/**
 * Two-row card (Full width with 5+ Chats): chat chip + CHAT overline (+ pin), the title,
 * the metadata group, then time and chevron.
 */
function RefinedChatCard({ chat, highlight }: { chat: HomeChatTileItem; highlight: boolean }) {
  return (
    <div
      className={`${PANEL_CARD} ${STRETCH_CONTAINER} flex-col justify-between gap-1.5 px-3.5 py-3`}
      style={highlight ? { boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-24)" } : undefined}
    >
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="flex min-w-0 items-center gap-2">
          <ChatMark size={26} tone={highlight ? "strong" : "default"} />
          <span className="min-w-0 flex-1"><ChatOverline /></span>
          {chat.pinned ? <PinMark size={12} /> : null}
        </span>
        <ChatTitleLink chat={chat} size="sm" />
        <ChatContext chat={chat} project={false} />
      </span>
      <span className="flex min-w-0 items-center justify-between gap-3 border-t pt-1.5" style={{ borderColor: HT.divider }}>
        {chat.activity ? <When chat={chat} showPin={false} /> : <span />}
        <Chevron />
      </span>
    </div>
  );
}

/**
 * Tall card (one row of 2–4 Chats): the chat illustration leads, then CHAT, a two-line title and
 * the time; the Constellation and the chevron sit at the foot. The whole card opens the Chat.
 */
function ChatTallCard({ chat, highlight, width }: { chat: HomeChatTileItem; highlight: boolean; width: number }) {
  // The illustration scales with the card so a tall card is composed, not stretched.
  const artWidth = Math.round(Math.max(96, Math.min(156, (width || 260) * 0.46)));
  return (
    <div
      className={`${PANEL_CARD} ${STRETCH_CONTAINER} flex-col px-4 py-4`}
      style={highlight ? { boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-24)" } : undefined}
      data-home-chat-card="tall"
    >
      <span className="flex min-w-0 items-start justify-between gap-2">
        <span className="-ml-1 block" style={{ width: artWidth }}><ChatBubblesArt className="w-full" /></span>
        {chat.pinned ? <PinMark size={13} /> : null}
      </span>
      <span className="mt-2 block"><ChatOverline /></span>
      <span className="mt-0.5 block"><ChatTitleLink chat={chat} size="md" lines={2} /></span>
      {chat.activity ? <span className="mt-1 block"><When chat={chat} showPin={false} /></span> : null}
      <span className="mt-auto flex min-w-0 items-center justify-between gap-3 border-t pt-2.5" style={{ borderColor: HT.divider }}>
        <span className="min-w-0 flex-1"><ChatContext chat={chat} project={false} /></span>
        <Chevron size={16} />
      </span>
    </div>
  );
}

/** Stacked card (2–3 Chats sharing the height): chip, title, context, time, chevron in one row. */
function ChatStackCard({ chat, highlight, rich }: { chat: HomeChatTileItem; highlight: boolean; rich: boolean }) {
  return (
    <div
      className={`${PANEL_CARD} ${STRETCH_CONTAINER} items-center gap-3 px-3.5 py-2.5`}
      style={highlight ? { boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-24)" } : undefined}
      data-home-chat-card="stack"
    >
      <ChatMark size={rich ? 40 : 34} tone={highlight ? "strong" : "default"} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <ChatTitleLink chat={chat} size={rich ? "md" : "sm"} />
        <ChatContext chat={chat} project={false} />
        {chat.activity ? <When chat={chat} /> : null}
      </span>
      <Chevron size={16} />
    </div>
  );
}

/**
 * The latest Chat featured, vertical (Medium alone, or beside the list in Large / Two-thirds):
 * illustration, CHAT, title, time, the metadata group, then the action area.
 */
function FeaturedChat({ chat, roomy = false }: { chat: HomeChatTileItem; roomy?: boolean }) {
  return (
    <div className={`${PANEL_CARD} ${STRETCH_CONTAINER} @container/featured flex-col px-3.5 py-3.5`} data-home-chat-lead="">
      <span className="flex min-w-0 items-center gap-2">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-2"><ChatOverline />{chat.pinned ? <PinMark size={12} /> : null}</span>
          <ChatTitleLink chat={chat} size="lg" lines={roomy ? 2 : 1} />
          <When chat={chat} form="long" showPin={false} />
        </span>
        <ChatBubblesArt className={`-mr-1 shrink-0 ${roomy ? "w-[64px] @min-[17.5rem]/featured:w-[104px]" : "w-[60px] @min-[17.5rem]/featured:w-[76px]"}`} />
      </span>
      {chat.constellationName || chat.projectName ? (
        <span className={`block border-t ${roomy ? "mt-3 pt-2" : "mt-2 pt-1.5"}`} style={{ borderColor: HT.divider }}>
          <ChatNavRows chat={chat} layout={roomy ? "stacked" : "inline"} size="md" />
        </span>
      ) : null}
      <span className={`mt-auto block shrink-0 ${roomy ? "pt-3" : "pt-2"}`}><ContinueChat chat={chat} size={roomy ? "md" : "sm"} /></span>
    </div>
  );
}

/**
 * One Chat in a wide tile: the illustration beside a featured composition (CHAT, title, time,
 * metadata group, action area), centred so a wide tile never shows one stretched card.
 */
function ChatSpotlight({ chat, wide }: { chat: HomeChatTileItem; wide: boolean }) {
  return (
    <div className={`${PANEL_CARD} ${STRETCH_CONTAINER} items-stretch justify-center px-6 pt-5 ${HOME_TILE_CTA_FOOTER}`} data-home-chat-lead="" data-home-chat-card="spotlight">
      <div className={`flex w-full min-w-0 items-stretch ${wide ? "max-w-[56rem] gap-10" : "gap-6"}`}>
        <ChatBubblesArt className={`shrink-0 self-center ${wide ? "w-[190px]" : "w-[132px]"}`} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span aria-hidden className="mt-auto" />
          <span className="flex min-w-0 items-center gap-2"><ChatOverline />{chat.pinned ? <PinMark size={13} /> : null}</span>
          <span className="mt-1 block"><ChatTitleLink chat={chat} size={wide ? "hero" : "lg"} lines={2} /></span>
          <span className="mt-1.5 block"><When chat={chat} form="long" size="md" showPin={false} /></span>
          {chat.constellationName || chat.projectName ? (
            <span className="mt-3 block border-t pt-2" style={{ borderColor: HT.divider }}><ChatNavRows chat={chat} layout={wide ? "stacked" : "inline"} size="md" /></span>
          ) : null}
          <span className={`mt-auto block pt-3 ${wide ? "max-w-[24rem]" : ""}`}><ContinueChat chat={chat} size="md" /></span>
        </div>
      </div>
    </div>
  );
}

function RefinedChatsCollectionHomeTile({ density: sizeDensity, chats, label, summary, count, empty, viewAll }: ChatsCollectionHomeTileProps) {
  const n = chats.length;
  const box = useBoxSize<HTMLDivElement>();
  // Narrower than a Medium tile's content (the stacked Home on a phone): use the Medium composition,
  // designed for that space, instead of squeezing a Large / Two-thirds / Full width one.
  const density: ChatsCollectionDensity = isNarrowCollection(sizeDensity, box.w) ? "medium" : sizeDensity;
  const composition = chatComposition(density, n);
  // Lists measure how many rows fit; the other compositions show an exact count.
  const listItems = composition === "featured-list" ? chats.slice(1) : composition === "list" ? chats : [];
  const candidate = Math.min(listItems.length, REFINED_OFFER[density]);
  const { areaRef, listRef, count: fitting } = useFittingCount(candidate, `chats-refined|${density}|${composition}|${chats.map((chat) => chat.id).join(",")}`);

  if (n === 0) {
    return <CollectionHomeTile density={density === "two-thirds" ? "large" : density} label={label} icon={chatIcon} items={[]} summary={summary} empty={empty} />;
  }

  const rows = composition === "grid" ? wideRows(n, box.w || 1200) : [];
  const shownCount =
    composition === "list" ? fitting
    : composition === "featured-list" ? 1 + fitting
    : composition === "grid" ? rows.reduce((sum, r) => sum + r, 0)
    : composition === "stack" || composition === "row" ? n
    : composition === "featured-stack" ? n
    : 1;
  const hidden = n - shownCount;
  const surfaceDensity = density === "wide" || density === "two-thirds" ? "large" : density;
  // The count and the collection's own action (whatever the number of Chats shown).
  const header = (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[surfaceDensity]}`}>
      <p className="min-w-0 truncate" style={{ fontSize: 12, lineHeight: "16px", color: HT.secondary }}>{count}</p>
      {n > 0 ? <ViewAll viewAll={viewAll} compact={density === "small"} /> : null}
    </div>
  );
  const moreLine = hidden > 0 && !viewAll ? (
    <p className="mt-1 px-1.5" style={{ fontSize: 12, lineHeight: "16px", color: HT.secondary }}>{`+${hidden} more`}</p>
  ) : null;
  const listLabel = composition === "featured-list" ? `Earlier ${label.toLowerCase()}` : `${label}, ${count}`;
  const list = (variant: "compact" | "regular" | "narrow", highlightFirst: boolean) => (
    <div ref={areaRef} className="min-h-0 flex-1 overflow-hidden">
      <ul ref={listRef} className={`flex min-w-0 flex-col ${variant === "compact" ? "-mx-1.5 gap-px" : "-mx-1 gap-1"}`} aria-label={listLabel}>
        {listItems.slice(0, fitting).map((chat, index) => (
          <li key={chat.id} className="min-w-0"><ChatRow chat={chat} variant={variant} highlight={highlightFirst && index === 0} /></li>
        ))}
      </ul>
    </div>
  );
  const body = (layout: string, content: ReactNode, className = "") => (
    <div ref={box.ref} className={`mt-3 flex min-h-0 min-w-0 flex-1 flex-col ${className}`} data-home-chat-layout={density} data-home-chat-composition={layout}>
      {content}
    </div>
  );

  let content: ReactNode;
  switch (composition) {
    case "single":
      content = (
        <div className={`group/chat ${STRETCH_CONTAINER} flex min-w-0 flex-1 items-center gap-3 rounded-[10px] bg-[var(--home-tile-panel)] px-3 transition-colors hover:bg-[var(--home-tile-panel-hover)]`} data-home-chat-lead="">
          <ChatMark size={34} tone="strong" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><ChatTitleLink chat={chats[0]} size="sm" /><When chat={chats[0]} /></span>
          <Chevron size={16} />
        </div>
      );
      break;
    case "featured":
      content = <FeaturedChat chat={chats[0]} roomy />;
      break;
    case "spotlight":
      content = <ChatSpotlight chat={chats[0]} wide={density === "wide"} />;
      break;
    case "stack":
      content = (
        <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
          {chats.map((chat, index) => (
            <li key={chat.id} className="flex min-h-0 min-w-0 flex-1"><ChatStackCard chat={chat} highlight={index === 0} rich={n === 2} /></li>
          ))}
        </ul>
      );
      break;
    case "row": {
      const cardW = box.w ? (box.w - (n - 1) * WIDE_GAP_PX) / n : 0;
      content = (
        <ul className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label={listLabel}>
          {chats.map((chat, index) => (
            <li key={chat.id} className="flex min-h-0 min-w-0"><ChatTallCard chat={chat} highlight={index === 0} width={cardW} /></li>
          ))}
        </ul>
      );
      break;
    }
    case "featured-stack":
    case "featured-list":
      content = (
        <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 ${density === "two-thirds" ? "@md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @md:grid-rows-[minmax(0,1fr)] @md:gap-4" : "@sm:grid-cols-2 @sm:grid-rows-[minmax(0,1fr)]"}`}>
          <div className="flex min-h-0 min-w-0"><FeaturedChat chat={chats[0]} roomy /></div>
          <div className="flex min-h-0 min-w-0 flex-col">
            {composition === "featured-stack" ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label={listLabel}>
                {chats.slice(1).map((chat) => (
                  <li key={chat.id} className="flex min-h-0 min-w-0 flex-1"><ChatStackCard chat={chat} highlight={false} rich={n === 3} /></li>
                ))}
              </ul>
            ) : (
              <>
                {list(density === "large" ? "narrow" : "regular", false)}
                {moreLine}
              </>
            )}
          </div>
        </div>
      );
      break;
    case "grid": {
      const single = rows.length === 1;
      let start = 0;
      content = (
        <div className="flex min-h-0 flex-1 flex-col gap-3" aria-label={listLabel} role="list">
          {rows.map((size, rowIndex) => {
            const items = chats.slice(start, start + size);
            start += size;
            const cardW = box.w ? (box.w - (size - 1) * WIDE_GAP_PX) / size : 0;
            return (
              <div key={rowIndex} className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {items.map((chat) => (
                  <div key={chat.id} role="listitem" className="flex min-h-0 min-w-0">
                    {single
                      ? <ChatTallCard chat={chat} highlight={chat.id === chats[0].id} width={cardW} />
                      : <RefinedChatCard chat={chat} highlight={chat.id === chats[0].id} />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "list":
      content = (
        <>
          {list(density === "small" ? "compact" : "regular", true)}
          {moreLine}
        </>
      );
      break;
  }

  return (
    <HomeTileSurface density={surfaceDensity} label={label} corner={CORNER} className={`@container ${CHAT_TILE_CLASS}`}>
      {header}
      {body(composition, content, density === "small" ? "!mt-1" : "")}
    </HomeTileSurface>
  );
}

// Public tiles: the refined design, or the previous one when the flag is off.

export function ChatHomeTile(props: ChatHomeTileProps) {
  return ENABLE_REFINED_HOME_CHAT_TILES ? <RefinedChatHomeTile {...props} /> : <LegacyChatHomeTile {...props} />;
}

export function ChatsCollectionHomeTile(props: ChatsCollectionHomeTileProps) {
  if (ENABLE_REFINED_HOME_CHAT_TILES) return <RefinedChatsCollectionHomeTile {...props} />;
  // The previous design has no Two-thirds composition; it renders the Large one there.
  return <LegacyChatsCollectionHomeTile {...props} density={props.density === "two-thirds" ? "large" : props.density} />;
}
