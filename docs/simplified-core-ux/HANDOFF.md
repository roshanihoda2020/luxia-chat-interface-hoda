# Simplified Core UX — handoff

This document lets any computer and any new session continue the work without earlier
conversation history. Keep it current: update it with every checkpoint.

Read together with **`WORKFLOW_PROTOCOL.md`** (permanent rules: branch protection, commit areas,
the PAUSE / RESUME / CHECKPOINT commands) and **`ENGINEERING_CHANGE_MAP.md`** (changes by feature
area, files, state, production integration needs).

## 1. Where the work lives

| | |
|---|---|
| Repository | https://github.com/roshanihoda2020/luxia-chat-interface-hoda |
| Branch | `feature/simplified-core-ux` (all Simplified Core UX work; nothing else) |
| Remote branch | https://github.com/roshanihoda2020/luxia-chat-interface-hoda/tree/feature/simplified-core-ux |
| Started from | `main` at `f1ce174` ("Improve Home layouts, resource collections, and navigation") |
| Latest checkpoint | see `git log -1 origin/feature/simplified-core-ux` (this file is updated with each checkpoint) |

Rules for this branch:

- **Design approval rule (binding):** all development stays on `feature/simplified-core-ux`. The
  product owner personally reviews, tests and refines the whole experience, with no limit on design
  iterations. Passing tests or completing every milestone does **not** mean the design is approved.
  Keep committing and pushing every tested improvement to this branch. Never merge into `main`
  until the product owner is completely satisfied **and** explicitly authorizes the merge.
  Design approval does not constitute merge authorization: the merge needs its own explicit
  authorization. Never push to `main`, deploy, or modify `feature/tools-agentic-workspace`.
- **Local workspace rule:** work only in the product owner's existing Luxia project folder and IDE
  workspace (`git checkout feature/simplified-core-ux` there). Do not create another folder, clone,
  worktree or branch.
- Commit and push only to `feature/simplified-core-ux`. Never merge into `main`, never push to `main`, never force-push, never deploy.
- Do not touch `feature/tools-agentic-workspace` (paused Tools & Agents concept, with uncommitted local work on the original computer). Do not cherry-pick from it.
- Never commit `.env*` files (except `.env.example`), `package-lock.json` changes, screenshots, `.claude/`, `.cursor/`, `docs/agent-council*`, credentials or personal data. Check `git diff --cached --name-only` before every commit.
- No new dependencies. No personal names in code, docs or commit messages.
- Commit author e-mail: the GitHub no-reply address of the account. Commit messages are concise and technical, with no AI attribution or Co-authored-by trailers (from the M4g checkpoint on; earlier commits are not rewritten). No temporary screenshots, ZIPs or logs in commits; group related changes into tested milestones; no explanatory AI-style comments in source.
- After every completed and tested milestone: commit, push, update this file, verify `git rev-parse HEAD` equals `git rev-parse origin/feature/simplified-core-ux`. When pausing mid-milestone, push a commit marked `WIP checkpoint`.

## 2. Resume on another computer (Windows or macOS)

Requirements: Git, Node.js 20+ (npm), Google Chrome (only for the browser test scripts).

```bash
git clone https://github.com/roshanihoda2020/luxia-chat-interface-hoda.git luxia-core-ux
cd luxia-core-ux
git checkout feature/simplified-core-ux        # tracks origin/feature/simplified-core-ux
npm ci                                          # installs from the lock file; do not commit lock changes
printf "VITE_CORE_UX_PREVIEW=true\n" > .env.development.local   # local only, gitignored
npx vite --port 5300 --strictPort
```

On an existing clone: `git fetch origin && git checkout feature/simplified-core-ux && git pull --ff-only`.

Environment variables (names only; no secrets are needed):

| Name | Purpose |
|---|---|
| `VITE_CORE_UX_PREVIEW` | `true` enables the Simplified Core UX preview gate (local / review builds only) |
| `VITE_EXPLORE_CONCEPT_DEMO` | existing, unrelated; leave `false` |
| `VITE_TURNSTILE_SITE_KEY` | existing, optional; leave unset locally |
| `VITE_LUXIA_DEMO_ACCESS` | existing, optional; demo sign-in is on automatically for the dev server |

Open the two experiences (same build):

- Simplified: `http://127.0.0.1:5300/?core-ux=preview` (remembered for the tab; a banner says "Simplified Core UX · preview" with "Show original")
- Original: `http://127.0.0.1:5300/?core-ux=original`

Demo identities (Test accounts on the sign-in screen, or the account menu): `user-05` Org Admin and Owner of Project 05 (experienced); `user-04` Analyst (experienced); `user-06` first-time member with no Projects (onboarding).

Browser tests (headless Chrome over the DevTools protocol, no dependencies), with the dev server running:

```bash
cd docs/simplified-core-ux/validation
node m1.mjs ./shots                       # context selector, Capsule, Home "+" (expects 23 pass)
node m2.mjs ./shots ./sample.pdf          # full first-time journey as user-06 (expects 30 pass); pass an absolute path to sample.pdf on Windows if needed
node m2c.mjs ./shots user-05              # per-identity setup visibility (prints, no asserts)
node m3.mjs ./shots user-05               # Home tiles, preview vs original (prints)
node m4.mjs ./shots user-05               # Project Overview, preview vs original (expects 26 pass)
node m4b.mjs ./shots                      # first-time experience, replay, restart demo (expects 22 + 8 pass)
node pos.mjs ./shots user-05              # positioning matrix: 3 viewports, scrolled pages, long lists (expects 111 pass)
VIEWPORT=390x844 node m2.mjs ./shots ./sample.pdf   # the first-time journey at another size
```

Env: `BASE_URL` (default `http://127.0.0.1:5300`), `CHROME_PATH` (default Windows path; on macOS set `CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`). Screenshots go to the folder you pass and must not be committed.

## 3. Preview gate

Two locks: build flag `VITE_CORE_UX_PREVIEW=true` and URL `?core-ux=preview|original` (sessionStorage per tab).
Without the flag the app is identical to `main`. Code: `src/app/features/core-ux/previewMode.ts`
(`useCoreUxPreview()`), `CoreUxPreviewBanner.tsx`. Every simplified behaviour checks
`useCoreUxPreview()`; the original path stays untouched.

## 4. Approved plan (summary of the approved v2 plan and its adjustments)

Goal: simplify the existing Luxia experience for first-time, non-technical users (less cognitive
load, fewer redundant decisions and controls, no dead ends) without a visual redesign and without
removing features. Design the experience; do not redesign the underlying system (no new backend,
permissions, persistence, ownership or conversation lifecycle; document open questions instead).

Protected, unchanged: Home Builder (tiles, Tile Library, collections, saved layouts, never
overwrite personalized layouts), design system, page heading system and breadcrumbs, Chat heading
(option H0: CHAT/GALAXY label, title, rename, breadcrumb, Chat Tabs), Project Chat workspace and
tabs, the Constellation Capsule (dimensions, layout, sections, accordions, settings, editing), the
Galaxy panel, permission models.

Approved decisions:

1. Unified Context Selector (Project → Constellation / Galaxy) using the existing Home picker, one
   interaction pattern in Home and Project Chat, replacing the two selectors under the Project Chat
   composer. Unsent drafts stay in their original Project when switching Projects. Keep the Galaxy
   and Constellation terms with simple explanatory text. Remove "Ask Project" from the Home "+".
2. Capsule option C3: remove only the Capsule's Constellation switcher; keep the Project and
   Constellation identity, Open Constellation and Save Constellation; Galaxy panel unchanged; reversible.
3. Interactive onboarding, five adaptive steps: profile, interactive orientation, open or create a
   Project, add knowledge (PDF / CSV / Database flows), first question. Guidance continues inside
   the real interfaces (coach marks; persistent guidance for multi-step forms). Progress
   percentage; Skip, Pause, Resume, Back, Hide. Onboarding progress is separate from workspace
   readiness. Anyone with access to usable knowledge gets credit for the knowledge step. Profile and
   orientation are optional and never block work. No forced resource creation. Mock persistence only.
4. Simplified default Home (new or reset users only): guided setup when relevant, one conversation
   entry, Your Projects, Recent conversations, Search, no visual competition. No standalone Project
   tile beside the Projects collection, no standalone Chat tile beside Recent chats. Everything else
   stays in the Home Builder / Tile Library.
5. Project experience: task-first Overview with "Start a conversation", previous conversations,
   understandable knowledge management, compact Galaxy information with progressive disclosure,
   guided empty Project, clear next actions after creating a Constellation, no misleading
   permission messages, no dead-end actions, no extra chat composer on Overview.
6. Product-wide: reduce repetition, consolidate duplicate controls, reduce excessive space where
   appropriate, obvious primary actions, contextual explanations, better empty states. No new
   visual design system.
7. Tools & Agents: keep compatible; do not implement, merge or expose.

Milestones: M0 setup · M1 context selector + Capsule · M2 onboarding · M3 minimal Home ·
M4 Project experience · M5 product-wide · M6 validation and review.

## 5. Later requirements (binding)

Additional product direction (simplify the experience, not the capabilities):

- Luxia already has comprehensive functionality; the problem is complexity for ordinary users.
  Two journeys: first-time users (understand and configure) and everyday users (get work done).
- Keep Constellation Settings, Knowledge Management, Data Source configuration, database forms,
  PDF/CSV flows, Project Settings and advanced options. Only targeted improvements (hierarchy,
  grouping, labels, spacing, less repetition, clear primary action, contextual guidance, progressive
  disclosure). No backend, permission or data-relationship changes; no second version of a page.
- Onboarding continues inside the real workflows (routes, dialogs, dropdowns, multi-step forms):
  short objective, highlight the real control, follow the user into the next page, adapt to the
  chosen knowledge type (PDF / CSV / Database / existing Data Source), recognise completion, update
  progress, point to the next meaningful action. Never leave the user alone on a complex page.
- In settings reached by the guide: make clear what is required now, optional, advanced, or can be
  changed later; advanced users keep full access.
- Guidance concise and beautiful: short action-oriented titles, precise highlights, no long
  paragraphs, no large panels, no competing primary buttons, never covering the required action.
- Progress only from meaningful completed actions; tutorial progress separate from readiness.
- Default Home for everyday users: calm, focused on one conversation entry, relevant Projects,
  recent conversations, search, setup guidance only when relevant; not a catalogue. Home Builder
  and saved layouts fully preserved. Onboarding content leaves Home when no longer relevant but the
  guide stays reachable (Replay).
- Review complete journeys: first-time (entry → welcome → orientation → profile → Project →
  knowledge → first conversation → completion), everyday (Home → work → conversation → more when
  needed), and an experienced user creating new knowledge without restarting onboarding.


Design quality (feedback on the first onboarding version): the guide must feel like a natural part
of Luxia, not extra UI on top. Care for hierarchy, typography, spacing, alignment, clear primary and
secondary actions, concise instructions, consistency with the design system, relation between guide
and real interface, low cognitive load, clear progression. No excess cards, nested containers,
competing buttons, labels or repeated explanations. No separate visual language. Review the rendered
UI in the browser.

Floating elements (pickers, menus, coach marks, popovers, tooltips): stay connected to the trigger;
prefer below, flip above only when needed; respect the viewport; collision detection; internal
scroll for long content; no clipping; no page scroll or layout shift on open; keyboard and Escape;
reposition on viewport change. Reuse Radix / design-system positioning; no fixed-offset hacks,
global overflow hacks, zoom detection or CSS scaling. Test at desktop and mobile sizes, triggers near
top and bottom, long lists, scrolled pages.

Final deliverable: `Luxia_Simplified_Core_UX_Complete_Audit.zip` (visual and interaction audit,
not source), folders `00 Audit Overview` (README, branch, final commit, URLs, changes, known
issues, screenshot index, review sequence), `01 First-Time Experience`, `02 Home`,
`03 Project Experience`, `04 Project Chat`, `05 Capsule and Galaxy`, `06 Product-Wide
Simplification`, `07 Responsive and Interaction Quality`, `08 Validation and Handoff`.
Screenshots: real rendered app, full viewport, menus actually open, every meaningful transition,
consistent viewport for before/after, numbered descriptive file names, index with viewport, role
and scenario, no fabricated mockups, no duplicates, no credentials or real personal data.
Capture progressively; the final ZIP must reflect the latest version.

## 6. Status

| | Scope | Status |
|---|---|---|
| M0 | Branch, worktree, preview gate | Done |
| M1 | Unified context selector + Capsule (C3) | Done |
| M2 | Guided onboarding + scoring | Done; redesigned after feedback (this checkpoint) |
| M3 | Minimal default Home | Done (this checkpoint) |
| — | Floating-element positioning audit | Done |
| M4 | Simplified Project experience | Done |
| M4b | First-time experience: welcome, Back/review, Replay, Restart First-Time Demo | Done; awaiting the product owner's design review |
| M4c | Guidance inside real workflows (knowledge creation by type, settings: required vs later) | Done |
| M4d | Onboarding refinement from review: progress clarity, close / Resume setup, contextual skip, card cleanup, spotlight | Done |
| M4e | Task-driven spotlight guidance inside Create Constellation and inside the profile / New Project dialogs (PDF / CSV / Database / existing) | Done |
| M4f | "Guided, not forced": close notice with Resume, account-menu Resume, Add knowledge later, three-section Home tour, sectioned (not per-field) marks, first-chat ending, essential vs optional progress | Done |
| M4g | Project Overview, approved parts: no header shortcuts, actionable Constellations empty state, compact Navigator, Knowledge and Interactions above Outputs, accurate empty copy; onboarding "How to add knowledge" on that empty state; Home tour "Your workspace" fix | Done |
| M4g2 | Project Overview state-driven refinement: compact "Not ready yet" Galaxy until a usable Constellation exists, initialised Chats shown as "Not started" (no invented time), first-question action in Chats once ready, compact empty Outputs / Vidgets / Activity | Done |
| M4i | Declared guided journey (one pointer, typed substeps, explicit forward action), four stages without Profile, First-Time Home setup panel above Ask Luxia, Search under the header, guidance placement rules (anchored / inline above page forms / guidance bar) | Done; awaiting visual review |
| M4t | Shared Tile Project Overview for every user and Project (fixed composition of the Home Tile components), shared tile pieces extracted | Done |
| M4t2 | Universal Tile System review: variants chosen by content and count (Overview and Home), state-based Overview order for empty Projects, sole-Project Home default uses the individual Project tile, Ask Luxia tighter with beginner prompts only for users without a Project and a Chat | Done; awaiting visual review |
| M5b | Expert corrections (variants d, e): verified defects (rename only with permission, no New Chat before knowledge, focus to the guide, tour copy and tip counting, single "Start a chat"); shared tiles (count-aware stack lip, primary empty-state action, Small unavailable Galaxy); Overview R3 (state-driven rows on catalog sizes, width swap, "Later in this Project" row, Galaxy featured only when usable); Home R1/R2 (lone single-item tile paired with Tools; established default led by Recent chats, no Galaxies collection, latest Galaxy + Tools); onboarding (lighter dim, no card on the one-field New Project dialog, one-line strip inside the Constellations empty state, shorter Add Data copy, settings card beside the title) | Done; awaiting the product owner's review |
| M5a | Comparison variants inside the preview (`?ux=b|c|d|e`, banner "Variant" switch): b = checkpoint 50f096c, c = + workspace sidebar, d = + expert layout and onboarding corrections, e = both (default). Workspace sidebar (c, e): New chat, Projects (open vs expand, their conversations, New Project, All Projects), Recent chats across Ask Luxia, Galaxy and Constellation chats; Chat view keeps the sidebar open instead of the Chats panel | Done |
| M4k2 | Tile catalog: optional internal creation actions (`HomeTileCreate`) replacing section-heading buttons; Overview composition as two independent zones (Constellations + Chats, Outputs, Recent activity | Galaxy, Navigator, Vidgets) with representative preview capacities and stable section positions; Chats count matches the sidebar ("2 Chats · 1 not started"); established-user Home default from existing tiles (Projects, Recent chats, Galaxies, Tools, Dashboards, Vidgets) with a compact Ask Luxia; single Chat / single Project use individual tiles; onboarding progress in brand purple; Home away-step guidance inside the setup panel | Done; four-state review delivered |
| M4k | Consolidated correction: one compact guide card in three placements (anchored coach mark, inline in forms and sections, phone sheet), completion inline under the answer, "Previous tip" limited to the current screen, Create Chat path guided and tested, existing-Data-Source explanation; tile Overview built from Home tile components with content-driven variants; original comparison mode restored to the `main` Overview and Home | Done; awaiting review |
| M4i2 | Onboarding refinements: contextual next step ("Add knowledge to <Project>"), one progress model, stable stage names, form guidance inline above forms, guidance bar never over its target, compact completion card | Done |
| M4h | Contextual first-use guides (Data Sources, Constellations, Galaxy, Capsule, Dashboards, Vidgets) on the same guidance system | To do |
| M5 | Product-wide simplification | To do |
| M6 | Validation, audit ZIP and review | To do |

### M5 · Expert delta review of the workspace sidebar → R1–R3 reconciliation (UX Project Manager)
Vision A, B and C reviewed the sidebar independently (read-only, variant c, commit 5423433).
- **Agreed and fixed (a00f86a):** Project sections below the fold inside a Project; open Project not
  expanded; list reordering; chats repeated in tree and Recent; aria-controls to missing ids; duplicate
  aria-current; low-contrast captions; run-together row names; no skip link.
- **Page purposes (agreed):** sidebar = find and switch; Home = ask, continue, a customizable picture of
  work across Projects (status, not long lists); Project Overview = this Project's state and its one next
  action. No Home tile is removed because the sidebar lists the same resources.
- **R1 (first-entry Home):** unchanged (Search → compact Get started → Ask Luxia; the first Project as a
  paired Medium tile). Vision B/C proposed dropping the header New Project while Get started shows;
  **rejected** — the product owner asked to preserve the header New Project.
- **R2 (established Home):** updated — no Galaxies collection in the default (all three); Recent chats
  leads as the "continue" tile; Projects stays (status-focused, not a long list); Dashboards | Vidgets when
  relevant; latest Galaxy individual tile | Tools. Saved layouts untouched.
- **R3 (Project Overview):** unchanged — width swap, Later row, guidance inside the Constellations empty
  state; the Chats tile keeps the latest few plus New Chat for this Project.
- **Open decisions:** one sidebar tree with the active Project's sections nested (B, C, A) instead of the
  separate Project block; sidebar New chat context (today Ask Luxia; a Project chat only from the Project);
  a "Find a Project" row instead of "Show N more" for very large lists (C).

### M4i · Declared guided journey (done)

- `onboarding/journey.ts` declares the four stages (Explore Luxia, Create or open a Project, Add
  knowledge, Ask your first question) as ordered substeps: kind (info / action / form), where it
  happens, stable target (`data-guide`, `data-guide-dialog`, `data-guide-create-step`, Overview
  markers), completion from real state, forward hint ("Select New Project above").
- `GuidedStepLayer` renders one substep from one pointer: live (first not completed) or `viewing`
  (Back / Review / Replay, read-only). Tutorial Back never changes forms or resources; the form's
  own Previous step keeps entries and the guide follows it.
- Placement: anchored beside controls and dialogs on wider screens; page forms get the card inline
  above the form (never over fields, lists or buttons); otherwise the guidance bar (content column,
  never over navigation, top when the target is low, keyboard- and safe-area-aware, collapsible).
- Profile Setup removed from onboarding (Settings stays in the account menu). The welcome modal is
  replaced by the Home setup panel (Start guided setup / Explore on my own; Resume only once
  started; Hide setup; header chip).

### M1 · Unified context selection (done)

- Project Chat: one control `Project / Constellation ▾` (`features/core-ux/UnifiedContextControl.tsx`)
  replaces the two selectors. It opens `HomeAskContextPicker` at the current Project's knowledge;
  "Change Project" goes to step 1. Short text explains Galaxy and Constellation and the draft rule.
- Same Project: existing rule (`handleComposerSelectKnowledge` in `App.tsx`). Another Project:
  `handleComposerSelectContext` opens that Project's chat with the chosen knowledge (existing chat,
  else a new one); the current chat and its unsent text stay in their Project.
- Capsule C3 (`app-sections/ConstellationSidebarSection.tsx`, `AnswersFromHeading`): read-only
  Constellation identity in the preview.
- Home (`features/home/HomeStartPanel.tsx`): "Ask Project" removed from "+"; visible `Luxia help ▾`
  control; the picker offers "Luxia help" first.

### M2 · Guided setup (done, redesigned)

- Code: `features/core-ux/onboarding/` — `onboardingStore.ts` (mock progress per user in
  localStorage `luxia-core-ux-setup:v1:user:<id>`; App publishes real facts and actions via
  `publishSetupEnv`), `setupModel.ts` (steps, score), `GuidedSetup.tsx` (Home section data, header
  chip, coach marks, inline create guide), `guidedSetup.css` (target outline).
- Home: the existing Get started section design (`GetStartedHomeTile`) shows the five steps with
  "N% complete · X of Y steps", one primary next action, waiting notes and a workspace-readiness line.
- Coach marks use the app Popover anchored to the real element (Radix collision handling), never
  modal; the target gets an outline (`data-core-ux-guide-target`); off-screen targets scroll into
  view. Constellation create shows an inline guide under the step indicator (Basics, Add data,
  Review; PDF, CSV, Database). Hidden while any dialog is open.
- Completion only from real data or actions. Score = done ÷ counted steps (not-applicable and
  skipped optional steps excluded). Pause (card or Escape), Hide (section) → header chip "Setup N%".
- Experienced users never see it; preview off keeps the original Get started.

### M3 · Minimal default Home (done)

- `homeBuilder/defaultLayout.ts` `createMinimalDefaultHomeLayout` (preview only via
  `facts.minimal`): Your Projects (recently updated) beside Recent chats; Discover hidden by default
  (available in Customize Home › sections). Saved layouts are never replaced. No "Your Home has no
  tiles" box for a brand-new user on the default layout.

### M4 · Simplified Project experience (done)

- Project Overview (preview, `ProjectOverviewPage` `coreUx` prop from `App.tsx`):
  `features/core-ux/ProjectStartWorking.tsx` is the one task-first entry. "Start a conversation"
  opens the picker's knowledge step (Galaxy → the Project's Galaxy chat; a Constellation → a new
  Constellation chat); "Open Project Navigator" is its secondary action (the separate Navigator
  card is not shown; the floating Navigator stays). Without usable knowledge: "Get this Project
  ready", with Add knowledge (`data-core-ux-add-knowledge`) only for Owners and Managers, otherwise
  who can add it, or an access note when Constellations exist but are not usable.
- Chats module kept as the list of conversations, without a competing New Chat; honest empty copy.
- Galaxy card `compact`: Helios, instruction and configuration behind "Show details"; no Open
  Galaxy or Create Vidget while the Project has no knowledge (an explanation instead).
- Constellations empty state says "No knowledge yet" when the Project has none; the Data Source
  permission message only when Constellations exist but are not usable.
- After creating a Constellation the toast offers "Start a chat" (preview only).
- Original Overview unchanged with the preview off.

### M4g · Project Overview (approved parts, done)

- Preview, for every user and Project (state and permissions, not onboarding status): no page-header
  shortcuts (··· keeps Edit / Archive / Delete); order Navigator → Galaxy → Constellations + Chats →
  Outputs → Vidgets → Activity; compact one-row Project Navigator; Galaxy card unchanged.
- Constellations: with none in the Project and permission to add (`userCanConfigureProject`), the
  empty container is one clickable area ("Add your first Constellation", `ProjectModuleEmptyAction`,
  `data-core-ux-add-constellation`) that opens the existing create flow, with no second footer
  button. Without permission: "A Project Owner or Manager can add Constellations to this Project."
  Constellations that exist but are not usable by this user: "…not shared with you". Populated:
  list plus the original footer actions (Add Constellation, New Chat).
- Outputs footer: "View all outputs" (it opens the Outputs tab; "Dashboards" opens the Dashboards
  tab: two tabs of one page, so both links stay).
- Page headers (shared, preview): the title keeps 16rem so actions wrap below it on phones.
- Onboarding Step 4 on the Overview: "How to add knowledge" spotlights that empty state (scrolled into
  view, card above it, no duplicate button); off the Overview the card offers "Add Constellation".
  Project step spotlights the real New Project button (card repeats it only away from Home).
  Question step on the Overview points at New Chat. Home tour "Your workspace": the Projects and
  Recent chats tiles when shown, otherwise Search with "appear once you create them".
- Galaxy and its Chat record are created with every Project (`handleCreateProject`); the Galaxy is a
  chat record with the Galaxy's id plus session and settings records. Not changed.
- Review screenshots: `Desktop/Luxia/05_Implementation_Reviews/2026-12-10_Luxia_ProjectOverview_FiveStates/` (five states), `Desktop/Luxia/05_Implementation_Reviews/2026-12-10_Luxia_ProjectOverview_Review.zip` (original vs simplified, header patterns).
- Tests: `m4.mjs` 18 / 18, `m2.mjs` 33 ×3 sizes, `m4e.mjs` 47 per type, `m4b.mjs` 39 + 8.

### M4e / M4f · Task-driven guidance, guided not forced (done)

- **One guidance system, never interrupted** (prototype-only state, `core-ux/onboarding/*`): the
  spotlight coach marks continue inside dialogs (profile Settings, New Project) and inside Create
  Constellation. Other modal dialogs show a docked card ("Finish or close this window…").
- **Create Constellation** publishes its real form state (`createFlowGuide.ts`, `publishCreateFlow`;
  only `data-guide-create-*` attributes were added to the page). The guide shows the first section
  the form has not satisfied, using the form's own validation: type (with a one-line Constellation
  intro) → name ("Name it, then Continue") → Data Source (what it is; "Use existing" hint when a
  compatible one exists) or existing Data Source → upload (PDF / CSV) or tables (Database) → Create.
  Validation errors re-title the mark ("Check the name", "Add a file first", "Select at least one
  table"). Back / Next look at earlier sections without touching the form; no Continue inside the
  guide competes with the form's own. Still "Step 4 of 5 · Add knowledge"; the position bar fills
  per section. The static inline banner is gone during setup (help link kept for other users).
- **Granularity:** one mark per meaningful section (whole New Project form, whole profile form,
  type group, details, Data Source group, data group, Create), individual controls only for a
  required action (Edit profile, Create). Home tour: three marks — navigation, the whole Ask Luxia
  component, "Your workspace" (Projects and recent chats); large components fall back to their key
  part on small screens.
- **Close / resume:** × or Escape closes the whole guide (spotlight removed, position kept) and shows
  a notice "Setup guide closed · Resume setup". Resume: Home section, the notice, or the account
  menu ("Resume guided setup", in place, also when the Home section is hidden; "Replay guided setup"
  stays separate). Escape over a dialog keeps closing that dialog.
- **Add knowledge later** (knowledge step, all its marks): no credit, guide closes, Home shows "You
  chose to do this later"; resume clears it.
- **First chat:** Capsule mark ("The knowledge in this chat"), then the composer with its context
  chip and an example question (never typed or sent for the user). Completion: "You're set up" with
  **Continue chatting** and **Back to Home**.
- **Home section:** "Essential setup: N of 3 done · Optional: …"; complete (compact state) once the
  essential journey is done, optional steps never block it; skipped shown as "Optional, skipped".
- **Review from Back:** the last review mark's button says "Back to <current step>".
- The Project Navigator floating button is hidden on Create Constellation in the preview (it sat on
  the form's Continue / Create).
- Tests: `m4e.mjs` (TYPE=PDF|CSV|Database, from Restart First-Time Demo to the first chat) 43 / 43
  each; `m2.mjs` 31 / 31 at 1440, 1280, 390; `m4b.mjs` 39 + 8.

### M4d · Onboarding refinement and spotlight (done)

- **Progress, three separate things:** (1) the coach mark shows only the *tutorial position* (one bar,
  one segment per applicable step; the current segment fills with its marks, so every Next moves it);
  (2) *completed setup* is on Home: "N of M steps done · K skipped" with the same total M as the
  card's "Step n of M"; skipped steps count in M and are never done; complete = nothing left to do;
  (3) *workspace readiness* is its own line on Home.
- **Close (×)** in the card corner closes the whole guide and its spotlight and keeps the exact
  position; Home shows a primary **Resume setup** that returns to it. "Continue later" was removed.
- **Contextual skip:** "Skip for now" (optional profile), "Skip tour" (orientation); required steps
  have no skip (closing leaves them not done). Only the relevant actions per step: profile = Skip for
  now · Edit profile; tour = Skip tour · Back · Next; review = Back · Continue.
- No duplicated title (the step name is shown only when the card title is a different mark).
- **Spotlight:** soft dim of the page (rgba 24,14,44 at 0.3, no blur) around the target with a 2 px
  purple ring, drawn by one pointer-events-none element (the page and the target stay usable);
  follows the target every frame, eases between targets (instant with reduced motion), widens to
  include a dropdown/popover opened from the page; modal dialogs pause the guide, popovers do not.
  The "Ask Luxia" mark anchors the whole composer so its card never covers the "+" or context control.
- Validation: `m4b.mjs` 46 / 46 (adds position-on-Next, skip not done, close/resume, skipped step
  revisitable, spotlight pass-through, spotlight with dropdown, Home/card totals).

### M4c · Guided knowledge setup (done)

- Constellation create: the inline guide adapts to step, type (PDF / CSV / Database) and Data Source
  mode (new / existing), names only fields the form has, and says what can wait
  (`createGuideText` in `GuidedSetup.tsx`).
- Experienced users creating knowledge outside setup get a quiet "Show guidance" link with the same
  text (Hide closes it); setup is never restarted.
- After create (Constellation settings): a coach mark "Your knowledge is ready — required setup is
  done; everything here is optional" with "Start a chat", which opens a chat with that Constellation.
- Validation: `m4c.mjs` 14 / 14; `m2.mjs` 32 / 32.

### M4b · First-time experience (done; design review pending)

- **First entry:** a new user (no setup record, not experienced) gets a short welcome dialog on Home
  (`SetupWelcome`): the steps that apply, minutes, "Start guided setup" / "Not now". It never
  reopens by itself (`welcomed`). Experienced users never see it.
- **Guide card:** step progress (one segment per applicable step + %), "Step N of M · step", title,
  one sentence, mark dots, footer Pause · Skip (optional steps) … Back · primary.
- **Back across steps:** on a step's first mark Back goes to the previous step's last mark.
  Completed or skipped steps open in **review** (`review` flag; "Done" / "Skipped", Next/Continue,
  no real action repeated). The Home steps list offers "Review" on completed steps.
- **Replay guided setup:** one location, the account menu (`data-core-ux-replay-setup`, preview
  only), for every user including experienced ones; walks all steps from step 1 in review; never
  recreates resources; saved layouts untouched. The welcome and completion texts mention it.
- **Restart First-Time Demo** (preview banner, beside "Show original"): signs in a new isolated
  first-time demo user (`core-ux-demo-user-<time>`, a copy of User 06 with no Projects or data,
  "New demo user N"), lands on Home and the welcome starts the journey again. Repeatable. No reload,
  nothing deleted. "Return to <original user>" appears while a demo user is active. Demo users live
  in memory (gone after a page reload); in-session Projects created by any user also live in memory.
- Validation: `m4b.mjs` 30 / 30.

### Positioning audit (done)

- Matrix (`validation/pos.mjs`): Home "+" menu, Home context picker (48 Projects), Project Chat
  context picker (trigger at the bottom), unscrolled and scrolled, at 1440×1000, 1280×720 and
  390×844; coach marks through the whole `m2.mjs` journey at the same three sizes. All inside the
  viewport, attached to the trigger (8 px), flip only when needed, internal scroll, no page scroll.
- Fixed: Escape now returns focus to the control that opened the context picker (virtual anchor,
  preview only); on phones the "Find your way" mark points at the "Open navigation" button instead
  of the hidden navigation drawer.
- Context pickers anchor to their own control (`anchorSelector` on `HomeAskContextPicker`), open
  below by default and flip when needed, cap height to the available viewport with internal scroll,
  and focus without scrolling the page. The compact knowledge list scrolls itself instead of
  `scrollIntoView` (preview only).

## 7. Remaining tasks

1. Product-owner review of the updated review package. Remaining Tile gaps (no new types invented):
   no Navigator tile type (built from Small tile parts); no content-height Large Project tile (Medium
   used); no per-row settings in the Constellations collection; Overview Vidget rows show the Project
   name as on Home. Closed through optional props: collection actions and markers, ungrouped
   Constellations, never-started Chats listed, Galaxy details / Create Vidget / unavailable reason,
   Recent activity via collection rows.
2. Complete onboarding flow and pop-up review ZIP (`Luxia_Complete_Onboarding_Flow_and_Popup_Review.zip`)
   from a frozen build; no further onboarding redesign before that review. Then M4h.
3. M5: "View all conversations" links (History footer, Chats panel), wording ("Open in Project"),
   empty states, spacing; before/after captures.
4. M6: typecheck and build; preview-off parity vs `f1ce174`; journeys for user-06, user-05, user-04;
   the audit ZIP (section 5); final URLs.

## 8. Known issues and open questions

- `scripts/verify-home-tiles.mjs` fails on the `two-thirds` size preset, which exists since `f1ce174`
  (on `main`); not caused by this branch.
- Demo data returns the same 8 outputs for every Project (existing mock).
- Original comparison mode again renders the `main` Project Overview and Home (Search below Ask
  Luxia); the tile Overview and the Home refinements apply to every user in the preview.

- No reopen entry for experienced users who never started setup (by design for now).
- No seeded identity is "invited to a Project with knowledge but no questions yet"; scoring for that
  case is covered by the model only.
- The Organizational ownership option appears in Constellation create for an Org Member (existing
  behaviour, not changed).
- Product / Engineering: production storage for setup progress and a first-login signal; profile
  persistence (account-setup name and job title are discarded today); "complete profile"
  definition; whether first-question completion means "a message sent"; whether Constellation
  create should land in a chat; whether mic, language and assistant controls are real; whether the
  heading system will get a compact density.

## 9. Files changed on this branch

`src/app/App.tsx`, `src/vite-env.d.ts`, `.env.example`,
`src/app/features/core-ux/*` (new), `src/app/features/core-ux/onboarding/*` (new),
`src/app/app-sections/ConstellationSidebarSection.tsx`,
`src/app/features/chat-context/ComposerContextRow.tsx`,
`src/app/features/constellation-settings/ConstellationCreatePage.tsx`,
`src/app/features/project-overview/ProjectOverviewPage.tsx`, `ProjectModules.tsx`,
`ProjectModuleShared.tsx`, `ProjectGalaxyCard.tsx`,
`src/app/features/home/HomeAskContextPicker.tsx`, `HomeStartPanel.tsx`, `HomePage.tsx`,
`HomeHeader.tsx`, `homeBuilder/GuideHomeTiles.tsx`, `homeBuilder/defaultLayout.ts`,
`homeBuilder/useHomeLayout.ts`, `docs/simplified-core-ux/*`.

## Refined Architecture R (owner-authorised, 11 Dec 2026)
- **Instruction:** the "Master UX Correction & Implementation" (Refined R) takes precedence over the expert plan.
- **Milestones:** M0–M9.
- **Traceability:** `REFINED_R_TRACEABILITY.md`.
- **M0:**
  - V2 (the late Tile Agent's uncommitted changes) is preserved as `versions/V2-late-tile-agent.patch`. Restore instructions are in `versions/README.md`.
  - The working tree was returned to V1 (`9b41053`).
  - Implementation builds on V1. V2's fixed heights and its readiness rule are rejected.
- **M1 (unified sidebar) and M2 (honest states, readiness):** done. Details are in `ENGINEERING_CHANGE_MAP.md` §4d.
- **M1 expert review:** Visions A, B and C reviewed the live app. Their fixes are applied.
- **Tests:**
  - New: `m6n` 46/46, `m6s` 11/11.
  - Regression: `m4` 48, `m4i` e 84 · b 91 · c 91, `m1` 23, `m4j` 11, `m4b` 21, `m4c` 14, `pos` 111.
  - Typecheck and build pass.
- **M3 (controlled adaptive Project Overview on the catalog):** done (`b3a14d4`), after the owner's visual consistency correction and a review by Visions A, B and C.
- **Tests:**
  - `m6o` 22/22.
  - Regression green: `m4` 48, `m6s` 11, `m6n` 46, `m4i` b 91 · e 84 · c 91, `m1` 23, `m4j` 11, `m4b` 21, `m4c` 14, `pos` 111.
  - Build passes.
- **Galaxy readiness bug (owner-reported):** fixed and verified (`m6g` 15/15, plus a live expert attempt to break it).
  - **Root cause and test gap:** recorded in the traceability matrix (S6).
- **M4 (plain-language first-time Project):** done.
- **M5 (R-O floating onboarding):** done, after an expert review by Visions A, B and C and a fix pass.
- **Tests:**
  - `m4i` e, with an R-O check at every stage: 1440 → 109, 1280 → 104, 1024 → 104, 390 → 99.
  - Full regression green; build passes.
- **M6 (chat entry points, Context Selector, Chat Tabs):** done, after an expert review by Visions A, B and C and a fix pass.
  - Tabs list opened chats plus pinned chats and the Galaxy; Galaxy explained as "All knowledge you can access in this Project"; Projects without knowledge sorted last in the Home picker.
  - Navigator retained (not equivalent to Ask). Cross-Project stable tabs: stopped and reported as an owner decision.
  - Tests: `m6c` 9/9. Regression green: `m4i` e 1440 109 · 1280 104 · 1024 104 · 390 99, b 91, c 91; `m4` 48, `m6s` 11, `m6n` 46, `m6o` 22, `m6g` 15, `m1` 23, `m4b` 21, `m4c` 14, `pos` 111, `m4j` e 13 · b 11. Typecheck and build pass.
- **M7 (Home for established users):** done, after an expert review by Visions A, B and C and a fix pass.
  - The expert default continues the latest chat (one tile) beside Projects with status; saved layouts are never modified; new work appears in the sidebar at once.
  - Tests: `m7h` 13/13.
- **M8 (responsive and accessibility):** done, after an expert review by Visions A, B and C and a fix pass.
  - Rail below 1280; phone knowledge sheet with full focus handling; Ask Navigator icon-only below 1280 and never covering the Overview's end; stable guide target for New chat; no sideways scrolling at 200% zoom.
  - Tests: `m8r` 18/18. Full regression green (973 checks, 0 failures): `m4i` e 1440 109 · 1280 104 · 1024 104 · 390 99, b 91, c 91; `m4` 48, `m6s` 11, `m6n` 46, `m6o` 22, `m6g` 15, `m6c` 9, `m7h` 13, `m8r` 18, `m1` 23, `m4b` 21, `m4c` 14, `pos` 111, `m4j` e 13 · b 11. Typecheck and build pass.
  - `m4i` can save each stage with the guide on and off (`RO_SHOTS=1`) as review evidence.
- **M9 (feasibility, final regression, review package):** done.
  - Assessments: `M9_FEASIBILITY.md`. Post-knowledge landing stays on Settings, with one "Start a chat" step. Quick Start is feasible only as an explicit, confirmed flow. Both are owner decisions.
  - Final review (Visions A, B, C) fixes: Later-row alignment and the Galaxy title. Pre-existing items are recorded as owner decisions in the traceability matrix.
  - Package: `Desktop/Luxia/07_Final_Deliverables/2026-12-11_Luxia_RefinedR_FinalReviewPackage_V1_Review.zip`, with the separate report `2026-12-11_Luxia_RefinedR_ImplementationReport_V1_Review.md`.
- **Refined R is complete on `feature/simplified-core-ux`.** Nothing is merged into `main`, and nothing is deployed. Promoting variant e is an owner decision.
- **Independent acceptance audit (read-only):** `Desktop/Luxia/05_Implementation_Reviews/2026-12-11_Luxia_RefinedR_IndependentAcceptanceAudit_V1_Review.zip`. It is the original record and is not modified.
  - **Verdict:** accept with conditions.
  - **Findings:** 5 P1 findings (2 code, 3 documentation/test integrity) and 0 P0.
- **Phase 1 correction milestone (owner-authorised, 11 Dec 2026):** Refined R is conditionally accepted as the Phase 1 checkpoint. Only the five P1 items were in scope.
  - **P1-1 · Galaxy readiness on every route** (`App.tsx` `notReadyGalaxyProjectId`, a layout effect before the early returns).
    - Covers links, reload, Back/Forward, Chat Tabs, switching Projects and reopening.
    - A not-ready Galaxy is replaced before paint by the Project Overview at its own address (history replaced), with the standard "Add documents or data… first" message.
    - Test `m9g`.
  - **P1-2 · Keyboard-completable guided setup** (`GuidedSetup.tsx`, d and e only).
    - `handOffTabToTarget`: Tab past the card or phone sheet goes to the highlighted control; there is no loop.
    - When a step appears, focus moves to the guide, but never out of a dialog or a field with text. This runs only while the guide is visible. It watches until the guide has focus, holds it briefly against late focus restores, and stops when the user Tabs to the highlighted control.
    - `restoreFocusAfterGuide`: Escape, ×, "Add knowledge later" and completion return focus to the target, the composer or the page heading.
    - Test `m9k`.
  - **P1-3, P1-4, P1-5 · documentation and test integrity.** Traceability corrected (N3, N6, N7, S3, S5, S6, O1, H1, C1, P1, G1, gate statement). Weak assertions repaired or retired (see the traceability review notes).
- **Correction milestone results:**
  - **Full regression:** **1088 checks in 24 runs, 0 failures**, with typecheck and build passing.
    - New tests: `m9g` 13; `m9k` 34 · 34 · 33 at 1440, 1024 and 390.
    - Existing tests: `m4i` e 109 · 104 · 104 · 99, b 91, c 91; `m4` 48; `m6s` 11; `m6n` 46; `m6o` 21; `m6g` 17; `m6c` 9; `m7h` 13; `m8r` 18; `m1` 23; `m4b` 21; `m4c` 14; `pos` 111; `m4j` e 13 · b 11.
  - **Before the fixes**, on the audited code `45874fc`: `m9g` failed 5 of 13 checks and `m9k` failed 19 of 32 at 1440.
  - **`m9k` under load:** also passes with three browsers running in parallel.
  - **Original mode:** 9 screens are byte-identical to the frozen reference build.
- **Known limitations of the correction tests:**
  - `m9k` sets the chosen file on the file input, because an operating-system file dialog cannot be driven headless.
  - The Constellation type options are separate Tab stops; arrow keys are not wired. This is pre-existing and recorded as P3.

## Open issue register (from the independent acceptance audit; preserved, not part of the correction milestone)
**Status:** none of these is fixed. Each needs separate owner approval. IDs follow the audit (`08_Prioritized_Issues_P0-P3.md`).

**Promotion / merge gates (all required before variant e becomes the default or anything is merged):**
- **G-1:** executable permission tests. Cases:
  - Analyst under an Org Admin: read-only Galaxy settings; no Add, Rename or Create Vidget;
  - Member Organization pages read-only;
  - no Pipeline Admin for Members;
  - pending membership;
  - a private Data Source.
- **G-2:** Original/flag-off verification:
  - a production-style build without `VITE_CORE_UX_PREVIEW`;
  - a `LeftNav` DOM diff in Original against `8eb7095`;
  - a decision on the ungated toast de-duplication.
- **G-3:** retire variants c and d (incoherent partial mixes). **Not before owner approval.**
- **G-4:** a written promotion strategy (flip the flag vs remove the gates) and a full re-run.
- **G-5:** a short moderated session with first-time users, including a keyboard or screen-reader user.

**P2 (important; Phase 2 or a later approved milestone):**
- **Chat Tabs (Phase 2):**
  - P2-1: closing the active tab can open a chat the user never opened.
  - P2-2: the Galaxy is a closable auto-tab in every Project.
- **Phone chat (Phase 2):**
  - P2-3: phone chat conversation space (about 300px at 390, 70–90px at 320); icon-only inactive tabs; no scroll cue at 320.
  - P2-4: at 200% zoom (640×450) the chat shows no messages.
  - P2-5: the phone knowledge opener is icon-only and late in focus order; no focus ring in the dark panel inside the sheet.
  - P2-6: tab close is 20px with a mouse (24px minimum, decision 12).
- **Home:**
  - P2-7: Home "Continue chat" is below the fold at ≤1280×720; the Chat tile is 436px for one link.
- **Overview and Galaxy:**
  - P2-8: exact duplicate ask entries on the Overview (Galaxy title + Open Galaxy; Navigator card + pill); the "Also in this Project" row holds only Navigator.
  - P2-9 (ENG-DEP, platform): readiness counts Constellations whose sources are syncing, disconnected, empty or another user's private source.
  - **P2-10: Galaxy Settings still offers Create Vidget before the Project has knowledge.**
  - P2-11: Projects without knowledge are selectable in the Home picker (the requirement said not selectable).
- **Onboarding:**
  - P2-12: the guide's no-cover rule protects controls, not explanations (headings, the "Later" explanation, the form stepper, starters).
  - P2-13: Resume always detours via Home; the tour copy describes the full sidebar while 1024 shows the rail. (Escape focus loss was fixed in this milestone.)
- **Accessibility:**
  - P2-14 (ENG-DEP, design system): text-only scaling is not supported (px type, root fixed at 16px).
- **Galaxy naming and chat (Phase 2):**
  - P2-15: the Galaxy panel shows a hard-coded "1000 constellations".
  - P2-16: at least six labels for one Galaxy (decision 9).
  - P2-17: the Create Chat modal asks for a type every time and shows a disabled Project field.
- **Sidebar (Phase 2):**
  - P2-18: the 1024 rail has no Recent or Projects list.
- **Catalog:**
  - P2-19: "Outputs & Dashboards" overlaps the Dashboards catalog family (decision 1).
- **Tests:**
  - P2-20: test coverage gaps — CSV and Database journeys; deep links in chat; reload; rename and delete sync; keyboard Tab order beyond onboarding; permission negatives.
- **Pre-existing, needs users:**
  - P2-21: the first Data Source defaults to "Organizational" inside guided setup, unexplained.
- **Overview layout:**
  - P2-22: equal-height rows leave 100–182px blank in some cards.

**P3 (optional):**
- N3: 36px rows vs 40px.
- N6: rail popover untested.
- "View settings" for read-only roles (decision 13).
- Picker wording: "No knowledge available" → "No knowledge yet".
- Later row: "Recent activity" sits under "start working once…"; "Vidgets" is jargon; "More" gives no hint of its contents.
- "Skip to content" is the second Tab stop.
- A collapsed guide bar stays collapsed for the rest of the journey.
- The Organization group is noise for first-time Members.
- Pre-existing: Rename is shown to Analysts in Original/b/c; the preview banner covers phone controls.
- The Constellation type options have no arrow-key support.
- The package "first-time" screenshot says "Welcome back" (a test-helper artefact).

**The 13 owner decisions, with the PM's recommendations (all open):**
1. O5 catalog types: none new; align Outputs & Dashboards naming later.
2. Cross-Project tabs: keep tabs Project-scoped.
3. G4 landing in chat for first-time owners: a gated experiment, with users.
4. Q1 Quick Start: not now.
5. Phone chat header: make it compact within the breadcrumb requirement (Phase 2, high).
6. Visible Knowledge label: in the header (Phase 2).
7. "You were added to Project X": only on real membership events.
8. Promote e: not yet; gates G-1 to G-5.
9. One Galaxy name: "Galaxy" inside a Project, "Galaxy · <Project>" outside it.
10. Phone tabs: an "N open ▾" switcher.
11. Home Projects tile vs sidebar: keep both; follow up with users.
12. Tab close target: at least 24px hit area (Phase 2, or a small fix).
13. "View settings" for read-only roles.

**Phase 2 (Chat Environment & Left Sidebar Refinement):** pending. The owner will add Sidebar interaction, visual-quality and first-time terminology requirements before authorising planning. The full brief and wireframe are preserved verbatim in the audit ZIP (`10_Pending_Phase2_Brief/`).

## Review folder and file management (Desktop/Luxia, from 11 Dec 2026)
- **Structure:** `00_START_HERE` (README, FILE_INDEX, MOVED_FILES), `01_Project_Requirements`, `02_UX_Expert_Audits`, `03_Design_Proposals`, `05_Implementation_Reviews`, `07_Final_Deliverables` and `08_Archive`.
  - `04_Approved_Designs` is created only when the owner approves a design in writing.
  - `06_Testing_and_Validation` is created only when a test report is exported.
- **Naming:** `YYYY-MM-DD_Luxia_Area_DocumentType_Version_Status.ext`.
  - Status words: Proposal, Review, Delivered, Approved (only after written approval), Superseded.
- **New deliverables:**
  - Milestone and implementation reviews go to `05_Implementation_Reviews`.
  - The final Refined R review package goes to `07_Final_Deliverables`.
  - Update `00_START_HERE/FILE_INDEX.md` each time.
- **Housekeeping:**
  - No extracted copies next to ZIPs, and no duplicate archives.
  - Delete test screenshots and temporary builds after each milestone.
  - The validation helper (`validation/lib.mjs`) now removes its temporary Chrome profile on exit. These profiles had grown to about 95 GB.

## Temporary artifacts and disk space (permanent rules, from 11 Dec 2026)
Temporary Chrome profiles from the validation helper once reached about 95 GB (815 folders). To stop that recurring:
1. **Use the shared helper.** Every browser check uses `validation/lib.mjs`. It removes its `lx-cux-*` profile on a normal exit, a failure, Ctrl+C or a timeout signal, and sweeps profiles left by crashed runs (older than 3 hours) when it starts. Do not launch headless Chrome by hand with a new user-data dir.
2. **Clean up after a run, narrowly.** No broad `pkill`. Stop only the browser processes and profiles that belong to the specific run: match its own `--remote-debugging-port` and its own `lx-cux-*` profile. Never touch the owner's own Chrome or other projects.
3. **Keep only unique evidence.** Test screenshots and temporary builds go in the session scratchpad and are deleted after each milestone. Only screenshots that belong in a review package are kept, once.
4. **No duplicates.** Never leave an extracted folder next to its ZIP, and never create a second archive of the same content.
5. **Check disk space after each milestone.** Run `df -h /` and report it if free space falls below 20 GB.
6. **Desktop deliverables.** Follow the Desktop/Luxia structure and naming (see "Review folder and file management"), and update `00_START_HERE/FILE_INDEX.md`.

## Branch, approval and release policy (permanent, owner instruction of 11 Dec 2026)
1. **One branch.** All approved implementation work continues on `feature/simplified-core-ux` in the existing local repository: Phase 1 corrections, Phase 2 Chat Environment & Left Sidebar Refinement, and later refinements. No other implementation branch, repository or worktree without explicit owner approval. All checkpoints and approved versions are preserved.
2. **`main` is protected.**
   - No merge into `main`; no modifying, pushing to, rebasing or resetting it.
   - No production deployment of the feature branch.
   - Variant e is not promoted to the default production experience.
   - Approval of an audit, design proposal, milestone, phase or review package is **not** merge authorization. Only a separate, explicit final merge instruction from the owner authorizes a merge.
3. **Development workflow:**
   - Implement only approved changes and test each completed milestone.
   - Commit and push to the feature branch, and verify that local and remote match.
   - Preserve checkpoints; maintain the handoff and engineering change documentation.
   - Follow the temporary artifact and disk-space rules.
   - Read-only audits and planning tasks stay read-only with respect to application source code.
4. **Final Release Preparation is a future, separately requested phase** after the owner approves the complete product. It prepares a clean, engineering-ready version.
   - **Remove, where unnecessary:**
     - Claude-specific instructions and temporary agent files;
     - AI-generated attribution and AI-related comments;
     - temporary audit scripts and screenshots;
     - debugging artifacts;
     - experimental or abandoned code;
     - preview controls and development-only interfaces;
     - redundant files and unused code;
     - temporary dependencies, where safely removable;
     - unnecessary development documentation.
   - **Preserve:** legitimate attribution, third-party licenses and required notices, useful engineering documentation, functional tests, and everything the approved functionality needs.
   - **Never, without separate explicit approval:** unrelated refactoring; rewriting Git history, squashing commits, removing historical attribution or force-pushing.
   - **Before any merge:**
     - propose a safe release strategy that keeps the development checkpoints and delivers a clean codebase;
     - fully verify the cleaned version (regression, visual, responsive, accessibility, permissions);
     - the owner reviews and approves that exact version.
5. **Now:** Final Release Preparation has **not** started. No premature cleanup of the active development environment.

## Phase 2 · Chat Environment & Left Sidebar Refinement (owner-approved, 11 Dec 2026)
- **Approval.** The owner approved the Phase 2 design direction and the eight-milestone plan from the Phase 2
  Expert Review (`Desktop/Luxia/05_Implementation_Reviews/2026-12-11_Luxia_Phase2_ChatEnvironmentSidebar_ExpertReview_V1_Review.zip`),
  starting from `b0d7eef`, in AUTO mode. Approval of Phase 2 is **not** merge authorization.
- **Owner decisions (binding):**
  - D14: keep existing permissions; no new ownership or authorization rules; defer backend-dependent changes.
  - D15: four recent chats under the current Project plus easy access to all chats; every conversation stays reachable.
  - D16: remove the Project step from the in-chat knowledge picker; keep it on Home.
  - D17: one Galaxy terminology, without removing existing legitimate naming capabilities.
  - D18: per-user persistence of Project order and expansion; switching Projects must not reorder or scroll the list unexpectedly.
  - D19: the Galaxy has a tab only when explicitly opened.
  - D20: compact header; breadcrumb position and hierarchy unchanged.
  - D21: responsive rail behaviour that respects a manual user choice.
  - D22: Close all tabs, clearly distinguished from deleting conversations.
  - D23: Explore Luxia stays where it is.
  - First-time "Constellation" terminology refinement approved.
- **Mandatory: sidebar navigation simplicity** (owner instruction, binding acceptance criterion):
  - users always understand their current Project, page and conversation;
  - Project switching is predictable and never reorders navigation unexpectedly;
  - navigation and expand/collapse are clearly different;
  - the current Project, recently opened Projects and recent conversations have distinct roles;
  - Find a Project is immediately discoverable and reaches every Project;
  - management controls do not clutter everyday navigation (progressive disclosure);
  - icons, labels, indentation, spacing and active states show one consistent hierarchy;
  - efficient with many Projects and conversations; collapsed, expanded and phone states follow one model;
  - no new navigation layers, duplicated controls or competing entry points.
  Every milestone review must state whether navigation became simpler or more confusing for first-time and
  experienced users. If an approved feature adds needless complexity, prefer clarity and propose a simpler
  alternative. Passing tests alone never makes the sidebar complete.
- **Milestones:** P2-M1 safety & integrity · P2-M2 sidebar behaviour & Find a Project · P2-M3 sidebar visual
  quality & rail · P2-M4 conversation management · P2-M5 chat environment · P2-M6 phone, zoom, responsive ·
  P2-M7 first-time terminology · P2-M8 regression, independent review, package. Gating: variants c, d, e
  (`refinedChatUx` in `App.tsx`; the unified sidebar is c and e only). Original and b unchanged.
- **Status:** see "Phase 2 progress" below and §10.

### Phase 2 progress
- **P2-M1 · safety & integrity: done.** See `ENGINEERING_CHANGE_MAP.md` §4e.
  - Unsaved Capsule edits: the Capsule registers its dirty state with the leave guard
    (`whenUnsavedNavigationAllows` and Back/Forward). Every exit asks "Discard unsaved Capsule changes?"
    (Keep editing / Discard and leave): tab switch, new tab, closing the active tab, sidebar, Recent, header
    Settings and breadcrumbs, Capsule knowledge change and settings link, Back and Forward.
  - Focus is never left on `<body>` after navigation or closing a tab: it moves to the active tab (chat pages)
    or the page heading. Focus is never moved when it is still on a live element.
  - Tab menu: a real menu (right-click, Shift+F10, the Menu key) with Rename, Pin tab / Unpin tab, Close other
    tabs and Close tab; the no-op Duplicate is gone (refined variants; Original keeps its menu).
  - The Galaxy has a tab only once opened (D19). Closing the active tab selects its left neighbour, else the
    right one, else the Project's Chats page.
  - Close other tabs keeps pinned tabs and offers Undo; nothing is deleted.
- **P2-M1 independent review (AI, Vision A/B/C lenses): accept with fixes.** Fixed after the review:
  - the composer knowledge picker is guarded in the same Project too;
  - phone: closing the knowledge sheet keeps the Capsule (and an unsaved edit) mounted instead of discarding it;
  - Keep editing returns focus to the control the user activated; Escape in tab rename returns focus to the tab;
  - "+" and sidebar New chat (inside a Project) open the Create Chat form without asking; the guard asks only
    when a chat is actually created or reused;
  - one term in the dialog: "Discard unsaved Constellation changes?";
  - toast "Tab closed. The chat is kept."; a reason on a disabled "Close other tabs".
  - **Not done, by decision:** "Save and leave". The prototype's Save is simulated (nothing persists after
    leaving), so the option would promise something the prototype cannot keep. Recommended for production.
  - Remaining P3 (shared dialog): on phones the destructive button stacks above "Keep editing" (shared
    `DiscardChangesDialog` layout, used across Luxia; not changed in this milestone).
- **P2-M2 · sidebar behaviour & Find a Project: done.** See `ENGINEERING_CHANGE_MAP.md` §4e.
  - The Project list has 4 rows everywhere and keeps its order while the user moves between listed Projects; the
    current Project opens in place and stays in view. A Project opened from Find is inserted at the top.
  - Visit order and expansion are remembered per user (D18).
  - **Simpler alternative applied (owner to confirm):** only the current Project has an expand chevron; other
    Projects are not expandable in place. Reason: several expanded Projects would create the uncontrolled,
    deep list the simplicity criterion forbids, and expanding another Project's pages would mix two Projects'
    navigation. Per-Project, per-user memory of the expansion is kept.
  - Latest 4 chats under the current Project's Chats row (D15). Known trade-off for review: the same chat can
    also appear in Recent (Recent stays a stable, cross-Project history; only one row is ever current).
  - Find a Project: overlay, no caps, counts, Recently opened, keyboard, wrapping long names.
- **P2-M2 independent review (AI): accept with fixes.** Fixed (in the P2-M3 checkpoint):
  - Galaxy pages mark the Project's Galaxy row as current (not the Recent row): one rule for every Project page;
  - section search buttons in the Project's pages appear only on hover or focus, and not in the phone drawer
    (less clutter; "Constellations" no longer truncates on phones); counts and chevrons stay;
  - the Find panel over the page is a named, non-modal dialog ("Find a Project");
  - Find a Project shows a role only when it adds information (not for plain Members), so names stay on one line.
  - Rail findings (Find uses the Project icon; 18 icons; More and Organization spelled out) were already
    addressed by P2-M3.
  - Kept, by decision: the same chat may appear under the current Project and in Recent (Recent stays a stable
    history; only one row is current); Projects opened from Find push the last listed Project out (4 rows).
- **P2-M3 · sidebar visual quality & rail: done.** One icon set and line weight; idle 600 / current path 700;
  2 px row gaps; a rail of at most 15 icons with Recent, More and Organization menus (Recent has its own history
  icon so it is not confused with a Project's Chats); tooltips on hover and keyboard focus; the rail follows the
  window across 1280 px until the user chooses (D21).

- **P2-M3 independent review (AI): accept with fixes.** Fixed (in the P2-M4 checkpoint):
  - rail: exactly one current icon (Recent is highlighted only on All conversations); the current Project's icon
    gets the parent tint; menu icons (Recent, More, Organization) carry a small caret;
  - rail follows the expanded model for first-time users: Find a Project only with more than one Project, a
    "Create your first Project" icon when there are none, Recent only when there are conversations; Find's empty
    text no longer uses template copy;
  - chats listed under the open Project are not repeated in Recent (one place per conversation on screen; also
    keeps Find a Project and the global sections higher at 1280 × 720);
  - Recent truncates the Project label before the conversation name; 2 px between the Project row and its pages.
  - Not changed: 1–2 px optical nudge of glyphs (preference); two-line wrapping of long names in Find (approved E3
    design: the distinguishing end of a name stays visible).
- **P2-M4 · conversation management: done.** One ⋯ menu per conversation row (hidden at rest): Rename (inline),
  Pin/Unpin, Delete chat… under the existing rule (D14, no new permissions); Close all tabs in the Open tabs menu
  (D22); 24 px tab close target; tabs keep a readable title (min 96 px). **Simpler alternative applied:** instead of
  a second "+N ▾" overflow menu, the existing Open tabs menu shows the open-tab count when tabs are out of view.

- **P2-M4 independent review (AI): accept with fixes (no P0/P1).** Fixed (in the P2-M5 checkpoint):
  - **Simpler alternative applied:** the sidebar row menu is Rename · Delete chat… only. "Pin" pinned a *tab*
    and was invisible in the sidebar (ambiguous, sometimes no visible effect); pinning stays in the tab menu
    ("Pin tab"). Galaxy rows have no menu (one Galaxy name; renaming stays in Galaxy Settings).
  - phones: the row menu opens below the row instead of covering it;
  - leaving the rename field saves a valid name (was silently dropped);
  - the Open tabs button shows how many tabs are not shown ("+2"), not the total; Close all tabs says when pinned
    tabs stay;
  - Delete is offered only where it can succeed: the existing rule and not the user's last usable chat; the header
    hides Delete in the same cases (one presentation everywhere; no permission change).
- **P2-M5 · chat environment: done.** Knowledge-only picker in chats (D16; Home unchanged); Capsule names the
  Constellation as plain text and has no second settings link; "View settings" for fully read-only roles; Galaxy
  panel titled "Galaxy" with the real count (D17: names and renaming kept); Create Chat shows a fixed Project as
  text. Header layout B was already in place.

- **P2-M5 independent review (AI): accept with fixes (no P0/P1).** Fixed (in the P2-M6/M7 checkpoint):
  - the Galaxy header says "View settings" unless the user can configure the Project (Constellation knowledge rights
    no longer decide the Galaxy label; labels only, no permission change);
  - leaving a sidebar rename with an invalid name keeps the field open with its message;
  - the phone "+N" open-tabs button fits its reserved space (no overlap with the tab).
  - **Open for the owner (not changed, permissions/naming):**
    - any Project member can rename a Galaxy from its header while Galaxy Settings is read-only for them
      (existing behaviour, also in Original mode; D14 forbids permission changes in Phase 2);
    - the Galaxy page title shows the Galaxy's own name ("Galaxy name 01") while the tab and panel say "Galaxy"
      (D17 keeps the naming capability); decide whether the tab should show the name.
  - Not changed (preference): three Rename entry points (header pencil, sidebar ⋯, tab menu); the in-chat picker's
    three-sentence helper text; the chat trigger still shows "Project / Constellation" (its accessible name says
    "Change knowledge").
- **P2-M6 · phone, zoom & responsive: done.** Labelled Knowledge button in the header row (early in the focus
  order); Constellation Settings in ⋯ on phones; breadcrumbs in place on one line; active tab plus "+N"; knowledge
  chip in the composer's controls row. 390 × 844: ≥ 330 px for messages; 320 × 640: ≥ 150 px; 640 × 450: the
  conversation area is visible (was none).
- **P2-M7 · first-time terminology: done.** Copy only (approved table): "Add your documents or data", one
  definition of Constellation in the form, "Your first Constellation is ready" (no duplicate toast), first chat
  names its Constellation, Capsule tip names the Capsule. No new step, paragraph or interaction.

- **P2-M8 · final regression, independent review, package: done.** Three blind AI reviews of the finished
  Phase 2 (Vision A accessibility/first-time, B simplicity/graphics, C IA/permissions/feasibility): all **accept
  with fixes**, no P0. Fixed before delivery:
  - **P1 (B, C):** the latest chats under the Project (and Recent) no longer reorder under the pointer: while the
    pointer or keyboard focus is in the sidebar, conversation rows keep their order; recency applies afterwards.
  - **P1 (B):** Find a Project is the first row of the Projects group (always in view at 1280 × 720; same order as
    the rail).
  - **P1 (A):** Delete chat… moves focus into its confirmation (the menu no longer pulls focus back).
  - **P2:** tab rename returns focus to the tab; a page title per page ("<heading> · Luxia"); Back/Forward never
    inserts a Project into the 4 rows (only an explicit open does); the current row has a clear accent (inset bar,
    stronger fill) distinct from hover; a programmatically focused page heading shows no ring.
  - **P3:** Recent removes the chats listed under the open Project before its 6-row limit.
  - The Galaxy tab seen in a fresh chat of Project 02 is a seeded *pinned* Galaxy (`galaxy-02`, pinned), so it keeps
    its tab by design (D19 holds).
  - **Open for the owner** (not changed): Galaxy header rename allowed for every member while Galaxy Settings is
    Owner/Manager-only (all three reviewers suggest gating it with the existing `canEditGalaxySettings`); chat
    Delete/Rename have no creator rule (pre-existing; needed before production); the rail choice is stored per
    device, not per user; Galaxy title vs "Galaxy" tab (reviewers: keep, but give the tab an accessible name with the
    Galaxy's name).

## Phase 3 · Navigation redesign, Model C "One Project workspace, two finders" (owner-approved, 12 Dec 2026)

Owner approval of the Navigation UX Review (`03_Design_Proposals/2026-12-12_Luxia_Phase2_NavigationUXReview_V1_Review`).
Branch `feature/simplified-core-ux`, from checkpoint `8b7386a` (kept in history). Preview variants c and e (the unified
sidebar). No new branch, merge, deployment, variant promotion, backend, permission or Tools & Agents change; no
final release cleanup. Stop after the final implementation review.

**Owner decisions (approved):**
- Model C replaces the persistent Project list. Switching a Project takes two actions (open the switcher, choose).
- The switcher keeps the last Project on Home, while Home must stay clearly global and unfiltered.
- Returning to a Project restores the last valid, accessible page or conversation; otherwise the Overview.
- Four recent conversations and complete access to All conversations.
- The dark search panels are retired in favour of one shared finder.
- Find a chat and All conversations are complete within the existing accessible conversation data.
- No sidebar gradient, decorative background or left-edge inset selection.
- Galaxy name in tab tooltips; a discoverable active-tab menu; one Rename mechanism.
- Permissions are preserved. Galaxy rename authorization and chat ownership rules are deferred.

**Design rules:** the existing Luxia design system; stable positions; restrained type; simple selected states; no new
ornaments; accessible focus rings; the switcher reads as a control; Find a chat is a labelled primary action;
an outside press never activates the page; no needless confirmations, paragraphs or routine toasts. The knowledge
selector must describe the real effect of switching (an empty chat changes knowledge in place). Galaxy text refers to
accessible knowledge only.

**Milestones (doc 08 of the review):**
- N1 outside-press fix and evidence fixes;
- N2 visual state reset;
- N3 shared finders;
- N4 complete conversation discovery;
- N5 stable sidebar architecture;
- N6 return to the last place;
- N7 rail and phone parity;
- N8 chat environment refinements.

### Phase 3 progress
- **N1 · outside press (done, `4100712`):** a press outside the Find a Project overlay or a section search panel
  only closes it. The press and its click are consumed (`navigation/consumeOutsidePress.ts`, used in `LeftNav.tsx`).
  Tests: new `p3n1.mjs` (presses on a real Chat link; Escape; non-scrolling click), plus a `p2m2` assertion.
  `lib.mjs` `click(sel, { scroll: false })` clicks without `scrollIntoView`.
  **Evidence correction (Phase 2 package):** `AFTER-04`/`AFTER-05` show no Project switch. The script clicked a
  Project 02 row that the 4-row list no longer had. This was a capture and documentation defect, not a product
  defect; the review recaptured A → B → A with verified identities. Sidebar scroll offsets recorded with the old
  scrolling click are capture artefacts.
- **N2 · visual reset (done, `56864b5`):** the selected row is a flat `rgba(255,255,255,.12)` tone (hover `.06`),
  with no inset bar. The unified sidebar uses the solid `#110B24` surface, with no gradient and no star decoration.
  Original mode keeps its own surface. Weights stay on the design-system steps (idle 600, current 700): the Luxia
  type scale has no 500 ("medium" maps to 600).
  Tests: full regression on the Phase 2 matrix plus `p3n1`: **1244 checks in 31 runs, 0 failures**. `m4i` e ran as
  PDF at 1280 and 1024 in this run. Original mode 9/10 screens byte-identical; one differs by 3 pixels (render
  noise). `m5s` is retired (superseded before Phase 2) and not part of the suite.
- **N1/N2 review fixes (`83ac6a6`, Vision B: accept with fixes):**
  - The outside press is now blocked until its click arrives or the next press begins, which covers touch taps and long presses.
  - The selected tone is 0.16, focus returns to the trigger, and the update dot's halo matches the surface.
- **N3 · shared finders (`565d005`):** `navigation/ResourceFinder.tsx`.
  - One light, anchored finder. It is modal (an outside press only closes it), starts in its search field, lists every match with a count line and closes with Esc or ×. On phones it is a full-height sheet.
  - Find a Project lists Recently opened, then All Projects A–Z with each role. Find a chat covers every accessible conversation; its scope is All Projects or the current Project, with a footer link to All conversations. Names matching the whole query rank first.
  - Tests: `p3n3`.
- **N4 · complete All conversations (`ba4a856`):**
  - In the unified variants, `App.tsx` `allConversationWork` lists the recent work, then every other saved, accessible chat or Galaxy conversation, within membership and access rules and excluding archived Projects.
  - The Home Continue tile and Original mode keep the recent list.
  - Tests: `p3n4`. Example: "Chat name 11" (Project 04, never opened) is found and continued at its own Project route.
- **N5 · Model C sidebar (`113eea6`):**
  - The Project list, its session order and insertion, the chevrons, the nested chats, the row counts and the hover section searches are removed.
  - New: the switcher (name, role, "Switch"), which opens Find a Project, plus the fixed Project pages, Recent chats (4), All conversations and the global pages.
  - Home keeps the last Project ("Last opened", via `sidebarLastProject`) with no page selected. Its page rows open that Project (`handleProjectNavSection(section, projectId)`).
  - Bulk chat delete moved to the Project's Chats page ("Select" in `ProjectLibraries.tsx`), using the existing rule and its single confirmation.
  - Tests: `p3n5`. Updated openly for the retired list: `p2m2` (list, insertion and expansion sections removed), `m6n`, `m6s`, `m6g`, `m6c`, `m7h`, `p2m1`, `p3n1`, `p3n3`.
- **N6 · return to the last place (`93926cb`):**
  - Per user and per Project, the app remembers the last page or chat (`luxia-sidebar-unified:v1:<user>:project-places`) and restores it only while valid; otherwise it opens the Overview.
  - The guard runs first. No routine toast.
  - Tests: `p3n6`.
- **N7 · rail and phone parity, plus N3–N5 review fixes (`bb872d4`, Vision C: accept with fixes, no P0):**
  - **Rail:** same order as the full sidebar. The Project tile names the Project in its tooltip and accessible name, and Recent chats is a menu that is hidden while empty.
  - **Fixes:**
    - More's open state is one choice per user, so nothing reflows on a switch.
    - The switcher's accessible name is shortened.
    - On the phone sheet, the Back and scope targets are 44 px; arrow keys move between scope options.
    - An empty Find a chat says so.
    - Archived Projects stay out of All conversations.
    - Dead code is removed.
  - Tests: `p3n7`; `p3n5` (switching with More open); `p2m3` (rail names).
- **N8 · chat environment:**
  - The composer's knowledge control names only the knowledge.
  - The picker gives one exact sentence: "Switching starts a new chat…" when the chat has messages, or "…no messages yet, so its knowledge changes in place" when it has none. The second explanatory paragraph is gone, and the Galaxy option reads "All knowledge you can access in this Project".
  - The active tab has a visible ⋯ (Tab options). Rename in the tab menu opens the heading's editor: one Rename editor, one rule (`renameChat`).
  - Galaxy tabs carry "Galaxy: <name>, <Project>".
  - Tests: `p3n8`.
- **Corrected own diagnosis:** a page "lock" after "Close other tabs" turned out to be the tab menu staying open, because the item was disabled (all other tabs were pinned). That is intended Phase 2 behaviour, so it was not changed. The tab-menu change I had tried was reverted.
- **Open (owner):** Galaxy rename authorization and chat ownership rules stay deferred, as decided. Organization pages remain visible to Org Members (pre-existing). At 1280×720, All conversations sits below the fold (Recent is visible, and the column scrolls without moving rows).

- **Final reviews (three blind AI reviews; no human or real-user validation):** Vision A, B and C all gave "accept with fixes". No P0.
  - **Vision C P1:** N8 had changed the Original knowledge-menu wording without a gate. Fixed and covered by `p3n8`, which now opens the Original menu and checks its text.
  - **P2s fixed:**
    - bulk delete now counts and deletes only the visible selection;
    - "Create your first Project" is a full row (44 px on touch);
    - the Create Chat Galaxy text names accessible knowledge;
    - Recently opened falls back to the Projects of recent conversations;
    - the finder's scope line is announced.
  - **Fix commit:** `afd61be`.
  - **Not changed, and why:**
    - **Vision B, "Recent doesn't show opened chats":** not reproduced. Recent updates once the pointer and focus leave the sidebar, which is the owner's "nothing moves under the pointer" rule. Chats opened by typing a URL have no session activity in the prototype.
    - **Fold at 1280×720:** All conversations and the global pages sit below the fold. The column scrolls, but no row moves. Left for the owner.
    - **Tab-menu Rename:** clicks the heading's editor after the tab switch. It works but is fragile; production should call the editor directly.
    - **Recorded for real-user validation:** whether Home reads as filtered when the last Project is shown, and the cost of the extra switching action.
- **Final checkpoint:** `afd61be`. Full regression 1318 checks in 37 runs, 0 failures. Original mode 10/10 screens byte-identical, plus the Original knowledge menu checked in `p3n8`. Type check and build pass.


## Phase 4 · v3.1 Left Sidebar (owner-approved, 12 Dec 2026)

Owner approval of the S0–S6 plan for the v3.1 Left Sidebar (`03_Design_Proposals/2026-12-12_Luxia_ClaudeInspiredSidebar_FinalRecommendation_V2`:
model `04_…v3.1`, matrix and roadmap `07_…v3.1`, frames F01–F19). Implementation approval for the Left Sidebar only; not final
product approval and not authorization to merge. Branch `feature/simplified-core-ux`; preview variant e (and c, which shares
the unified sidebar). No new branch, `main` change, merge, deployment, variant promotion, backend, permission or Tools &
Agents change, and no release cleanup.

**Owner conditions (binding):** preserve the original Secondary Sidebar and its identity; keep Project selection,
switching, browsing and conversation search simple; the quick switch must not make the Projects panel harder to reach;
Chat Tabs, Chat interface, Typing Bar, Knowledge Selector, Capsule, Home and Project pages unchanged; shared extraction
verified visually and behaviourally in Original mode; auto-opened Chats panel must not needlessly cost conversation space
and stays closable; new routes serve existing pages only; rewritten tests keep their guarantees; reviews, visual,
accessibility and regression gates; commit and push each verified milestone.

**Owner decisions taken as approved (v3.1 open items 7–10c):** the PROJECT header opens the quick switch; the Your Projects
shortlist replaces "Last opened"; the Secondary Sidebar usability changes; compact 32 px rows below 800 px height; the rail
shows the Projects icon with a tooltip; the "Your Projects" overline.

### What was built (preview only; Original mode unchanged)
- **Three zones** (`UnifiedSidebar.tsx`): top fixed (New chat with its target caption, Find a chat ⌘K, Home); middle
  scrolling (YOUR PROJECTS shortlist of up to 5 plus All Projects with its count, or the PROJECT header with all eight pages
  and › panel toggles; then RECENT CHATS with only the rows that fit, max 5, else one "Recent chats" row, and View all);
  bottom fixed (Data Sources, Tools, Explore Luxia, Organization). Scroll cue (fade and hairline) only on overflow.
- **Visual system:** 36 px rows (header 44 px), 32 px below 800 px height (header 40 px), 44 px on touch; one filled row at 0.12 across
  sidebar and panel; parents brighter, unfilled; overlines cyan 0.65; `luxia-type-nav-item` 14/20 (weight 500 requested,
  Nunito 500 not loaded because 71 existing usages would change Original; renders 400), selected 600.
- **Quick switch** (dark `ResourceFinder` on the nav gradient with a 5 % lift, 264 px, rail 300 px, phone sheet): Recently opened and Pinned, ✓ on the current
  Project, searches every Project (top 8, "See all N matches" hands the query to the Projects panel), Browse all Projects ·
  N, New Project. Modal: an outside press is consumed; Esc returns focus to the header.
- **Original Secondary Sidebar in the preview** (`LeftNav.tsx`): Projects, Constellations, Chats, Dashboards, Vidgets,
  Pipelines panels, one at a time, open after a pick, × / Esc / the › close them. From 1200 px they sit beside the
  sidebar (content pushed, never covered); at 1024–1199 px they open over the page (v3.1 §7) and an outside press closes
  them without activating the page. They keep the original surface (nav gradient + lift) and add a count and a scope line. Projects panel: Pinned / Recently opened / All A–Z,
  names wrap, "role · resumes in ‹place›", ✓ current, New Project; a pick resumes the last place (v3.1 change from the
  original Overview path). Chats panel: Galaxy first, Pinned, Today / Previous 7 days / Older, "Constellation · time",
  Draft, Select (existing bulk delete).
- **Chats auto-open restored** (`App.tsx` `ENABLE_WORKSPACE_DEFAULT_LAYOUT`): in a chat at ≥1200 px the rail and the Chats
  panel with the current chat (the original layout); it never takes focus; closable; the close holds for the session.
- **Find a chat** (new panel kind `findchat`, original panel language): top row or ⌘K/Ctrl+K; focus in search; newest first
  grouped by time, time-first captions; count; ↑↓/Enter; scope radiogroup All Projects / current Project; "See all in All
  conversations"; Esc restores the previous panel and focus; an outside press is consumed (temporary search).
- **Routes (preview only):** `/projects` (existing Projects page) and `/conversations` (existing All conversations);
  Back/Forward work; Original routing unchanged.
- **First-time users** keep the expanded sidebar at 1024–1279 px; returning users get the rail.
- **Rail:** New chat · Find a chat · Home · Project tile (tooltip "name · role — Switch Project", opens the quick switch) ·
  eight page icons (collections open panels; an open panel makes its icon the unfilled parent) · Data Sources · Tools ·
  Explore · Organization menu (with caret).
- **Keyboard:** skip link first; ↑/↓ between rows (sidebar and rail), → opens a row's panel, Shift+F10 opens a row's ⋯
  menu; panels keep ↑↓ between search and rows.

### Real defects found and fixed during verification
- 1280×720: Members & Roles was half-clipped (header 44 → 40 px compact, compact overline spacing).
- Rail: the current chat's page row lost its selection when that chat was in the Recent data (the rail shows no Recent).
- Find a chat had lost the consumed outside press when the panels became inline.
- Drawer: View all was below 44 px.
- Rail: the Organization menu caret was dropped in the rewrite.
- View all had no accessible name beyond "View all" (now "View all conversations").

### Independent milestone code review (fresh read-only agent; AI review, not human)
No leak into Original mode found; routes preview-only; lists use already-filtered data. Findings and disposition:
- P1 Find a chat close restored the auto-opened Chats panel as a manual one and moved focus into it → fixed: the restored panel keeps its origin and focus returns to the Find a chat trigger (p4s4).
- P1 two filled rows while Find a chat is open → fixed: Find a chat carries the selection; Recent / page / Home rows become the unfilled parent (p4s4).
- P1 panel surface changed to flat #110B24 → fixed: panels and the quick switch keep the original nav gradient with the lift (v3.1 §5; condition 1) (p4s3).
- P1 panels inline at every width → fixed: overlay at 1024–1199 px (v3.1 §7), page width kept, an outside press closes it without activating the page (p4s3).
- P2 fixed: Draft badge memo dependency; "See all N matches" with the Projects panel already open; rail quick-switch hand-off focus (header ref on the rail tile); Find a chat row aria-expanded/aria-controls; ⌘K ignored inside dialogs and when already handled; first-time decided once per user (creating the first Project no longer collapses the sidebar); opening the quick switch closes the Projects panel first (v3.1 §3); modifier-click on panel links opens a new tab.
- P2 not changed: skip link heading lookup (the app has no <main>; the first h1 is the page heading — verified).

### Rewritten tests (condition 8: guarantees kept, each change listed)
- p2m1: Find a chat helper now drives the Find a chat panel (was the popover finder); Galaxy row clicked by data-sidebar-section (in a chat at 1440 the sidebar is the rail, no visible text). Assertions unchanged.
- p2m4: after entering a chat the test expands the sidebar (the original default layout collapses to the rail with the Chats panel); one new check that this is possible. Assertions unchanged.
- m6s, m6g: create the first Project with "Create your first Project" (the + beside PROJECT is retired; New Project lives in the quick switch and Projects panel). Assertions unchanged.
- p2m2: rewritten onto the Projects panel (complete list, count, keyboard, Esc→trigger) and the quick switch (no page movement, outside press consumed, Esc→header, Recently opened persisted, phone sheet). "Page does not move" now applies to the quick switch; the Projects panel pushes content by design (original Secondary Sidebar, owner condition). Added: Browse all Projects one step away; shortlist includes the last Project.
- p2m3: weights now v3.1 (idle 500, current + PROJECT header 600; was 600/700), icon box 18 px (was 16), gaps measured on the Project pages, rail menus = Organization only (Recent and More menus retired by v3.1; the rail's conversation list is Find a chat, checked end to end), Project tile opens the quick switch, D21 checked on a Project page (a chat keeps the rail at ≥1200 by the original default layout), first-time user at 1100 = expanded sidebar (v3.1 rule). Every former guarantee (one weight rule, one icon system, 2 px, one highlighted rail icon, tooltips on focus, no native titles, Organization menu, D21, first-time no empty sections) is kept.
- m6n: "no flyout triggers" → one Project selector plus labelled › panel toggles that report state (v3.1 restores the original panels); More group checks → all eight pages visible (More retired by v3.1); keyboard check now on a › (opens a panel without navigating); recent use via the quick switch; All conversations via View all (now named "View all conversations"; route /conversations); 1280×720 → header and eight pages fit, Recent reachable with a scroll cue (v3.1 approved: Recent one scroll away at 720); Find a Project → quick switch (aria-expanded, focus, filter, pick resumes); rail in a chat → one current row across rail and Chats panel; touch → panel toggles visible and 44 px.
- m6c: Find a chat helper → panel; reopen a closed chat from the Chats panel (beside the rail in a chat) or Recent; one added check that the chat is still listed.
- m7h: Find a chat helper → panel; Projects reachable on Home → shortlist + Projects panel (was the switcher finder); New Project from the Projects panel (the + beside PROJECT is retired).
- m1: the other Project's chat is opened from the Find a chat panel (in a chat at 1440 the sidebar is the rail); the switcher's Project name is read from its accessible name on the rail. Assertions unchanged.
- m8r: no test change; real defect fixed (drawer View all is now 44 px).
- p3n1: surfaces → quick switch (PROJECT header) and Find a chat panel; real defect fixed: Find a chat now consumes an outside press (v3.1 §4c) — it had lost that when the panels became inline. Assertions unchanged.
- p3n3: rewritten onto the v3.1 surfaces (Projects panel; quick switch; Find a chat panel). Same guarantees: labelled entries, titled surface with scope, complete results with count, keyboard, Esc→trigger, outside press consumed, never-opened chats found, scope, no-match, All conversations link, phone full height. 'Light surface' replaced by v3.1's dark Secondary Sidebar language (owner decision). (An added Ask Luxia check was dropped: user-05 has no Ask Luxia conversation in the prototype data.)
- p3n4: selectors only (View all is now the button itself; Find a chat panel rows; user-04's member Projects read from the Projects panel). Assertions unchanged.
- p3n5: structure → all eight pages, Recent 2–5 rows that fit or one Recent row (v3.1); switch via the quick switch; 2b More → a panel open (More retired); one current row across sidebar and panel (in a chat at 1440 the chat in the Chats panel; selected tone 0.12 per v3.1); Recent click checked with the sidebar expanded by the user in a chat; Home → no header/pages, shortlist includes the last Project, top and bottom zones keep positions, a shortlist row opens the Project ('Last opened' retired by owner decision 8); 1280×720 → header and all eight pages in view, Recent reachable with cue; touch → every button in the drawer ≥ 44 px (stricter).
- p3n6: switch helper uses the quick switch inside a Project and the Projects panel on Home (no header on global pages in v3.1). Assertions unchanged; the panel pick now resumes (v3.1 change from the original Overview path, covered here).
- p3n7: order now covers every place (the eight pages and the bottom zone, was the first ten); a row's › counts as the same place; the tile opens the quick switch; the rail Recent menu (retired) → Find a chat panel from the rail ending in All conversations. Stricter: full order compared, not a prefix. Real defect fixed: on the rail the current chat's page row lost its selection when the chat was in Recent data.
- Second pass (after reg2): Enter now sends text "\r" in the rewritten/new tests' key helper (Chrome only activates a focused button with it; links did not need it). No `<main>` element in the app: page checks use the h1. p3n7/p3n5/p2m3: one current row counted across rail and its open panel; rail panel icons are named "Show X panel". m6g/p3n8/m6c/p2m1: rail-aware selectors (row button on the rail), Find a chat queries name the Project.
- Real defects found in the second pass and fixed: Find a chat lost the approved ranking (whole-name matches first); after ⌘K, Esc returned focus to a non-focusable wrapper; the Galaxy page had two current rows (rail Galaxy icon and the Galaxy in the Chats panel); Recent chats collapsed at 1440×900 inside a Project (fit formula ignored the 2 px gap; overline margin 16→12); the preview Dashboards panel's close label said "Dashboard".
- Third pass: Find a chat helpers clear the field first (the panel keeps its query); p4s5 Tab sequence starts from a sentinel at the top of <body>; phone panel coverage measured against the drawer navigation (account footer stays, original). Real defects fixed: the quick switch counted word-by-word matches (14) while the Projects panel showed the phrase matches (10) → the quick switch now matches the phrase; Recent chats fit measured with the overline's collapsed margin → 2 rows at 1440×900 (header 44, overline 8 + 20 px).
- Fourth pass real defects fixed: two filled rows on Home with an open Ask Luxia conversation (Home is now the unfilled parent); the preview banner covered the panels' × (it now starts after the sidebar and open panel; preview-only infrastructure); scope arrow keys moved the selection but not the focus (Find a chat and ResourceFinder). Test-side: m6g opens the Project from the shortlist (Home has no Project pages in v3.1); m6c opens the Chats panel and searches it (quick subset by default); p4s6 Home region check (user-05's layout shows Ask Luxia history in the Continue slot).
- m6n (final pass): Galaxy page current row counted across sidebar and Chats panel.

### Deviations from v3.1 (explicit)
- Phone panels close with the original × (back to the drawer), not a ‹ back glyph: the original panel component is kept.
- The original resource panels do not close on an outside press (original behaviour); only Find a chat and the quick switch
  consume it.
- Nunito 500 is not loaded (Original preservation); idle rows render at 400.
- The Projects panel and the original panels keep their original surface; only the primary sidebar is flat (Phase 3 N2).
- `SecondaryPanel.tsx` / `QuickProjectSwitch.tsx` / `sidebarData.ts` from the plan were not created as separate files: the
  original panel stays in `LeftNav.tsx` (`SidebarSecondaryRail`, extended with optional props) and the quick switch is the
  existing `ResourceFinder` in its dark tone. This kept Original rendering untouched (verified by `p4o0` and `p4o1`).
- The Projects panel is not virtualised (48 Projects in the prototype; production at scale needs it with server search).

### Verification (milestone checkpoint)
- Full regression: **1489 checks in 47 runs, 0 failures** (the 37-run Phase 3 matrix rewritten openly as listed above,
  plus new `p4o0`, `p4o1`, `p4s1`–`p4s6`).
- Original mode: `p4o0` 10/10 screens within the pixel-noise band of the frozen pre-change build; `p4o1` 26/26 behaviour
  checks (panels from chevrons, search, open after a pick, Esc → trigger, Projects pick → Overview, chat at 1440 → rail +
  Chats panel, closable, Select).
- `tsc` passes; production build and preview build pass; the production build with the preview flags off shows no
  preview UI and has no `/projects` or `/conversations` route (5/5).
- New tests: `p4s1` zones/heights/states, `p4s2` Project selection, `p4s3` panels/selection/auto-open/overlay, `p4s4` Find a
  chat/⌘K/routes, `p4s5` keyboard/rail/phone, `p4s6` preservation of tabs, drafts, guard, New chat, Home.
- Not yet done in this milestone: visual comparison board against frames F01–F19, accessibility contrast audit, and the
  final PM / Vision A / B / C reviews (next milestone).

### Release blockers (unchanged, separate, unresolved)
- **N-10:** a private Data Source can be named in simulated chat answers.
- **N-34:** the Capsule guard can fire without edits at 1280×720.


## Phase 5 · Review refinements M1–M6 (owner-approved, 13 Dec 2026)

Owner approval of the read-only review `02_UX_Expert_Audits/2026-12-13_Luxia_NavigationIA_DemoContent_Review_V1`
(baseline `f9a4038`): implement M1–M6 and fix the confirmed issues. The owner states the design is not frozen. No
`main` change, merge, deployment, release cleanup or history rewrite; the owner authorises the final merge personally.

### Phase 5 progress
- **M1 · Overview-first Project selection (mandatory).** Owner decision of 13 Dec 2026, which supersedes N6 "return to
  the last place". Every sidebar Project pick (Your Projects, Projects panel, quick switch) now calls
  `handleOpenProjectOverview(projectId, "overview")`, the path Home tiles and Home search already used. The per-Project
  place memory (`luxia-sidebar-unified:v1:<user>:project-places`) is no longer read or written; `projectPlace`, the
  "resumes in …" captions and `openProjectWhereLeft` are removed. Work resumes only from an explicit chat or resource
  (Recent chats, Find a chat, Chats panel, Home Continue, chat tabs, direct links).
  Tests: `p3n6` rewritten openly as the M1 acceptance test (owner case Home › Your Projects › Project name 02 → Overview;
  Projects 02–05 left at a chat, Galaxy, Dashboards and Constellations, each opened from all three sidebar entries;
  current Project; no captions; Find a chat resumes the exact chat with its tab and draft; direct links; Back/Forward;
  guard), 25/25. `p4s2` §3 updated (Overview instead of the last place).
- **M2 · Projects panel lists each Project once in the short groups, with one ✓ (recommended).** Recently opened
  leaves out Pinned Projects (the quick switch's existing rule); the current Project carries its ✓ and "current" only
  on its first row; All Projects A–Z stays complete. `LeftNav.tsx` `unifiedProjectRows`. Test: `p4s2` §6 (no repeats,
  one ✓, A–Z = 48).
- **M3 · Organization stays open for the session only (recommended).** `useScopedChoice(key, "session")` keeps the
  manual open choice in sessionStorage; a new session starts closed, so the group no longer keeps lifting the bottom
  zone (+112 px) and pushing Recent chats and the lower Project pages out on later visits. It still opens by itself
  on Organization pages; place, items and permissions unchanged. Test: `p4s1` §4.
- **M4 · Find a chat lists newest first inside each time group (recommended).** Rows were in source order (2h, 10h,
  2h). `LeftNav.tsx` sorts by last activity before grouping; untimed conversations keep their order after the timed
  ones. Search ranking (whole-name matches first) unchanged. Test: `p4s4` (Today ages never decrease).
- **M5 · Accessibility and copy (approved).** The Find a chat hint names the platform's shortcut (⌘K on Apple
  devices, "Ctrl K" elsewhere) and the row exposes `aria-keyshortcuts="Meta+K Control+K"`. On the rail, collection
  icons are named by their place ("Constellations") with `aria-current`, `aria-expanded` and a description of the panel
  action, instead of "Show Constellations panel". Test: `p4s5` §6 (macOS and Windows user agents).
  Withdrawn study finding: `/settings/personal` correctly opens the Settings dialog over Home (not a defect).
- **M6 · Presentation dataset (approved).** A curated, fictional dataset for presentations and UX reviews, separate
  from the default test dataset that the validation suite, scale checks and Original mode use.
  - **Activation:** development builds only (`import.meta.env.DEV` or `VITE_DEMO_DATASET=presentation`), with
    `?dataset=presentation` once per tab (kept in sessionStorage; `?dataset=test` turns it off), and only while the
    preview is on at load. Original mode therefore always uses the test dataset (switching reloads the page).
  - **Content** (`src/app/features/demo/presentationDataset.ts`): 8 purposeful Projects with the same IDs:
    Supplier Risk Review — EMEA (flagship: 5 Constellations, 5 chats, Galaxy, 3 Dashboards, a Vidget, Pipelines),
    Customer Support Insights (pinned), Policy Library Refresh, Market Research Q3 2026 / Q4 2026 (similar-name pair),
    Field Service Knowledge Base (10 Constellations), Customer Feedback 2026 (awaiting knowledge), Vendor Onboarding
    2027 (empty new). Realistic names for Constellations (with descriptions), chats (the questions), Galaxies, Data
    Sources, outputs, Dashboards, Vidgets, Pipelines and the six users (Elena Novak = user-05, Priya Raman = user-06
    first-time). Chats show the question and an answer per confidence state instead of "Placeholder response".
  - **Mechanism:** `presentSeed()` maps the placeholder names in each seed export (identity when the dataset is off,
    so the test dataset is byte-identical); the catalog has 8 Projects (`HOME_PROTOTYPE_PROJECT_TOTAL`); browser
    storage is namespaced `luxia-pres:` (sign-in and demo identity shared), so the test dataset's saved layouts and
    preferences are never touched. Loaded first in `main.tsx`. Seeds wrapped: users, Data Sources, Constellations,
    Projects, chats and messages, outputs, activity, Dashboards, Vidgets, Pipelines (project and admin), Home recent work.
  - **Rollback:** open without the parameter or with `?dataset=test`, or revert the commit. Nothing is deleted.
  - **Tests:** new `p4p1` (flag-on smoke: 8 Projects, counts agree, no placeholder names on 10 pages, chats belong to
    the 8 Projects, storage namespace, Original stays on test data, `?dataset=test` restores the test dataset and its
    saved state). The full suite runs flag-off unchanged.
  - **Open (owner):** the scale fixture stays in the isolated study copy; a test-only in-app scale switch was not added.

## Delivery baseline (owner requirement, 13 Dec 2026)
- **Previously shared main (the delivery baseline):** `f1ce174f2ab468031fbe9384279d5c111342c194`
  ("Improve Home layouts, resource collections, and navigation", 7 Dec 2026). Verified on 13 Dec 2026: local `main`,
  `origin/main` (ls-remote) and the merge base of `feature/simplified-core-ux` are all this commit.
- The delivery is the **net tree difference** `f1ce174` → final approved, cleaned, validated candidate (not the
  development history). Files changed and later restored, or created and later removed, are excluded.
- If remote main moves before the merge, two comparisons are kept: `f1ce174` → final, and latest main → final, with
  independent engineering changes identified and preserved.
- Deliverables (`~/Desktop/Luxia/07_Final_Deliverables/`): changed-files-only ZIP, deletion/rename manifest, change
  manifest, folder structure, full Git patch (renames, modes, binaries), validation report, engineering handover,
  merge report. ZIP and patch are each verified by rebuilding from an isolated `f1ce174` copy and comparing hashes.
- Merge: one squash merge, only after explicit owner approval; feature branch kept.
- **Locked (owner, 13 Dec 2026):** the baseline is `f1ce174` and never changes silently. The final product is the latest
  visually and functionally approved implementation, not a preview variant. At the cleanup gate, recommend the
  safest way to make it the normal application experience while removing obsolete implementations, preview-only code
  and development artifacts, keeping functionality, contracts, tests, permissions and Git history. After the approved
  merge, verify the actual main tree against the delivery package.

## Phase 6 · Approved Contextual Sidebar Architecture (owner-approved, 13 Dec 2026)

Supersedes the V2 "Two collections" plan (N1–N9). Owner decisions kept: D1 (the dark quick switch is retired; the
Project identity opens the Projects panel), D2 ("All chats" replaces "All conversations" in the preview). D3 is
superseded: the Project context lists Chats again. N10 (targeted code cleanup) is authorised and still pending.
Preview only; Original mode unchanged.

### Milestone 1 · Contextual Primary Sidebar (built)
- **Global context:** Home · New chat (an action, never selected) · Search ⌘K │ Projects › · Chats › │ RECENT
  ACTIVITY (at most 3 mixed Projects and chats; icon, name and a type line "Project" / "Chat · ‹Project›" /
  "Chat · Ask Luxia"; stable while the pointer or focus is inside; collapsible; hidden when empty) │ Data Sources,
  Tools, Explore Luxia, Organization ⌄ │ Account. Your Projects, All Projects, Recent chats, View all, Find a chat
  and pinned shortcuts are removed from the Primary Sidebar.
- **Project context:** Home · New chat · Search │ CURRENT PROJECT identity (name, real role, ⇅ opens the Projects
  panel) │ Overview, Galaxy, Constellations ›, Chats ›, Dashboards ›, Vidgets ›, Pipelines › (when permitted),
  Members & Roles. No global Projects/Chats rows, no Recent Activity; the Project name appears once.
- **Secondary panels:** Projects (search, Pinned, Recently opened, A–Z, New Project, "Open Projects page" footer;
  Overview-first per M1); global Chats (search, Pinned, Today, Previous 7 days, Older; two-line rows with the Project
  or Ask Luxia; drafts; ⋯ Pin/Unpin and Delete; "See all chats"); Project Chats (scoped, Galaxy, pins, groups,
  footer).
- **Search:** one global search reachable from every context; ⌘K / Ctrl K always opens it with focus in the field.
- **Grammar and state:** › opens a panel, ⌄/⌃ expands in place, ⇅ switches; at most one filled row (a row whose
  panel is open shows bright without fill). Tiles stay independent of pins; activity is keyed by stable IDs, so a
  Project and a chat with the same name are told apart by their type line.
- **Recent Activity sources (App.tsx):** Project visits are recorded only on Project pages (`project-visit-times`),
  chat opens on chat pages (`chat-open-times`), both per user and dataset namespace.
- **Rename to "All chats" (D2):** `ContinueWorkingBrowser.tsx`, `LuxiaAiWorkspacePage.tsx`, `luxiaAssistant.ts`
  (preview only; Original keeps "All conversations").

### Real defects found and fixed during verification
- At 1280×720 the Project block overflowed by 27 px → compact spacing; all Project pages now fit.
- ⌘K inside a chat produced two filled rows → the page row shows as an ancestor while Search or Chats is open.
- Recent Activity counted a Project visit when entering one of its chats and missed chats opened by URL → visits
  only on Project pages, plus chat-open times.
- The panel ⋯ menu returned focus to its trigger after "Delete chat…", leaving focus behind the confirmation
  (regression against the old sidebar menu) → items that open a dialog no longer restore focus on close.

### Rewritten tests (guarantees kept; each change listed)
Selectors for retired rows (Your Projects, All Projects, Recent chats, Find a chat, the quick switch) were replaced
by the new rows and panels; no assertion was removed without an equivalent:
- `p2m1`, `p4s3`: rail Search uses `button[data-sidebar-search]`; same names, order and targets.
- `p2m2`: the Projects panel is a resource panel and stays open on an outside press; only Search is a temporary
  surface (closes on outside press, Escape returns focus).
- `p2m3`, `m6n`, `m6g`, `m6c`, `m7h`, `m1`: entry points moved from Your Projects / Recent chats to the Projects and
  Chats panels; destinations unchanged.
- `p2m4`: chat management moved from sidebar row menus to the Chats panel ⋯ menu (Pin/Unpin · Delete chat…);
  rename stays in the chat header, so its checks run on the chat page and continue with in-app navigation (prototype
  renames live in the session and a reload discards them).
- `p3n1`, `p3n3`–`p3n7`: Find a chat → Search / Chats panels; the quick switch → the Project identity (D1).
- `p3n5`: an invalid selector (`[aria-label!=…]`) replaced by `:not(...)`.
- `p4p1`, `p4s1`, `p4s2`, `p4s4`–`p4s6`: Projects panel groups, Organization, Find a chat ordering and shortcut
  checks pointed at the new panels.
- New `p5c1` (54 checks): global and Project hierarchy, Recent Activity (cap, types, no duplicates, hidden when
  empty, held order), panels, identity switching, Search and ⌘K from every context, pins vs tiles, identical names
  and rename propagation, first-time user (user-06), 1280×720 fit, rail, phone, keyboard and storage isolation.

### Immediate corrections (owner, 13 Dec 2026)
**1 · Generic presentation dataset** (`?dataset=presentation`; preview/demo only; the test dataset is unchanged).
- Names: `<Type> Name NN`: Project Name 01, Chat Name 01, Constellation Name 01, Galaxy Name 01, Dashboard Name
  01, Vidget Name 01, Pipeline Name 01, Data Source Name 01, Output Name 01, Tool Name 01, Document Name 01, User
  Name 01, Organization Name 01. The same resource has the same name everywhere (one mapping, `presentText`).
- Content: descriptions "Lorem ipsum dolor sit amet, consectetur adipiscing elit."; chat turns "Sample user message
  01." / "Sample assistant response 01."; sources Document Name 01/02. Functional copy (instructions, warnings,
  onboarding guidance, permissions, labels) and product terms (Galaxy, Ask Luxia, Writing Assistant, VerifAI) stay.
- Fewer examples: 4 Projects. Project Name 01 complete (Galaxy, Constellations 01–03, chats, Dashboards, Vidget,
  Pipelines) · 02 pinned (Constellations 06–07) · 03 small (09–10) · 04 new and empty. Seed records of other Projects
  and Constellations are filtered in `presentSeed`; memberships and permissions are not seeds and are unchanged.
- Storage: namespace `luxia-pres:v2:`. On first use it takes over `luxia-pres:` with every value validated:
  references to removed sample resources (pins, Recent Activity, visit and open times, tabs, layouts, records with
  such an ID) are dropped; seeded Dashboards cached with earlier names get their generic names; user-created content
  is kept. The earlier namespace is not modified or deleted.

**2 · Constellation selector below the Typing bar** (preview, `UnifiedContextControl` + `HomeAskContextPicker`).
- Closed: a permanent label like "Assistant:": `Constellation: Constellation Name 01 · DB ⌄`; in a Galaxy chat
  `Constellation: ✦ Galaxy ⌄` (the same control; Galaxy keeps its own icon).
- Open: title "Change Constellation" → search → options. No Project line, no explanatory paragraphs.
- Guidance: one short sentence only when needed, following the existing switching rules (logic unchanged): chat
  with messages → "Starts a new chat. History is kept." (+ " Your draft moves with you." only when there is unsent
  text); empty chat (changes in place) → nothing. The Galaxy option explains itself on its own second line
  ("All your knowledge · opens the Galaxy chat").
- Other presentation content: Galaxy sample questions "Sample question 01–03."; every seeded `description`
  becomes the Lorem ipsum line; "Project 01" literals become "Project Name 01".

**3 · Recent Activity: definition and behaviour** (Global Primary Sidebar only; never in the Project context).
- Purpose: quick access to the user's recently opened Projects and Chats. An ⓘ beside the heading shows
  "Quick access to your recently opened Projects and Chats." as a tooltip (no permanent text).
- Resource types: Projects, Project (Constellation) chats, Galaxy chats, Ask Luxia chats. Not included:
  Constellations, Dashboards, Vidgets, Pipelines, Data Sources, Tools.
- Inclusion and ordering: only resources this user opened, newest access first, at most 3. A Project counts as
  opened on its own pages (`project-visit-times`); a Project or Galaxy chat when it is the open chat
  (`chat-open-times`); an Ask Luxia chat on the Luxia AI page, or on Home when the user opens or starts it there
  (`chat-open-times`, key `ask:<id>`). Creation and modification dates are never used; other users' activity is
  never included. Reopening moves an entry to the top.
- Identity: stable keys (`project:<id>`, `chat:<id>`, `ask:<id>`), so duplicates are impossible and identical
  names stay distinct. Second line: "Project" · "Chat · <Project>" · "Chat · Ask Luxia" (Galaxy chats show their
  Project); type icons differ.
- Removal: the list is built from the user's accessible, non-deleted, non-archived resources, so deleted or
  inaccessible items disappear at once (their stored times are ignored).
- Stability: the order is held while the pointer or keyboard focus is in the sidebar. Collapsible (⌄/⌃); hidden
  when empty. Pins are independent and unchanged.
- Navigation: a Project opens its Overview (M1); a chat opens that exact conversation.
- Persistence: per user and per dataset namespace in browser storage, keys
  `luxia-sidebar-unified:v1:<user>:project-visit-times` / `…:chat-open-times`.
- **Prototype limitation:** access history is local to one browser (no server, no cross-device history), and only
  opens made after this change are known; production should record access server-side per user.

**4 · Open tabs menu removed from the preview** (owner, 13 Dec 2026). The ⌄ "Search open tabs" control left of
the Chat Tabs is gone in the Simplified Core UX; Original mode keeps it unchanged (so `OpenTabsMenu.tsx` stays).
Every tab stays in the strip, which scrolls when tabs do not fit (also on phones, which previously showed only the
active tab plus the menu). "Close all tabs" (chats kept) moved into each tab's ⋯ menu. The first tab starts at the
strip's standard inset. `ChatContentSection.tsx` (`OPEN_TABS_MENU_ON`). Phone composer: "Constellation:" sits above
the name in the narrow inline row so the name stays readable (`composerContext.css`, preview-only selector).
Tests: `p2m4` §8, `p2m6`, `p3n8` updated; `p4o0`/`p4o1` Original unchanged.

### Milestone 2 · Sidebar resource management (owner, 13 Dec 2026)
One ⋯ menu and one rule set for every resource row (`RowActionsMenu.tsx`: `RowActionsMenu`, `conversationActions`,
`projectRowActions`), used by the Secondary Sidebar panels and by the Primary Sidebar's Recent Activity. One selection
pattern for the panels (`BulkSelection.tsx`), extracted unchanged from the existing Project Chats bulk delete (same
Select button, checkbox, toolbar, "N hidden" chip, red Delete, ✕, wording and confirmation). Existing handlers only:
`renameChat`, `handleRenameProject`, `renameLuxiaAiConversation`, `handleDeleteChats`, `deleteLuxiaAiConversations`,
`handleDeleteProject` (+ `guardProjectDelete`), the existing Archive/Delete Project dialogs, `handleChatPin` and the pin
stores. The rename dialog is the existing `LuxiaAiRenameDialog` with a title ("Rename Project", "Rename chat") and an
inline error (duplicate chat names). Permission checks are repeated in the handlers, not only in menu visibility.

**Resource × action × role (confirmed in code; Org Admin has no Project rights without a Project role; no Viewer role
exists).**

| Resource | Rename | Pin / Unpin | Archive | Delete | Bulk select |
|---|---|---|---|---|---|
| Project | Owner, Manager (`userCanConfigureProject`) | any member | Owner, Manager | Owner only | Pin / Unpin all; Delete only the selected Projects this user owns (the confirmation names them and says how many stay) |
| Project chat (Constellation) | any member who can open it (`renameChat` rules, unique names) | any member | – | `canDeleteChat` (and never the last chat) | Pin / Unpin / Delete (eligible = deletable) |
| Galaxy chat | – (named by the Project) | any member | – | never | not selectable ("The Galaxy can't be deleted") |
| Ask Luxia chat (personal) | owner (always) | owner | – | owner (always) | Pin / Unpin / Delete |
| Constellation | – (Settings is the row itself) | – | – | Owner, Manager (`canDeleteConstellation`) | Delete (Owner, Manager) |
| Dashboard | Owner, Manager or its creator (`canRenameDashboard`) | – | – | same (`canDeleteDashboard`) | Delete (eligible = deletable) |
| Vidget, Pipeline | – | – | – | no delete exists in the prototype (none invented) | – |

**Where:** Projects panel (⋯ + Select), global Chats / Search panel (⋯ + Select, Ask Luxia included), Project Chats
panel (⋯ now Rename · Pin · Delete; its existing Select gains Pin / Unpin), Recent Activity (⋯ with the same actions).
Home and Search rows never get a ⋯.

**Selection rules:** Select is visible beside the search whenever the panel opens. Rows become checkbox labels (a
row click toggles). Select all acts on the visible (filtered) eligible rows; selections hidden by the search are
shown as "N hidden" (one click clears them). Never acted on silently: Delete names the count (and for Projects the
names). Pin / Unpin apply at once (no confirmation), shown only when they would change something (icon buttons with
names, so the count stays readable in the 280 px panel). Escape leaves selection first, then closes the panel;
closing the panel ends selection. Failed or skipped items stay selected.

**Access:** the ⋯ sits at the end of every row: on pointer devices it appears on hover and keyboard focus and stays
visible on the active row; in the phone drawer and its panels it is always visible with a 44 px target.
Items that open a dialog move focus into it. Deleting the open Ask Luxia conversation leaves Home's conversation
empty (existing store rule); deleting an open Project chat or Project uses the existing safe navigation.

**Test:** new `p5m1` (24 checks): Ask Luxia delete from Recent Activity, menus by role (Analyst / Manager / Owner),
rename Enter / Escape, filtered Select all, hidden selections, mixed-permission bulk Project delete, bulk chat
Pin / Unpin / Delete, Project Chats Pin and Galaxy exclusion, phone ⋯ visibility. `p2m4` menu wording updated.

**Constellations and Dashboards panels:** their rows gain the ⋯ (Dashboards: Rename… / Delete Dashboard…;
Constellations: Delete Constellation…) and the Select pattern (Delete). Bulk Constellation delete uses one state
update (`removeConstellations`, shared with the settings page's single delete); bulk Dashboard delete re-checks each
Dashboard's rule before `deleteProjectDashboard`. Test: new `p5m2` (12 checks: Analyst sees no destructive action,
Manager deletes two Constellations with one confirmation, renames and deletes Dashboards).
**Defect found (pre-existing, prototype):** deleting a *seeded* Constellation (also from its settings page) never
removed it from the lists, because its settings record falls back to the seed. The Simplified Core UX now remembers
the Constellations deleted in the session (`deletedConstellationIds`); Original mode is unchanged.
**To verify next:** what happens to chats of a deleted Constellation (unchanged existing rule; not yet checked).

### Final navigation refinement · W1 Unified Search (owner, 13 Dec 2026)
- **One engine:** `src/app/features/search/workspaceSearch.ts` (`searchWorkspace`, `searchChats`). It works over the
  lists the user can already open (sidebar workspace data: chats incl. Ask Luxia, Projects, Constellations from
  `workingAccessibleOverviewConstellations`), so it never widens visibility. Every word must match; names equal to /
  starting with / containing the query rank first. Names only for Projects (no descriptions); no message content.
- **Sidebar Search (row, ⌘K / Ctrl K):** an empty query lists the chats (Pinned, then by time); typing shows grouped
  results Chats · Projects · Constellations with a result count. No bulk Select in Search (Select stays in Chats).
  The Search row's accessible name is "Search"; the placeholder "Search chats, Projects and Constellations".
- **Home Search** (workspace sidebar on): the same engine and lists, so the same query gives the same results; the
  last option "See all results (N)" opens the sidebar Search panel with the query (`OPEN_WORKSPACE_SEARCH_EVENT`).
  Original mode keeps main's Home Search unchanged.
- **Scoped searches unchanged:** Projects, Chats, Project Chats, Constellations, Dashboards, Vidgets, Pipelines.
- **Original-mode leaks fixed** (found by the read-only cleanup inventory): `started` on Overview chats is now
  computed only in the preview (Original never shows "Not started"); the rename dialog's `autoFocus` is opt-in
  (sidebar only), so Home's rename behaves as on main.
- **Rewritten expectations (design change, not weakened):** `p5c1` focus label → new placeholder and row name
  "Search"; `p4s4` scope check → placeholder (the redundant scope subtitle is removed), status "match|result",
  empty state "No results"; `p3n3` no scope subtitle, "No results"; `p3n7` row name "Search".
- **New test `p5s1`** (22 checks, user-05 Org Admin and user-01 Member): grouped results, no Select in Search,
  Projects limited to the user's memberships, Home total = sidebar total, See all results, ⌘K focus, Chats panel
  stays chats-only.

### N-10 resolved: private Data Source names in chat answers (13 Dec 2026)
- Cause (on main since Aug–Sep 2026): simulated Constellation chat and Galaxy answers listed every connected Data
  Source by name. Using a Constellation needs only active Project membership (existing rule in
  `evaluateConstellationUseAccess`, unchanged), so a member could read the name of another user's private source.
- Fix (both modes, display only, no authorization change): `answerSourceLabel()` in `App.tsx` shows a private
  source's name only to its owner or to users an Access Level grants a permission
  (`resolveUserDataSourceAccess`); everyone else reads "Private Data Source". Organizational sources keep their names.
- Test `p5n10` (8 checks, preview and Original): user-05 in Constellation name 01 no longer sees "Data source name 04".
- Production: answers and citations must apply the same rule server-side.

### Final navigation refinement · W2 Organization Secondary Sidebar (owner, 13 Dec 2026)
- **Organization** is one Primary Sidebar row (rail: one icon) that opens its own Secondary Sidebar, like Projects and
  Chats. The expandable group, its session memory and the rail dropdown are removed: no layout shift (bottom rows keep
  their position; at 1280×720 every Project page stays visible).
- **Panel rows** (existing destinations and rules, no new capabilities): General settings · Users · Access Levels ·
  Usage for every organization member (read-only for Members, as on main); Analytics (`canViewOrganizationAnalytics`)
  and Pipeline Admin (`canAdministerPipelines`) for Org Admins only. No search field (short fixed list). The current
  Organization page is marked `aria-current`; on an Organization page the Organization row is the selected row.
- **Settings split:** with the workspace sidebar, Account › Settings shows Personal sections only (Profile, My Data);
  Organization settings (General, Members, Access & Data, Usage, Analytics) open from the panel in the same dialog,
  titled "Organization settings" (`LuxiaSettingsDialog` `scope`). Original mode keeps the combined dialog.
- **Icons:** Organization uses Building2; Access Levels uses Shield (as in the Settings dialog), so it no longer shares
  the Members & Roles icon.
- **Phone:** panel rows are 44 px on touch in the new sidebar (shared `PanelRow`, all phone panels); Original unchanged.
- **Permission questions kept unchanged (existing rules on main, owner/product decision needed, not changed):**
  1. Members can open Access Levels read-only and read every Access Level (`AccessLevels` page, main). Restricting it
     would change the authorization model.
  2. Org Admins can edit non-Owner Project roles from User detail (`canEditProjectRoles={canAdministerAccessLevels}`,
     unchanged from main). Removing it would change the authorization model.
- **Rewritten expectations:** `p4s1` section 4 (the expandable group's session memory and auto-open → panel, nothing
  stored, Recent Activity stays, Organization selected on its pages); top-zone name "Search".
- **New test `p5o1`** (26 checks): Org Admin and Member destination sets, no layout shift, Settings split, current
  page, 1280×720 Project fit with Organization open, phone sheet with 44 px rows.

### Organization back to the inline group (owner, 14 Dec 2026; supersedes W2 above)
- **Owner decision:** remove the Organization Secondary Sidebar and restore the original inline expandable group
  (⌄/⌃) in the Primary Sidebar, with the original `GroupToggle`, spacing and behaviour (open state kept for the
  session; opens by itself on its own pages). Rail: the original Organization menu (`RailMenu`).
- **Entries (existing rules, no permission change):** Users and Access Levels for every member; Pipeline Admin for
  users with `canAdministerPipelines`. General, Usage and Analytics are not in the sidebar: they stay in Settings.
- **Settings:** `LuxiaSettingsDialog` is back to main (Personal and Organization sections in one dialog; Analytics
  for Org Admins only). The `scope` prop and the "Organization settings" title are removed.
- **Icons** (as on the owner's reference screenshot): Organization Building2, Users, Access Levels Shield.
- **Kept from W2:** 44 px `PanelRow` on touch for every phone panel.
- **Tests:** `p4s1`, `p2m3`, `m6n` restored to their pre-panel Organization expectations (`e1a5da4`); `p5o1`
  rewritten (28 checks): Member and Org Admin entries, nothing from Settings duplicated, footer fixed at 1440×900 and
  1280×720, Settings keeps both groups, Users selected on its page, keyboard toggle, rail menu, phone 44 px rows.
- The two permission questions listed under W2 remain open and unchanged.

### Audit defects fixed and Galaxy settings label (owner, 14 Dec 2026)
- **Chat deletion off the chat view** (`4e4912b`): deleting the remembered active chat from Home (or any non-chat
  page) no longer opens another chat or adds it to recent activity. The hand-over to the next chat runs only when
  the deleted chat is on screen (single and bulk). `p5d1` (8 checks; fails on 833842e).
- **Chat links follow Project access** (`9531d14`, `8ac1662`): `/chats/<id>`, full Project chat paths and
  Back/Forward check that the Project exists and the user is an active member (no Org Admin bypass), then
  Constellation use access. Blocked: Home (or the Project's Chats page when only the chat is unavailable) with
  "This chat isn't available." (replace, no Back trap; same message whether or not the Project exists). Losing
  access while a chat is open leads to the same place instead of swapping in another chat. `p5d2` (19 checks;
  14 fail on 833842e, which also showed a non-member a notice naming Project name 04).
- **Replay guided setup** (`4c4cbb2`, `3e7954b`): a review position at or after the live tip is the live tip and
  is cleared, so tip 1 is shown once. Back to an earlier tip still shows it read-only. `p5d3` (desktop and phone,
  after "Explore on my own" and after closing setup; review and Skip tour cases; the duplicate fails on 833842e).
- **Galaxy settings** (`c2df9a3`, owner correction): the Galaxy chat header button always reads "Galaxy settings"
  (same icon, style, position, destination). Read-only roles keep the read-only Galaxy Settings page; Constellation
  chat buttons are unchanged. `p5g1` (53 checks, user-01 and user-05, four Projects, Back to the chat).
- **Independent AI review** of these commits: no blocker. Its Skip-tour hypothesis did not reproduce at runtime;
  the guard in `3e7954b` makes the rule explicit. Its test findings (a skipped check in `p5d1`, a too-broad
  notice match in `p5d2`, untested review/Skip in `p5d3`) are fixed. Not addressed: other places still say
  "Galaxy Settings" with a capital S (page title, Overview card label): outside the owner's correction.

### N-34 resolved, Constellation lifecycle verified, tab menu simplified (13 Dec 2026)
- **N-34 (Capsule discard warning without edits):** the guard's saved state was captured once, 150 ms after mount.
  The Capsule's Instructions section reports its value only when it mounts (when the Capsule is expanded, e.g. at
  1280×720 where it starts collapsed), so expanding it looked like an edit. Now each section's first reported value
  is its saved value (`savedSectionSignatures` in `ConstellationSidebarSection.tsx`); Save stores the current values.
  `p5n34` (6 checks, 1280×720 and 1440×900): expanding is not an edit; a real edit still asks. Verified to fail on the
  previous code at 1280×720.
- **Constellation deletion and its chats (existing rule kept, no cascade):** deleting removes the Constellation and its
  configuration only. Its chats keep their history, stay in Search / Chats / Recent Activity, and open with the
  existing "Constellation unavailable" Capsule state and "Constellation: Choose knowledge" in the composer. The
  deleted Constellation leaves Search, the Constellations panel and every count. The sidebar's bulk confirmation now
  uses the approved Settings-page wording ("…and its configuration. Connected Data Sources will not be deleted.").
  `p5c2` (10 checks).
- **Tab ⋯ menu:** "Close all tabs" (added when the Open tabs menu was removed; not requested) is removed. "Close other
  tabs" appears only when another unpinned tab is open (no disabled item). Closing tabs never deletes chats.
  Rewritten expectations: `p2m4` section 8, `p2m1` and `p3n8` menu lists.
- Left for the approved cleanup: the now-unused `onCloseAll` wiring to `OpenTabsMenu` in the preview.

### Recent Activity behavioural verification (13 Dec 2026)
- `p5r1` (16 checks, user-05 / user-01 / user-06): order by this user's opens only (Projects, Project chats, Galaxy,
  Ask Luxia); at most 3; re-opening moves an item to the top without duplicates; ⓘ text; stable while the pointer is in
  the sidebar (Pin does not reorder); a deleted Ask Luxia conversation leaves it; bulk-deleted chats leave Recent
  Activity, the Pinned group and every list; another user sees none of it; a first-time user has no section.
- **Two real defects found and fixed** (`UnifiedSidebar.tsx`): the "hold order while in the sidebar" rule could stay on
  after leaving the sidebar, so Recent Activity stopped updating:
  1. focus: a focused sidebar row that unmounts on navigation sends no blur → focus now counts only while
     `document.activeElement` is really in the sidebar;
  2. pointer: an open ⋯ menu disables page pointer events, so the sidebar may never get `pointerleave` → a window
     `pointermove` outside the sidebar and its menus releases the hold.
- Also removed two keyboard selectors for elements that no longer exist (Organization group toggle, rail menu).

### Secondary Sidebar simplification (13 Dec 2026)
- Panel headers show the title only: the "· N" counts are removed from every preview panel, and the redundant global
  subtitles ("Projects you're a member of", "All chats: Ask Luxia and every Project you can open") are gone. Project
  panels keep their one scope line (the Project's name), so the context stays clear. The `count` prop of
  `SidebarSecondaryRail` is removed (preview-only; Original never used it).

### Final navigation review: four AI reviewers on `4c4d843` (13 Dec 2026; AI assessment, not user testing)
- Scores: UX PM 7.5, Vision A 7.5, Vision B 7, Vision C 7.5. No regressions against the approved direction.
  Reports: session scratchpad `review/` (ux-pm, vision-a, vision-b, vision-c).
- **Fixed (no rule changes):**
  1. Home Search ranked exact names below chats → the engine returns one cross-group order (exact, starts with,
     contains, other fields; ties Chats · Projects · Constellations) used by Home; the sidebar orders its groups by
     their best match; "See all results" is a sticky last option.
  2. Organization had two menus and two names (panel Users / Access Levels vs dialog Members / Access & Data) → the
     Organization settings dialog opens on the chosen section without its own side menu; the panel is the only menu.
  3. Search states read like Chats → empty Search has no count line, a typed search announces only a non-zero result
     count and ends at its results (no "See all chats"); Home and sidebar use one placeholder and name.
  4. N-10 was incomplete → Constellation Settings (Connected Data Sources and Access) uses the same display rule
     (`sourceDisplayName`), so a private source this user can't access reads "Private Data Source" there too.
  5. Keyboard: opening Organization with Enter moves focus to its first row.
- **Prototype-only, not changed:** the preview banner covers panel headers at 1024 px and on phones; it is part of the
  preview switch and goes with the promotion/cleanup decision.
- **Owner decisions (authorization, not changed):** Org Admin can change Project roles from User detail, including
  their own row (Vision C: an Org Admin who is Analyst can make themselves Project Manager; Owner stays blocked).
  Members can read Access Levels (reviewers: acceptable read-only).
- Tests: `p5s1` +3 (ranking, sticky See all), `p5o1` +1 (keyboard focus) and dialog check, `p5n10` +4 (Settings);
  `p3n3` / `p4s4` expectations for the Search states.

### Still open
- Four-reviewer AI implementation review of this milestone and its review package (AI assessment, not user testing).
- Queued, in the owner's order: Secondary Sidebar simplification · Constellation selector and settings labels ·
  neutral presentation data · Onboarding Final Acceptance. N10 cleanup. N-10 and N-34 remain open.

## 10. Test results (latest checkpoint)

- **After the AI review fixes (`6576b3e` + `m4b` selector, 14 Dec 2026):** tsc and both builds pass. Full regression
  **56 runs, 0 failures** (`m4b` read Home Search by its former accessible name; updated to the shared name).
  Original mode: `p4o0` 9/10 byte-identical, 1 within render noise; `p4o1` 26/26.

- **Final navigation refinement, combined (`8a325cd` + test updates, 13 Dec 2026):** tsc, production build (flags off)
  and preview build pass. Full regression **57 runs, 0 failures** after updating three expectations written for the
  removed Organization group / rail menu (`p2m3` rail Organization opens its panel, chevron of the panel mark excluded
  from the stroke check; `m6n` section 8 reads the Organization panel). New today: `p5s1` 22, `p5n10` 8, `p5o1` 26,
  `p5n34` 6, `p5c2` 10, `p5r1` 16. Original mode: `p4o0` pixels and `p4o1` behaviour pass.

- **P6 contextual sidebar + immediate corrections + resource management (13 Dec 2026):** tsc and both builds pass.
  Full regression **1,595 checks in 48 runs, 0 failures** (p2m1 re-run after its tab-menu wording update), including
  `p5c1` 57, `p5m1` 24, `p4p1` 21, `p4o0` Original pixels (9/10 byte-identical, 1 within noise), `p4o1` 26.

- **P5 review refinements M1–M6:** tsc and both builds pass. Full regression **1526 checks in 48 runs, 0 failures** (including `p3n6` rewritten for Overview-first, new `p4p1`, `p4o0` Original pixels and `p4o1` Original behaviour). Production build: `?dataset=presentation` has no effect (no presentation data, no storage namespace).

- **P4 v3.1 Left Sidebar, milestone 1:** tsc and both builds pass. Full regression **1489 checks in 47 runs, 0 failures**. Original mode: `p4o0` 10/10 screens within noise, `p4o1` 26/26 behaviour checks. Production build with flags off: no preview UI (5/5).

- **P3 final (`afd61be`):** type check and build pass. Full regression **1318 checks in 37 runs, 0 failures**: the 30 Phase 2 runs, revised openly for Model C, plus `p3n1`, `p3n3`–`p3n8`. Original mode 10/10 byte-identical.

- **P3-N1 + N2:** tsc passes. Full regression **1244 checks in 31 runs, 0 failures**; Original mode 9/10 byte-identical, 1 within noise (3 px).

- **P2-M8 (final, Phase 2 complete):** tsc and build pass. Final full regression **1230 checks in 30 runs, 0
  failures** (`p2m1` 28, `p2m2` 38, `p2m3` 21, `p2m4` 19, `p2m5` 9, `p2m6` 13, `m9k` 39/39/38, `m4i` e 109/104/103/99,
  b 91, c 91, `m4` 48, `m6n` 46, `pos` 111, and all others unchanged). Original mode: two runs, 9/10 and 7/10 screens
  byte-identical; the differing screens changed between runs and each stayed within the measured render-noise
  band (≤ 3961 pixels with any channel off by more than 16, the reference build alone showing up to 1935 in the same
  session). The only shared style touched in M8 (`.luxia-sidebar-row`) is used by the unified sidebar alone, which
  Original does not render.

- **P2-M6 + P2-M7 + P2-M5 review fixes:** tsc and build pass. Clean full regression **1226 checks in 30 runs, 1
  failure**: `m4i` PDF 390 × 844 "form Previous step: guide follows, name kept" (intermittent timing; the same run
  passed 99/99 twice on rerun; the step does not touch Phase 2 code). New: `p2m6` 13; Phase 2 terminology checks in
  `m9k` (39/39/38 at 1440/1024/390) and an updated `m4i` success-card assertion (expert layout: "Your first
  Constellation is ready"). A provisional run during M7 had 6 expected copy failures, all resolved by these updates.
  Original mode: 10 of 10 screens byte-identical.

- **P2-M5 + P2-M4 review fixes:** tsc and build pass. Full regression on P2-M5 **1198 checks in 29 runs**: 4 failures,
  all expected changes, now updated openly: `m1` (2: switching Project from inside the chat picker was removed by
  D16; in variants c–e the test now checks that the picker has no Project step and that another Project opened
  from the sidebar does not carry the draft, which stays in its chat; variant b keeps the old flow) and `p2m4` (2:
  updated for the review fixes). After the fixes: `m1` 23, `p2m1` 28, `p2m2` 35, `p2m4` 18, `p2m5` 9 (new), `m8r` 18,
  `m6c` 9, `m7h` 13, all passing. Original mode: 10 of 10 screens byte-identical.

- **P2-M4 + P2-M3 review fixes:** tsc and build pass. Full regression on P2-M4 **1186 checks in 28 runs, 1 failure**
  (`m8r`: the new ⋯ buttons were 36 px in the phone drawer; fixed to 44 px). After the fix and the M3 review fixes:
  `p2m1` 28, `p2m2` 35, `p2m3` 21, `p2m4` 19 (new), `m6c` 9, `m7h` 13, `m6n` 46, `m8r` 18, `pos` 111, `m1` 23, `m9g` 13,
  `m4j` 13, all passing. Test selectors for conversation rows now match a row wherever it is listed (under the open
  Project or in Recent), since a chat is no longer repeated in both. Original mode: 10 of 10 screens
  byte-identical to the frozen reference build.

- **P2-M3 + P2-M2 review fixes:** tsc and build pass. Full regression **1164 checks in 27 runs, 0 failures**
  (`p2m3` 18 new). After the M2 review fixes: `p2m2` 34, `p2m3` 18, `p2m1` 28, `m6n` 46, `m7h` 13, `m6s` 11, `pos`
  111, `m1` 23, `m8r` 18, `m6c` 9, all passing. **Original mode:** byte comparison against the frozen reference
  build was not stable on this machine during this run; the reference build compared with itself also differed
  on 2 of 10 screens (1,311–1,935 pixels with any channel off by more than 16). Dev vs reference: 8 of 10 screens
  identical and 2 within the same noise (1,490 and 1,997 pixels). Earlier runs today were 10/10 byte-identical.
  Screenshots are taken with animations, transitions and the caret disabled.

- **P2-M2 + P2-M1 review fixes:** tsc and build pass. Full regression **1146 checks in 26 runs**; after the openly
  updated assertions below, all pass: `p2m1` 28 (review fixes added), `p2m2` 31 (new); `m6n` 46 (two assertions
  updated: the Chats row also has a chevron; the panel is titled "Find a Project"); `pos` 111 (its chat click is
  limited to the page, since the sidebar now also lists latest chats); `m8r` 18 (a "column" now means a visible
  panel: the closed phone sheet keeps the Capsule mounted, hidden); all other scripts unchanged and passing.
  Original mode: 10 screens byte-identical to the frozen reference build.

- **P2-M1 (Phase 2 safety & integrity):** tsc and build pass. Full regression **1118 checks in 25 runs**:
  `p2m1` 22 (new); `m4i` e 109 · 104 · 103 · 99, b 91, c 91; `m4` 48; `m6s` 11; `m6n` 46; `m6o` 21; `m6g` 17;
  `m6c` 9 (one assertion updated for D19: the unopened Galaxy no longer has a tab); `m7h` 13; `m8r` 18; `m1` 23;
  `m4b` 21; `m4c` 14; `pos` 111; `m9g` 13; `m4j` e 13 · b 11; `m9k` 34 · 34 · 33. Original mode: 10 screens
  (Home, Overview, Chat, Galaxy, Chats at 1440 and 390) byte-identical to the frozen reference build.

- M5c (final expert validation fixes): ready Overview rows never leave empty columns (the family that
  would wait in Later fills the row with its empty state); Later row is two tiles wide below 1536 px so
  headings are not truncated; Home's expert Galaxy tile may use the newest Galaxy; focus moves to the
  empty state's primary action when the guide is a strip (after Create Project); sidebar copy "No
  conversations started yet". tsc and build pass; `m4.mjs` 48; `m4i.mjs` e 84, b 91; `m5s.mjs` e 29;
  `m1.mjs` e 23. Run each script on its own: a headless Chrome left on a script's port from an aborted
  run is reused with its old state and gives false failures.
- M5b checkpoint: tsc and build pass. `m4i.mjs` PDF b 91, CSV c 91, Database d 80, PDF e 84 (1440); e CSV 83
  (1280×720), e Database 79 (390×844); `m4j.mjs` e 11; `m4b.mjs` e 21; `m4c.mjs` e 14; `m1.mjs` e 23; `pos.mjs` e 111;
  `m5s.mjs` e 29 (c 29); `m4.mjs` 48 (variant b layout plus expert-variant checks).
- M5a checkpoint: tsc passes; `m5s.mjs` (new, sidebar) 22; variant c: `m1.mjs` 23 (sidebar-safe clicks), `pos.mjs` 111,
  `m4i.mjs` PDF 91, `m4j.mjs` 11, `m4b.mjs` 21; variant b: `m4i.mjs` CSV 91 (unchanged). Test helper: `UX=b|c|d|e` pins the
  variant for a run.
- M4k2 checkpoint: tsc and build pass; `m4.mjs` 38 (internal actions, capacities, established Home
  default, saved layout persistence, original-mode parity); `m4i.mjs` PDF 91 (1440), Database 89
  (1280×720), CSV 90 (1024×768), CSV 90 (390×844); `m4j.mjs` 11; `m4b.mjs` 21; `m4c.mjs` 14; `m1.mjs` 23;
  `pos.mjs` 111.
- M4k checkpoint: tsc and build pass. `m4i.mjs` PDF 91, CSV 91, Database 90 (1440×1000); Database 89
  (1280×720); CSV 90 (1024×768); PDF 90 (390×844). `m4j.mjs` (new: two Constellations, guided Create
  Chat dialog, Capsule matches the choice, completion only after sending) 11. `m4b.mjs` 21; `m4.mjs` 29
  (adds original-mode parity and content-driven variant checks); `m4c.mjs` 14; `m1.mjs` 23; `pos.mjs`
  111. `scripts/verify-home-tiles.mjs` (run with `npx tsx`) fails on the `two-thirds` preset, added in
  6383b36 after the script's last change (5650807): pre-existing on `f1ce174`.
- M4t2 / M4i2 checkpoint: tsc and build pass; `m4i.mjs` PDF 92, CSV 92, Database 91 (1440), PDF 92
  (390), Database 91 (1280); `m4b.mjs` 21; `m4.mjs` 22 (tile order updated); `m4c.mjs` 14; `m1.mjs` 23;
  `pos.mjs` 111.
- M4i / M4t checkpoint: tsc and `vite build` pass. `m4i.mjs` (new, declared journey end to end):
  PDF 92, CSV 92, Database 91 at 1440×1000; PDF 92 at 390×844; Database 91 at 1280×720.
  `m4b.mjs` (rewritten: First-Time Home panel, Start vs Resume, Explore on my own, Hide setup and
  chip, skip/close, Replay, Restart and Return) 21. `m4.mjs` 22, `m4c.mjs` 14, `m1.mjs` 23,
  `pos.mjs` 111. `m2.mjs` and `m4e.mjs` (old five-step model with profile) are replaced by `m4i.mjs`.

- `npx tsc --noEmit -p .`: pass.
- `m1.mjs`: 23 / 23 pass. `m2.mjs`: 30 / 30 pass (profile, 4-step tour with Back, Pause, Hide →
  chip → restore, Project create, PDF Constellation create with inline guide, three chat marks,
  first question, completion, no setup afterwards). Cards verified inside the viewport.
- Identities: user-05 and user-04 see no setup (experienced); user-06 sees it; original mode keeps
  the original Get started.
- `m4b.mjs`: 30 / 30 (welcome, Back across steps, review, pause/resume, Replay as an experienced
  user, Restart First-Time Demo twice, Return to original user, original user's state unchanged,
  original experience without demo controls). `m2.mjs` 32 / 32 at 1440, 1280 and 390.
- `m4.mjs`: 26 / 26 pass (populated, empty, original parity, popover positioning at three sizes).
  `m2.mjs` 31 / 31 (adds the "Start a chat" toast check).
- `pos.mjs`: 111 / 111 pass. `m2.mjs` also 30 / 30 at 1280×720 and 390×844.
- M4e / M4f checkpoint: tsc and `vite build` pass; m1 23, m2 31 ×3 sizes, m4 26, m4b 39 + 8, m4c 14,
  m4e 43 ×3 types, pos 111.
- Pending: M4g–M6 tests, parity.
