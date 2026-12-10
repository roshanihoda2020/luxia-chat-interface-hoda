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
| M1 | Unified context selector + Capsule (C3) | — |
| M2 | Guided onboarding + scoring | — |
| M3 | Minimal default Home | — |
| M4 | Simplified Project experience | — |
| M5 | Product-wide simplification | — |
| M6 | Validation and review | — |

## Protected (unchanged by design)

Home Builder (tiles, Library, saved layouts), page heading system and breadcrumbs, Chat heading (H0),
Chat Tabs, the Constellation Capsule (layout, sections, settings, editing), the Galaxy panel,
permission models, conversation lifecycle.

## Open questions for Product / Engineering

- Production storage for onboarding progress and a real first-login signal (prototype uses mock
  localStorage).
- Profile persistence; account-setup name and job title are not kept today.
