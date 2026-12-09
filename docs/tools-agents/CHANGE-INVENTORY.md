# Tools & Agents — Change inventory

Branch `feature/tools-agentic-workspace` compared with baseline `f1ce174`.
Status: checkpoint 3 (work in progress). Updated at every checkpoint.

Legend — **Concept-only:** Yes = renders/acts only with the double-locked demo; **No (leak)** = currently
visible in normal mode, scheduled to be gated; Shared = shared component extended with an optional
prop that changes nothing when unused.

Not part of the branch: the local `package-lock.json` change (npm removed `"peer": true` flags; unrelated,
left uncommitted), `.env.development.local` (ignored), local agent folders.

## 1. Concept Demo infrastructure

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `src/vite-env.d.ts` (M) | Typed `VITE_TOOLS_CONCEPT_DEMO` | Build-flag half of the gate | — | Yes | Done |
| `.env.example` (M) | Documents `VITE_TOOLS_CONCEPT_DEMO=false` | Customer builds keep it off | — | Yes | Done |
| `tools-concept/demoMode.ts` (A) | Double-lock gate, lazy fixture import, Exit | Isolation | All concept UI | Yes | Done |
| `tools-concept/conceptStore.ts` (A) | v2 state, localStorage namespace, `conceptUserKey`, Reset | Persistence without touching real storage | All concept UI | Yes | Done |
| `tools-concept/ui/ConceptBanner.tsx` (A) | Demo bar: saved in this browser only, Reset, Exit | Make the demo state obvious | App shell | Yes | Done (copy refresh pending) |

## 2. Tool scope architecture and model

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `tools/scope.ts` (A) | Four scopes, effective/Galaxy resolution, permissions, facets (kind, origin, operations, connection, scope status, catalog, evidence, limitations, glyph) | Single model for all Tool surfaces | Catalog, settings, chats | Shared model (no UI by itself) | Done |
| `tools-concept/behaviour.ts` (A) | Types for operations, recipes, agents, templates, seeds | Demo behaviour contract | — | Yes | Done |
| `tools-concept/fixtures.concept.ts` (A) | Realistic library (7 observed Tools + Booking + Lead Sync), operations, recipes, agents, templates, demo Home seed, prompts | Replace generic Tool A–D | All concept UI | Yes (lazy chunk) | Done |
| `tools-concept/conceptActions.ts` (A) | Scope guard `canActivateAt` in every activation action; catalog, availability, acquisition/request, setup request/simulate, removal impact, activation per scope, agents + `resolveAgent`, outputs | Business rules of the demo | Settings, chats, Home | Yes | Done (UI wiring partial) |

## 3. Simulation engine and chat integration

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `tools-concept/conceptEngine.ts` (A) | Run state machine: missing-input prompts, confirm, retry/continue without, outcome unknown + Check status, composition, bounded loop, parallel/sequential lanes | Dynamic Tool interactions | Chats, Galaxy | Yes | Done |
| `tools-concept/conceptChat.ts` (A) | Concept answers (`@tool`, recipes, operations, Galaxy), `toolCommand`, chat keys | Chat integration | Chats | Yes | Done |
| `tools-concept/useChatToolOptions.ts` (A) | One source for Tools control / "+" / "@" | Consistent entry points | Composer | Yes | Done |
| `tools-concept/ui/ToolRunCard.tsx` (A) | Run card: action → status → result (chart/table/output) → steps | Execution UI | Chats | Yes | Done |
| `tools-concept/ui/ChatToolsControl.tsx` (A) | "Tools · N" popover (this chat / inherited / add / not available) | Replaces chips bar | Project, Constellation, Galaxy chat composer | Yes | Done |
| `tools-concept/ui/ConceptThread.tsx` (A) | Concept turns with real `UserBubble`/`AICard` + run card | No second chat environment | Chats | Yes | Done |
| `tools-concept/ui/SaveOutputDialog.tsx` (A) | Save output preview (chart or table), concept state only | Limited artifacts | Run card | Yes | Done |
| `tools-concept/ui/ConceptToolStatus.tsx` (A) | Availability label | Status display | Catalog/settings | Yes | Done |
| `app-sections/ChatComposerSection.tsx` (M) | Optional `toolsControl` slot, right-aligned in the context row under the typing bar | Host the Tools control without crowding the typing bar | Composer | Shared (no change when unused) | Done |
| `App.tsx` (M) | Concept send path, Tools control in composer, "@" concept entries, concept thread, Galaxy concept steps, Chat options items (Chat instructions…, Save as agent…) appended to `leadingMenuItems` in the demo only, banner, Tools page props | Wire concept into real chats | Chats, Galaxy, Tools page | Yes for chat/banner; Tools page props see §6 | Done for chats (checkpoint 4) |
| `galaxy/GalaxyActivityPanel.tsx` (M) | Optional `conceptSteps` prop: the simulated Helios task listed inside the existing Activity card, same row style; "Ready to search" hidden while a task is shown | Galaxy orchestration display without a second card | Galaxy | Shared (no change when unused) | Done (checkpoint 4) |
| `app-sections/ChatHeaderSection.tsx` (M) | Galaxy shows a ⋯ only when items are passed (demo only); Project/Constellation menu unchanged | Chat options in Galaxy | Chat header | Shared (no Galaxy menu when no items, as baseline) | Done (checkpoint 4) |
| `tools-concept/ui/ChatInstructionsDialog.tsx` (A) | Chat-only instructions dialog | Chat options | Chat header ⋯ | Yes | Done (checkpoint 4) |
| `home/HomeStartPanel.tsx` (M) | "+" Tools group inserts `@tool` into the message; Tools control right-aligned in the context row | Consistent entry points on Home | Home Ask Luxia | Yes | Done (answers: see §4) |

### Checkpoint 5 additions (universal composer, V3 Phase 1)

| File | Change | Concept-only |
|---|---|---|
| `app-sections/ChatComposerSection.tsx` (M) | Optional `conceptLayout` (+ inside the bar, state chips beside Tools; Assistant group hidden when given); `ASSISTANT_MODES` exported | Shared; unchanged when omitted |
| `tools-concept/ui/ConceptComposerPlus.tsx`, `conceptComposer.css` (A) | Universal "+" and active-state chips | Yes |
| `tools-concept/ui/UpdateSharedConstellationDialog.tsx` (A) | Apply chat Tools + guidance to the shared Constellation (manager, preview, confirm) | Yes |
| `tools-concept/ui/useConceptAskComposer.tsx` (A) | Composer parts for the Luxia AI workspace | Yes |
| `tools-concept/copy.ts` (A) | Customer-facing wording constants | Yes |
| `tools-concept/ui/ChatToolsControl.tsx` (M) | Per-Tool guidance, controlled open | Yes |
| `tools-concept/ui/ConceptBanner.tsx` (M) | Top centre, compact; Exit reloads | Yes |
| `tools-concept/conceptStore.ts`, `conceptActions.ts`, `conceptChat.ts` (M) | `chatToolGuidance`; execution per Galaxy chat; `chatAddableTools`, `applyAgentToChat`, `linkChatToAgent`, `moveChatConfig`, `setChatToolGuidance`; `withExplicitInvocation`, `answerAskWithTools` | Yes |
| `App.tsx` (M) | Composer `conceptLayout`, dialogs, Tools control open state; header ⋯ demo items removed; "@" one-time; workspace namespaced user (demo) | Yes (gated) |
| `home/HomeStartPanel.tsx`, `home/HomePage.tsx` (M) | Universal "+" and state row on Home Ask Luxia; `conceptUserId` | Yes (gated) |
| `luxia-ai/LuxiaAiWorkspacePage.tsx` (M) | Optional `concept` prop: composer parts and Tool answers (page inactive in baseline) | Yes (prop omitted in normal mode) |
| `docs/tools-agents/validation/scripts/*` (A) | Portable validation scripts + README | — |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint5.json` (A) | Parity evidence | — |

### Checkpoint 6 additions (saved configurations, Home shortcuts, engineering boundaries)

| File | Change | Concept-only |
|---|---|---|
| `tools-concept/conceptChat.ts`, `App.tsx` (M) | "@" limited to Tools already in effect; never adds Tools | Yes (gated) |
| `tools-concept/ui/UpdateSharedConstellationDialog.tsx` (M) | Labelled as a proposal; propagation stated as an open question | Yes |
| `tools-concept/ui/AgentDialog.tsx` (M) | Configuration wording; illustration / accent pickers and preview art removed | Yes |
| `tools-concept/ui/AgentHomeTiles.tsx` (M) | Shortcut tiles: identity, name, purpose, source, Start chat; no Tool chips | Yes |
| `tools-concept/ui/AgentsManagerDialog.tsx` (M) | "Chat shortcuts" manager wording | Yes |
| `tools-concept/ui/AgentArt.tsx` (M), `agentArt.css` (A) | Face-free family, studies A/B/C, C provisional default (`DEFAULT_ART_STUDY`) | Yes |
| `tools-concept/conceptHome.ts` (M) | `isShortcutOnConceptHome`, `addShortcutToConceptHome` (namespaced layout only) | Yes |
| `tools-concept/ui/ConstellationAddToHome.tsx` (A) | Add to Home button / hook | Yes |
| `constellation-settings/ConstellationSettingsPage.tsx` (M) | Add to Home in the header actions | Gated by `toolsConceptOn` |
| `App.tsx` (M) | Constellation chat ⋯ › Add to Home; prefill name without "agent" | Gated (empty item list in normal mode) |
| `home/homeBuilder/registry.ts`, `homeTileSections.tsx`, `home/HomePage.tsx` (M) | Labels "Chat shortcut(s)"; neutral icon instead of a robot | Demo-only tile types |
| `tools-concept/fixtures.concept.ts`, `conceptActions.ts` (M) | Names / reasons without "Agent" | Yes |
| `tools-concept/ui/ConceptBanner.tsx` (M) | Slim tab on the top edge | Yes |
| `docs/tools-agents/ENGINEERING-QUESTIONS.md` (A) | Separate open engineering questions | — |
| `docs/tools-agents/validation/scripts/demo-reuse.mjs` (A); `demo-home-agents.mjs`, `demo-galaxy-activity.mjs` (M) | New reuse journey; two scripts ported to `lib.mjs` | — |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint6.json` (A) | Parity evidence | — |

### Checkpoint 7 additions (Tool management surfaces and Catalog)

| File | Change | Concept-only |
|---|---|---|
| `tools/ToolDetailDrawer.tsx` (M) | The one details view: facets, operations with effects, connection, proposed scope, limitations | Only rendered in the demo |
| `tools-concept/ui/ToolManagement.tsx` (A) | Availability badge, row, group, guidance field, activation places | Yes |
| `tools-concept/ui/ConceptOrganizationTools.tsx` (A) | Organization management list + removal impact dialog | Yes |
| `settings/OrganizationToolsSection.tsx` (M) | Demo branch renders the management list; published list unchanged | Gated by concept state |
| `tools/ProjectToolsPanel.tsx` (M), `galaxy-settings/GalaxySettingsPage.tsx` (M) | "Tools Helios can use" hierarchy, placed under Helios capabilities | Gated by `toolsConceptOn` |
| `galaxy/GalaxyActivityPanel.tsx` (M), `App.tsx` (M) | Optional `conceptExecution` (Parallel / Sequential under Routing) | Prop omitted in normal mode |
| `tools/ConstellationToolsTab.tsx` (M) | Groups + per-Tool guidance | Demo only |
| `tools/InspectorToolsSection.tsx` (M) | Details via the shared drawer | Demo only |
| `tools-concept/ui/ConceptToolsCatalog.tsx` (M), `tools/ToolsPage.tsx` (M) | Unified Catalog with filters replaces the grid + concept section in the demo | Normal grid unchanged |
| `tools/ToolCard.tsx` | Restored to the baseline (details now come from the Catalog) | — |
| `tools-concept/ui/ConceptToolStatus.tsx` (D) | Replaced by `AvailabilityBadge` | — |
| `docs/tools-agents/validation/scripts/demo-settings.mjs` (A), `normal-vs-baseline.mjs` (M, `ROUTES` / `WIDTHS`), `README.md` (M) | Management journeys; subset parity | — |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint7.json` (A) | Parity evidence | — |

### Checkpoint 8 additions (visual refinement)

| File | Change | Concept-only |
|---|---|---|
| `tools-concept/ui/IllustrationStudies.tsx` (A) | Review screen: studies A/B/C × Default/Soft/Featured with real tiles at Home sizes | Yes (lazy, opened from the banner) |
| `tools-concept/ui/ConceptBanner.tsx` (M) | "Studies" button | Yes |
| `tools-concept/ui/AgentHomeTiles.tsx` (M) | Optional `study` prop for the review screen; singular/plural copy | Yes |
| `home/GlobalSearch.tsx` (M) | Optional `variant="header"` and `autoFocus` | Props omitted in normal mode |
| `home/HomeHeader.tsx` (M) | Optional `search` slot: inline at ≥768 px, icon + full-width field below | Prop omitted in normal mode |
| `home/HomePage.tsx` (M) | Passes `search` only in the demo; standalone Search unchanged otherwise | Gated by `toolsConceptOn` |
| `docs/tools-agents/validation/scripts/demo-visuals.mjs` (A), `README.md` (M) | Overlap, studies and Search checks | — |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint8.json` (A) | Parity evidence | — |

### Checkpoint 9 additions (outputs)

| File | Change | Concept-only |
|---|---|---|
| `tools-concept/ui/OutputBlock.tsx` (A) | Output block: type icon, progressive preview, Save output / Not now / View, Copy, simulated Download, Ask Luxia variant | Yes |
| `tools-concept/ui/SaveOutputDialog.tsx` (M) | Now "Add to a Dashboard" (optional step; reads Dashboard names, writes concept state) | Yes |
| `tools-concept/ui/ConceptProjectOutputs.tsx` (A) | "Saved in this demo" group for the Project Dashboards page | Yes |
| `tools-concept/ui/ToolRunCard.tsx` (M), `ConceptThread.tsx` (M), `ConceptRunById.tsx` (M) | Output context prop (Project chat vs Ask Luxia) replaces the old save callback | Yes |
| `tools-concept/behaviour.ts` (M), `conceptStore.ts` (M), `conceptActions.ts` (M) | Output types and preview content; saved-output record; Not now; Add to a Dashboard | Yes |
| `tools-concept/fixtures.concept.ts` (M) | Examples per type; illustrative "Chart code" operation | Yes (lazy) |
| `project-overview/ProjectDashboardsPage.tsx` (M) | Optional `conceptOutputs` slot | Prop omitted in normal mode |
| `App.tsx` (M) | Passes the chat's Project and the existing save rule to the thread; demo outputs group | Gated by `toolsConceptOn` |
| `docs/tools-agents/ENGINEERING-QUESTIONS.md` (M) | §7 output questions | — |
| `validation/scripts/demo-outputs.mjs` (A), `normal-vs-baseline.mjs` (M, Dashboards route), `README.md` (M) | Output journeys; parity on the Dashboards page | — |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint9.json` (A) | Parity evidence | — |

## 4. Agents and Home

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `tools-concept/ui/AgentArt.tsx` (A) | Agent illustration family (6 characters × 6 accents), avatar, cluster | Agent visuals | Home tiles, editor | Yes | Done (not yet mounted) |
| `tools-concept/ui/ToolGlyph.tsx` (A) | Origin-tinted Tool mark | Catalog/standard cards | Catalog, controls | Yes | Done |
| `home/HomePage.tsx` | Phase 1 "My specialists" mount removed — identical to baseline | Avoid a second Home system | Home | — | Done (agent tiles pending) |
| `home/homeBuilder/types.ts` (M) | `HomeConceptTileType` (`agent`, `agents-collection`) added to `HomeTileType`; target scope `agent` | Agent tiles in the real Home Builder | Home | Shared types; never offered outside the demo | Done |
| `home/homeBuilder/registry.ts` (M) | Definitions for `agent` / `agents-collection`, category `agents` | Same | Home, Customize Home | Shared registry; Library lists them only via `extraCategories` | Done |
| `home/homeBuilder/homeTileSections.tsx` (M) | Section headings for the two Agent types | Same | Home | Only rendered when such tiles exist (demo) | Done |
| `home/homeBuilder/HomeTileLibrary.tsx` (M) | Optional `extraCategories` prop; exported `LibraryCategory` | Agents category in Add tile | Customize Home | Shared; unchanged when omitted | Done |
| `home/HomePage.tsx` (M) | Demo: namespaced layout + seed, Agent tile rendering, Agents category / targets / collection availability, Agents manager, Start new chat, namespaced Ask Luxia key | Agents on Home | Home | Yes (all branches gated) | Done |
| `home/types.ts` (M) | Optional `onStartAgentChat`, `onConfigureAgentConstellation` props | Agent actions | Home | Yes | Done |
| `home/luxiaAssistant.ts` (M), `luxia-ai/conversationStore.ts` (M) | Optional `toolRunId` on messages; optional `answer` hook in `askLuxiaAi`; `startLuxiaAiConversation` | Tool answers inside Ask Luxia | Ask Luxia | Shared; unchanged when unused | Done |
| `home/HomeStartPanel.tsx` (M) | Demo: concept answer hook, run card under the answer | Same | Home Ask Luxia | Yes | Done |
| `tools-concept/conceptHome.ts` (A) | Seed and target helpers for the demo Home | Same | Home | Yes | Done |
| `tools-concept/ui/AgentHomeTiles.tsx`, `AgentDialog.tsx` (with `prefill` for Save as agent, checkpoint 4), `AgentsManagerDialog.tsx`, `ConceptRunById.tsx` (A) | Agent tiles, editor, manager, run under an answer | Agents | Home, Ask Luxia | Yes | Done |
| `App.tsx` (M) | `handleStartConceptAgentChat` (draft Constellation chat / Galaxy), props to HomePage | Start new chat | Chats | Yes | Done |

## 5. Settings (Organization, Project/Galaxy, Constellation)

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `settings/ia.ts`, `settings/AccountSettingsContent.tsx`, `settings/LuxiaSettingsDialog.tsx` (M), `settings/OrganizationToolsSection.tsx` (A) | Organization → Tools section; nav entry added only via `getAccountSettingsNavGroups({ toolsConcept })`; `?tab=tools` accepted only in the demo | Org Tools management | Settings dialog | Yes (checkpoint 2) | Phase 1 layout; rebuild pending |
| `constellation-settings/ia.ts`, `ConstellationSettingsPage.tsx`, `project/projectPaths.ts` (M), `tools/ConstellationToolsTab.tsx` (A) | Constellation → Tools tab, inserted after Configuration only in the demo; `?tab=tools` falls back to General otherwise | Constellation Tools | Constellation Settings | Yes (checkpoint 2) | Phase 1 layout; rebuild pending |
| `galaxy-settings/GalaxySettingsPage.tsx` (M), `tools/ProjectToolsPanel.tsx` (A) | Project Tools in Helios tab, demo only | Project Tools | Galaxy Settings | Yes (checkpoint 2) | Phase 1 layout; integration pending |
| `app-sections/ConstellationSidebarSection.tsx` (M), `tools/InspectorToolsSection.tsx` (A) | Capsule → Tools native accordion (count, own / eligible / inherited / needs setup, switches for authorised users, Tool details, Manage Tools); new optional `onOpenConstellationToolsSettings` prop | Constellation Tools in context | Constellation chat Capsule | Yes (returns null outside demo) | Done (checkpoint 2) |

## 6. Tools Catalog

| File | Change | Why | Surfaces | Concept-only | Status |
|---|---|---|---|---|---|
| `tools/ToolCard.tsx` (M) | Optional "Details" button | Tool details | Catalog | Yes (only passed in the demo) | Done |
| `tools/ToolsPage.tsx` (M) | Details drawer and concept catalog section, both demo only | Tool details + concept library | Catalog | Yes (checkpoint 2) | Catalog rebuild pending |
| `tools/ToolDetailDrawer.tsx` (A) | Details drawer | Tool details | Catalog | See above | Phase 1 layout |
| `tools-concept/ui/ConceptToolsCatalog.tsx` (A) | Concept library section | Demo catalog | Catalog | Yes | Phase 1 layout; to merge |

## 7. Documentation

| File | Change | Status |
|---|---|---|
| `docs/tools-agents/HANDOFF.md` (A) | Continuation document | Maintained per checkpoint |
| `docs/tools-agents/CHANGE-INVENTORY.md` (A) | This file | Maintained per checkpoint |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint2.json` (A) | Normal mode vs `f1ce174` evidence | Checkpoint 2 |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint3.json` (A) | Same, after the Home Builder work | Checkpoint 3 |
| `docs/tools-agents/validation/normal-vs-baseline-checkpoint4.json` (A) | Same, 12 screens incl. chats; the runner now waits for each page to render (`rendered` column) | Checkpoint 4 |

## 8. Deleted during Phase 2 (never committed)

`tools-concept/ui/ChatToolsBar.tsx`, `ConceptAskPanel.tsx`, `SpecialistDialog.tsx`, `SpecialistHomeTiles.tsx` — superseded by the Tools control, real Ask Luxia integration, Agent editor and Home Builder agent tiles.

`tools-concept/ui/GalaxyConceptActivity.tsx` — deleted in checkpoint 4 (committed earlier); replaced by `conceptSteps` in the existing Galaxy Activity card.

## Git commands for later inspection

```bash
git log --oneline f1ce174..feature/tools-agentic-workspace     # commits on the branch
git diff --stat f1ce174 feature/tools-agentic-workspace        # changed files with line counts
git diff --name-status f1ce174 feature/tools-agentic-workspace # A/M/D/R per file
git diff f1ce174 feature/tools-agentic-workspace -- <path>     # one file in detail
git log --follow -p -- <path>                                  # history of one file
git show <commit> --stat                                       # one checkpoint
```
