/**
 * Default sidebar layout for the Project Chat / Galaxy workspace (appView "chat").
 *
 * On ENTERING the workspace (from any other page, a direct URL, or a Chat created from outside), once:
 * - the main Luxia navigation shows as its collapsed icon rail;
 * - the Project's Chats panel (the existing secondary rail) opens, with the current Chat revealed.
 * Inside the workspace these are only defaults: closing/reopening the Chats panel or expanding the
 * navigation is respected until the user leaves the workspace (tab switches, new tabs, sends,
 * renames, Constellation or Chat ↔ Galaxy changes and the Inspector never re-apply them).
 * The user's global navigation preference (localStorage) is never written by this default; leaving
 * the workspace returns to it, and closes the Chats panel only if the default opened it and the
 * user did not touch it.
 *
 * Disable: set ENABLE_WORKSPACE_DEFAULT_LAYOUT to false — the original sidebar initialisation applies.
 * Remove: delete this file and the lines marked `[workspace default layout]` in App.tsx and
 * features/navigation/LeftNav.tsx.
 */
export const ENABLE_WORKSPACE_DEFAULT_LAYOUT = true;

/**
 * Below this viewport width the Chats panel is not opened automatically (two expanded side panels plus
 * the Inspector would leave the conversation too narrow); the existing responsive behaviour applies.
 */
export const WORKSPACE_CHATS_PANEL_MIN_VIEWPORT = 1200;

/**
 * "Find chats" in the Project Chat / Galaxy page header (and its ⋯ fallback on narrow headers).
 * Off: redundant with Search Chats (Chats sidebar) and Search open tabs (Open tabs menu); the
 * Chat Finder overlay itself is kept. Set to true to restore the header button exactly as before.
 */
export const SHOW_FIND_CHATS_HEADER_ACTION = false;
