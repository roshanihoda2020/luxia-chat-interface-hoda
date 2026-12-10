# Simplified Core UX — handoff

Branch `feature/simplified-core-ux`, created from `main` at `f1ce174`. Not merged into `main`.
Tools & Agents work is not part of this branch.

## Preview gate (two locks)

1. Build flag `VITE_CORE_UX_PREVIEW=true` (for example in `.env.development.local`, never committed).
2. URL parameter per browser tab: `?core-ux=preview` switches the simplified experience on (remembered
   for the tab in sessionStorage); `?core-ux=original` switches it off.

Without the build flag the app is identical to `main`. A slim banner at the top shows when the preview
is on, with "Show original".

Code: `src/app/features/core-ux/previewMode.ts` (`useCoreUxPreview()`), `CoreUxPreviewBanner.tsx`.
Every simplified behaviour checks `useCoreUxPreview()` and keeps the original path untouched.

## Milestones

| | Scope | Status |
|---|---|---|
| M0 | Branch, worktree, preview gate | Done |
| M1 | Unified context selector + Capsule (C3) | Done |
| M2 | Guided onboarding + scoring | — |
| M3 | Minimal default Home | — |
| M4 | Simplified Project experience | — |
| M5 | Product-wide simplification | — |
| M6 | Validation and review | — |

## M1 · Unified context selection

- Project Chat: the separate Project and Constellation selectors under the message box become one
  control, `Project / Constellation ▾` (`features/core-ux/UnifiedContextControl.tsx`). It opens the
  Home picker (`HomeAskContextPicker`) at the current Project's knowledge; "Change Project" goes to
  step 1. Short text explains Galaxy and Constellation.
- Same Project: the existing rule (`handleComposerSelectKnowledge`): empty chat changes in place,
  a chat with messages starts a new chat and the unsent text moves; Galaxy opens the Galaxy chat.
- Another Project (`handleComposerSelectContext`): opens that Project's chat with the chosen
  knowledge (an existing one, else a new chat). The current chat and its unsent text stay in their
  Project.
- Capsule (C3): the Constellation switcher becomes read-only identity; Project name, Read more,
  Open Constellation, all sections and Save Constellation are unchanged. Galaxy panel unchanged.
- Home: "Ask Project" is removed from the "+" menu; a visible `Luxia help ▾` control opens the
  same picker, with "Luxia help" as the first choice to return to general Ask Luxia.

## Protected (unchanged by design)

Home Builder (tiles, Library, saved layouts), page heading system and breadcrumbs, Chat heading (H0),
Chat Tabs, the Constellation Capsule (layout, sections, settings, editing), the Galaxy panel,
permission models, conversation lifecycle.

## Open questions for Product / Engineering

- Production storage for onboarding progress and a real first-login signal (prototype uses mock
  localStorage).
- Profile persistence; account-setup name and job title are not kept today.
