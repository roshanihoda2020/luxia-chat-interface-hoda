/**
 * Home Ask Luxia: independently reversible refinements (internal flags, no visible toggle).
 * Each flag only changes presentation on Home; conversation data, the shared store and History
 * behaviour are the same either way.
 *
 * ENABLE_HOME_ASK_TOOLS
 *   The composer "+" Tools menu (Attach file, VerifAI, Writing Assistant) also in Ask Luxia mode.
 *   false → Tools only in Chat in a Project (previous behaviour).
 *
 * ENABLE_REFINED_HOME_CHAT_CARD
 *   The structured chat card: header / scrollable messages / composer box (typing field on top,
 *   Tools + mode pills + round Send on one row), assistant icon beside answers.
 *   false → the previous card (inline header row, Send beside the input).
 *
 * ENABLE_PERSISTENT_ASK_HEADING
 *   Active conversation: a compact "Ask Luxia" heading stays above the card, and the card header shows
 *   the conversation's saved title instead of repeating "Ask Luxia · Demo".
 *   false → the hero heading steps aside once a conversation shows (previous behaviour).
 *
 * ENABLE_UNIFIED_HOME_HISTORY
 *   One "Conversations" list (all saved conversations, newest activity first) with Search + Select
 *   always available. false → the previous Recent (5) / All conversations views with View all.
 *
 * ENABLE_REFINED_HOME_CHAT_TILES
 *   The redesigned Chat Home Tiles (single Chat Small / Medium, Recent chats Small / Medium / Large /
 *   Full width): prominent titles, a chat illustration where there is room, icon-led Project and
 *   Constellation, clear Continue actions. Same tile sizes, data and actions.
 *   false → the previous Chat tile designs (kept in ChatHomeTiles.tsx).
 *
 * ENABLE_HOME_TWO_THIRDS_SIZE
 *   Home Builder "Two-thirds" tile size (8 × 4 grid cells), so a Medium (4) and a Two-thirds (8)
 *   complete a row. Offered only by tiles with a designed Two-thirds layout: Recent chats, Projects
 *   and Dashboards collections. Independent of every other flag.
 *   false → the size is not offered; saved Two-thirds tiles show as Large and keep their saved
 *   8 × 4 size in storage (saved-layout recovery, homeBuilder/storage.ts), so turning it back on
 *   shows them as Two-thirds again. Nothing is discarded.
 */
export const ENABLE_HOME_ASK_TOOLS = true;
export const ENABLE_REFINED_HOME_CHAT_CARD = true;
export const ENABLE_PERSISTENT_ASK_HEADING = true;
export const ENABLE_UNIFIED_HOME_HISTORY = true;
export const ENABLE_REFINED_HOME_CHAT_TILES = true;
export const ENABLE_HOME_TWO_THIRDS_SIZE = true;

/**
 * ENABLE_REFINED_HOME_PROJECT_TILES
 *   The redesigned Project Home Tiles: individual Project (Small / Medium / Large, plus Two-thirds
 *   while ENABLE_HOME_TWO_THIRDS_SIZE is on) and the Projects collection (Small / Medium / Large /
 *   Two-thirds, plus a new Full width 12 × 4): Project illustration, strong names, compositions
 *   that adapt to the number of Projects, labelled Galaxy / Constellations destinations and Open
 *   project as the primary action. Full-tall (12 × 8) keeps its management section.
 *   Independent of the Chat tile and Two-thirds flags.
 *   false → the previous Project tile designs (kept in ProjectHomeTile.tsx / ProjectListHomeTile.tsx).
 *   Saved Full width 12 × 4 Projects and individual 8 × 4 Project tiles then show as Large and keep
 *   their saved size (saved-layout recovery, homeBuilder/storage.ts).
 */
export const ENABLE_REFINED_HOME_PROJECT_TILES = true;

/**
 * ENABLE_PROJECT_QUICK_ACCESS
 *   Individual Project tiles get a Quick access section with real, permission-aware counts:
 *   Medium → Constellations, Chats; Large / Two-thirds → Constellations, Chats, Dashboards,
 *   Vidgets and Galaxy (secondary). The large Pin / Pinned button becomes a compact pin toggle in
 *   the card's top-right corner. Featured cards in the Projects collection list Constellations and
 *   Chats. Uses the existing Project pages and their access rules; nothing new is routed.
 *   Independent of every other flag. false → the previous Galaxy / Constellations rows and Pin button.
 */
export const ENABLE_PROJECT_QUICK_ACCESS = true;

/**
 * ENABLE_REFINED_HOME_DASHBOARD_TILES
 *   The redesigned Dashboard Home Tiles, in the Chat / Project tile family: a dedicated Dashboard
 *   illustration (one board combining the kinds of saved output), the saved Dashboard name first,
 *   a separate Project Overview link, real saved output counts and types, Open dashboard as the
 *   primary action. Individual Dashboard: Small / Medium / Large, plus Two-thirds (8 × 4) while
 *   ENABLE_HOME_TWO_THIRDS_SIZE is on. Dashboards collection: Small / Medium / Large / Two-thirds /
 *   Full width, adapting to how many Dashboards there are; refined empty states.
 *   Independent of every other flag.
 *   false → the previous Dashboard tile designs (kept in DashboardHomeTiles.tsx). Saved
 *   Two-thirds Dashboard tiles then show as Large and keep their saved size (saved-layout
 *   recovery, homeBuilder/storage.ts).
 */
export const ENABLE_REFINED_HOME_DASHBOARD_TILES = true;

/**
 * ENABLE_HOME_COLLECTION_LAYERING
 *   Shared Home convention: an individual tile is a single surface, a collection tile is a layered
 *   surface — the approved "upper-right stack": one solid lavender card behind the unchanged front
 *   card, rotated clockwise and shifted up and right, visible along the top and right edges. Set from
 *   the tile registration (`layeredSurface`) on the Chats, Projects and Dashboards collections, at
 *   every size and appearance, whatever the number of items. Uses only the existing space around the
 *   card (13px of the gap under the heading, 8px of the 16px column gap): front card size, content,
 *   grid gaps and saved layouts are unchanged. Purely decorative (a pseudo-element: no pointer events,
 *   no focus, not announced). Independent of every other flag.
 *   false → exactly the previous single-surface collection tiles.
 */
export const ENABLE_HOME_COLLECTION_LAYERING = true;

/**
 * ENABLE_HOME_QUICK_APPEARANCE_SWITCHER
 *   Customize Home only: three small swatches (Default, Soft, Featured) in the upper-left corner of
 *   the front card of Chat, Project and Dashboard tiles (registry `quickAppearance`), switching that
 *   tile's appearance at once. Saves through the existing per-tile appearance (tile config, with
 *   Undo) — the same setting as Configure tile. Hidden outside Customize Home; no layout space.
 *   Independent of every other flag. false → the previous Customize Home; saved appearances stay.
 */
export const ENABLE_HOME_QUICK_APPEARANCE_SWITCHER = true;

/**
 * ENABLE_SIMPLIFIED_TILE_CONTROLS
 *   Customize Home: each tile's toolbar becomes three controls — Move (grip), More options (…) and
 *   Remove from Home (×). More options holds Configure tile (only where an item or a Projects view
 *   can be chosen) and the tile sizes (only where more than one is allowed; the current one is
 *   checked); it is hidden when neither applies. Appearance is chosen only with the swatches
 *   (ENABLE_HOME_QUICK_APPEARANCE_SWITCHER), so Configure tile drops its Style section for those
 *   tiles. Quieter edit chrome: one outline, resize grips on hover / focus / while manipulating.
 *   Edge and corner resizing, drag, keyboard moves, Undo: unchanged. Independent of every other flag.
 *   false → the previous four-control toolbar.
 */
export const ENABLE_SIMPLIFIED_TILE_CONTROLS = true;

/**
 * ENABLE_TILE_CONTROLS_IN_HEADER
 *   Customize Home: the tile's edit controls live inside the tile's own heading row instead of a
 *   toolbar floating above it — at the right end, centred on the title: the appearance swatches, then
 *   a compact white control box (Move · More options · Remove). The heading title reserves exactly
 *   their width (long titles shorten); Small tiles use a slightly more compact cluster and give the
 *   heading icon's room to the title. The extra space Customize Home reserved above each row for the
 *   floating toolbar is no longer needed. Needs ENABLE_SIMPLIFIED_TILE_CONTROLS. Independent
 *   otherwise. false → the toolbar floats above the tile as before.
 */
export const ENABLE_TILE_CONTROLS_IN_HEADER = true;

/**
 * ENABLE_REFINED_HOME_TOOL_TILES
 *   Tools in the Chat / Project / Dashboard tile family: dedicated Writing Assistant and VerifAI
 *   illustrations, the tool's name first, its real description and highlights, Open <tool> as the
 *   primary action; Small / Medium / Large (Large now a full 6 × 4 card). Adds a Tools collection
 *   (Small / Medium / Large / Two-thirds) that gives every available tool equal weight. The tile shows
 *   the normal outer heading (customize controls, appearance swatches). false → the previous tool
 *   card; a saved Tools collection then shows as a plain list.
 */
export const ENABLE_REFINED_HOME_TOOL_TILES = true;

/**
 * ENABLE_REFINED_HOME_VIDGET_TILES
 *   Vidgets in the same tile family: a dedicated Vidget illustration (an assistant interface, not a
 *   chat), an individual Vidget tile (Small / Medium / Large / Two-thirds) with only real data — name,
 *   Project, channel, status, Galaxy or Constellation source, update — and adaptive Vidgets
 *   collection compositions (Small … Full width). Visibility follows Home's rule (Project roles that
 *   manage or review Vidgets); the primary action opens the Vidget's settings for those who manage it,
 *   otherwise the Project's Vidgets page. false → the previous Vidgets list; a saved single Vidget
 *   tile then shows as unavailable.
 */
export const ENABLE_REFINED_HOME_VIDGET_TILES = true;

/**
 * ENABLE_PROJECT_ADAPTIVE_GRID
 *   Full-tall Projects section (Pinned / Recently updated / All projects), Grid view: the Dashboards
 *   Full width grid rule instead of a fixed three columns — up to four cards per row where the width
 *   allows (each card at least 240px), balanced rows (1–4 in one row; 5 → 3 + 2; 6 → 3 + 3; 7 → 4 + 3;
 *   8 → 4 + 4; more → further balanced rows), 12px gaps. Each card keeps its name, description, facts,
 *   role · update and Open project / Open Galaxy; the Pin and options move to its top-right corner so
 *   the card works at four columns; a card wider than 640px (one Project) shows the Project illustration
 *   beside its details. List view, the Full width tile and the Projects library are
 *   unchanged. Independent of every other flag. false → the previous three-column grid.
 */
export const ENABLE_PROJECT_ADAPTIVE_GRID = true;

/**
 * ENABLE_HOME_RECOMMENDED_LAYOUTS
 *   Customize Home › Layout › Recommended layouts: a gallery of five starting layouts (Luxia
 *   Default, AI Productivity, Data & Insights, Project Management, Customer Experience; the retired
 *   Business Review reads as Data & Insights), each previewed and applied with this user's own accessible content
 *   (semantic selection, fallbacks, never an inaccessible item). Applying replaces the current Home
 *   at once (no reload) and offers Undo; the layout from before presets stays available in
 *   Layout › Return to previous layout. My Default and the Luxia Default are unchanged.
 *   Independent of every other flag. false → the previous Layout menu.
 */
export const ENABLE_HOME_RECOMMENDED_LAYOUTS = true;

/**
 * ENABLE_REFINED_LUXIA_DEFAULT
 *   The official Luxia Default Home (users without a saved layout, and Reset to Luxia default):
 *   Recently updated projects (Two-thirds) and Recent chats (Medium, Soft), then Dashboards
 *   (Two-thirds) and Tools (Medium, Soft); collections only, adapting to users without Projects or
 *   Dashboards. Discover shown, Get started by onboarding. Saved and personalized Homes are never
 *   changed. false → the previous Luxia Default (tools first, then Projects and Dashboards).
 */
export const ENABLE_REFINED_LUXIA_DEFAULT = true;

/**
 * ENABLE_HOME_TOOL_AVAILABILITY
 *   Tools on Home follow the tool model (features/tools): only tools explicitly Home eligible that
 *   have a workspace appear (a tool never reaches Home just by existing in the catalog). Visibility
 *   and execution are separate: a tool the user may see but can't run yet (VerifAI without a Project
 *   role and a Constellation) shows that prerequisite instead of an Open action, in Tool tiles, Tools
 *   collections and Recommended Layouts. The Tools collection is a set of shortcuts, not the catalog:
 *   it shows a fitting subset (two product cards, three rows or a two-by-two list) and leaves the rest
 *   to View all tools. false → every tool, always openable, all shown.
 */
export const ENABLE_HOME_TOOL_AVAILABILITY = true;
