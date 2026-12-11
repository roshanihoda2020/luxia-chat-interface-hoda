# M9 · Conditional feasibility (Refined Architecture R)

Two items in the Refined R instruction are conditional: assess them, do not implement them without
approval. Labels: confirmed in code · approved requirement · prototype-only behaviour · assumption ·
unresolved decision.

## G4 · Where people land after adding knowledge

**Today (confirmed in code, `App.tsx` `handleCreateConstellationDraft`):**
- After a Constellation is created, the app opens that Constellation's Settings.
- Preview variants show one next step:
  - When guided setup is open (d, e), its card "Your knowledge is ready" offers **Start a chat**. The card is anchored below the settings tabs, so title, breadcrumbs and tabs stay usable (R-O).
  - Otherwise a toast offers **Start a chat**.
- The original build shows a plain "Constellation created." toast.

**Journeys checked:**

| Journey | Landing on Settings | Landing in a new chat |
|---|---|---|
| First-time owner adding the first knowledge (User 06) | One extra tap (Start a chat). Settings says everything there is optional. | Fastest route to a first answer. |
| Admin or owner configuring access or sources | Needed: access rows, sources and the instruction are checked here. | Would hide the place they came to configure. |
| Adding a second Constellation to an established Project | Useful: name, description and instruction review. | Creates a chat the user may not want; chats are only counted once started (M2), but an empty chat would still open. |
| Data still processing (production) | Shows status. | Assumption: answers may be incomplete until processing finishes. |

**Assessment:** landing on Settings is safe in every journey and keeps Settings reachable. A direct landing in a chat is safe only for the first-time owner journey. Choosing it by journey would need a "first knowledge in this Project, created from guided setup" signal; that signal exists (`setupGuideActiveRef` plus the Project's Constellation count).

**Decision (no code change):** keep landing on Settings, with the single **Start a chat** next step already in place.
- **Unresolved decision for the owner:** land first-time owners in the chat when guided setup is open. This is a small change in `handleCreateConstellationDraft`, gated to d and e.

## Q1 · Quick Start: "Ask about your files"

**Idea (audit recommendation, not approved):** drop files; a Project and its knowledge are created with safe defaults (Private); the answer arrives; afterwards the user sees "Saved in Project X · Rename".

**What exists (confirmed in code):**
- Creating a Project (`handleCreateProject` path in `App.tsx`; the New Project dialog asks only for a name) auto-creates its Galaxy chat.
- Creating a Constellation from a draft (`handleCreateConstellationDraft`) takes a name, type, description, instruction and a source built from the uploaded file (`buildConnectedSourceFromDraft`).
- Guided setup already sequences Project → knowledge → first question (`onboarding/journey.ts`).

**Constraints (approved requirements):**
- No automatic creation of persistent resources.
- No permission changes.
- Personal (private) Data Sources need ownership or explicit access.
- Organization Admin does not imply Project Owner.

**Assessment:**
- **Technically feasible in the prototype:** the steps exist and can be chained.
- **As described it conflicts with "no automatic resource creation".** Dropping files would create a Project, a Constellation and a Data Source without the user choosing them.

**A compliant variant would make creation explicit.**
1. One sheet: "Create a Project for these files?" It shows the proposed names (editable), "Private to you" as the access setting, and the file types found.
2. One confirm button creates them.
3. Then the first question.

This still needs owner approval of:
- the default names;
- "Private to you" as the default access;
- which file types map to which Constellation type;
- what happens to the files if the user cancels.

**Platform questions (assumption, needs confirmation):**
- Whether a Project can be created with only the creator as Owner and no organization policy step.
- Processing time before the first answer.
- Whether an organization can disable self-service Project creation (`canCreateProject` exists in the prototype).

**Decision (no code change):** Quick Start is not implemented in this branch. It is feasible as an explicit, confirmed flow and is listed as an owner decision with the questions above. Guided setup stays the supported first-time path.
