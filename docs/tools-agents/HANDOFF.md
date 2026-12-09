# Tools & Agents — Handoff

> Work in progress. This branch is a design prototype checkpoint, **not** an approved design and
> **not** ready to merge. Never merge into `main` without explicit approval from the project owner.

## Status at a glance

| Item | Value |
|---|---|
| Repository | GitHub remote `origin` (`git remote get-url origin`) |
| Branch | `feature/tools-agentic-workspace` (all Tools & Agents work; never `main`) |
| Approved baseline | `f1ce174` "Improve Home layouts, resource collections, and navigation" |
| Latest checkpoint | See `git log -1 feature/tools-agentic-workspace` (this file is updated with every checkpoint) |
| Build | TypeScript check passes (checkpoint 9); production build verified at checkpoint 5 |
| Demo isolation | Gated and verified on 12 screens × 2 widths, including Galaxy chat, Constellation chat (Capsule), Project, Project chats and Luxia AI (checkpoint 4) |
| Review package | V1 delivered earlier (`Luxia-Tools-Agents-UX-Review.zip`); V2 not produced yet |

## Product vision

Luxia lets an Organization use **Tools** (things Luxia can do: read a CRM, check a VAT number,
create a chart, place an order) inside the places people already work — Ask Luxia, Project
Chats, Constellation Chats and Galaxy (Helios) — and lets people turn a useful setup into an
**Agent** they can start again from Home. Everything is shown as a *concept demo* inside the
existing prototype, using the real surfaces (Home Builder, Ask Luxia, chats, settings) rather
than parallel copies.

## Strict demo-only requirement (non-negotiable)

- Every Tools & Agents change must appear **only** when BOTH are true:
  1. build flag `VITE_TOOLS_CONCEPT_DEMO=true` (set in `.env.development.local`, never in customer builds), and
  2. URL parameter `?tools-demo=concept` (remembered for the tab in sessionStorage `luxia-tools-concept-demo`).
- Normal customer mode must be visually and functionally identical to `f1ce174`.
- Concept data lives only in this browser's localStorage under `luxia-tools-concept:` or keys
  containing `:tools-concept:`. Real Home layouts, conversations, permissions and Dashboard outputs
  are never written. No real API calls, no backend changes.
- Gate implementation: `src/app/features/tools-concept/demoMode.ts`
  (`isToolsConceptDemo`, `useToolsConceptDemo`, `exitToolsConceptDemo`). Demo fixtures are
  lazy-loaded from `fixtures.concept.ts`, so their text does not ship in normal bundles.

**Isolation status (checkpoint 2): gated.** The Phase 1 surfaces that leaked at checkpoint 1 are now
behind the gate. They are shown below for reference:

| Surface | File(s) | Normal mode since checkpoint 2 |
|---|---|---|
| Organization Settings → "Tools" section | `settings/ia.ts`, `settings/AccountSettingsContent.tsx`, `settings/LuxiaSettingsDialog.tsx`, `settings/OrganizationToolsSection.tsx` | Hidden; `?tab=tools` falls back to General |
| Constellation Settings → "Tools" tab | `constellation-settings/ia.ts`, `ConstellationSettingsPage.tsx`, `project/projectPaths.ts`, `tools/ConstellationToolsTab.tsx` | Hidden; `?tab=tools` falls back to General |
| Galaxy Settings → Helios & Tools | `galaxy-settings/GalaxySettingsPage.tsx`, `tools/ProjectToolsPanel.tsx` | Hidden |
| Tools Catalog | `tools/ToolCard.tsx`, `tools/ToolsPage.tsx`, `tools/ToolDetailDrawer.tsx` | Hidden (concept section also gated) |

Evidence: `docs/tools-agents/validation/normal-vs-baseline-checkpoint2.json` — normal mode on the
branch vs a `f1ce174` worktree (fresh profiles, user-05): Home, Tools, Organization Settings (also
with `?tab=tools`), Galaxy Settings Helios & Tools, Constellation Settings (also with `?tab=tools`)
at 1440 and 390 px → identical text, identical navigation, 0 differing pixels, no concept keys,
no runtime errors. Script: `normal-vs-baseline.mjs` (kept in the local test tools folder, outside
the repo). Still to add: Project / Constellation / Galaxy chat screens and the Capsule.

Already concept-only: chat Tools control, "@" Tool entries, concept chat turns and run cards,
Galaxy concept activity, Inspector Tools section, concept banner, Home "+" Tools group,
concept catalog section.

## Confirmed product requirements (summary)

- **Four Tool scopes:** Organization, Project (used directly by Helios), Constellation, Chat (this chat only).
  Effective Tools = union of the scopes that apply; inherited Tools are read-only where inherited.
- **Tool facets are independent** (never derived from each other, never from HTTP methods):
  origin (Luxia / Integration / Custom API / Customer-specific), kind (Workspace / In chat /
  Automatic / Background), operations with effect (Reads / Creates / Changes / Deletes / Sends,
  consequential ones ask first), connection (none / Luxia-managed / needs connection), readiness,
  scope status (verified vs proposed).
- **Agents:** personal Agents are private saved configurations (name, description, illustration
  variant, accent, instructions, Tools + per-Tool guidance, authorised context). They never store
  conversations, results, files or credentials. Constellation Agents are a *reference* to a shared
  Constellation, resolved live; personal tile appearance never changes the Constellation.
  Three distinct actions: Edit personal Agent / Configure shared Constellation / Customize Home tile.
- **Home:** Agent tiles (individual + collection) live in the real Home Builder and are customised
  only through the existing Customize Home (size, appearance, position, remove). The demo Home is
  populated on first visit, persisted per Organization + user, never overwriting the real Home.
- **Search:** in the demo, global Search moves to a compact position near the top, independent of
  the grid; Search and Ask Luxia stay distinct.
- **Entry points:** the Tools control, "+" and "@" share one data source
  (`useChatToolOptions`) and are not three management interfaces. "Use in chat" from the Catalog
  never bypasses scope, access, activation or readiness.
- **Execution concepts:** progressive input, confirmation for consequential actions, retry /
  continue without a failed step, outcome unknown (Check status, no Retry), Tool composition,
  bounded agent loop (max 3 passes, future concept), Galaxy parallel vs sequential
  **Constellation** execution (distinct from parallel Tool execution; no real engine claimed).
- **Out of scope:** Onboarding, Get started, Discover, API self-service, Admin Panel, Access
  Levels, sharing, payments, full Artifacts.

## Internal Admin Panel findings and actual Tool examples

Observed in the internal Admin Panel (customer-facing facts only; no URLs, methods, auth or
mappings are reproduced): seven Custom API Tools plus customer-specific and background ones.
The demo library (`fixtures.concept.ts`) models them:

| Tool | Origin / kind | Notes in the demo |
|---|---|---|
| Chart maker | Custom API, automatic | Chart result / artifact |
| EU VAT check (VIES) | Custom API | Fails on first attempt → Retry demo |
| Exchange rates (ECB) | Custom API | Runs with no input, table |
| HubSpot CRM | Integration, needs connection | Search shown as a **read** |
| Italian company data | Custom API | Asks one missing value |
| Online shop | Customer-specific, in chat | Operations marked *illustrative*; create order → outcome unknown → Check status |
| World Bank country data | Custom API | Feeds Chart maker |
| Booking | Customer-specific, restricted | Never published in the catalog |
| HubSpot Lead Sync | Integration, background | Separate from HubSpot CRM; no chat entry |

Writing Assistant and VerifAI are the only Tools shown in normal mode (verified facts only).
All proposed scopes are labelled as proposed.

## Permission rules

- Organization Admin manages Organization Tools; members see them read-only.
- Organization Admin does **not** inherit Project Owner.
- Project Tools: Project Owner / Manager. Constellation Tools and shared Agent profile: Owner / Manager.
- Using a Constellation Agent requires Constellation use access (`evaluateConstellationUseAccess`).
- Demo users: `user-05` (Org Admin, Owner of `project-05`), `user-04` (Analyst).

## Architecture (code map)

`src/app/features/tools/scope.ts` — scope model, facets, `resolveEffectiveTools`, `resolveGalaxyTools`, permission helpers.
`src/app/features/tools-concept/`
- `demoMode.ts` — double-lock gate, lazy fixtures.
- `behaviour.ts` — types for operations, recipes, agents, templates, seeds.
- `fixtures.concept.ts` — demo library (lazy).
- `conceptStore.ts` — v2 state in localStorage (`luxia-tools-concept:v2:org-default:state`), `conceptUserKey(userId)` for namespacing real stores, Reset.
- `conceptActions.ts` — catalog, availability, activation, removal impact, setup request, agents (`resolveAgent`), outputs.
- `conceptEngine.ts` — run state machine (inputs, confirm, failed/unknown, composition, loop, orchestration lanes).
- `conceptChat.ts` — answers in chats (`@tool`, recipes, operations, Galaxy).
- `useChatToolOptions.ts` — single source for Tools control / "+" / "@".
- `ui/` — `AgentArt` (6 characters × 6 accents), `ToolGlyph`, `ToolRunCard`, `ChatToolsControl`, `ConceptThread`, `SaveOutputDialog`, `ConceptBanner`, `ConceptToolStatus`, `ConceptToolsCatalog`, `GalaxyConceptActivity`.

## Agent visual direction

"Orbit companion" family: soft rounded character with a calm face on an orbit ring (solid ring =
personal, dotted constellation path = shared Constellation), satellites for Tools, brand accents
only (violet, sky, lavender, midnight, ocean, sunlit). Six characters (orbit, prism, bloom,
beacon, comet, spark) so tiles are related but not identical. Inline SVG, `--home-tile-*`
variables, featured/soft/default surfaces. Existing illustrations are not changed.

## Completed (checkpoint 1)

- Phase 1 foundation: scopes, permissions, gate, simulation engine, settings panels, catalog section (see isolation caveat).
- Phase 2 data layer: Tool facets, realistic library, agents/templates/seeds, v2 namespaced store, Reset.
- Engine: missing-input prompts, confirmation, retry / continue without, outcome unknown + Check status, composition (2 recipes), bounded loop, parallel/sequential orchestration with skipped dependents.
- UI: AgentArt family, ToolGlyph, restructured run card (action → status → result → steps), chart/table results, output block, Save to Dashboard (concept), Tools control in the chat composer (new optional `toolsControl` slot), "@" explicit Tool use, concept turns rendered with the real `UserBubble` / `AICard`.
- Home "+" Tools group now inserts "@tool" into the message (old separate Ask panel removed).
- Removed superseded concept UI: separate "My specialists" Home section, separate Ask panel, chips bar, specialist dialog.

## Design-scope rule (from V3 approval)

This prototype designs the experience; it does not define engineering contracts. Every behaviour is
tagged as VERIFIED (existing Luxia or original product), CONFIRMED (product requirement), UX PROPOSAL,
or OPEN ENGINEERING QUESTION. Unconfirmed behaviour is documented as a question, never simulated as
approved. Not built for that reason: AI-suggested instructions. Kept but not expanded: Agent loop,
templates (future concepts).

## Completed (checkpoint 9) — Outputs

- **Output types (simulated):** chart, table, report, document (PDF), presentation and code, each with
  its own icon and a progressive preview inline under the run: first slide / first section / first
  lines, Expand shows everything (no modal). Chart and table keep the result view above.
- **Project, Constellation and Galaxy chats (CONFIRMED destination):** Save output → "Saved to
  <Project> outputs" with View; Not now → "Kept in this conversation." (nothing deleted, Save stays
  available). Who may save follows the existing rule (Owner, Manager, Analyst; Member may not).
  Chart, table and report (today's saved-output types) can then be added to a Dashboard — an optional
  step that lists the Project's Dashboards by name or takes a new name.
- **Project Dashboards page (demo):** "Saved in this demo" group below the existing sections, with
  preview and the Dashboard each output was added to. The real saved outputs and Dashboards are never
  written.
- **Ask Luxia:** preview, Copy (code) and a simulated Download only; no Project required, no personal
  library.
- **Engineering questions** added to §7 (save rule for Tool outputs, new types, copy vs link, download
  formats, Not now).
- **Validation:** typecheck passes; normal vs `f1ce174` 26/26 identical, 0 px, now including the Project
  Dashboards page (`validation/normal-vs-baseline-checkpoint9.json`); `demo-outputs` 21/21 (new);
  all other suites unchanged and passing (`demo-visuals` 23, `demo-settings` 32 + 3, `demo-reuse` 22,
  `demo-composer` 15, `demo-home-agents` 10, `demo-galaxy-activity` 5).
- **Not browser-tested:** the read-only state for Members (every member of the demo Project may save).

## Completed (checkpoint 8) — Visual refinement: illustration studies, Search in the Home header

- **Illustration studies (review screen, demo only):** the banner's "Studies" button opens a full-screen
  review of the three face-free directions — A Orbital geometry, B Layered forms, C Connected capability
  structure — each rendered with real Home tiles at Home sizes (small, medium, large Constellation,
  collection) on Default, Soft and Featured surfaces. C is marked "Provisional default"; the choice is
  reversible through one constant (`DEFAULT_ART_STUDY` in `AgentArt.tsx`). No editor pickers.
- **Search in the Home header (demo):** Global Search moves from below the Ask Luxia hero into the header
  actions (~22rem at ≥1024 px, 17rem at 768 px). Below 768 px a Search icon expands a full-width field
  under the header. Search and Ask Luxia remain separate controls. Normal Home is unchanged.
- **Copy:** collection summary pluralises Constellation correctly.
- **Validation:** typecheck passes; normal vs `f1ce174` 24/24 identical, 0 px
  (`validation/normal-vs-baseline-checkpoint8.json`); `demo-visuals` 23/23 (new: no art/text overlap at
  every size and surface, studies 3 × 3 × 4 tiles, Search at 1440/1024/768/390/320 without horizontal
  overflow, normal Home unchanged); `demo-settings` 32/32 + 3/3; `demo-reuse` 22/22; `demo-composer`
  15/15; `demo-home-agents` 10/10; `demo-galaxy-activity` 5/5.

## Completed (checkpoint 7) — Tool management surfaces and Catalog

- **One details view:** `ToolDetailDrawer` now shows the Tool's facets (kind, origin), each operation
  with its effect ("Deletes · asks first"; illustrative operations labelled), connection, proposed scope,
  limitations and the example's basis. Used by the Catalog, Organization Settings, Galaxy Settings,
  Constellation Settings and the Capsule (the Capsule's own dialog is gone).
- **Shared management parts** (`tools-concept/ui/ToolManagement.tsx`): availability badge, row, group,
  guidance field, "where to turn it on" copy — one anatomy on every surface.
- **Organization Settings → Tools (demo):** management list grouped In your Organization / Needs setup /
  Background integrations / Customer-specific / Requested by members. Admins: Make available, Request
  setup → "Simulate: Luxia completed setup" (labelled demo control), Organization-wide switch, Pause /
  Resume background integrations, Remove… with an impact preview (Organization, Projects, Constellations,
  conversations, saved configurations; "Illustrative: counted from this demo"). Members: read-only.
- **Galaxy Settings → Helios & Tools (demo):** integrated under Helios capabilities as "Tools Helios can
  use": Project Tools (direct, switches), Organization-wide (inherited), through Constellations
  (delegated). A note points to the execution choice in the Galaxy panel.
- **Constellation execution (VERIFIED placement):** Parallel (All at once) / Sequential (One by one) in
  the Galaxy panel under Routing, per Galaxy conversation (`conceptExecution` prop on
  `GalaxyActivityPanel`, omitted in normal mode). The simulated run already uses it.
- **Constellation Settings → Tools (demo):** On for this Constellation (with "When to use it here"
  guidance), Can be turned on, Inherited, Not ready yet. The Capsule keeps quick switches on the same store.
- **Unified Catalog (demo):** one card system for published and concept Tools, filters (Used in chats /
  Workspaces / Background; availability), one contextual action (Open / Make available / Request),
  customer-specific Tools never listed. The separate "Concept tools" section and `ConceptToolStatus` are
  removed; `ToolCard` is back to the baseline.
- **Validation:** typecheck passes; normal vs `f1ce174` 24/24 identical
  (`validation/normal-vs-baseline-checkpoint7.json`); `demo-settings` 32/32 + member 3/3 (new);
  `demo-reuse` 22/22; `demo-composer` 15/15; `demo-home-agents` 10/10; `demo-galaxy-activity` 5/5.

## Completed (checkpoint 6) — Saved configurations, Home shortcuts, engineering boundaries

- **Engineering-boundary review** (user instruction after checkpoint 5). Two existing demo behaviours were
  not backed by verified functionality or confirmed requirements and were reduced:
  - **"@"** now offers only Tools already in effect in the chat (ready, permitted, not background). It
    never adds a Tool and cannot reach an inactive Tool. Whether "@" may use a not-yet-active Tool once
    is an open question.
  - **Update the shared Constellation** stays visible to people who may already configure the
    Constellation, but is labelled "Proposed concept · not a confirmed product feature". Propagation,
    audit and concurrency are open questions.
  - All open questions are collected in **`ENGINEERING-QUESTIONS.md`** (separate document).
- **Saved configurations** (customer wording from `copy.ts`; "Agent" stays internal): the editor is
  "New configuration / Edit configuration / Save for reuse" with Name, What it's for, Instructions,
  Tools with guidance and Context. The illustration and accent pickers are removed (Home appearance
  owns styling). The footer says what is saved and what never is.
- **Home shortcuts:** tiles show only identity, name, one-line purpose, source ("Your saved
  configuration" or the Constellation's Project) and **Start chat**. No Tool chips, no instructions.
  Library category, section headings and labels read "Chat shortcut(s)". The manager is "Chat shortcuts"
  (Your saved configurations / Constellations you can use). Demo fixture names no longer end in "Agent".
- **Constellation → Home:** "Add to Home" in the Constellation Settings header and in the Constellation
  chat ⋯ menu (demo only, active Constellations). Shows "On Home" once added. Writes only the
  namespaced concept Home layout; arranging stays in Customize Home. No copy, no new entity.
- **Illustration family rewritten without faces** (`AgentArt.tsx`): three studies A Orbital / B Layered /
  C Connected capability in the approved Home language; **C provisional default**, reversible through
  `DEFAULT_ART_STUDY`. Variation is deterministic from the shortcut id; personal = person badge,
  Constellation = dotted links + tertiary ring. Halo follows Featured via `agentArt.css`. The review
  screen comparing A/B/C follows in the visuals milestone.
- **Demo banner** is now a slim tab on the top edge (it covered page overlines).
- **Validation:** typecheck passes; normal vs `f1ce174` 24/24 identical
  (`validation/normal-vs-baseline-checkpoint6.json`); `demo-reuse` 22/22 (new); `demo-composer` 15/15;
  `demo-home-agents` 10/10 and `demo-galaxy-activity` 5/5 (both ported to the shared `lib.mjs`;
  the old fixed-sleep versions were flaky after the composer change); 0 runtime errors.

## Completed (checkpoint 5) — V3 Phase 1 + Universal Composer

- **Galaxy execution (VERIFIED):** the original product (`frontend-v2 … GalaxyPanel.tsx`) has "Constellation
  execution: Parallel (All at once) / Sequential (One by one)" in the Galaxy chat panel under Routing,
  per conversation, default Parallel, sent with each question. Concept state now keys it per Galaxy chat
  (not per Project). UI placement in the Galaxy panel: pending (Phase 4).
- **"@" is a one-time invocation:** named Tools are used for that message only and never added to the
  chat. (Narrowed in checkpoint 6 to Tools already in effect; see ENGINEERING-QUESTIONS.md §1.)
- **Universal composer (Option C), demo only:** Project, all Constellation types, Galaxy and Home Ask
  Luxia share one pattern. Bar = this message (language, typing, response mode, mic, send). "+" inside
  the bar = secondary actions (Attach, Ask Project on Home, VerifAI, Writing Assistant, Tools in this
  chat…, Chat instructions…, Assistant, Save for reuse…, Update the shared Constellation… for people who
  may configure it). Row below = context (left) and active state (right: "From …", Instructions chip with
  edit/×, Tools · N). The Assistant choice moves into "+" (same state; it remains presentational, as in
  the baseline). The chat header ⋯ is back to chat management only. New optional `conceptLayout` prop
  on `PromptComposer`; omitted in normal mode.
- **Per-Tool guidance in chats** (Tools control → guidance per added Tool), carried by Save for reuse,
  prefill and Start chat (`applyAgentToChat`). Origin of a chat started from a saved configuration is
  recorded (`conversationAgents`) and shown as "From …".
- **Update the shared Constellation** (CONFIRMED concept): managers only, impact preview, explicit
  confirmation; turns on eligible Tools with their guidance. Shared instructions are never changed from
  a chat (link to Constellation Settings → Configuration).
- **Isolation:** Exit concept now reloads the page, so in-memory chats/drafts/messages created in the
  demo can never appear in normal mode. Demo banner moved to the top centre (it covered the composer row).
- **Luxia AI workspace — exact blocker:** the standalone page is inactive in the approved baseline
  (`LUXIA_AI_WORKSPACE_AVAILABLE = false`; `/luxia-ai` opens Home Ask Luxia). The workspace is wired for
  the demo (namespaced history, universal composer, Tool answers) but is not reachable without changing
  product scope; Home Ask Luxia is the live Luxia AI surface and has the full composer.
- **Copy constants** (`tools-concept/copy.ts`): Save for reuse, Saved configurations, Ready to use,
  Start chat, Chat shortcuts. Applied to the composer; tiles/editor follow in Phase 3.
- **Portable validation:** scripts now in `docs/tools-agents/validation/scripts/` (README with commands,
  env vars, baseline worktree). Results: normal vs `f1ce174` 24/24 identical
  (`validation/normal-vs-baseline-checkpoint5.json`); `demo-composer` 15/15; `demo-home-agents` 10/10;
  `demo-galaxy-activity` 4/4; 0 runtime errors.

## Completed (checkpoint 4)

- **Chat options (demo only):** the chat header ⋯ gains **Chat instructions…** (guidance for this chat only; the Constellation's instructions are unchanged) and **Save as agent…** (opens the Agent editor pre-filled with the chat's chat-level Tools, its instructions and its Galaxy / Constellation context; never the conversation). Galaxy chats get the same two items through a ⋯ that only appears when the demo passes items (`ChatHeaderSection` shows no Galaxy menu otherwise, as in the baseline).
- **Galaxy Activity:** the separate dark "Concept task" card is removed. The latest simulated Helios task is listed inside the existing Activity card with the same rows as a Galaxy search (title, actor, state: Done / Running / Needs your input / Waiting for confirmation / Failed / Outcome unknown). The normal Galaxy search steps are unchanged. New optional prop `conceptSteps` on `GalaxyActivityPanel`.
- Run card question copy keeps acronyms ("Which VAT number?").
- Normal-vs-baseline comparison now waits for each page to render and also covers Galaxy chat, Constellation chat, Project overview, Project chats and Luxia AI.
- Browser scripts (local tools folder): `demo-chat-options.mjs` 10/10, `demo-galaxy-activity.mjs` 4/4, 0 runtime errors.

## Completed (checkpoint 3)

- **Home Builder:** new tile types `agent` (Small / Medium / Large) and `agents-collection` (Medium / Large / Full width, layered), target scope `agent`, category "Agents". They are offered by the Library only through the new optional `extraCategories` prop, which HomePage passes in the demo only. Size, appearance, position, Undo and removal all come from the existing Customize Home.
- **Demo Home layout:** `useHomeLayout(conceptUserKey(userId))`, seeded once (`conceptHome.ts`: demo Agent tiles on top, then a copy of the user's real Home), never re-seeded, never written to the real layout. Verified in the browser: real `luxia-home-layout` and Ask Luxia keys are byte-identical before and after a demo session.
- **Agent tiles** (`ui/AgentHomeTiles.tsx`): AgentArt family, source line (Personal / Shared · Project · Constellation), Tool chips, **Start new chat** at every size, Edit / Configure action only for users who may.
- **Agents manager** (`ui/AgentsManagerDialog.tsx`, opened from "View all Agents"): personal and shared groups, Start new chat, Add to Home, Edit, Delete (with confirmation), Configure Constellation.
- **Agent editor** (`ui/AgentDialog.tsx`): name, short description, illustration (6 characters), accent (6), instructions, Tools with per-Tool guidance, authorised context (Projects the user belongs to). Templates (Market data, Company verification, Sales research) are marked "Future concept", preview purpose / needs / setup / limitations, and leave unavailable Tools off with the reason.
- **Start new chat:** a personal Agent without a context starts a fresh Ask Luxia conversation (namespaced history) with its Tools and instructions for that conversation only. A Constellation Agent, or a personal Agent with a Constellation context, opens a new draft Constellation Chat. Drafts are in memory and hidden until the first message; the Agent's Tools apply at chat level only. A Galaxy context opens the Galaxy.
- **Ask Luxia in place:** in the demo the Home Ask Luxia store uses the namespaced key. `askLuxiaAi` gained an optional `answer` hook (demo only), so a question matching the conversation's Tools runs a simulated Tool, and `ToolRunCard` renders under that answer in the real `LuxiaAiMessageList` (`renderAnswerFooter`). `LuxiaAssistantMessage.toolRunId` is optional. The Luxia AI workspace page still reads the real history (known limitation).
- Browser journey script `demo-home-agents.mjs` (local tools folder): 10/10 checks pass, 0 runtime errors.

## Completed (checkpoint 2)

- Demo-only isolation of all Phase 1 surfaces (settings entries, Galaxy panel, Catalog details) and validated against `f1ce174`.
- **Tools control position:** in the demo it now sits in the context row under the typing bar, aligned right (Project, Constellation and Galaxy chats through the composer context row; Ask Luxia on Home in its context row). It is no longer beside the microphone. The popover opens upward, aligned to the end, with collision padding.
- **Constellation Capsule → Tools:** a native accordion with the same card, header, chevron and open icon as Crawler URLs, PDF Files, Knowledge and Instruction. It shows the active count and four groups: On for this Constellation, Can be turned on, From the Project / From the Organization (read-only), and Needs setup. Users who can configure the Constellation get switches. Clicking a Tool name opens Tool details (purpose, operations with effects, source, status, limitations), with **Manage Tools** opening Constellation Settings → Tools. Changes go to concept state only; the real Constellation and its Save workflow are untouched. Concept changes apply immediately, labelled as saved in this browser.
- **Scope eligibility enforced** in every activation action (`canActivateAt`): a Tool turns on only at a scope it supports, and background integrations (HubSpot Lead Sync) are never executable in Project, Constellation or Chat.

## Partially completed / remaining

7. Settings rebuilds: Organization management list (setup request, removal impact, background pause, restricted row), integrated Galaxy Helios & Tools with Parallel/Sequential, Constellation tab with guidance + shared agent profile, Inspector accordion.
8. Catalog concept page (one card system, filters, availability, details drawer with operations/effects/proposed scopes).
9. ~~Search placement in the demo header~~ (checkpoint 8).
10. Responsive pass (1440/1024/768/390/320), validation vs baseline worktree, concept test suite rewrite, V2 ZIP.

## Known issues

- `ConceptToolsCatalog` and `OrganizationToolsSection` still use Phase 1 layouts.
- The concept browser test script (kept outside this repo) targets the Phase 1 UI and must be rewritten.

## Pending approvals

- Illustration family: C is the provisional default; choose A, B or C on the Studies screen.
- Search placement in the Home header (demo, checkpoint 8).
- Request setup / Simulate completed wording.
- Templates presented as "Future concept".

## Technical dependencies (product, not prototype)

Scope contract per Tool, connection/credential handling, write safety and idempotency (unknown
outcome), status operations, multi-Constellation routing and execution modes, agent storage
contract, account-level Home persistence, artifacts library.

## Test results (checkpoint 2)

- `npx tsc --noEmit -p .` — passes.
- Normal vs `f1ce174` — 14/14 identical (see evidence above).
- Demo smoke on Home (user-05): Tools control under the Ask Luxia typing bar ("Tools in this chat: 3"), banner present, 0 runtime errors.

## Test results (checkpoint 1)

- `npx tsc --noEmit -p .` — passes.
- `npm run build` — passes (existing large-chunk warning only).
- Browser suites and baseline comparison — not run for this checkpoint (planned in the validation milestone).

## Remaining (V3 plan, in order)

1. ~~Phase 3 — saved configurations~~ (checkpoint 6).
2. ~~Phase 4 — settings, Catalog, execution mode~~ (checkpoint 7).
3. ~~Phase 5 — illustration studies A/B/C and Search in the Home header~~ (checkpoint 8).
4. ~~Phase 6 — outputs~~ (checkpoint 9).
5. Phase 7 — responsive (1440/1024/768/390/320); 14 Home suites vs baseline; journeys; V2 ZIP.

## Exact next recommended step

Phase 7 — responsive pass (1440/1024/768/390/320), the 14 Home suites against the baseline, bundle
scan and production build, then the V2 review package.

## Running the Concept Demo

```bash
npm ci
# .env.development.local (not committed):
#   VITE_TOOLS_CONCEPT_DEMO=true
npm run dev -- --host 127.0.0.1 --port 5241
# open http://127.0.0.1:5241/?tools-demo=concept
```
Use the concept banner to Reset (clears only concept keys) or Exit (returns to normal mode).

## Continuing on another computer

```bash
git clone <repository-url>   # see: git remote get-url origin
cd <repository-folder>
git fetch origin
git switch feature/tools-agentic-workspace
npm ci
printf "VITE_TOOLS_CONCEPT_DEMO=true\n" > .env.development.local
npm run dev -- --host 127.0.0.1 --port 5241
```
In a new Claude Code conversation, start with: "Read docs/tools-agents/HANDOFF.md and
docs/tools-agents/CHANGE-INVENTORY.md, then continue from 'Exact next recommended step'."

Working rules: commit and push only to `feature/tools-agentic-workspace`; never push or merge
`main`; never force-push; keep `.claude/`, `.cursor/` and `docs/agent-council*` local; don't
commit the unrelated `package-lock.json` change; no personal names in code or docs; no new
dependencies. After each tested milestone: update this file and CHANGE-INVENTORY.md, commit,
push, verify sync.
