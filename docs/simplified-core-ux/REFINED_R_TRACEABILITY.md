# Refined Architecture R: requirements traceability

**Sources:**
- `Luxia_Holistic_UX_Architecture_and_Simplicity_Audit.zip` (11 Dec 2026)
- `Luxia_Holistic_UX_Consolidated_Expert_Plan.md`
- the three expert reports and the UX Project Manager's synthesis
- the owner's "Master UX Correction & Implementation" instruction, which takes precedence over the expert plan

**Statuses:**
- Planned
- Fixed and verified
- Improved, needs more work
- Deferred (with justification)
- Blocked (architectural or owner decision)
- Not verified

Nothing is marked fixed only because code changed. "Verified" means a test or a live measurement.

**Gate:** all changes stay behind the Simplified Core UX preview, variant **e** (`isWorkspaceSidebar()` / `isExpertLayout()`). Original mode and variants b, c and d keep their behaviour unless a row says otherwise.

| ID | Problem (audit ref) | Correction (Refined R) | Surfaces | Existing components | M | Validation | Status |
|---|---|---|---|---|---|---|---|
| N1 | Two navigation models in one sidebar: selector + flyouts above an appended tree (plan §2.1-1) | One tree. Retire the selector and flyout triggers in the preview. Project destinations become tree children. | Sidebar, all pages | `LeftNav.tsx`, `WorkspaceNav.tsx`, `App.tsx` sidebarWorkspace | M1 | DOM checks (no selector or flyout trigger in e); screenshots at 4 sizes | Fixed and verified (M1: m6n — no selector/flyout triggers in c/e; b and original unchanged) |
| N2 | Active Project shown 2–3×, two selected rows (§2.1-2) | Exactly one `aria-current` row; ancestors bold | Sidebar | same | M1 | Count `aria-current` and selected rows = 1 | Fixed and verified (M1: one `aria-current` on Home, Overview, sections, More pages, chats, All conversations, rail, drawer — m6n + Vision C live sweep) |
| N3 | Conflicting chevrons, 4 sizes, small hit areas (§2.1-3) | Right chevron toggles only (16 px glyph, 40 px target); rows 40 px; no chevron without children | Sidebar | shared row | M1 | Geometry checks | Fixed and verified (M1: right chevron toggles only, 16 px glyph, 36/44 px targets; groups without a page are one toggle — m6n) |
| N4 | Tree below the fold on Project pages (§2.1-1) | Single tree; Recent reachable without scrolling on Project pages at 1440 and 1280 | Sidebar | — | M1 | `getBoundingClientRect` of the Recent header | Fixed and verified (M1: Recent top < 760 at 1440×900 and < 620 at 1280×720 inside a Project, More closed — m6n) |
| N5 | Large Project lists without search (§2.1-7) | "Find a Project" browse panel with search, reusing the existing switcher search UI | Sidebar | `SidebarSecondaryRail` / switcher | M1 | 48-Project user test | Fixed and verified (M1: Find a Project (N) reuses the switcher search panel, aria-expanded, focus to search — m6n) |
| N6 | Inconsistent rail (§2.1-8) | Rail shows the same destinations; Project and Recent open a popover of the same list | Rail | `LeftNav` rail | M1 / M8 | Rail checks | Improved (M1: rail = same destinations, one current row in chats; default rail breakpoint is M8) |
| N7 | Org Members see Users and Access Levels (§2.1-9) | Organization group shown only to permitted roles (no permission changes) | Sidebar | `LeftNav` nav filters | M1 | user-04 vs user-05 | Fixed and verified (M1: Organization group; Users/Access Levels kept for members (readable), Pipeline Admin admin-only, LeftNav default fails closed — m6n user-04/user-05) |
| N8 | Context-inconsistent New chat (§2.1-4) | New chat keeps the current Project context; from Home it opens Ask Luxia | Sidebar, chat | `App.tsx` onNewChat | M1 / M6 | Click tests in a Project, a chat and on Home | Fixed and verified (M1: New chat in a Project runs the Project New Chat flow; Home opens Ask Luxia — m6n) |
| N9 | Mobile drawer: tree off-screen, small targets, flyout replaces drawer (§2.1-10) | Drawer = the same tree; 44 px touch rows | Drawer | `LeftNav` mobile | M1 / M8 | 390 checks | Fixed and verified (M1: drawer = same tree, 44 px rows, modal dialog, focus moves in and is trapped — m6n) |
| S6 | **Owner-reported bug:** a new user's first Project, with no Constellation, could start a Galaxy conversation | Galaxy existence is separated from readiness. `galaxyNotReady()` guards every way into a Galaxy conversation (`activateChat`, Galaxy open, New Chat with Galaxy, Home hand-off) and leads to the Project Overview with "add documents or data". The sidebar Galaxy row shows "Not ready". | Sidebar, Overview, Chats page, Home, chat | `App.tsx` chat entry points, `UnifiedSidebar.tsx` | M2 fix (with M4) | `m6g` (first-time user, every entry point, then knowledge → Galaxy opens; Ask Luxia unaffected) + live expert attempt to break it | Fixed and verified (m6g 15/15 incl. the Home composer route the expert check found; Galaxy is not offered as a context until it can answer; the question stays in the box; one message everywhere; unused chats no longer counted on Home or the Chats page) |
| S1 | Contradictory empty-state counts (§2.2-12) | Unstarted auto-created chats hidden and uncounted, consistently across sidebar, Overview and tree | Sidebar, Overview | chat selectors | M2 | Count consistency test | Fixed and verified (M2: unused auto-created Chats hidden and uncounted in sidebar, Chats panel and Overview (c, d, e) — m6s) |
| S2 | AI actions offered with no usable knowledge (§2.2-12) | No Navigator or Galaxy ask while nothing can answer; disabled with a reason | Overview, floating Navigator | Overview, Navigator FAB | M2 / M6 | Empty-Project checks | Improved (M2: Ask Navigator not offered without knowledge — m6s; Overview ask affordances in M3/M4) |
| S3 | Get started order reads backwards (§2.2-13) | Optional exploration never shown as the current required step | Home | `HomeStartPanel` / setup progress | M2 | First-time journey test | Fixed and verified (M2: optional tour never the current step once required work started — m6s) |
| S4 | V2 readiness regression: Ask intro hidden when a Project exists (§2.3-14) | Not applied (V1 kept). Guidance follows readiness: useful answer · usable knowledge · onboarding state | Home | `HomeStartPanel` established | M0 / M2 | Test: user with an empty Project keeps the intro | Fixed and verified (M2: Ask Luxia intro/starters until the user asked a question — m6s first-time and experienced users) |
| S5 | Unusable Context Selector entries (§2.1-7) | Unusable Projects shown, not selectable, with a reason, sorted last | Context Selector | chat-context picker | M6 | Picker test | Fixed and verified (M6: Home picker lists Projects that cannot answer yet last, still visible with "No knowledge available"; same count of usable Constellations as the Galaxy readiness rule — m6c) |
| O1 | V2 fixed 370/136 heights, blank space, clipping (§2.3-15) | Not applied. Catalog presets + intrinsic sizing + row alignment where it helps | Overview | `ProjectOverviewTiles`, catalog | M3 | Whitespace and clipping measurement; 200 % text | Fixed and verified (M3: no fixed px and no preset minimum; rows take their tallest content; 200 % text grows, no spill — m6o) |
| O2 | Clipped "Outputs & …" heading (§2.3-15) | Headings never truncated in the Later row | Overview | `OverviewTile` heading | M3 | `scrollWidth` check | Fixed and verified (M3: headings wrap instead of truncating at 1440, 1280, 1024, 390 — m6o) |
| O3 | Inconsistent Galaxy heading in the Later row (§2.4) | Same heading treatment as its neighbours | Overview | `OverviewTile` | M3 | Visual | Fixed and verified (M3: one header component and style with a short description for every section, Galaxy and Navigator included — m6o) |
| O4 | Inconsistent Add/Create placement 0/1/many (§2.4) | Add/Create in the tile header when populated; the empty state's primary only when empty | Overview | `HomeTileCreate` | M3 | DOM checks across states | Fixed and verified (M3: populated → compact Add in the tile; empty → the empty state primary only — m6o) |
| O5 | R-T: Overview must reuse the Home catalog (owner) | Only catalog tiles and presets; Activity, Navigator and Galaxy gaps assessed individually; no new tile type without approval | Overview | catalog `homeBuilder/*` | M3 | Code review + visual | Improved (M3: every Overview tile is a catalog tile at a size the catalog allows (Constellations Large, not Two-thirds); Vidgets uses its Two-thirds layout. Open gaps for owner decision: Activity, Navigator and "Outputs & Dashboards" have no catalog type; Outputs/Activity at Two-thirds use the generic collection at Large density) |
| O6 | Controlled adaptive composition (owner correction to "positions never move") | A few composition patterns chosen by readiness and content, with predictable relationships | Overview | `ProjectOverviewTiles` | M3 | Screens: empty, no knowledge, 1, several, many, restricted | Fixed and verified (M3: two patterns by readiness; ready rows sum to 12; odd last tile spans the row below xl; cards in a row share top and bottom — m6o at 1440/1280/1024/390) |
| P1 | Empty own Project without onboarding gives no next step (owner observation) | Plain-language empty states; the primary knowledge action in the Knowledge tile; Chats explains the relationship; honest Ask availability | Overview | catalog empty states | M4 | First-time journey with the guide off | Fixed and verified (M4: plain-language empty states and guide wording; M5: the guide no longer sits inside the empty state — m4, m4i, m6g) |
| G1 | Guide attached to tiles or forms, pushing content (R-O) | Floating popovers only; layout identical with the guide on and off | All onboarding stages | `GuidedSetup.tsx`, `AnchoredCard`, `journey.ts` | M5 | Layout diff with the guide on and off (element rects identical) | Fixed and verified (M5: every guide floats in d, e: no inline slots, no strip inside tiles, no guide inside the Home panel, completion floats; the guide bar no longer adds page room; the layout is identical with the guide on and off at every stage — m4i per-step check at 1440, 1280, 1024 and 390, plus m4j) |
| G2 | Guide overlap with tabs, setup panel, settings tabs (§2.4) | Collision avoidance; never cover the target, required actions, nav or tabs | Onboarding | `AnchoredCard` | M5 | Overlap checks at 4 sizes | Fixed and verified (M5: one no-cover list (tabs, fields, form primary actions, phone navigation button, breadcrumbs, suggested questions), checked by the card placement and by the phone sheet, which folds to one line when nothing is clear; cards stay right of the sidebar; "knowledge ready" sits below the settings tabs — m4i per-step check) |
| G3 | Fragile guide targets (text matching) (§2.4) | Stable `data-guide` targets only | Onboarding | `journey.ts` | M5 | grep + tests | Improved (M5: the knowledge step targets the Add action through its data attribute. Some guide targets still use visible text; the full move to data-guide targets is tracked for M8) |
| G4 | Post-knowledge landing on Settings (§2.4) | Assess safety per journey; keep Settings reachable | Knowledge flow | constellation create | M9 (assess) | Feasibility note | Planned |
| C1 | Excessive AI entry points (§2.2-11) | One primary ask per context; Navigator merged only if equivalent | Overview, chat | Navigator, Galaxy | M6 | Capability comparison | Retained and reported (M6: Navigator helps people use Luxia, Ask answers from data; not equivalent, so not merged. One primary ask per context stays: Home composer, "New chat" in a Project, chat composer. Navigator stays hidden without knowledge — M2) |
| C2 | Conversation duplication: tabs show every Project chat (§2.1-5,6) | Tabs = opened chats, if compatible; otherwise report | Chat | Chat Tabs (`App.tsx`) | M6 | Tab behaviour tests | Fixed and verified for one Project (M6: tabs = chats opened this session + pinned chats + the Galaxy; a chat opened from a link keeps its tab; close/reopen work — m6c). Cross-Project stable tabs: stopped and reported, owner decision (tabs are Project-scoped and drive the Capsule and context) |
| C3 | Galaxy meaning unclear | "All knowledge in this Project" as an explanatory label; Galaxy identity kept | Chat, Overview | context chip | M6 | Copy review | Fixed and verified (M6, d/e: Galaxy keeps its name, routing and settings; context caption "All knowledge you can access in this Project"; Home picker explanation in the same words — m6c) |
| C4 | Helios in everyday UI (§2.4) | Remove it from everyday surfaces; keep it in settings and technical views | Overview Galaxy tile | `ProjectOverviewTiles` | M3 | grep | Fixed and verified (M3: no Helios and no instruction on the everyday Overview; both stay in Galaxy settings — m6o) |
| H1 | Home/sidebar duplication (§2.4) | Continue + Project status direction; Home is not a second sidebar | Home | `defaultLayout.ts` | M7 | Visual + tile set | Planned |
| H2 | Saved Home layout discoverability of new work (§2.4) | Sidebar Recent and Projects surface new work; saved layouts never modified | Home, sidebar | — | M7 | Saved-layout test | Planned |
| R1 | Responsive: no rail at 1024, phone composer squeezed, Navigator overlapping (§2.1-10) | Breakpoints validated on content; no overlaps | All | — | M8 | 1440, 1280, 1024, 390 + narrow + text zoom | Planned |
| Q1 | Quick start (conditional) | Feasibility assessment only; no automatic resource creation | — | — | M9 | Written result | Planned |

## Milestone review notes
- **M1 expert review (Visions A, B, C on the live implementation).** The reviews' fixes are applied, and the review files are kept in the session.
  - **Vision B withdrew its own header-tabs recommendation in favour of the inline tree.** It proposed reducing the Project's children. The PM chose a "More" group (Vidgets, Pipelines, Members & Roles) that opens in place and opens automatically on those pages, rather than hiding zero-count rows. Hiding them would hide functionality, which the owner ruled out.
  - **Other fixes:** the other Projects follow recent use and the open Project is pinned first; the drawer is a modal dialog; Find a Project and the search buttons announce state and move focus; counts and the focus ring are now opaque or high-contrast; "Create your first Project" link; the rail's current row is fixed; one group toggle for More and Organization; "All conversations" is a row; Pipeline Admin access fails closed; the unused `WorkspaceNav` component is removed.
  - **Deferred to later milestones:** Chat Tabs list every chat and the tab strip has its own New chat (M6, C2). Home repeats the sidebar (M7, H1). Several "New chat"/"New Chat" labels on one screen (M4/M6).
- **M3 expert review (Visions A, B and C; the owner's visual consistency correction).**
  - **Reconciled:**
    - **Vision B** asked to drop the preset minimum heights: blank space, and tall tiles on phones. The owner's "not needlessly tall" rule overrides Vision C's request to keep the minimum.
    - **Vision C:** Constellations at Two-thirds is not a size the catalog allows for it, so the not-ready row is Large + Large. The Galaxy settings role now comes from the membership (preview variants d and e; variant b still shows its earlier behaviour).
    - **Vision A:** a readable "Later / Also" heading with a description; Galaxy titled "<Project> Galaxy"; no Create Vidget while nothing can power one; headings wrap.
    - **1024 px:** an odd tile at the end of a row spans the full width (all three experts).
    - **Explicit layout hooks** replace the DOM-depth CSS.
  - **Not changed, with reasons:**
    - The `Constellations:` label is screen-reader text, so Vision A's "squashed" finding is a false positive.
    - Navigator stays hidden without knowledge (M2 rule), and is not moved to the header ("no header shortcuts" is approved).
    - rem-based type is a design-system change and outside M3.
    - The half-filled "Also" row (1–2 Small tiles) is kept as a labelled secondary group.
- **Galaxy readiness bug (S6).**
  - **Root cause.** When a Project is created, its Galaxy chat is created automatically. Every way into a conversation called `activateChat` / `handleOpenGalaxyFromHome`, and these checked only access, never whether the Project had knowledge this user can use. M1 made this worse by adding a sidebar Galaxy row on every Project page.
  - **Why M2's tests missed it.** `m6s` checked lists, counts and the Navigator. It never activated an entry point into a conversation in an empty Project. `m6g` now does, for each entry point.
- **M5 expert review (Visions A, B, C, live at 1440, 1024 and 390).** Layout identity and separation passed.
  - **Fixed after the review:**
    - "Knowledge ready" card over the settings fields at 1024.
    - Phone sheet over the Chat Tabs.
    - Capsule tip shown when the Capsule is off screen; it is now skipped.
    - Card over suggested questions.
    - Collapsed bar over Back and breadcrumbs.
    - Completion card 2 px from the edge on phones.
  - **The fix:** a declared no-cover list (Vision C's proposal), used by the card placement and by the phone sheet.
  - **Kept as a nit:** at 1440 the first tour tip sits near the Home search field.
- **M6 expert review (Visions A, B, C on the diff and screenshots).** All approve with fixes; all agree to retain Navigator and to defer cross-Project tabs to the owner.
  - **Fixed after the review:** pinned chats and the Galaxy always keep their tab (B); a chat opened from a link starts in the opened set (C); the Galaxy wording says "you can access", because private Data Sources need ownership or access (A, C); the code comment on closing is corrected (A, B, C).
  - **Recorded, not changed:** after a delete, the fallback chat becomes a tab (intended); opened tabs reset on reload (prototype-only, in-memory like the rest of the session state); the d/e-only wording and ordering stay d/e-only, as variant c is the sidebar-only comparison; "All chats in this Project" in the tab menu is left to M7/M8 because the sidebar Chats row already lists them.

