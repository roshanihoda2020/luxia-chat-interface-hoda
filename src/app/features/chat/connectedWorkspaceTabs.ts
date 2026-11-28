/**
 * DESIGN EXPERIMENT (not approved yet): connected Project Chat / Galaxy workspace tabs.
 *
 * The active tab and the conversation workspace below it form one neutral surface (Chrome-like
 * active tab: rounded top, concave lower corners, no seam). The Inspector, sidebar and page heading
 * stay outside it. Inactive tabs stay separate.
 *
 * Disable: set ENABLE_CONNECTED_WORKSPACE_TABS to false. Every hook falls back to the existing markup
 * and styles; nothing else changes (no state, data or behaviour depends on this flag).
 *
 * Remove completely: delete this file, connectedWorkspaceTabs.css, ConnectedWorkspaceColumn.tsx and
 * ConnectedTabOutline.tsx, then undo the lines marked `[connected-tabs experiment]`:
 * - app-sections/ChatContentSection.tsx: the two imports, TAB_GAP / NEW_TAB_WIDTH back to 6 / 30, the
 *   `lx-ctabs-control` class on the "+N" and New Chat buttons, the strip and tab classNames, the
 *   <ConnectedTabOutline /> line and the scroll-active-tab effect;
 * - App.tsx: the two imports, the chat page root className, `tabs={chatTabBar}` back on the header,
 *   the <ConnectedWorkspaceColumn> wrapper (keep its children) and the workspace column className.
 * (`data-chat-workspace` and the `chatTabBar` constant are neutral and may stay.)
 */
import "./connectedWorkspaceTabs.css";

export const ENABLE_CONNECTED_WORKSPACE_TABS = true;

/**
 * Sub-experiment (needs the flag above): Chrome-like tab states + adaptive compression.
 * - Inactive tabs have no box (just content), short dividers between them, a soft grey on hover.
 * - Tabs are 3px apart and shrink with the strip's measured width: equal widths while each gets ≥ 140px;
 *   then the active tab keeps ≥ 160px and inactive tabs go compact → tight → icon-only (44px). No "+N"
 *   menu: below 44px the strip scrolls (Add tab stays pinned at the right).
 *
 * Disable: set ENABLE_CHROME_TAB_STATES to false — the connected design returns to its outlined inactive
 * tabs, 14px gaps and "+N" overflow menu.
 * Remove: delete the `.lx-ctabs--chrome` section at the end of connectedWorkspaceTabs.css, the
 * `chromeStates` entry below and in connectedTabsClass, and the lines marked
 * `[connected-tabs experiment · Chrome states]` / using CHROME_* in app-sections/ChatContentSection.tsx
 * (constants, width/density block, data-density, tab width style, MessageSquare icon, `data-chat-tab-title`
 * / `data-chat-tab-type` hooks may stay).
 */
export const ENABLE_CHROME_TAB_STATES = true;
/** True only when both experiment flags are on. */
export const CHROME_TAB_STATES_ACTIVE = ENABLE_CONNECTED_WORKSPACE_TABS && ENABLE_CHROME_TAB_STATES;

/**
 * Final polish (needs both flags above): smart compact titles ("New chat (17)" → "Chat 17" only when the
 * full title does not fit), an informational hover/focus preview per tab, and a borderless Add tab
 * button ("New chat"). Display-only: no saved name, state or behaviour changes.
 *
 * Disable: set ENABLE_TAB_POLISH to false — the approved Chrome-states baseline returns unchanged
 * (full truncated titles, native title tooltips, dashed Add tab button).
 * Remove: delete tabTitles.ts and ChatTabPreview.tsx, the `.lx-ctabs--polish` section at the end of
 * connectedWorkspaceTabs.css, the `polish` entry below and in connectedTabsClass, and the lines marked
 * `[connected-tabs experiment · final polish]` in app-sections/ChatContentSection.tsx.
 */
export const ENABLE_TAB_POLISH = true;
/** True only when all three flags are on. */
export const TAB_POLISH_ACTIVE = CHROME_TAB_STATES_ACTIVE && ENABLE_TAB_POLISH;

/**
 * Open tabs menu (needs the Chrome-states flags): a "Search open tabs" chevron pinned at the start of the
 * strip, listing every open tab (OpenTabsMenu.tsx). Its width and corner clearance are reserved before
 * tab widths are computed. Disable: set ENABLE_OPEN_TABS_MENU to false (strip returns to the polish
 * baseline). Remove: delete OpenTabsMenu.tsx, the `.lx-ctabs--menu` section at the end of
 * connectedWorkspaceTabs.css, the `openTabsMenu` entry below and the lines marked
 * `[connected-tabs experiment · open tabs menu]` in app-sections/ChatContentSection.tsx.
 */
export const ENABLE_OPEN_TABS_MENU = true;
export const OPEN_TABS_MENU_ACTIVE = CHROME_TAB_STATES_ACTIVE && ENABLE_OPEN_TABS_MENU;

/** Class names used by the experiment (all styles live in connectedWorkspaceTabs.css). */
export const CONNECTED_TABS = {
  /** Chrome-like inactive / hover states on the strip (sub-experiment). */
  chromeStates: "lx-ctabs--chrome",
  /** Final polish on the strip (minimal Add tab button). */
  polish: "lx-ctabs--polish",
  /** Open tabs menu at the start of the strip. */
  openTabsMenu: "lx-ctabs--menu",
  /** Chat page root: colour tokens + surrounding page surface. */
  root: "lx-ctabs-root",
  /** The tab strip. */
  bar: "lx-ctabs",
  /** Every tab. */
  tab: "lx-ctab",
  /** The active tab (connected geometry). */
  activeTab: "lx-ctab-active",
  /** The conversation workspace (messages + composer), excluding the Inspector. */
  workspace: "lx-cws",
} as const;

/** Returns the experiment class when enabled, otherwise an empty string. */
export function connectedTabsClass(name: keyof typeof CONNECTED_TABS): string {
  if (name === "chromeStates") return CHROME_TAB_STATES_ACTIVE ? CONNECTED_TABS.chromeStates : "";
  if (name === "polish") return TAB_POLISH_ACTIVE ? CONNECTED_TABS.polish : "";
  if (name === "openTabsMenu") return OPEN_TABS_MENU_ACTIVE ? CONNECTED_TABS.openTabsMenu : "";
  return ENABLE_CONNECTED_WORKSPACE_TABS ? CONNECTED_TABS[name] : "";
}
