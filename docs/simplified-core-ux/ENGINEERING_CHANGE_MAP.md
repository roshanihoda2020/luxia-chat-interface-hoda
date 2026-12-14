# Simplified Core UX: engineering change map

For the development team: what changed, where, and what a production integration needs.
Developed on `feature/simplified-core-ux` from `main` at `f1ce174`; merged into `main` as one squash commit.

**Final state (promotion, 14 Dec 2026).** The approved design (the former preview variant "e") is the default
and only experience. The preview gate (`core-ux/previewMode.ts`, `VITE_CORE_UX_PREVIEW`, `?core-ux=…`, `?ux=…`),
the comparison variants b, c and d, the Original comparison mode and the preview banner were removed, and their
code paths were folded into the approved behaviour (see "Promotion and cleanup" below). The sections below are
the change history; where they say "preview", "variant" or "gated", that behaviour is now simply the product.
Labels:
- **Production-intended**: product behaviour.
- **Prototype tooling**: demo identity, first-time demo and presentation data; never part of a customer build
  (see section 7).

## Promotion and cleanup (final)
- **Removed files:** `core-ux/previewMode.ts`, `core-ux/CoreUxPreviewBanner.tsx`, `navigation/ResourceFinder.tsx`
  (unused), and three `main` files the approved design no longer uses: `chat/OpenTabsMenu.tsx`,
  `project-overview/ProjectGalaxyCard.tsx`, `project-overview/ProjectModules.tsx`.
- **Folded:** every `isCoreUxPreview()` / `useCoreUxPreview()` / `isWorkspaceSidebar()` / `isExpertLayout()`
  check and the locals derived from them (true), the always-present sidebar `workspace` (LeftNav's original
  global list and Project flyouts are gone), `ProjectOverviewTiles.expert` (always on) and the Open tabs menu flag.
- **Props removed because nothing reads them any more:** `ChatTabBar.refined`, `.onCloseAll`, `.compact`;
  Capsule `refinedCapsule`, `plainIdentity`, `onOpenConstellationSettings`, `knowledgeHasMessages`,
  `knowledgeChatLabel` (with `knowledgeOptions` / `onSelectKnowledge` replaced by one `answersFromHeading` flag);
  `UnifiedContextControl.knowledgeOnly`; `ComposerPlusMenu.hideAskProject`, `.askProject`; LeftNav
  `chatTotalCount`, `dashboardTotalCount`, `vidgetTotalCount`, `pipelineTotalCount`, `onSwitchProject`,
  `onRequestDeleteChat`, `prototypeProjectRole`.
- **Moved:** "Restart first-time demo" and "Return to …" from the preview banner to Account menu › Prototype
  tools (beside Switch demo identity); `AccountMenu.prototypeDemo`, threaded through `LeftNav`.
- **Unchanged:** permissions and every authorization rule, routes, storage keys, the Organization inline group,
  Settings (identical to `main`), Users, Access Levels, the Galaxy settings button, onboarding, presentation
  data isolation (`?dataset=presentation` only in development builds or with `VITE_DEMO_DATASET=presentation`).
- **Environment:** `.env.example` and `src/vite-env.d.ts` are back to `main` (no preview flag).

**Commits** (pre-protocol commits use `feat(core-ux)` and some span areas; classified here):

| Commit | Summary | Areas |
|---|---|---|
| `1eeab47` | Preview gate | 7 |
| `6ecb64c` | Unified context selector, read-only Capsule identity | 4, 3 (Home "+") |
| `37c1717` | Guided setup with coach marks and adaptive scoring | 1, 2 (create guide) |
| `2ca9993` | Minimal default Home, onboarding redesign, picker positioning, validation scripts (WIP) | 3, 1, 6, 8 |
| `e9b19f9` | Positioning audit; focus return; phone tour fix | 6, 1, 8 |
| `bf8cf08` | Task-first Project Overview | 5, 8 |
| `a608f7f` | First-time welcome, Back/review, Replay; Restart First-Time Demo | 1, 7, 8 |
| `14fe1f7` | Workflow protocol and this change map | 8 |
| `2f739d2` | Guide knowledge creation by type and mode (M4c) | 2 |
| `f1155ef` | Adaptive spotlight guidance and clearer progress (M4d) | 1 |
| next `feat(knowledge-guide)` | Spotlight marks inside Create Constellation from real form state (M4e) | 2, 8 |
| next `feat(onboarding)` | Guided not forced: dialogs, close notice, resume in place, defer, three-section tour, first-chat ending, essential progress (M4f) | 1, 8 |
| `deb5c64` | Shared tile pieces; Project Overview as a fixed composition of Home Tile components (M4t) | 5, 3, 8 |
| `0c2d00d` | Declared four-stage journey, Home setup panel, Search under the header, guidance placement (M4i) | 1, 2, 3, 7, 8 |
| `d05e6e2` | Tile variants by content and count; state-based Overview order; sole-Project Home default; tighter Ask Luxia (M4t2) | 5, 3, 8 |
| `70c8249`, `5cf40c9` | Contextual next step, one progress model, inline form guidance, bar placement, compact completion (M4i2) | 1, 2, 8 |
| `bb1484a` | Overview from Home tile components by content; optional tile props; original Overview restored for comparison (M4k) | 5, 3, 8 |
| `ce26d58` | Search position and Ask Luxia refinements gated to the preview (M4k) | 3 |
| `9560a68`, `e63d828` | One guide card in three placements, inline completion, Previous tip rules, Create Chat path, Data Source explanation, purple progress (M4k) | 1, 2, 4, 8 |
| `c86e527` | Optional internal creation actions in the tile catalog (M4k2) | 5, 3 |
| `6f6dff3`, `56fe824`, `50f096c` | Two-zone Overview composition, preview capacities, Chats count; established Home default and single-item defaults; compact inline guidance (M4k2) | 5, 3, 1, 8 |
| `5423433`, `a00f86a` | Comparison variants and workspace sidebar; delta-review fixes (M5a) | 7, 4, 8 |
| next `feat(tiles)`, `feat(project)`, `feat(home)`, `feat(onboarding)` | Expert corrections in variants d and e (M5b) | 5, 3, 1, 2, 8 |

Shared dependency: `src/app/App.tsx` is touched by most areas (it owns routing, app state and the
handlers the new UI calls); each change there is a small, separately readable block guarded by
`coreUxPreview` / `isCoreUxPreview()`.

---

## 1. First-Time User Experience — production-intended
- **Objective:** a new user is welcomed and guided through real actions to a first useful answer.
- **UX:** welcome on first entry; five adaptive steps (profile, orientation, Project, knowledge, first
  question) with coach marks on the real interface; progress % from real facts; Back across steps,
  review of completed/skipped steps, Pause/Resume/Skip; Replay guided setup (account menu);
  completion; Home "Get started" section shows the steps; header chip when hidden.
- **Commits:** `37c1717`, `2ca9993`, `e9b19f9`, `a608f7f`.
- **Files:** new `features/core-ux/onboarding/{GuidedSetup.tsx, onboardingStore.ts, setupModel.ts,
  guidedSetup.css}`; modified `home/HomePage.tsx`, `home/HomeHeader.tsx`,
  `home/homeBuilder/GuideHomeTiles.tsx`, `navigation/AccountMenu.tsx`, `navigation/LeftNav.tsx`, `App.tsx`.
- **Components:** reuses the app Popover (Radix collision handling), Dialog, Button, the existing
  Get started section design. New: `SetupWelcome`, `GuidedStepLayer`, `GuideCardBody`, `StepProgress`.
- **State:** `onboardingStore` (useSyncExternalStore). App publishes real facts (`publishSetupEnv`):
  job title, Project, can create Project, usable knowledge, can add knowledge, asked a question.
  Progress per user: status, active step, mark, profileSaved, orientationDone, skipped, welcomed,
  review. Score = done ÷ counted steps (not-applicable and skipped excluded).
- **Mock:** progress in localStorage `luxia-core-ux-setup:v1:user:<id>`; "first entry" = no record.
- **Backend for production:** per-user setup progress storage; a real first-login signal; profile
  persistence; definition of "first question" (message sent vs answered).
- **Progress model:** tutorial position (coach mark) vs completed setup (Home, real work only;
  skipped never done) vs workspace readiness (Home line). Close (×) keeps the position; "Resume
  setup" on Home. Spotlight: `Spotlight` in `GuidedSetup.tsx` (pointer-events-none, follows the
  target, includes opened poppers); `guidedSetup.css` no longer styles the target.
- **M4f additions:** marks inside the profile Settings dialog and the New Project dialog (whole form;
  the card stops pointer events reaching the dialog's outside-click handler, Escape still closes the
  dialog); other modal dialogs show a docked card; × / Escape → `closeGuide()` with a sonner notice
  "Resume setup"; account menu "Resume guided setup" (`useResumeSetupHere`, in place); "Add
  knowledge later" (`deferred: SetupStepId[]` in progress, no credit); Home tour three marks;
  chat: Capsule + composer marks, completion with Continue chatting / Back to Home;
  `essentialScore()` drives the Home section's completion. Spotlight z 85, card z 90 (above the
  Settings dialog at z 70).
- **Tests:** `validation/m2.mjs` (31, three sizes), `m4b.mjs` (39 + 8), `m4e.mjs`, `m2c.mjs`.

- **M4i:** `onboarding/journey.ts` (declared substeps), `GuidedSetup.tsx` (`GuidedStepLayer` single
  pointer; `AnchoredCard`, inline form slot, `GuideBar`; `useSetupPanel` / `SetupJourneyPanel` on
  Home; welcome modal removed), `onboardingStore.ts` (`seen`, `viewing`, `collapsed`; profile stage
  removed; old records sanitised), `setupModel.ts` (four stages). Stable markers: `data-guide`
  (`navigation`, `new-project`), `data-guide-dialog` (`new-project`, `create-chat`). App:
  `openProject(purpose)` action; the phone drawer closes when the guide resumes. Home: Search under
  the header; the setup panel leads Home only while setup is unfinished. Backend: production storage
  for setup progress and a first-login signal (unchanged open question). Tests: `m4i.mjs`, `m4b.mjs`.
- **M4k (onboarding):** `GuideCardBody` (compact: stage line + dots, title, short body, instruction,
  controls only when needed); placements: `AnchoredCard` with a fit-based side (falls back to the
  phone-style sheet when no side fits), inline portals into `substep.slot` (form slot, Overview
  Constellations slot), `GuideBar` only on phones; away cards anchor to `away.anchor` or the
  navigation; unrelated dialogs hide the guide; completion portals into `data-core-ux-completion-slot`
  (App, after the last message). "Previous tip" walks only tips on the current screen.
  `ConstellationCreatePage`: explains an unavailable "Use existing Data Source" (preview only).
- **M4i2:** Create Constellation guidance renders through a slot (`data-core-ux-form-guide-slot`,
  from `CreateConstellationGuide`) inline above the form; `GuideBar` picks below / above / one line so
  it never covers its target, keyboard- and safe-area-aware; compact completion card; facts gain
  `knowledgeProjectName` (App) for "Add knowledge to <Project>".

## 2. Guided Knowledge Setup — production-intended
- **Objective:** guide knowledge creation inside the existing Constellation create flow.
- **UX:** inline guide under the create step indicator adapted to step, knowledge type (PDF / CSV /
  Database) and Data Source mode (new / existing), naming only existing fields and what can wait;
  "Show guidance" link for experienced users outside setup; after create, a settings-page mark
  (required done, the rest optional) whose "Start a chat" opens a chat with the new Constellation;
  "Start a chat" toast.
- **Commits:** `37c1717`, `2ca9993`, `bf8cf08` (toast), M4c commit (see `git log`).
- **Files:** `constellation-settings/ConstellationCreatePage.tsx` (step/type attributes, passes type,
  mode, existing-available to the guide), `core-ux/onboarding/GuidedSetup.tsx`
  (`createGuideText`, `CreateConstellationGuide`, settings mark), `App.tsx` (toast;
  `askFirstQuestion` starts a chat with the just-created Constellation).
- **M4e (during setup):** the inline banner is replaced by spotlight marks. The page publishes its
  real state through `core-ux/onboarding/createFlowGuide.ts` (`publishCreateFlow`: step, type, mode,
  existing available, raw and visible validation errors, readiness) and marks its sections with
  `data-guide-create-target` (type, name, data-source, existing, documents, upload, tables,
  primary, readiness). `createPhases()` maps that state to sections; `GuidedStepLayer` shows the
  first unsatisfied one. No form logic changed. The inline guide remains only as "Show guidance"
  for users outside setup. `App.tsx`: Project Navigator button hidden on the create view (preview).
- **Tests:** `m4c.mjs` (14), `m4e.mjs` (43 per type: PDF, CSV, Database), `m2.mjs` (PDF journey).
- **Backend:** none new; uses the existing create flow.

## 3. Everyday Home Simplification — production-intended
- **Objective:** a calm default Home focused on everyday work.
- **UX:** minimal default for new/reset users (Your Projects beside Recent chats; Discover hidden by
  default, still available in Customize Home); Home "+" without "Ask Project" (a visible context
  control instead). Saved layouts are never replaced.
- **Commits:** `2ca9993`, `6ecb64c`.
- **Files:** `home/homeBuilder/defaultLayout.ts` (`createMinimalDefaultHomeLayout`),
  `home/homeBuilder/useHomeLayout.ts`, `home/HomeStartPanel.tsx`.
- **Backend:** none.

## 4. Chat Experience and Context Selection — production-intended
- **Objective:** one way to choose what a chat answers from.
- **UX:** one `Project / Constellation ▾` control under the Project Chat composer replaces the two
  selectors; it opens the Home picker at the knowledge step; "Change Project" goes to step 1;
  switching Project opens that Project's chat and keeps the unsent draft in its own Project. Capsule
  C3: the Capsule's Constellation switcher becomes read-only identity (everything else unchanged).
- **Commits:** `6ecb64c`, `2ca9993`.
- **Files:** new `core-ux/UnifiedContextControl.tsx`; modified `chat-context/ComposerContextRow.tsx`,
  `app-sections/ConstellationSidebarSection.tsx`, `home/HomeAskContextPicker.tsx`, `App.tsx`
  (`handleComposerSelectContext`).
- **Backend:** none (existing chat records and drafts).
- **Tests:** `m1.mjs` (23).

## 5. Project Experience — production-intended
- **Objective:** a task-first Project Overview without dead ends.
- **UX:** "Start working" (Start a conversation → Galaxy or a Constellation; Project Navigator as
  secondary); "Get this Project ready" when there is no usable knowledge (Add knowledge only for
  Owners/Managers); Chats module without a competing New Chat; compact Galaxy card (details on
  demand, no Galaxy actions without knowledge); honest empty states.
- **Commits:** `bf8cf08`.
- **Files:** new `core-ux/ProjectStartWorking.tsx`; modified `project-overview/ProjectOverviewPage.tsx`
  (`coreUx` prop), `ProjectModules.tsx` (`empty`, optional `onNewChat`), `ProjectModuleShared.tsx`
  (`hideCount`), `ProjectGalaxyCard.tsx` (`compact`), `App.tsx`.
- **Backend:** none.
- **Tests:** `m4.mjs` (26).

- **M4g (supersedes the M4 "Start working" card, removed with `core-ux/ProjectStartWorking.tsx`):**
  `ProjectOverviewPage` `coreUx={ totalConstellations }`; order and compact Navigator
  (`ProjectAssistantOverviewEntry compact`); `ConstellationsModule emptyAction` →
  `ProjectModuleEmptyAction` (new, `ProjectModuleShared.tsx`); `DashboardsModule allOutputsLabel`;
  `LuxiaPageHeader` title basis in the preview. Permission: `userCanConfigureProject` (Project Owner /
  Manager), unchanged. Tests: `validation/m4.mjs`.
- **M4g2:** `ProjectGalaxyCard compact` = no usable Constellation (status pill, one-line
  configuration, Helios / instruction behind Show details, Settings kept, Open Galaxy / Create Vidget
  shown once ready). `ProjectOverviewChat.started` (App: seeded or has messages); unstarted rows show
  "Not started". `ChatsModule firstChatAction`; `compactEmpty` on Outputs, Vidgets, Recent activity
  (`ProjectModuleCard size="compact"`). Counts unchanged.

- **M4t (shared, not gated):** `project-overview/ProjectOverviewTiles.tsx` composes the Home Tile
  components in a fixed 12-column layout (Navigator, Galaxy, Constellations, Chats, Outputs &
  Dashboards, Vidgets, Recent activity). Shared pieces moved to `home/homeBuilder/homeTileVisuals.tsx`
  (`HomeTileOutlineAction`, `HomeTileEmptyState`, `HomeTileListRow`, `HomeTileStackCard`,
  `HomeTileMeta`) and reused by Home (`CollectionHomeTile`, `ToolHomeTile`). Permission gates are the
  existing props (`onAddConstellation` ← `userCanConfigureProject`; `canManageVidgets`). Floating
  "Ask Navigator" hides while the Navigator tile is in view (`project-assistant/inlineNavigatorEntry.ts`).
  Removed: `ProjectGalaxyCard`, `ProjectModules`, `ProjectDomainMarker`, `ProjectAssistantOverviewEntry`.

- **M4t2:** `ProjectOverviewTiles.tsx` chooses the presentation by count with Home's collection rule
  (one featured, 2–3 stacked, 4+ list) and a separate order when there is no usable Constellation
  (Constellations first; Galaxy "Not ready yet"; compact Small empty tiles for Outputs, Vidgets,
  Activity). Shared: `HomeTileEmptyStateSmall` (from `CollectionHomeTile` / `EntityEmptyTile`),
  `HomeTileStackCard` metadata. Home: `defaultLayout.ts` sole-Project fact → individual Project tile
  (Medium) in the minimal default only; `HomeStartPanel` `established` (tighter, starter prompts only
  without a Project and a Chat). Saved layouts never replaced.

- **M4k:** `ProjectOverviewTiles.tsx` renders Home tile components (`ConstellationsCollectionHomeTile`,
  `ChatsCollectionHomeTile`, `ConstellationHomeTile`, `GalaxyHomeTile`, Vidget and Outputs
  collections, `CollectionHomeTile` for activity) chosen by count; new optional props, all unset on
  Home: `onOpen` optional rows, `emptyActionData`, `listOnly`, `grouped`, `emptyArt`, Galaxy `details`
  / `unavailableReason` / `settingsLabel`, Constellation `settings`. `ProjectOverviewPage` renders the
  tiles only in the preview; the 55791be Overview files are restored for original mode. Guide slot
  `data-core-ux-guide-slot="constellations"` after the Constellations tile.

- **M4k2:** `homeTileVisuals.tsx` `HomeTileCreate` / `HomeTileCreateAction` (documented in
  `docs/LUXIA-HOME-HANDOFF.md`, "Tile catalog: internal creation actions"); `maxItems` on the Chats and
  Constellations collections; `ProjectOverviewTiles` two independent zones (8 + 4); Home
  `defaultLayout.ts` / `layouts.ts`: established default and content-driven single-item tiles for
  users without a saved layout (preview only).

## 6. Shared UX and Interaction Improvements — production-intended
- **Objective:** floating elements stay attached, in view, keyboard-friendly.
- **UX:** pickers anchor to their control, flip only when needed, scroll internally, focus without
  page scroll; Escape returns focus to the opener (virtual-anchor pickers).
- **Commits:** `2ca9993`, `e9b19f9`.
- **Files:** `home/HomeAskContextPicker.tsx` (`anchorSelector`, `onCloseAutoFocus`),
  `chat-context/ComposerContextRow.tsx`.
- **Tests:** `pos.mjs` (111).

## 4c. Expert corrections — production-intended (preview variants d, e)
- **Gate:** `isExpertLayout()` / `useExpertLayout()` in `core-ux/previewMode.ts`.
- **Shared tiles:** `HomeTileGrid` `data-home-tile-lip="count"` (stack lip only behind ≥ 2 items,
  `homeTileSurfaces.css`); `HomeTileCreate.emphasis: "primary"` and `HomeTileEmptyState`
  `actionEmphasis` / `after`; `CollectionHomeTile.emptyAfter`; `GalaxyHomeTile` `unavailableReason` at Small.
- **Overview (`ProjectOverviewTiles` `expert`):** rows of 12 on catalog sizes, Constellations 8 | Chats 4
  without knowledge, 4 | 8 with it; Outputs 8 | Galaxy 4; Activity 8 | Vidgets + Navigator; families with
  nothing yet in a "Later in this Project" row of Small tiles; no New Chat before knowledge; rename only
  when App passes the handler (`userCanConfigureProject`).
- **Home (`defaultLayout.ts` `expert` fact):** R1 lone single-item tile + Tools; R2 Recent chats | Projects,
  Dashboards | Vidgets, latest Galaxy | Tools. Saved layouts unchanged.
- **Onboarding:** `journey.ts` (tour adapts to what exists; `quiet` and `strip` substeps; concise Add
  Data copy), `GuidedSetup.tsx` (focus to the guide, tip counting, lighter dim, strip layout), `App.tsx`
  (no duplicate "Start a chat" toast action while the guide is open).

## 4b. Workspace navigation — production-intended (preview variants c, e)
- **Objective:** Projects and conversations reachable from the sidebar everywhere (Claude-like
  principles, Luxia visuals); the sidebar finds and opens, Chat Tabs switch open conversations.
- **Files:** new `navigation/WorkspaceNav.tsx` (`SidebarWorkspace`); `navigation/LeftNav.tsx` (`workspace`
  prop, rendered after the global nav); `App.tsx` (`sidebarWorkspace` from accessible Projects,
  accessible saved Chats, `chatActivityAt`, `recentWork` order and the Ask Luxia store
  `useLuxiaAiConversations`; handlers `handleOpenProjectOverview`, `handleSelectChat`, `handleOpenLuxiaAi`,
  New Project dialog, `navigateHomeView`; the chat-view auto-collapse is skipped in these variants).
- **Supported conversation types:** Ask Luxia, Galaxy, PDF / CSV / Database Constellation chats. Writing
  Assistant and VerifAI have no navigable conversation history of their own (not listed).
- **Backend:** a production list endpoint for Projects with conversation summaries and a unified
  recent-conversations feed across types.
- **Tests:** `m5s.mjs`.

## 4d. Refined Architecture R — production-intended (preview variants c, d, e)
Traceability: `REFINED_R_TRACEABILITY.md`.

- **M1 · unified sidebar (variants c and e)**
  - **What changed.** `navigation/UnifiedSidebar.tsx` replaces three things:
    - the global list (`NAV_TOP_ITEMS`);
    - the "Current project" block, with its selector and flyout chevrons;
    - the appended `WorkspaceNav`.

    `WorkspaceNav.tsx` is removed. Its types now live in `UnifiedSidebar.tsx`.
  - **One row component, one rule.**
    - The label or icon navigates.
    - A right chevron (16 px glyph, 36 / 44 px target) only toggles.
    - A group without a page (More, Organization) is a single toggle.
    - Exactly one `aria-current` row.
  - **The open Project.**
    - It is pinned first. Up to 2 other Projects follow, ordered by recent use.
    - Its children: Galaxy, Constellations, Chats, Dashboards, and More. More holds Vidgets, Pipelines and Members & Roles, and opens automatically on those pages.
    - "Find a Project (N)" and the section search buttons reuse the existing `SidebarSecondaryRail` panels, so search and Chats bulk delete are kept.
    - Opening a panel moves focus to its search field, and focus returns to the trigger on close.
  - **Recent.** Up to 6 conversations of every kind, plus "All conversations".
  - **Organization.** Users and Access Levels (readable by members) and Pipeline Admin (admin-only). `canAdministerPipelines` now defaults to `false` (fails closed).
  - **Rail.** The same destinations. Groups open the same lists.
  - **Phone drawer.** A modal dialog with focus moved inside and trapped, and 44 px rows.
  - **Context-aware New chat** (`App.tsx` sidebarWorkspace). Inside a Project it uses `handleNewChatFromProject`; elsewhere it opens Ask Luxia on Home.
  - **Variant b and original mode** keep the previous sidebar.
- **M2 · honest states and readiness (c, d, e)**
  - **Chats nobody started** (auto-created with a Project) are left out of `sidebarProjectChats`. That list feeds the sidebar counts, the Chats panel and the Chat finder. They are also left out of the expert Overview Chats tile. The resources themselves are kept, and New Chat reuses them.
  - **Ask Navigator** is not offered while the Project has no usable knowledge.
  - **`nextSetupStep`** never returns the optional tour once a required step is done (d, e).
  - **Home Ask Luxia `established`** follows readiness: the user has asked a question (d, e). V2's rule of "has a Project" was not applied.
- **M3 · Project Overview, controlled adaptive composition (d, e)** in `ProjectOverviewTiles.tsx` (expert branch).
  - **Two patterns, by readiness.**
    - **Not ready:** Constellations Large | Chats Large, then "Later in this Project" Small tiles.
    - **Ready:** Constellations, Chats and Galaxy as three Mediums. Families with content follow:
      - 1 family → Full width;
      - 2 families → Two-thirds + Medium;
      - 3 families → three Mediums.
    - Empty families and Navigator go into the "Also in this Project" Small tiles.
  - **Row alignment.** Rows align by stretch only, with no fixed or minimum heights. The hooks are `data-overview-preset`, `-wrap`, `-section` and `-body`, with CSS in `globals.css`.
  - **Header.** `HomeTileSectionHeader` has a new optional `fluid` prop: min-height, and wrapping titles. It is off by default, so Home is unchanged.
  - **Galaxy and Chats copy.** Galaxy has a description and no instruction or Helios. Chats has a description that works when empty.
  - **Role fix.** The viewer's membership role is used for the Overview's Galaxy settings (`App.tsx`).
- **M5 · R-O floating onboarding (d, e)**, in `onboarding/GuidedSetup.tsx` and `journey.ts`.
  - **Floating only:**
    - `inline` and `homeSlot` placements are off;
    - completion is an `AnchoredCard` above the composer;
    - `GuideBar` has `reserveSpace=false` (no page margin) and `strict` mode.
  - **Placement rules:**
    - the room check uses the card's real height;
    - `keepOffSidebar` with `sidebarOverlap`;
    - the `NO_GO` list with `coversNoGo` is used by `fittedSide` and the sheet.
  - **Journey:**
    - knowledge:find targets the Add action, with no strip;
    - "ready" is anchored below the settings tablist;
    - the Capsule tip is skipped when the Capsule is not visible.
  - **Chat:** `data-chat-empty-prompt` added on the chat's empty-state prompts.
  - **Tests:** `m4i` checks R-O at every stage (layout identity and no-cover); `m4j` checks the completion.
- **Galaxy readiness (S6):** `galaxyNotReady` / `guideGalaxyToKnowledge` / `toastAddKnowledgeFirst` in `App.tsx`. Test: `m6g`.
- **M6 · chat entry points (c, d, e unless noted).**
  - **Chat Tabs:** `openedChatIds` and `keepsTab` in `App.tsx`. Tabs are the chats opened this session, plus pinned chats and the Project's Galaxy; a chat opened from a link starts in the set. The tab-close fallbacks use the same rule. Variant b keeps every Project chat as a tab.
  - **Galaxy wording (d, e):** the composer context caption (`App.tsx`, `ComposerContextRow.tsx`) and `knowledgeExplanation()` in `UnifiedContextControl.tsx` (used by the Home picker) say "All knowledge you can access in this Project". Galaxy's name, routing and settings are unchanged.
  - **Home picker (d, e):** Projects without usable knowledge are sorted last (`HomeAskContextPicker.tsx`).
  - **Not changed:** Navigator (different purpose); cross-Project tabs (owner decision).
  - **Test:** `validation/m6c.mjs`.
- **M7 · Home for established users (d, e default only; saved layouts never touched).**
  - `defaultLayout.ts`: the expert established default starts with the latest chat (Individual Chat tile, Medium) beside Projects (Two-thirds); without a chat, a Medium Recent chats tile. New `latestChat` target from `HomePage.tsx`.
  - Sidebar Projects (`UnifiedSidebar.tsx`, `App.tsx`): the open Project, then the Projects in the visible Recent, then by latest update, so new work appears at once.
  - **Test:** `validation/m7h.mjs`.
- **M8 · responsive and accessibility (c, d, e).**
  - `App.tsx` `readLeftNavCollapsedPreference`: the rail is the default below 1280px when no choice is stored.
  - `App.tsx` `phoneInspector` / `phoneInspectorSheet`: on phones the Capsule or Galaxy panel opens as a full-screen `role="dialog"` sheet from a 44px opener; focus in, trap, return; Escape; no automatic Galaxy expansion on phones. CSS: `[data-phone-inspector-sheet]` in `globals.css`.
  - `ProjectAssistantHost.tsx`: Ask Navigator icon-only below 1280px; `globals.css` bottom padding on the expert Overview.
  - `journey.ts`: the New chat guide target uses data attributes, not the label.
  - **Test:** `validation/m8r.mjs`.
- **M9 · final review fixes (d, e).**
  - `globals.css`: the Later / Also row headers keep two caption lines, so the cards start together.
  - `ProjectOverviewTiles.tsx`: the expert Galaxy title is "Galaxy · <Project>".
  - Assessments without code: `M9_FEASIBILITY.md` (post-knowledge landing, Quick Start).
- **Phase 1 correction milestone (after the independent acceptance audit).**
  - **Galaxy readiness on every route** (c, d, e), `App.tsx`:
    - `notReadyGalaxyProjectId` plus a `useLayoutEffect` placed before App's early returns.
    - When the active conversation is a Galaxy whose Project has no usable knowledge (`galaxyNotReady`), it replaces the history entry with the Project Overview and shows `toastAddKnowledgeFirst` (deferred one tick so the toast host is subscribed on a first load).
    - Covers links, reload, Back/Forward, Chat Tabs, switching Projects and reopening. The click guards are unchanged.
    - Test: `validation/m9g.mjs`.
  - **Keyboard-completable guided setup** (d, e), `onboarding/GuidedSetup.tsx`:
    - `handOffTabToTarget` on `AnchoredCard` and `GuideBar` (capture phase, before Radix's focus loop).
    - `focusableIn` / `restoreFocusAfterGuide`, used by `closeGuide`, `deferKnowledge` and the completion `finish`.
    - The step-focus effect runs only while the guide is visible (`showing`). It moves focus from page controls but never from a dialog or a field with text; an empty field that took focus by itself is overridden only when the guide has just been started or resumed.
    - It watches every 150 ms until focus is placed in the guide (the card can mount late), holds it for 700 ms against a late focus restore from a closing menu, and stops as soon as the user Tabs to the highlighted control (at most 4 s).
    - Test: `validation/m9k.mjs`.
  - **Test integrity:** `m6c`, `m6o` (200% text check retired), `m4i`, `m6g`, `m6s`, `m6n` and `m8r` assertions repaired; `m9g` adds variant-e P1 checks.
- **Validation helper:** `lib.mjs` removes its temporary Chrome profile on exit.
- **Tests:** `validation/m6n.mjs` (unified sidebar), `validation/m6s.mjs` (honest states) and `validation/m6o.mjs` (Overview composition). `m5s.mjs` is superseded. `m4j.mjs` and `m4.mjs` are adapted.

## 4e. Phase 2 · Chat Environment & Left Sidebar Refinement — production-intended (preview variants c, d, e)
Plan and design: the Phase 2 Expert Review package (owner-approved 11 Dec 2026). Gate: `refinedChatUx` in
`App.tsx` (`isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout())`); sidebar items only exist in c and e.

- **P2-M1 · safety & integrity**
  - **Capsule leave guard.** `ConstellationSidebarSection.tsx` takes `navigationGuardRef` and registers
    `{ isDirty, requestLeaveConfirmation }` with the shared `UnsavedNavigationGuard` contract; it renders the
    shared `DiscardChangesDialog` ("Discard unsaved Capsule changes?", Keep editing / Discard and leave).
    `App.tsx`: `capsuleGuardRef` is part of `whenUnsavedNavigationAllows`; the popstate handler holds Back/Forward
    with `holdForUnsavedChanges` (return URL from `chatPageUrlRef`). Newly guarded exits: tab select, new tab,
    closing the active tab, Close other tabs, header Home/Project/Constellation breadcrumbs and Settings,
    Capsule knowledge selector and settings link.
    - Production: Save is simulated in the prototype; a real Capsule save would also persist the edit.
  - **Focus recovery.** An effect in `App.tsx` (refined variants) runs after a route or tab change; only when
    focus is on `<body>` or a removed element, it focuses the active chat tab or the page `h1` (`tabindex=-1`).
  - **Tab menu.** `ChatTabBar` (`ChatContentSection.tsx`) gets `refined` and `onCloseOthers`: a Radix
    `DropdownMenu` anchored at the pointer or the tab (right-click, Shift+F10, ContextMenu key) with Rename ·
    Pin tab / Unpin tab · Close other tabs · Close tab; focus returns to the tab. The old menu (with the no-op
    Duplicate) stays for Original and b. `App.tsx` `handleCloseOtherTabs` hides the Project's other unpinned tabs
    with Undo.
  - **Galaxy tab and close order.** `keepsTab` no longer keeps the Galaxy; `nextOpenChatAfter` prefers the left
    neighbour in refined variants.
  - **Review fixes.** `whenUnsavedNavigationAllows(proceed, { capsule: false })` for opening the Create Chat
    form; the guard wraps chat creation (`handleNewChatCreate`, reuse of an empty chat) instead. Phone sheet:
    `phoneInspectorSheet` keeps one element tree (opener + hidden sheet) and the Capsule renders expanded inside
    it, so closing the sheet does not unmount the edit. The leave dialog records the focused element and
    restores it after Keep editing.
  - Test: `validation/p2m1.mjs`.
- **P2-M2 · sidebar behaviour & Find a Project (c, e)**
  - **Stable Project list.** `App.tsx` keeps a per-user visit order (`luxia-sidebar-unified:v1:<user>:project-visits`)
    and a session order (`sidebarProjectOrder`): the visit order at the start of the session; a Project opened
    from outside the visible rows is inserted at the top. `UnifiedSidebar` shows `SIDEBAR_PROJECT_ROWS` (4) rows
    in that order on every page; the current Project opens **in place** (no row moves) and is scrolled into view.
    Replaces the old rule (current Project first, then the Projects of the visible Recent list), which reordered
    the list on every switch.
  - **Expansion per user and Project.** `useScopedChoice` keys (`<user>:project-open:<id>`,
    `<user>:project-more-open:<id>`, `<user>:project-chats-open:<id>`, `<user>:organization-open`) replace the global
    flags. Only the current Project has a chevron (simpler alternative to a chevron on every Project; see
    HANDOFF Phase 2 progress).
  - **Latest chats under the current Project (D15).** The Chats row gets a chevron and up to 4 latest chats of the
    Project (depth 2), open by default while one of them is shown. The Chats row with its count is the way to all
    chats. One current row: the open chat is current under Chats; its Recent row is then not current.
  - **Row anatomy.** Two fixed 28 × 36 px trailing slots (search, chevron) on the Project's pages, so counts align.
  - **Find a Project (`LeftNav.tsx`).** For the unified sidebar: title "Find a Project"; empty query shows
    Recently opened (4, from the visit order) and All Projects (N) A–Z without a cap; a search lists every match
    with an announced count ("13 Projects match"); long names wrap to two lines with a tooltip; ↑/↓ move between
    the field and the rows; Enter opens; Escape closes and returns focus.
  - **Panels over the page.** Browse panels render in an absolutely positioned layer next to the sidebar
    (`data-sidebar-overlay-panel`), so the page no longer shifts by 280 px; a pointer press outside closes them.
    `App.tsx` no longer adds the panel width to the layout width for the unified sidebar.
  - Test: `validation/p2m2.mjs`.
- **P2-M3 · sidebar visual quality & rail (c, e)**
  - **One icon set.** `src/assets/icons/sidebar/*.svg`: the Luxia navigation artwork on a square 25-unit box
    (non-square artwork centred with a `0 -2.5 25 25` viewBox) with one stroke (1.85; Galaxy and Constellation
    1.7 for their finer detail), exported as `LuxiaSidebarIcons` (`assets/icons/index.tsx`). The original icons are
    unchanged and still used everywhere else. Lucide icons in the sidebar use stroke 1.9 at 16 px (≈ the same
    line weight); chevron controls keep 2.
  - **Weights.** Idle labels 600; the current row and its parents 700 (was the reverse: idle 700, parent 600).
  - **Spacing.** 2 px between rows (`space-y-0.5`).
  - **Rail.** At most 15 icons inside a Project (was 18): New chat, Home, Find a Project (search icon, distinct
    from the Project overview icon), Recent ▸ (menu with the recent conversations and All conversations), the
    Project's Overview, Galaxy, Constellations, Chats, Dashboards and More ▸ (Vidgets, Pipelines, Members & Roles),
    Data Sources, Tools, Explore Luxia and Organization ▸ (Users, Access Levels, Pipeline Admin). Menus are Radix
    `DropdownMenu`s; every rail icon has the design-system tooltip on hover and keyboard focus (no native title).
  - **Rail follows the window (D21).** `App.tsx`: until the user toggles the sidebar (no stored choice), crossing
    1280 px switches between rail and full sidebar; the automatic change is never stored. A manual choice wins.
  - Test: `validation/p2m3.mjs`.
- **P2-M4 · conversation management**
  - **One ⋯ menu per conversation row** (`UnifiedSidebar` `SidebarRow` `actions`; Recent and the current Project's
    latest chats): hidden at rest, shown on hover and keyboard focus, always on touch. Chats: Rename · Pin/Unpin ·
    Delete chat…; Ask Luxia conversations: Rename · Delete conversation…; the Galaxy has no Delete. The rail's
    Recent menu stays navigation-only.
  - **Inline rename** in the row (Enter saves, Escape cancels, an error such as a duplicate name stays next to the
    field); focus returns to the row. Uses the existing `renameChat` and `renameLuxiaAiConversation`, so the
    tab, header, Recent, the latest-chats list and All conversations stay in sync.
  - **Delete with the existing rule (D14):** `canDeleteChat` (the same rule as the chat header) and the existing
    `DeleteChatDialog`; Ask Luxia uses `deleteLuxiaAiConversation`. No new permission or ownership rule. Focus is
    restored after a delete (`restoreFocusAfterRemoval`).
  - **Close all tabs (D22)** at the end of the Open tabs menu ("Chats are kept"); pinned tabs stay; Undo.
  - **Tabs:** a 24 × 24 px close target (glyph unchanged); tabs no longer shrink to icon-only (minimum 96 px) and the
    Open tabs button shows the number of open tabs when some are out of view. This replaces the planned "+N ▾"
    menu, which would have duplicated the existing Open tabs menu (simplicity criterion).
  - **Wording (close ≠ delete):** "Tab closed. The chat is kept.", "N tabs closed. The chats are kept.", "Delete chat…"
    in the header and the Chats panel.
  - **Review fixes.** Row menu reduced to Rename · Delete (no sidebar Pin; Galaxy rows without a menu); menu below
    the row on touch; rename saves on blur; `OpenTabsMenu` `count` is the number of hidden tabs ("+N") with `total`
    in the accessible name; `PageHeader` `hideDelete`; `canDeleteConversation` also excludes the last usable chat.
  - Test: `validation/p2m4.mjs`.
- **P2-M5 · chat environment**
  - **Knowledge-only picker in chats (D16).** `HomeAskContextPicker` gets `knowledgeOnly` (title "Knowledge in
    <Project>" instead of "Change Project" and "Step 2 of 2"); `UnifiedContextControl` passes it in refined chat
    variants and names the trigger "Change knowledge". Home's picker keeps its Project step (no prop there). The
    search field stays for short lists too, because it carries the arrow-key navigation.
  - **Capsule (I6).** The Constellation is named as plain text (no box that looks like a menu); the Capsule's
    "Open Constellation" link is removed (`refinedCapsule`), so the header Settings is the one entry. "Read more" stays.
  - **Header (I6, I8).** `PageHeader` `settingsLabel`: "View settings" when the user can neither configure the Project
    nor edit Constellation knowledge (existing checks `canAdministerProjectConfiguration`,
    `canEditConstellationKnowledge`; no permission change). The desktop header already had the compact B layout
    (Settings and ⋯ on the title line, breadcrumbs under the title); no further change.
  - **Galaxy (I7, D17).** `GalaxyActivityPanel` `constellationCount`: the panel is titled "Galaxy" (not "Galaxy
    Intelligence") with the real number of Constellations the user can use (was a fixed 1000). A Galaxy's own
    name and its rename capability are unchanged.
  - **Create Chat (I9).** A fixed Project is shown as text (no disabled field); the description no longer asks to
    choose a Project. The dialog is already skipped when there is only one knowledge choice (`resolveNewChatKnowledge`).
  - Test: `validation/p2m5.mjs`.
- **P2-M6 · phone, zoom & responsive (refined variants on phones: `phoneInspector`)**
  - **Knowledge button.** The phone knowledge opener is labelled ("Knowledge", or "Galaxy" in a Galaxy chat) and is
    rendered through a portal into the header's action row (`data-phone-actions-slot`), so it comes right after the
    title and breadcrumbs in the focus order and no longer floats in the corner. The Phase 1 sheet is unchanged.
  - **Settings in ⋯.** `PageHeader` `settingsInMenu`: Constellation Settings (or View settings) is the first item of
    the chat's ⋯ menu instead of its own row; the Galaxy keeps its button.
  - **Breadcrumbs on one line.** CSS under `[data-refined-phone]` (root marker): the breadcrumb list does not wrap;
    earlier items truncate first; the current item keeps up to 55 %. Position and hierarchy unchanged (owner rule).
  - **Tabs.** `ChatTabBar` `compact`: only the active tab is shown; the Open tabs button shows "+N" for the others.
  - **Composer.** `ChatComposer` `inlineContext` (phones below 600 px, not Galaxy chats): the knowledge chip (without
    the Project prefix, which the breadcrumbs show) and the Assistant choice share the row with language, voice and
    send. Result at 390 × 844: three short rows instead of four.
  - Measured (LIVE, `p2m6.mjs`): 390 × 844 ≥ 330 px between tabs and composer; 320 × 640 ≥ 150 px; 640 × 450 the
    conversation area is visible (was none). Desktop unchanged.
  - Known limits: at 320 px the knowledge chip truncates strongly; real-device keyboards are not tested (NEEDS-DEVICE).
  - Test: `validation/p2m6.mjs`.
- **P2-M7 · first-time terminology (expert layout d, e; copy only, no new step or interaction)**
  - Guide, knowledge step: "Add your documents or data" · "Luxia answers your questions from what you add."
  - Form, Basics: "Each set of documents or data you add is a Constellation. Choose its type and a name your team
    will recognise." (one definition instead of four sentences).
  - Success: "Your first Constellation is ready" · "Luxia can now answer from it. Settings here are optional." The
    "Constellation created." toast is not shown while the guide announces it. Next step: "Your Constellation is ready."
  - First chat empty state: "Ask anything. Luxia answers from <Constellation name>."
  - Capsule tip: "The Capsule: what this chat answers from"; composer tip: "The label under the message box shows…".
  - Overview empty-state definition kept as the one definition before creating.
  - Files: `onboarding/journey.ts`, `onboarding/createFlowGuide.ts`, `ChatContentSection.tsx` (`EmptyState`), `App.tsx`.
  - Tests: Phase 2 checks added to `validation/m9k.mjs` (the keyboard-completed first-time journey).
- **P2-M8 · final review fixes**
  - `UnifiedSidebar`: conversation order is held while the pointer or focus is inside the sidebar (`navHold`,
    `heldOrder`); Find a Project is the first row of the Projects group; Recent filters the Project's listed chats
    before its limit; a row-menu action that opens a dialog does not return focus to the menu trigger
    (`opensDialog`, `onCloseAutoFocus`).
  - `App.tsx`: `historyNavigationRef` (Back/Forward does not change the session Project order); `document.title`
    per page in refined variants; programmatic heading focus is marked `data-focus-landing` (no ring, `globals.css`).
  - `ChatContentSection.tsx`: tab rename returns focus to the tab. `globals.css`: current row inset accent.
  - Production notes (from the final review): pin is stored on the chat record (shared, not per user); chats have
    no creator, so Delete/Rename need an ownership rule before production; Find renders all Projects (fine at 48,
    virtualise for hundreds); the sidebar-order logic lives in `App.tsx` and `UnifiedSidebar` and should move to one
    module when integrated.

## 4f. Phase 3 · Navigation redesign (Model C) — production-intended (preview variants c, e)
- **N1 `4100712` fix(interactions):** `navigation/consumeOutsidePress.ts` (new) consumes the outside press and its
  click; `LeftNav.tsx` calls it before closing a browse panel. Validation: `p3n1.mjs` (new), `p2m2.mjs` (assertion),
  `lib.mjs` (`click(sel, { scroll: false })`).
- **N2 `56864b5` feat(interactions):** `globals.css` `.luxia-sidebar-row` selected = flat `.12` tone, hover `.06`, no
  inset bar (used only by the unified sidebar). `LeftNav.tsx` `UNIFIED_SIDEBAR_SURFACE` (`#110B24`) for the unified
  sidebar; `SidebarStarDecoration` only outside it. Original mode unchanged.

- **Review fixes `83ac6a6`:** `consumeOutsidePress.ts` (block until the click arrives or the next press), `.luxia-sidebar-row` 0.16, focus restore.
- **N3 `565d005`:** `ResourceFinder.tsx` (new; Radix Popover modal + cmdk; Dialog sheet on phones). `UnifiedSidebar.tsx` `FinderTriggerRow`, `projectFinder`, `chatFinder`. `App.tsx` `SidebarWorkspace.conversations` (all saved, accessible chats plus Ask Luxia) and `projects[].role`.
- **N4 `ba4a856`:** `App.tsx` `allConversationWork`; `HomePage.tsx` `browseWorkWithPin`; `types.ts` `allConversationWork`.
- **N5 `113eea6`:** `UnifiedSidebar.tsx` `ProjectSwitcher`, the Model C render and `lastProject`; `LeftNav.tsx` `workspaceLastProject` and `onProjectSectionClick(section, projectId)`; `App.tsx` `sidebarLastProject`, A–Z projects (session order and insertion removed); `ProjectLibraries.tsx` `ChatsLibrary` bulk selection (`canDeleteChat`, `onDeleteChats` → existing `pendingBulkChatDelete`).
- **N6 `93926cb`:** `App.tsx` `projectPlaces`, `openProjectWhereLeft`; `onOpenProject` uses it.
- **N7 `bb872d4`:** `UnifiedSidebar.tsx` `RailFinderTrigger` and the Model C rail; More is remembered per user; dead list code removed. `ResourceFinder.tsx`: sheet targets, scope arrow keys, empty state. `App.tsx`: All conversations excludes archived Projects.
- **N8:** `UnifiedContextControl.tsx` (knowledge-only label and copy), `ComposerContextRow.tsx` (in-place copy, Galaxy caption in the compact list), `ChatContentSection.tsx` (active-tab ⋯, tab-menu Rename → heading editor, Galaxy tab name), `LuxiaPageHeader.tsx` (`data-page-header-rename`).
- **Final fixes `afd61be`:** `ComposerContextRow.tsx` (Original wording gated with `isCoreUxPreview()`), `ProjectLibraries.tsx` (visible-only selection), `UnifiedSidebar.tsx` (first-Project row; Recently opened fallback), `App.tsx` (Create Chat Galaxy text in the preview), `ResourceFinder.tsx` (`aria-describedby`).
- **Production notes:**
  - Find a chat and All conversations rely on the prototype's client-side accessible data; production needs a permission-filtered conversation search API (backend dependency; not simulated beyond the existing data).
  - The place memory and Recently opened live in localStorage per user; production needs per-user persistence.

## 4g. Phase 4 · v3.1 Left Sidebar — production-intended (preview variants c, e)
- **`UnifiedSidebar.tsx` (rewritten render):** three zones; `Overline`; `ProjectHeader` (quick switch trigger, ⇕);
  `RailProjectTile`; `SidebarRow` `panel` (› toggle), `meta`/`metaStrong` (Draft), `expanded`/`controls`;
  `useCompactHeight` (32 px below 800 px); `distinguishNames`; `relativeTime`; Recent chats fit (ResizeObserver,
  2–5 rows or one "Recent chats" row) with the scroll cue; `pageState` one-filled-row rule (panel or Find a chat carries
  the selection); quick switch = `ResourceFinder tone="dark" matchPhrase` with footers; keyboard model on the nav
  (↑/↓, →, Shift+F10). Props: `openPanel`, `openPanelShowsCurrent`, `panelIds`, `onTogglePanel(kind, trigger, query)`.
  `SidebarWorkspace` adds `pinnedProjectIds`, `projectPlace`, `recent[].draft`, `conversations[].at`, `projectsPageActive`,
  `onAllProjects`. `lastProject` removed.
- **`LeftNav.tsx` (all new paths gated on `workspace`):** `PanelRow`, `PanelGroup`; `SidebarSecondaryRail` optional
  `count`, `subtitle`, `listFooter`, `surface` (unused by default); flyout kind `findchat` (Find a chat panel, scope
  radiogroup, ranking, "See all in All conversations"); ⌘K/Ctrl+K; Find a chat restores the panel it replaced
  (`prevFlyoutRef`, `prevAutoOpenedRef`, `restoringPanelRef`); Projects panel rows (Pinned / Recently opened / All A–Z,
  resume via `onOpenProject`); Chats panel groups (Galaxy, Pinned, Today / Previous 7 days / Older); inline panels from
  1200 px, overlay below (`panelOverlay`), outside press consumed for Find a chat and overlays; skip link first in
  `<aside>`; `previewPanelProps`.
- **`ResourceFinder.tsx`:** `tone` (light/dark), `compactHeader`, `width`, `resultLimit` ("Top matches · N"), `footers`
  (`FinderFooter`), `matchPhrase`; scope focus fix. Light behaviour unchanged.
- **`App.tsx`:** workspace default layout (Chats auto-open) enabled for the preview; `leftNavWidth` adds the panel from
  1200 px; first-time users keep the expanded sidebar at 1024–1279 (decided once per user); preview routes `/projects` and
  `/conversations` in `applyPath` and `navigateHomeView` (`homeBrowseUrl`); sidebar data (`draft`, `at`,
  `pinnedProjectIds`, `projectPlace` via `SECTION_PLACE_LABEL`, `projectsPageActive`, `onAllProjects`).
- **Styles:** `globals.css` `.luxia-sidebar-row[data-selected]` 0.12 (preview-only class); `theme.css`
  `.luxia-type-nav-item` (14/20/500; Nunito 500 not loaded, so Original is unchanged).
- **Preview-only infrastructure:** `CoreUxPreviewBanner.tsx` `contentLeft` (the tab starts after the sidebar and an open panel).
- **Production notes:** Find a chat and the Projects panel use client-side accessible data (production: permission-filtered
  search APIs, server paging at scale, a virtualised Projects list); place memory, Recently opened and pins live in
  localStorage per user (production: per-user persistence).

## 4h. Phase 5 · Review refinements M1–M6 — production-intended (M1–M5); preview/demo-only (M6)
- **M1 `9d6d89e`:** `App.tsx` `onOpenProject` → `handleOpenProjectOverview(projectId, "overview")`; place memory,
  `openProjectWhereLeft`, `projectPlace` removed; `LeftNav.tsx` / `UnifiedSidebar.tsx` captions show the role only.
- **M2 `ea83e5f`:** `LeftNav.tsx` `unifiedProjectRows` (Recently opened excludes Pinned; one ✓).
- **M3 `c2d7d57`:** `UnifiedSidebar.tsx` `useScopedChoice(key, "session")` for Organization.
- **M4 `db2f5b2`:** `LeftNav.tsx` Find a chat rows sorted by last activity before grouping.
- **M5 `297e5b9`:** `UnifiedSidebar.tsx` `FIND_SHORTCUT`, `aria-keyshortcuts`, rail collection names and descriptions.
- **M6 (preview/demo only, never ships):** `src/app/features/demo/presentationDataset.ts` (selector, storage namespace,
  names, `presentSeed`, `presentText`, `presentationAnswer`); `main.tsx` first import; seeds wrapped in
  `permissions/data.ts`, `constellation/catalog.ts`, `project/data.ts`, `project-overview/data.ts`,
  `projectDashboardStore.ts`, `vidgets/data.ts`, `pipelines/mockData.ts`, `admin-pipelines/mockData.ts`,
  `home/data.ts`, `App.tsx` (`INITIAL_CHATS`), `chatDemoFixture.ts`. Production: replace with real data; remove the module.

## 4i. Phase 6 · Contextual Sidebar Architecture — production-intended (preview variants c, e)
- **Primary Sidebar:** `UnifiedSidebar.tsx` rewritten. Global context: Home, New chat, Search; Projects ›, Chats ›;
  Recent Activity (`RECENT_MAX = 3`, held order, `SidebarActivity` keyed `project:<id>` / `chat:<id>`); resources;
  Account. Project context: `ProjectIdentity` (role, ⇅ → Projects panel) and the Project pages. New exported types
  `SidebarConversation`, `SidebarActivity`, `SidebarWorkspace`; `chatsPanelOpenedBy` and `onSearch` props.
- **Panels:** `LeftNav.tsx` `PanelRow` gains `metaTrail` and a ⋯ `actions` menu (items that open a dialog keep focus
  in it); Projects panel (Pinned, Recently opened, A–Z, footer); one Search/Chats panel (`findOpenedBy`), pinned group,
  time groups, Pin/Unpin and Delete; Project Chats footer with "Search all chats". ⌘K handled on the Search trigger.
- **State sources:** `App.tsx` `chatPinOrder` (Ask Luxia and chat pin order), `project-visit-times`,
  `chat-open-times`, `recentActivity`; rename/move sidebar handlers removed (rename stays in the chat header).
- **Copy (D2):** "All chats" in `ContinueWorkingBrowser.tsx`, `LuxiaAiWorkspacePage.tsx`, `luxiaAssistant.ts`.
- **Retired (D1):** the dark Project quick switch. Production: keep; activity and pin storage move server-side.
- **Tests:** new `p5c1`; 22 scripts rewritten (listed in HANDOFF, Phase 6).
- **Recent Activity (production-intended):** `App.tsx` `recentActivity` orders by access only (`projectVisitTimes`,
  `chatOpenTimes`, Ask Luxia opens keyed `ask:<id>`); `UnifiedSidebar.tsx` `SectionTitle` `info` tooltip. Production:
  record access server-side per user; keep the inclusion, ordering, removal and navigation rules (HANDOFF, Phase 6).
- **Constellation selector (production-intended):** `UnifiedContextControl.tsx` visible `Constellation:` / `Galaxy:`
  label, `contextGuidance()`, `hasDraft`; `HomeAskContextPicker.tsx` title "Change Constellation" + Project line.
- **Resource management (production-intended):** `navigation/RowActionsMenu.tsx` (one ⋯ menu + action rules),
  `navigation/BulkSelection.tsx` (selection pattern extracted from the Project Chats bulk delete), `LeftNav.tsx`
  (Projects / Chats / Project Chats panels), `UnifiedSidebar.tsx` (Recent Activity ⋯; `SidebarWorkspace` adds
  `onDeleteConversations`, `onSetChatsPinned`, `onSetProjectsPinned`, `canRenameConversation`,
  `onRenameConversation`, `projectPermissions`, `onRenameProject`, `onArchiveProject`, `onDeleteProject`,
  `onDeleteProjects`), `App.tsx` (handlers on the existing guards and stores; bulk confirmations reuse
  `DeleteChatDialog`; rename reuses `LuxiaAiRenameDialog`, which gains `title` and `error`),
  `luxia-ai/index.ts` exports `deleteLuxiaAiConversations`. Production: same rules server-side.
- **Open tabs menu (preview only):** `ChatContentSection.tsx` `OPEN_TABS_MENU_ON` (Original keeps the menu); Close all
  tabs in the tab ⋯ menu.
- **Presentation dataset (preview/demo only, never ships):** `presentationDataset.ts` generic `<Type> Name NN` names,
  Lorem ipsum descriptions, sample messages, 4-Project catalog (`presentSeed` filter), `luxia-pres:v2:` namespace with
  validated migration. Production: remove the module.
- **Unified Search (production-intended):** new `search/workspaceSearch.ts` (engine, `OPEN_WORKSPACE_SEARCH_EVENT`);
  `LeftNav.tsx` Search mode renders grouped results and listens for the event; `UnifiedSidebar.tsx`
  `SidebarWorkspace` adds `constellations`, `onOpenConstellation`; `home/GlobalSearch.tsx` optional `unified`
  source (+ "See all results"); `home/types.ts` / `HomePage.tsx` pass `unifiedSearch`; `App.tsx` supplies both.
  Production: the same lists come from the server already filtered by membership and Data Source access.
- **Organization inline group (14 Dec 2026, replaces the Organization Secondary Sidebar):** `UnifiedSidebar.tsx`
  (`GroupToggle` with Users, Access Levels and Pipeline Admin by `canAdministerPipelines`; rail `RailMenu`; open state
  per session); `LeftNav.tsx` passes `canAdministerPipelines`, `onUsers`, `onAccessLevels`, `onAdminPipelines`;
  `settings/LuxiaSettingsDialog.tsx` identical to main (Personal and Organization sections). Touch: 44 px `PanelRow`.
- **N-10 (both modes):** `App.tsx` `answerSourceLabel()`; production: same rule in the answer service.
- **Audit fixes (14 Dec 2026, both modes):**
  - `App.tsx` `handleDeleteChat` / `handleDeleteChats`: hand over to another chat only when `appView === "chat"`.
  - `App.tsx` chat route (`applyPath`, kind `chat`): Project existence plus membership (`canAccessProject`), then
    `chatAccessRef` (Constellation use access). Otherwise `goHome(true)` or `fallbackFromUnavailableChat`, with
    "This chat isn't available.". The access-loss effect calls `leaveUnavailableChatRef` instead of focusing another
    chat. Production: the chat endpoint returns not-found for non-members and deleted Projects.
  - `core-ux/onboarding/GuidedSetup.tsx`: a review position at or after the live tip is not "reading" and is cleared.
- **Galaxy settings label (14 Dec 2026, owner):** `app-sections/ChatHeaderSection.tsx`. The Galaxy button always reads
  "Galaxy settings"; `settingsLabel` now applies to the Constellation button only.

## 7. Prototype tooling — never part of a customer build
- **Account menu › Prototype tools:** Switch demo identity (existing), Restart first-time demo (a fresh, isolated
  first-time user, `core-ux-demo-user-*`) and Return to the previous user. `AccountMenu.tsx`, `LeftNav.tsx`,
  `App.tsx` (`restartFirstTimeDemo`, `returnFromFirstTimeDemo`).
- **Presentation dataset:** `demo/presentationDataset.ts`, its own storage namespace; development builds only
  unless `VITE_DEMO_DATASET=presentation`.
- **Production:** replace demo identities with real sign-in; drop these entries.

## 8. Validation
- `docs/simplified-core-ux/validation/`: browser checks over the Chrome DevTools Protocol (`lib.mjs`; Node and
  Chrome, no extra dependencies). Run all with `validation/run-all.sh <outDir>` against `npm run dev` on port 5300
  (`BASE_URL` to change). Screenshots go to the output folder and are never committed.
