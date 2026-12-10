# Simplified Core UX: workflow protocol (permanent rules)

These rules apply to every session on this project, on any computer. `HANDOFF.md` and
`ENGINEERING_CHANGE_MAP.md` are the companions to this file.

## 1. Branch protection
- All work stays on `feature/simplified-core-ux`, in the product owner's existing local Luxia project
  folder. No other folder, clone, worktree or branch.
- Never merge into `main`, never push to `main`, never modify `feature/tools-agentic-workspace`,
  never deploy, never rewrite published history, never force-push, never discard work.
- Completing milestones, passing tests or design approval is **not** permission to merge. Only a
  separate, explicit authorization from the product owner can permit a future merge. This branch
  stays an independent design proposal until then.

## 2. Commit organization
Feature areas (use the prefix in commit messages; do not mix unrelated areas in one commit; note
shared dependencies when a change cannot be separated):

| # | Area | Prefix |
|---|---|---|
| 1 | First-Time User Experience | `feat(onboarding)` |
| 2 | Guided Knowledge Setup | `feat(knowledge-guide)` |
| 3 | Everyday Home Simplification | `feat(home)` |
| 4 | Chat Experience and Context Selection | `feat(chat)` |
| 5 | Project Experience | `feat(project)` |
| 6 | Shared UX and Interaction Improvements | `feat(interactions)` / `fix(interactions)` |
| 7 | Preview-only Demo Infrastructure | `feat(demo)` |
| 8 | Validation and Engineering Handoff | `test(...)`, `docs(handoff)` |

Commits made before this protocol use `feat(core-ux)`; they are classified in
`ENGINEERING_CHANGE_MAP.md` without rewriting them.

## 3. Continuous checkpoints
After every completed and tested milestone: commit, push to `origin/feature/simplified-core-ux`,
update `HANDOFF.md` and `ENGINEERING_CHANGE_MAP.md`, verify local HEAD == remote, verify `main` and
`feature/tools-agentic-workspace` unchanged. Never wait until the end to push.

## 4. PAUSE
On **PAUSE** (no clarification, high priority):
1. Stop expanding work at the nearest safe point; no new tasks or improvements.
2. Save files; check `git status` and the branch; keep unfinished work; exclude secrets, `.env*`
   (except `.env.example`), screenshots, unrelated or generated files.
3. Update `HANDOFF.md`: current milestone, completed milestones, status, exact task, last completed
   action, next action, remaining tasks, latest decisions and feedback, known bugs, incomplete
   functionality, pending tests, preview configuration, install/startup, audit ZIP requirements,
   change map status.
4. Commit immediately, even if unfinished, with an honest checkpoint message
   (`wip(<area>): pause checkpoint during …`). Document build errors or failing tests instead of
   fixing them.
5. Push (no force). Verify local and remote hashes; report the exact blocker if the push fails;
   never claim GitHub has the work unless verified.
6. Verify portability: dependencies, environment variable names (no values), machine-specific
   paths, local assets, startup commands, anything not transferable (ignored files, localStorage).
7. Report: branch, checkpoint hash, push status, sync, milestone, stopping point, next task,
   blockers, ready-to-resume yes/no, branch URL. Then **stop** (do not resume by itself).

## 5. RESUME
On **RESUME**: confirm repository and branch, check for uncommitted work, fetch and fast-forward
safely, read `HANDOFF.md` and `ENGINEERING_CHANGE_MAP.md`, recover requirements and feedback, find
the exact stopping point, continue the unfinished task. No restart, no repeated milestones, no new
plan unless genuinely necessary, no new branch or worktree.

## 6. CHECKPOINT
On **CHECKPOINT**: the PAUSE save, documentation, commit, push and verification (steps 2–6), then
continue the current implementation immediately without waiting.
