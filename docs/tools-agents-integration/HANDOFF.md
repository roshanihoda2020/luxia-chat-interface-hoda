# Tools & Agents integration — handoff

Keep this file current at every checkpoint. It lets any computer or new session continue without
earlier conversation history.

## Where the work lives

| | |
|---|---|
| Repository | https://github.com/roshanihoda2020/luxia-chat-interface-hoda |
| Branch | `feature/tools-agents-integration` (this work only) |
| Started from | `main` at `944d173` (approved baseline, includes the Simplified Core UX) |
| Previous demo (read only) | `feature/tools-agentic-workspace` at `ad640ed` — ported file by file, never merged |
| Reference plan | "Tools & Agents: corrected integration plan (revision 2)" (owner document) + the approved Section 9 decisions below |

Rules: commit and push only to this branch; never merge or push to `main`; never force-push. Do not
touch the 14 Dec stash in the main folder (do not apply, pop or delete). Never commit `.env*` (except
`.env.example`), `package-lock.json` changes, screenshots, `.claude/`, `.cursor/`, `docs/agent-council*`
or credentials. No new dependencies. No redesign, no new discovery, advisors only when needed.
Implementation proceeds one milestone at a time; stop after each for owner approval.

## Resume on another computer

```bash
git clone https://github.com/roshanihoda2020/luxia-chat-interface-hoda.git luxia-tools
cd luxia-tools && git checkout feature/tools-agents-integration && npm ci
npx vite --port 5311 --strictPort                                   # flag off (normal product)
VITE_TOOLS_CONCEPT_DEMO=true npx vite --port 5312 --strictPort      # flag on (bash; PowerShell: $env:VITE_TOOLS_CONCEPT_DEMO="true")
```

Open `http://127.0.0.1:5312/?tools-demo=concept` to switch the integration on for that tab (banner
"Tools & Agents · in progress · Tool actions are simulated", with Reset and Exit). Without the flag,
or without the parameter, the app is the approved baseline.

## Approved decisions (owner, 15 Dec 2026)

1. **Helios:** direct and delegated Tool execution, including simulated multi-Constellation orchestration and combined results. Simulated behaviour is clearly labelled; normal-mode routing is preserved.
3. **Tool states:** On / Optional / Off, shown as "On for this…", "Can be turned on", "Not available". Lower scopes only narrow.
6. **Saved configurations and Chat shortcuts (M6 included):** personal and private; name, purpose, instructions, context, Tools and Tool guidance; Save for reuse; Chat shortcut Home tiles; Constellation Add to Home; managed through Customize Home. Never conversation history, results, files or credentials. Reusable chat configurations — no Agent pages, tiles, builders or workspaces.
7. **Exposure:** temporary double-lock gate (`VITE_TOOLS_CONCEPT_DEMO` + `?tools-demo=concept`) protects the baseline while integrating into the real product; removal or replacement reviewed only after final owner approval.
8. **Categories and effects:** Connector / Integration / Extension; operation labels Reads / Creates / Changes / Deletes / Sends; Read / Write / Destructive confirmation levels as a **proposed** technical model, never presented as a production guarantee.
11. **Capsule:** a Tools accordion with read-only Tool information and a "Manage Tools" link to Constellation Settings. One authoritative place for persistent Tool configuration. All existing editable Capsule sections, permissions and settings are preserved (the Capsule is not made read-only).
13. **Galaxy routing:** Auto/Manual preserved. Parallel/Sequential applies to multi-Constellation execution, shown only when relevant to Auto routing, hidden in Manual. Normal-mode Galaxy unchanged. Multi-Constellation execution is not Tool chaining.
- **2, 4, 5, 10, 12** accepted as recommended: draft technical docs used only where they match the signed guide or the approved demo (rest labelled proposed); Tool Builder / My tools future; personal connectors as status only; assignment permissions (Org Admin → Organization; Owner/Manager → Project, Galaxy, Constellation; any user → own chat; Analysts can't assign; Org Admin never inherits Project Owner); Project outputs now, Constellation library future.
- **9 (provisional, pending confirmation):** Galaxy "verification" and VerifAI treated as the same Tool in the prototype through an id mapping only — no id rename, no merged identity, no backend contract change; the VerifAI workspace stays.
- Excluded unless reopened: illustration A/B/C, Home header Search, composer Option C, "Update the shared Constellation".

Baseline corrections from the review: the Capsule's accordions are editable today (only its Constellation switcher is read-only); the Galaxy Helios list also feeds Project Overview, so gated changes must leave Overview identical in normal mode.

## Milestones

| | Scope | Status |
|---|---|---|
| M1 | Foundation, scopes, permissions and feature gate | **Done** |
| M2 | Tool Catalog, Detail Drawer and Organization Tools | Next (awaiting owner approval) |
| M3 | Galaxy, Helios, Constellation and Capsule | — |
| M4 | Chat Tools, Composer and Execution | — |
| M5 | Artifacts and Project Outputs | — |
| M6 | Saved Configurations and Chat Shortcuts | — |
| M7 | Responsive validation and final integration review | — |

### M1 (done)

- `src/app/features/tools/scope.ts` — ported Tool model (four scopes, facets, effective Tools, Galaxy direct/delegated resolution) plus the approved model: `resolveToolSetting` (On/Optional/Off, narrowing only, reports blocked widening), `TOOL_SETTING_LABEL`, `TOOL_UNAVAILABLE_REASON_LABEL`, `TOOL_CATEGORY_LABEL`, `confirmationLevelOf` + `TOOL_CONFIRMATION_MODEL_STATUS = "proposed"`, `canonicalToolId` (provisional VerifAI mapping), `canAssignToolsAt` (built on `permissions/accessGuards.ts`).
- `src/app/features/tools-concept/` — `demoMode.ts` (double-lock gate), `behaviour.ts`, `conceptStore.ts` (namespaced `luxia-tools-concept:v3:` store), `fixtures.concept.ts` (loaded only when the gate is on), `copy.ts`; "agent" types renamed to saved configuration / Chat shortcut (`SavedConfiguration`, `ConstellationShortcutProfile`, `ShortcutRef`, `savedConfigurations`, `chat-shortcut` tiles).
- `ToolsIntegrationMount.tsx` (the single App-level entry; the banner module is dropped from builds without the flag) and `ui/ToolsIntegrationBanner.tsx`.
- `App.tsx`: one import and one mount line. `src/vite-env.d.ts`, `.env.example`: the flag.

### Validation (M1)

- `npm run typecheck`: pass.
- `docs/tools-agents-integration/validation/m1.mjs`: **18 / 18 pass** — Home identical to `944d173` with the flag off, with the flag on but not activated, and after Exit; `?tools-demo=concept` ignored without the flag and nothing written; gate shows the banner; store seeded with saved configurations (no Agent objects); narrowing can't widen; decision 3 labels; decision 8 categories and proposed levels; decision 9 mapping; Org Admin manages Organization Tools but not Project Tools without a Project role; Owner/Manager assign, Analyst/Member can't; any user only in their own chat.
- Run: start `main` on 5300, this branch on 5311 (flag off) and 5312 (flag on), then `node docs/tools-agents-integration/validation/m1.mjs <shots-folder>` (env `BASELINE_URL`, `OFF_URL`, `ON_URL`, `CHROME_PATH`).

## Next: M2 (after approval)

Port `ToolDetailDrawer`, `ToolManagement`, `ConceptToolsCatalog`, `ToolCard`, `ToolGlyph` (restyle to current tokens; check against the Tile Catalog) and adapt `OrganizationToolsSection` / `ConceptOrganizationTools` / `settings/ia.ts` into the current settings IA. Catalog shows Connector / Integration / Extension; drawer shows facets, operations with effects, connection, scopes and limitations; admin lifecycle (Make available, Request setup, Pause/Resume, Remove with impact preview); Members read-only; customer-specific Tools never listed.
