import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type MouseEvent as ReactMouseEvent } from "react";
import { toast } from "sonner";
import {
  Plus, X, Pin, PinOff, Copy, Edit3, ChevronDown, MessageSquare, XSquare, MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { LuxiaStarLogo } from "@/app/components/LuxiaStarLogo";
import { LuxiaGalaxyIcon } from "@/assets/icons";
import { ResponseActionsFooter } from "@/app/features/chat/ResponseActionsFooter";
import { LuxiaResponseCard } from "@/app/features/chat/LuxiaResponseCard";
import { VerifaiReviewMessage } from "@/app/features/verifai";
import { hydrateMessageResponsePresentation } from "@/app/features/constellation-settings/responseConfidence";
import { getProjectNameById } from "@/app/features/project";
import type { HomeProjectCard } from "@/app/features/home";
import { LX } from "@/app/features/active-data-tables/tokens";
import { CHROME_TAB_STATES_ACTIVE, connectedTabsClass, ENABLE_CONNECTED_WORKSPACE_TABS, OPEN_TABS_MENU_ACTIVE, TAB_POLISH_ACTIVE } from "@/app/features/chat/connectedWorkspaceTabs"; // [connected-tabs experiment]
import { isCoreUxPreview } from "@/app/features/core-ux/previewMode";
import { OpenTabsMenu } from "@/app/features/chat/OpenTabsMenu"; // [connected-tabs experiment · open tabs menu]
import { compactTabTitles } from "@/app/features/chat/tabTitles"; // [connected-tabs experiment · final polish]
import { ChatTabPreview, ChatTabPreviewProvider, type ChatTabPreviewDetails } from "@/app/features/chat/ChatTabPreview"; // [connected-tabs experiment · final polish]
import { ConnectedTabOutline } from "@/app/features/chat/ConnectedTabOutline"; // [connected-tabs experiment]
import {
  CONSTELLATION_STYLE,
  getConstellationSourceLabel,
  type Chat,
  type Constellation,
  type Message,
} from "./appSectionShared";

/** Chat tab strip sizing (px): smallest tab that still shows a title start, type and a usable X. */
const TAB_MIN = 116;
// [connected-tabs experiment] wider gap so the active tab's concave corners never touch a neighbour.
const TAB_GAP = CHROME_TAB_STATES_ACTIVE ? 3 : ENABLE_CONNECTED_WORKSPACE_TABS ? 14 : 6;
/** [connected-tabs experiment · Chrome states] tab widths: max, icon-only minimum, active minimum. */
const CHROME_TAB_MAX = 220;
const CHROME_TAB_MIN = 44;
/** Refined chat variants: tabs keep a readable title; tabs that do not fit scroll and the Open tabs menu counts them. */
const REFINED_TAB_MIN = 96;
const CHROME_ACTIVE_MIN = 160;
/** Equal widths (no movement on selection) while every tab gets at least this much. */
const CHROME_COMFORTABLE = 140;
/** Extra space before Add tab so the active tab's concave corner (10px) never meets it (matches the CSS). */
const CHROME_ADD_CLEARANCE = 9;
/**
 * The Open tabs menu stays in Original mode only. The Simplified Core UX has no Open tabs control: every tab is in
 * the strip (which scrolls when they do not fit) and the sidebar's Chats panel lists every chat.
 */
const OPEN_TABS_MENU_ON = OPEN_TABS_MENU_ACTIVE && !isCoreUxPreview();
/** [connected-tabs experiment · open tabs menu] menu button + room for the first active tab's left concave corner (matches the CSS). */
const OPEN_TABS_MENU_SPACE = OPEN_TABS_MENU_ON ? 36 + 11 : 0;
// [connected-tabs experiment] controls match the 36px tab height there.
const NEW_TAB_WIDTH = ENABLE_CONNECTED_WORKSPACE_TABS ? 36 : 30;
const MORE_TABS_WIDTH = 50;

const EMPTY_PROMPTS = [
  "What information is available here?",
  "Give me a brief summary",
  "What are the key topics?",
  "Walk me through the structure",
];

export function ChatTabBar({ chats, activeId, onSelect, onNew, onClose, onPin, onRename, projects, constellations, galaxyTabLabel = "project", refined = false, onCloseOthers, onCloseAll, compact = false }: {
  chats: Chat[]; activeId: string;
  onSelect: (id: string) => void; onNew: () => void;
  onClose: (id: string) => void; onPin: (id: string) => void;
  /** Refined chat variants: the tab menu is a keyboard-accessible menu with real actions only. */
  refined?: boolean;
  onCloseOthers?: (id: string) => void;
  /** Closes every unpinned tab of this Project (never deletes). */
  onCloseAll?: () => void;
  /** Phones: only the active tab is shown; the Open tabs menu lists and counts all of them. */
  compact?: boolean;
  /** Shared rename handler: returns an error message (shown inline) or null. */
  onRename: (id: string, v: string) => string | null | void;
  projects: readonly HomeProjectCard[];
  constellations: Constellation[];
  /** Galaxy capsule text: the Project name (default) or "Galaxy" when capsules are Project-scoped. */
  galaxyTabLabel?: "project" | "galaxy";
}) {
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renameErrorPos, setRenameErrorPos] = useState<{ top: number; left: number } | null>(null);
  const commitRename = (id: string, onFail: "keep" | "cancel") => {
    const error = renameVal.trim() ? onRename(id, renameVal.trim()) : "Enter a chat name.";
    if (typeof error === "string" && error) {
      if (onFail === "keep") {
        // Fixed position: the tab strip clips its overflow and would clip an absolute message.
        const r = renameRef.current?.getBoundingClientRect();
        setRenameErrorPos(r ? { top: r.bottom + 12, left: Math.max(8, Math.min(r.left - 8, window.innerWidth - 268)) } : null);
        setRenameError(error);
        return;
      }
      toast.error(error);
    }
    setRenameError(null);
    setRenaming(null);
    if (refined) window.requestAnimationFrame(() => barRef.current?.querySelector<HTMLElement>(`[data-chat-tab="${CSS.escape(id)}"] button`)?.focus());
  };
  const renameRef = useRef<HTMLInputElement>(null);
  const renamingRef = useRef<string | null>(null);
  renamingRef.current = renaming;
  const menuReturnRef = useRef<string | null>(null);

  useEffect(() => { if (renaming) renameRef.current?.focus(); }, [renaming]);
  useEffect(() => {
    if (refined) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [refined]);
  useEffect(() => { if (menu) menuReturnRef.current = menu.id; }, [menu]);

  /*
   * Browser-style tabs: each keeps its natural size while there is room, then all shrink together
   * (flex-shrink) down to TAB_MIN. Tabs that would still not fit go into the "+N" menu, so the
   * strip never scrolls and the X never gets too small. The active tab is always kept visible.
   */
  const barRef = useRef<HTMLDivElement>(null);
  const [barWidth, setBarWidth] = useState(0);
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    // Content width (inside the strip's padding, which holds the concave-corner clearance and inset).
    const pad = getComputedStyle(bar);
    setBarWidth(bar.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight));
    const observer = new ResizeObserver(([entry]) => setBarWidth(entry.contentRect.width));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);
  const fitting = (room: number) => Math.max(1, Math.floor((room + TAB_GAP) / (TAB_MIN + TAB_GAP)));
  const tabRoom = barWidth - NEW_TAB_WIDTH - TAB_GAP;
  let visibleChats = chats;
  let hiddenChats: Chat[] = [];
  // [connected-tabs experiment · Chrome states] no "+N" menu: tabs compress instead (below).
  if (!CHROME_TAB_STATES_ACTIVE && barWidth > 0 && chats.length > fitting(tabRoom)) {
    const count = fitting(tabRoom - MORE_TABS_WIDTH - TAB_GAP);
    let shown = chats.slice(0, count);
    if (!shown.some((chat) => chat.id === activeId)) {
      const active = chats.find((chat) => chat.id === activeId);
      if (active) shown = [...shown.slice(0, count - 1), active];
    }
    const shownIds = new Set(shown.map((chat) => chat.id));
    visibleChats = chats.filter((chat) => shownIds.has(chat.id));
    hiddenChats = chats.filter((chat) => !shownIds.has(chat.id));
  }
  // Phones: only the active tab while the Open tabs menu lists the others (Original); otherwise every tab stays reachable.
  if (compact && OPEN_TABS_MENU_ON) {
    visibleChats = chats.filter((chat) => chat.id === activeId);
    hiddenChats = [];
  }
  /*
   * [connected-tabs experiment · Chrome states] adaptive compression from the strip's measured width:
   * while every tab fits at ≥ 140px they all share one width (max 220px), so selecting a tab moves
   * nothing. Once compressed, the active tab keeps ≥ 160px and the inactive tabs share the rest (min 44px,
   * icon-only). The inactive width picks a density: comfortable → compact (less padding) → tight (no type
   * label, close on hover/focus) → icon (title hidden). Below the minimum the strip scrolls.
   */
  let chromeActiveW = 0;
  let chromeInactiveW = 0;
  let density: "comfortable" | "compact" | "tight" | "icon" = "comfortable";
  let stripOverflows = false;
  let hiddenTabCount = 0;
  if (CHROME_TAB_STATES_ACTIVE && barWidth > 0) {
    const n = compact && OPEN_TABS_MENU_ON ? 1 : Math.max(1, chats.length);
    const room = barWidth - NEW_TAB_WIDTH - TAB_GAP - CHROME_ADD_CLEARANCE - (OPEN_TABS_MENU_SPACE ? OPEN_TABS_MENU_SPACE + TAB_GAP : 0) - (n - 1) * TAB_GAP;
    const share = Math.min(CHROME_TAB_MAX, room / n);
    if (n === 1 || share >= CHROME_COMFORTABLE) {
      chromeActiveW = chromeInactiveW = share;
    } else {
      chromeActiveW = Math.max(share, Math.min(CHROME_ACTIVE_MIN, room));
      chromeInactiveW = Math.max(refined ? REFINED_TAB_MIN : CHROME_TAB_MIN, (room - chromeActiveW) / (n - 1));
    }
    density = n === 1 || chromeInactiveW >= CHROME_COMFORTABLE ? "comfortable" : chromeInactiveW >= 100 ? "compact" : chromeInactiveW >= 56 ? "tight" : "icon";
    stripOverflows = refined && n > 1 && chromeActiveW + (n - 1) * chromeInactiveW > room + 1;
    if (stripOverflows) hiddenTabCount = Math.max(1, n - 1 - Math.floor(Math.max(0, room - chromeActiveW) / (chromeInactiveW + TAB_GAP)));
  }
  /*
   * [connected-tabs experiment · Chrome states] Chrome-like close: after a pointer click on a tab's X the
   * remaining tabs keep their widths (and a spacer keeps the strip's scroll width), so the next tab's X
   * slides under the pointer. Tabs re-fit when the pointer leaves the strip or a tab is opened.
   */
  const [closeHold, setCloseHold] = useState<{ active: number; inactive: number; density: typeof density; spacer: number; count: number } | null>(null);
  useEffect(() => { if (closeHold && chats.length > closeHold.count) setCloseHold(null); }, [chats.length, closeHold]);
  if (CHROME_TAB_STATES_ACTIVE && closeHold) {
    chromeActiveW = closeHold.active;
    chromeInactiveW = closeHold.inactive;
    density = closeHold.density;
  }
  const holdOnClose = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (!CHROME_TAB_STATES_ACTIVE || e.detail === 0) return; // keyboard close: re-fit at once
    const tab = e.currentTarget.closest<HTMLElement>("[data-chat-tab]");
    const removed = (tab?.getBoundingClientRect().width ?? 0) + TAB_GAP;
    setCloseHold((prev) => ({
      active: prev?.active ?? chromeActiveW,
      inactive: prev?.inactive ?? chromeInactiveW,
      density: prev?.density ?? density,
      spacer: (prev?.spacer ?? 0) + removed,
      count: chats.length - 1,
    }));
  };
  // [connected-tabs experiment · Chrome states] a plain vertical mouse wheel scrolls an overflowing strip.
  useEffect(() => {
    const bar = barRef.current;
    if (!CHROME_TAB_STATES_ACTIVE || !bar) return;
    const onWheel = (e: WheelEvent) => {
      if (bar.scrollWidth <= bar.clientWidth + 1 || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.ctrlKey) return;
      e.preventDefault();
      bar.scrollLeft += e.deltaY;
    };
    bar.addEventListener("wheel", onWheel, { passive: false });
    return () => bar.removeEventListener("wheel", onWheel);
  }, []);
  const tabLabelOf = (chat: Chat) => chat.chatType === "galaxy"
    ? (galaxyTabLabel === "galaxy" ? "Galaxy" : getProjectNameById(chat.projectId, projects)!)
    : chat.label;

  /*
   * [connected-tabs experiment · final polish] compact titles: a tab shows its compact title (e.g.
   * "Chat 17") only when the FULL title does not fit its title slot. The slot is measured from the tab's
   * fixed width (independent of which text is shown, so this never oscillates); text width comes from
   * the title's own font via canvas.
   */
  const compactTitles = TAB_POLISH_ACTIVE ? compactTabTitles(visibleChats.map((chat) => ({ id: chat.id, title: tabLabelOf(chat) }))) : null;
  const [compactIds, setCompactIds] = useState<ReadonlySet<string>>(() => new Set());
  const measureCanvas = useRef<CanvasRenderingContext2D | null>(null);
  useLayoutEffect(() => {
    if (!TAB_POLISH_ACTIVE || !compactTitles) return;
    const bar = barRef.current;
    if (!bar) return;
    const ctx = measureCanvas.current ?? (measureCanvas.current = document.createElement("canvas").getContext("2d"));
    if (!ctx) return;
    const next = new Set<string>();
    for (const tab of bar.querySelectorAll<HTMLElement>("[data-chat-tab]")) {
      const id = tab.getAttribute("data-chat-tab")!;
      const full = tab.querySelector<HTMLElement>("[data-chat-tab-name]")?.dataset.chatTabName ?? "";
      const title = tab.querySelector<HTMLElement>("[data-chat-tab-title]");
      const button = title?.closest("button");
      const row = title?.parentElement;
      if (!compactTitles.has(id) || !title || !button || !row) continue;
      const shown = (el: Element) => { const cs = getComputedStyle(el); return cs.display !== "none" && cs.position !== "absolute"; };
      const bcs = getComputedStyle(button);
      let slot = button.clientWidth - parseFloat(bcs.paddingLeft) - parseFloat(bcs.paddingRight);
      const items = [...button.children].filter(shown);
      slot -= (items.length - 1) * parseFloat(bcs.columnGap || "0");
      for (const item of items) if (item !== row) slot -= item.getBoundingClientRect().width;
      const rcs = getComputedStyle(row);
      for (const item of [...row.children].filter(shown)) if (item !== title) slot -= item.getBoundingClientRect().width + parseFloat(rcs.columnGap || "0");
      slot = Math.min(slot, parseFloat(getComputedStyle(title).maxWidth) || Infinity);
      ctx.font = getComputedStyle(title).font;
      if (ctx.measureText(full).width > slot + 0.5) next.add(id);
    }
    setCompactIds((prev) => (prev.size === next.size && [...next].every((id) => prev.has(id)) ? prev : next));
  });
  // [connected-tabs experiment · final polish] no hover previews while the strip is scrolling.
  const [stripScrolling, setStripScrolling] = useState(false);
  const scrollTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);
  const onStripScroll = TAB_POLISH_ACTIVE ? () => {
    setStripScrolling(true);
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => setStripScrolling(false), 250);
  } : undefined;
  const previewDetails = (chat: Chat, con: Constellation | null | undefined): ChatTabPreviewDetails => ({
    name: chat.chatType === "galaxy" ? tabLabelOf(chat) : chat.label,
    kind: chat.chatType === "galaxy" ? "Galaxy Chat" : con ? `${con.type === "database" ? "Database" : getConstellationSourceLabel(con.type)} Chat` : "Chat",
    project: getProjectNameById(chat.projectId, projects) ?? null,
    constellation: chat.chatType === "galaxy" ? null : con?.label ?? null,
  });

  // [connected-tabs experiment] keep the active tab, with room for its concave corners, inside the
  // scrolling strip: on tab change, new/closed tabs and any width change (sidebar, Inspector, window).
  useEffect(() => { revealActiveTab(); }, [activeId, chats.length, barWidth]);
  function revealActiveTab() {
    if (!ENABLE_CONNECTED_WORKSPACE_TABS) return;
    const bar = barRef.current;
    const tab = bar?.querySelector<HTMLElement>("[data-chat-tab][data-active]");
    if (!bar || !tab) return;
    const room = CHROME_TAB_STATES_ACTIVE ? 14 : 26; // concave corner (10) + gap + border
    const barBox = bar.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const left = tabBox.left - barBox.left + bar.scrollLeft - room;
    // Chrome states: the Add tab button stays pinned at the right edge, so keep the active tab clear of it.
    const right = tabBox.right - barBox.left + bar.scrollLeft + room + (CHROME_TAB_STATES_ACTIVE ? NEW_TAB_WIDTH + TAB_GAP + CHROME_ADD_CLEARANCE : 0);
    // Open tabs menu: pinned at the left edge, so keep the active tab clear of it too.
    const leftEdge = bar.scrollLeft + (OPEN_TABS_MENU_SPACE ? OPEN_TABS_MENU_SPACE + TAB_GAP : 0);
    if (left < leftEdge) bar.scrollLeft = Math.max(0, left - (leftEdge - bar.scrollLeft));
    else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth;
  }

  return (
    <ChatTabPreviewProvider>{/* [connected-tabs experiment · final polish] shared hover delay; inert when previews are off */}
    <div ref={barRef} className={`flex min-w-0 items-center gap-1.5 overflow-hidden px-0.5 py-2 flex-shrink-0 ${connectedTabsClass("bar")} ${connectedTabsClass("chromeStates")} ${connectedTabsClass("polish")} ${OPEN_TABS_MENU_ON ? connectedTabsClass("openTabsMenu") : ""}`} // [connected-tabs experiment]
      data-density={CHROME_TAB_STATES_ACTIVE ? density : undefined}
      data-open-tabs-menu={OPEN_TABS_MENU_ON ? "" : undefined}
      onScroll={onStripScroll}
      onPointerLeave={CHROME_TAB_STATES_ACTIVE ? () => setCloseHold(null) : undefined}
      style={{ borderBottom: `1px solid ${LX.border}` }} data-chat-tab-bar="">
      {OPEN_TABS_MENU_ON ? ( // [connected-tabs experiment · open tabs menu]
        <OpenTabsMenu
          className="lx-ctabs-control"
          tabs={chats.map((chat) => {
            const con = chat.chatType === "constellation" && chat.constellationId ? constellations.find((c) => c.id === chat.constellationId) : null;
            return {
              id: chat.id,
              name: tabLabelOf(chat),
              source: chat.chatType === "galaxy" ? "Galaxy" : con ? getConstellationSourceLabel(con.type) : null,
              sourceColor: con ? (con.type === "database" ? "var(--luxia-purple-50)" : con.type === "csv" ? "var(--luxia-neutral-600)" : "var(--luxia-blue-60)") : undefined,
              galaxy: chat.chatType === "galaxy",
              pinned: Boolean(chat.pinned),
              active: chat.id === activeId,
            };
          })}
          onActivate={(id) => {
            onSelect(id);
            // Reveal it (also when it was already active but scrolled out of view).
            window.requestAnimationFrame(() => window.requestAnimationFrame(revealActiveTab));
          }}
          count={refined ? (compact && chats.length > 1 ? chats.length - 1 : stripOverflows ? hiddenTabCount : undefined) : undefined}
          total={chats.length}
          onCloseAll={refined ? onCloseAll : undefined}
        />
      ) : null}
      {visibleChats.map((chat) => {
        const isActive = chat.id === activeId;
        const con = chat.chatType === "constellation" && chat.constellationId
          ? constellations.find((c) => c.id === chat.constellationId)
          : null;
        const style = con ? CONSTELLATION_STYLE[con.type] : null;

        const isGalaxyTab = chat.chatType === "galaxy";
        const tabLabel = tabLabelOf(chat);

        return (
          <div key={chat.id}
            className={`group relative flex h-[36px] min-w-0 items-center rounded-[10px] luxia-type-body-dense transition-all ${connectedTabsClass("tab")} ${isActive ? connectedTabsClass("activeTab") : ""}`} // [connected-tabs experiment]
            data-chat-tab={chat.id}
            data-active={isActive ? "" : undefined}
            onContextMenu={(e) => { e.preventDefault(); setMenu({ id: chat.id, x: e.clientX, y: e.clientY }); }}
            onKeyDown={refined ? (e) => {
              if (renaming === chat.id) return;
              if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
                e.preventDefault();
                const box = e.currentTarget.getBoundingClientRect();
                setMenu({ id: chat.id, x: box.left, y: box.bottom + 4 });
              }
            } : undefined}
            aria-keyshortcuts={refined ? "Shift+F10" : undefined}
            style={{
              flex: CHROME_TAB_STATES_ACTIVE ? "none" : "0 1 auto", // [connected-tabs experiment · Chrome states]
              minWidth: CHROME_TAB_STATES_ACTIVE ? 0 : TAB_MIN,
              ...(CHROME_TAB_STATES_ACTIVE && barWidth > 0 ? { width: Math.floor(isActive ? chromeActiveW : chromeInactiveW) } : {}),
              background: isGalaxyTab
                ? (isActive ? "rgba(48,33,78,0.05)" : "transparent")
                : style ? (isActive ? style.activeBg : style.bg) : (isActive ? LX.subtle : "transparent"),
              border: `1px solid ${
                isGalaxyTab
                  ? (isActive ? LX.borderStrong : LX.border)
                  : style ? (isActive ? style.activeBorder : style.border) : (isActive ? LX.borderStrong : LX.border)
              }`,
              color: isActive ? LX.primary : LX.muted,
              fontWeight: isActive ? 800 : 600,
              boxShadow: isActive ? LX.shadow.sm : "none",
            }}>
            {isActive && ENABLE_CONNECTED_WORKSPACE_TABS ? <ConnectedTabOutline /> : null /* [connected-tabs experiment] */}
            {(TAB_POLISH_ACTIVE ? (node: ReactElement) => ( // [connected-tabs experiment · final polish] hover/focus preview
              <ChatTabPreview details={previewDetails(chat, con)} suppressed={stripScrolling || renaming === chat.id}>{node}</ChatTabPreview>
            ) : (node: ReactElement) => node)(<button onClick={() => onSelect(chat.id)}
              aria-current={isActive ? "page" : undefined}
              aria-label={refined && isGalaxyTab ? `Galaxy: ${chat.label}, ${getProjectNameById(chat.projectId, projects) ?? ""}` : undefined}
              title={refined && isGalaxyTab ? `Galaxy · ${chat.label} · ${getProjectNameById(chat.projectId, projects) ?? ""}` : TAB_POLISH_ACTIVE ? undefined : tabLabel /* [final polish] the preview replaces the native tooltip */}
              data-chat-tab-name={tabLabel}
              // [final polish] preview opens on focus of the tab button itself, never of the rename input inside it
              // (that input unmounts without a blur, which would leave the preview stuck open)
              onFocus={TAB_POLISH_ACTIVE ? (e) => { if (e.target !== e.currentTarget) e.preventDefault(); } : undefined}
              className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-[10px] pl-3.5 pr-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
              style={{ color: "inherit", fontWeight: "inherit" }}>
              {chat.pinned && <Pin size={10} className="shrink-0" style={{ color: isGalaxyTab ? LX.secondary : (style?.color ?? LX.accent) }} />}
              {isGalaxyTab && <LuxiaGalaxyIcon size={11} style={{ color: LX.secondary, flexShrink: 0 }} />}
              {/* [connected-tabs experiment · Chrome states] icon for plain chats, shown only when titles are hidden */}
              {CHROME_TAB_STATES_ACTIVE && !isGalaxyTab && !con ? <MessageSquare size={13} aria-hidden className="lx-ctab-icon shrink-0" /> : null}
              {renaming === chat.id ? (
                <span className="relative inline-flex">
                  <input ref={renameRef} value={renameVal}
                    onChange={(e) => { setRenameVal(e.target.value); setRenameError(null); }}
                    onBlur={() => commitRename(chat.id, "cancel")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename(chat.id, "keep");
                      if (e.key === "Escape") {
                        setRenameError(null); setRenaming(null);
                        if (refined) { const id = chat.id; window.requestAnimationFrame(() => barRef.current?.querySelector<HTMLElement>(`[data-chat-tab="${CSS.escape(id)}"] button`)?.focus()); }
                      }
                    }}
                    aria-label="Chat name"
                    aria-invalid={renameError ? true : undefined}
                    aria-describedby={renameError ? `rename-error-${chat.id}` : undefined}
                    maxLength={80}
                    className="bg-transparent border-none outline-none w-[90px] luxia-type-body-dense-strong"
                    style={{ color: LX.primary, boxShadow: renameError ? "inset 0 -2px 0 var(--luxia-error)" : undefined }} onClick={(e) => e.stopPropagation()} />
                  {renameError ? (
                    <span id={`rename-error-${chat.id}`} role="alert" className="pointer-events-none fixed z-[60] w-max max-w-[260px] whitespace-normal rounded-[6px] px-2 py-1 text-[11.5px] font-medium leading-4 shadow-md" style={{ top: renameErrorPos?.top ?? 0, left: renameErrorPos?.left ?? 0, background: "#fff", color: "var(--luxia-error)", border: "1px solid var(--luxia-border-default)" }}>
                      {renameError}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="flex items-center gap-[6px] min-w-0 items-baseline">
                  <span className="min-w-0 truncate select-none" style={{ maxWidth: 140 }} data-chat-tab-title="" data-compact={compactIds.has(chat.id) && compactTitles?.has(chat.id) ? "" : undefined}>
                    {compactIds.has(chat.id) && compactTitles?.has(chat.id) ? (
                      // [connected-tabs experiment · final polish] display-only compact title; full name for assistive tech
                      <><span aria-hidden="true">{compactTitles.get(chat.id)}</span><span className="sr-only">{tabLabel}</span></>
                    ) : tabLabel}
                  </span>
                  {con ? (
                    <span
                      className="luxia-type-overline-data shrink-0"
                      data-chat-tab-type=""
                      style={{ color: con.type === "database" ? "var(--luxia-purple-50)" : con.type === "csv" ? "var(--luxia-neutral-600)" : "var(--luxia-blue-60)" }}
                    >
                      {getConstellationSourceLabel(con.type)}
                    </span>
                  ) : null}
                </span>
              )}
            </button>)}
            {refined && isActive && renaming !== chat.id ? (
              <button
                type="button"
                aria-label={`Tab options for ${tabLabel}`}
                aria-haspopup="menu"
                title="Tab options"
                onClick={(e) => { const box = e.currentTarget.getBoundingClientRect(); menuReturnRef.current = chat.id; setMenu({ id: chat.id, x: box.left, y: box.bottom + 4 }); }}
                className="flex size-6 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] [@media(pointer:coarse)]:size-8"
                data-chat-tab-more=""
              >
                <MoreHorizontal size={14} strokeWidth={2.25} aria-hidden style={{ color: LX.muted }} />
              </button>
            ) : null}
            {/* Always visible. Closing only hides the tab: the Chat is kept (with Undo). */}
            <button type="button" onClick={(e) => { holdOnClose(e); onClose(chat.id); }}
              aria-label={`Close tab ${tabLabel}`}
              title="Close tab (the chat is kept)"
              data-chat-tab-close=""
              className={`${refined ? "mr-1 size-6" : "mr-1.5 size-5"} flex shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] [@media(pointer:coarse)]:mr-0.5 [@media(pointer:coarse)]:size-8`}
              data-close-target={refined ? "24" : undefined}>
              <X size={12} strokeWidth={2.25} aria-hidden style={{ color: LX.muted }} />
            </button>
          </div>
        );
      })}

      {hiddenChats.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button"
              aria-label={`${hiddenChats.length} more open chats`}
              title="More open chats"
              data-chat-tab-more=""
              className="flex h-[30px] shrink-0 items-center justify-center gap-0.5 rounded-[8px] lx-ctabs-control luxia-type-body-dense-strong transition-colors hover:bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
              style={{ width: MORE_TABS_WIDTH, border: `1px solid ${LX.border}`, color: LX.primary }}>
              +{hiddenChats.length}
              <ChevronDown size={13} aria-hidden style={{ color: LX.muted }} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[min(420px,70vh)] w-[min(300px,calc(100vw-32px))] overflow-y-auto" data-chat-tab-more-menu="">
            {hiddenChats.map((chat) => {
              const con = chat.chatType === "constellation" && chat.constellationId
                ? constellations.find((c) => c.id === chat.constellationId)
                : null;
              return (
                <DropdownMenuItem key={chat.id} onSelect={() => onSelect(chat.id)} title={tabLabelOf(chat)} data-chat-tab-more-item={chat.id}>
                  {chat.chatType === "galaxy" ? <LuxiaGalaxyIcon size={12} style={{ color: LX.secondary, flexShrink: 0 }} /> : null}
                  <span className="min-w-0 flex-1 truncate">{tabLabelOf(chat)}</span>
                  {con ? (
                    <span className="luxia-type-overline-data shrink-0" style={{ color: con.type === "database" ? "var(--luxia-purple-50)" : con.type === "csv" ? "var(--luxia-neutral-600)" : "var(--luxia-blue-60)" }}>
                      {getConstellationSourceLabel(con.type)}
                    </span>
                  ) : null}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {CHROME_TAB_STATES_ACTIVE && closeHold && closeHold.spacer > TAB_GAP ? (
        <div aria-hidden="true" data-chat-tab-close-spacer="" style={{ flex: "none", width: closeHold.spacer - TAB_GAP }} />
      ) : null}
      <button onClick={onNew}
        aria-label={TAB_POLISH_ACTIVE ? "New chat" : "New Chat"}
        data-chat-tab-new=""
        className="flex items-center justify-center w-[30px] h-[30px] rounded-[8px] flex-shrink-0 lx-ctabs-control transition-all hover:opacity-80 outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
        style={{ border: `1.5px dashed ${LX.border}` }}
        title={TAB_POLISH_ACTIVE ? "New chat" : "New Chat"}>
        <Plus size={13} style={{ color: LX.muted }} />
      </button>

      {refined ? (() => {
        const target = menu ? chats.find((c) => c.id === menu.id) : undefined;
        const others = menu ? chats.filter((c) => c.id !== menu.id && !c.pinned).length : 0;
        const focusTab = (id: string) => barRef.current?.querySelector<HTMLElement>(`[data-chat-tab="${CSS.escape(id)}"] button`)?.focus();
        return (
          <DropdownMenu open={Boolean(menu && target)} onOpenChange={(open) => { if (!open) setMenu(null); }}>
            <DropdownMenuTrigger asChild>
              <span aria-hidden="true" tabIndex={-1} style={{ position: "fixed", top: menu?.y ?? 0, left: menu?.x ?? 0, width: 0, height: 0 }} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-[188px]" data-chat-tab-menu=""
              aria-label={target ? `Tab options for ${tabLabelOf(target)}` : "Tab options"}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                const id = menuReturnRef.current;
                menuReturnRef.current = null;
                if (id && renamingRef.current !== id) window.requestAnimationFrame(() => { if (document.activeElement === document.body || !document.activeElement) focusTab(id); });
              }}>
              {target ? (
                <>
                  <DropdownMenuItem data-chat-tab-menu-item="rename" onSelect={() => {
                    menuReturnRef.current = null; setMenu(null);
                    // One Rename editor: the chat's heading (same rules and keys everywhere).
                    const needsSwitch = target.id !== activeId;
                    if (needsSwitch) onSelect(target.id);
                    window.setTimeout(() => document.querySelector<HTMLButtonElement>("[data-page-header-rename]")?.click(), needsSwitch ? 400 : 0);
                  }}>
                    <Edit3 size={14} aria-hidden />Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem data-chat-tab-menu-item="pin" onSelect={() => { menuReturnRef.current = target.id; onPin(target.id); setMenu(null); }}>
                    {target.pinned ? <PinOff size={14} aria-hidden /> : <Pin size={14} aria-hidden />}{target.pinned ? "Unpin tab" : "Pin tab"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem data-chat-tab-menu-item="close-others" disabled={others === 0 || !onCloseOthers}
                    title={others === 0 ? "No other unpinned tabs are open" : undefined} onSelect={() => { menuReturnRef.current = target.id; onCloseOthers?.(target.id); setMenu(null); }}>
                    <XSquare size={14} aria-hidden />Close other tabs
                  </DropdownMenuItem>
                  <DropdownMenuItem data-chat-tab-menu-item="close" onSelect={() => { menuReturnRef.current = null; onClose(target.id); setMenu(null); }}>
                    <X size={14} aria-hidden />Close tab
                  </DropdownMenuItem>
                  {/* Without the Open tabs menu (Simplified Core UX), Close all tabs lives here; chats are kept. */}
                  {!OPEN_TABS_MENU_ON && refined && onCloseAll ? (
                    <DropdownMenuItem data-chat-tab-menu-item="close-all" data-chat-tabs-close-all="" disabled={!chats.some((chat) => !chat.pinned)}
                      onSelect={() => { menuReturnRef.current = null; onCloseAll(); setMenu(null); }}>
                      <X size={14} aria-hidden />Close all tabs
                    </DropdownMenuItem>
                  ) : null}
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      })() : menu && (
        <div className="fixed z-50 rounded-[12px] overflow-hidden py-1"
          style={{ top: menu.y, left: menu.x, background: "white", boxShadow: LX.shadow.md, border: `1px solid ${LX.border}`, minWidth: 156 }}
          onClick={(e) => e.stopPropagation()}>
          {[
            { icon: Edit3, label: "Rename", action: () => { const c = chats.find(x => x.id === menu.id); if (c) { setRenaming(menu.id); setRenameVal(c.label); setMenu(null); } } },
            { icon: Pin, label: "Toggle pin", action: () => { onPin(menu.id); setMenu(null); } },
            { icon: Copy, label: "Duplicate", action: () => setMenu(null) },
            { icon: X, label: "Close tab", action: () => { onClose(menu.id); setMenu(null); }, danger: false },
          ].map(({ icon: Icon, label, action, danger }) => (
            <button key={label} onClick={action}
              className="w-full flex items-center gap-2.5 px-4 py-2 luxia-type-body-dense-strong hover:bg-[#FAFDFF] transition-colors text-left"
              style={{ color: danger ? LX.error : LX.primary }}>
              <Icon size={13} />{label}
            </button>
          ))}
        </div>
      )}
    </div>
    </ChatTabPreviewProvider>
  );
}

export function DateSeparator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 my-8">
      <div className="flex-1 h-px" style={{ background: LX.borderSubtle }} />
      <span className="luxia-type-overline-data" style={{ color: LX.borderStrong }}>{label}</span>
      <div className="flex-1 h-px" style={{ background: LX.borderSubtle }} />
    </div>
  );
}

export function AICard({
  message,
  constellationId,
  onOpenGalaxyConstellation,
  onViewGalaxyActivity,
  onOpenInWritingAssistant,
}: {
  message: Message;
  constellationId?: string;
  onOpenGalaxyConstellation?: () => void;
  onViewGalaxyActivity?: () => void;
  onOpenInWritingAssistant?: (content: string) => void;
}) {
  if (message.verifai) {
    return <VerifaiReviewMessage reviewId={message.verifai.reviewId} timestamp={message.timestamp} />;
  }
  return (
    <StandardAICard
      message={message}
      constellationId={constellationId}
      onOpenGalaxyConstellation={onOpenGalaxyConstellation}
      onViewGalaxyActivity={onViewGalaxyActivity}
      onOpenInWritingAssistant={onOpenInWritingAssistant}
    />
  );
}

function StandardAICard({
  message,
  constellationId,
  onOpenGalaxyConstellation,
  onViewGalaxyActivity,
  onOpenInWritingAssistant,
}: {
  message: Message;
  constellationId?: string;
  onOpenGalaxyConstellation?: () => void;
  onViewGalaxyActivity?: () => void;
  onOpenInWritingAssistant?: (content: string) => void;
}) {
  const hydrated = hydrateMessageResponsePresentation(message, constellationId);
  const presentation = hydrated.presentation;
  const notice = hydrated.notice;
  const content = hydrated.content;
  const showAnswerBody = !message.galaxy || message.galaxy.phase === "answering" || message.galaxy.phase === "complete";
  const showResponseActions = Boolean(showAnswerBody && content);

  return (
    <LuxiaResponseCard
      content={content}
      timestamp={message.timestamp}
      presentation={presentation}
      notice={notice}
      sources={hydrated.sources}
      insights={hydrated.hideInsights ? undefined : message.insights}
      galaxy={message.galaxy}
      onOpenGalaxyConstellation={onOpenGalaxyConstellation}
      onViewGalaxyActivity={onViewGalaxyActivity}
      footer={
        showResponseActions ? (
          <ResponseActionsFooter
            content={content}
            variant={hydrated.footerVariant}
            onOpenInWritingAssistant={
              hydrated.footerVariant === "full" ? onOpenInWritingAssistant : undefined
            }
          />
        ) : null
      }
    />
  );
}

export function UserBubble({ message }: { message: Message }) {
  return (
    <div className="flex justify-end mb-7 min-w-0 max-w-full">
      <div className="min-w-0 max-w-[min(70%,720px)]">
        <div className="luxia-chat-text px-5 py-3.5 luxia-type-body-small-strong"
          style={{
            background: "var(--luxia-purple-70)",
            color: "var(--luxia-text-inverse)",
            borderRadius: "18px 18px 6px 18px",
            boxShadow: "0 2px 12px rgba(48,33,78,0.22)",
          }}>
          {message.content}
        </div>
        <p className="text-right luxia-type-caption mt-1.5 pr-1" style={{ color: LX.borderStrong }}>{message.timestamp}</p>
      </div>
    </div>
  );
}

export function EmptyState({ onPrompt, knowledgeName }: { onPrompt: (p: string) => void; knowledgeName?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-8 pb-8">
      <div className="w-16 h-16 rounded-[20px] flex items-center justify-center mb-5 overflow-hidden"
        style={{ background: LX.gradient.button, boxShadow: LX.shadow.lg }}>
        <LuxiaStarLogo size={32} />
      </div>
      <h2 className="luxia-type-heading-h4 mb-2 text-center" style={{ color: LX.primary }}>
        Start the conversation
      </h2>
      <p className="luxia-type-body-small text-center mb-8 max-w-[380px]" style={{ color: LX.muted }}>
        {knowledgeName ? <>Ask anything. Luxia answers from <span className="font-semibold" style={{ color: LX.primary }}>{knowledgeName}</span>.</> : "Ask anything. Luxia will search across your connected constellation."}
      </p>
      <div className="grid grid-cols-2 gap-2.5 w-full max-w-[480px]">
        {EMPTY_PROMPTS.map((p) => (
          <button key={p} onClick={() => onPrompt(p)} data-chat-empty-prompt=""
            className="text-left px-4 py-3 rounded-[14px] luxia-type-body-dense transition-all outline-none"
            style={{ color: LX.primary, fontWeight: 600, background: "white", border: `1px solid ${LX.border}`, boxShadow: "0 2px 8px rgba(15,23,42,0.06)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = LX.secondary; (e.currentTarget as HTMLElement).style.boxShadow = `0 0 0 3px rgba(142,99,235,0.08)`; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = LX.border; (e.currentTarget as HTMLElement).style.boxShadow = "0 2px 8px rgba(15,23,42,0.06)"; }}>
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
