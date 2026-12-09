# Tools & Reusable Chats — Open Engineering Questions

This document lists the engineering decisions that the Concept Demo deliberately does **not** answer.
The demo designs the experience only. Wherever behaviour depends on one of these decisions, the demo
either simulates the most neutral option and labels it, or leaves the behaviour out.

Labels used across the Tools & Agents docs:

| Label | Meaning |
|---|---|
| **VERIFIED** | Exists in the current Luxia prototype or the original product (file reference given) |
| **CONFIRMED** | A product requirement confirmed in the brief / V3 approval |
| **UX PROPOSAL** | A design recommendation shown in the demo, not yet approved as a product feature |
| **OPEN QUESTION** | Needs an engineering (or product + engineering) decision; listed below |

Nothing below is implemented as real behaviour. Concept-demo state lives only in browser storage under
`luxia-tools-concept:*` / `tools-concept:<user>` keys.

---

## 1. Explicit "@" Tool invocation

**Classification:** UX PROPOSAL inside existing rules (V3 §"@" is for explicit invocation only).

**What the demo does:** typing "@" offers only the Tools already in effect for this chat
(Organization-wide, Project, Constellation or chat-level Tools that are ready and permitted). Choosing
one names it for that message. It never adds a Tool to the chat, and it cannot reach a Tool that is
not active.

**Open questions**
1. May "@" invoke a Tool that is available to the user but not yet active in this chat (a one-time use
   without enabling it)? If yes: which permission check applies, and is the use recorded anywhere?
2. Does an explicit "@" override the router (forces the Tool) or only hint it?
3. How should "@" behave when the named Tool needs setup, input or confirmation — fail inline, or
   start the normal input/confirm flow?

## 2. Updating a shared Constellation from a chat

**Classification:** UX PROPOSAL. The demo labels it "Proposed concept · not a confirmed product feature".

**What the demo does:** only users who may already configure the Constellation (existing rule
`canAdministerProjectConfiguration`) see "Update the shared Constellation…" in the composer "+". The
dialog previews which chat Tools would be turned on for the Constellation and which guidance would be
copied, and asks for confirmation. Chat instructions are not copied (they are pointed to
Constellation Settings → Configuration).

**Open questions**
1. Is this action wanted at all, or must shared changes always happen in Constellation Settings?
2. Propagation: do chats already open on this Constellation pick up the change immediately, on next
   message, or only new chats?
3. Audit: is the change recorded (who, when, from which chat)? Is there an undo / version history?
4. Concurrency: what happens if two managers change the same Constellation's Tools at once?
5. Notification: are other members told that the Constellation's Tools changed?

## 3. Saved configurations ("Save for reuse")

**Classification:** CONFIRMED (save context refs + instructions + eligible Tool refs with per-Tool
guidance + supported preferences; never history, results, credentials or artifacts).

**Open questions**
1. Storage contract: where are saved configurations stored (account service?), and what is the schema
   version / migration rule?
2. Ownership: are they strictly personal? Can they ever be shared, transferred, or kept when a user
   leaves the Organization?
3. Reference integrity: when a referenced Project, Constellation or Tool is removed, archived or loses
   permission, what does the configuration keep (the demo shows "Needs attention" / "No access")?
4. Per-Tool guidance: is there a backend field for guidance per Tool reference (at chat, configuration
   and Constellation level), and what is its length limit?
5. Supported preferences: which composer preferences (response mode, language, assistant) are real,
   persistent settings? Several are presentational in the prototype today.

## 4. Home shortcuts

**Classification:** CONFIRMED (Add to Home for saved configurations and Constellations; arranged in
Customize Home).

**Open questions**
1. Account-level Home persistence: the prototype stores Home layouts in browser storage. Where will
   layouts and their shortcut references be stored?
2. Shortcut references: should a shortcut that points to a deleted configuration or a Constellation the
   user lost access to be removed automatically or stay with a status (the demo keeps it with a status)?

## 5. Tool lifecycle in Organization Settings

**Classification:** CONFIRMED (setup requests, readiness, removal impact, member read-only, background
integrations, restricted Tools). Counts and states in the demo are illustrative.

**Open questions**
1. Setup request workflow: who receives a request (Luxia team, Admin Panel queue), what states exist,
   and is there an SLA or notification? The demo shows Requested → "Simulate: Luxia completed setup".
2. Removal impact: what is the real reference model (which Projects, Constellations, saved
   configurations and Home shortcuts reference a Tool)? What happens to running or scheduled work?
3. Background integrations: who can pause or resume them, and what happens to queued events while
   paused?
4. Restricted (customer-specific) Tools: how is availability per tenant decided and shown?

## 6. Tool scope, delegation and execution

**Classification:** CONFIRMED four scopes (Organization / Project / Constellation / chat); Galaxy uses
Project Tools directly and Constellation Tools by delegation.
**VERIFIED:** Galaxy "Constellation execution" Parallel / Sequential exists in the original product
(`frontend-v2/.../chat-redesign/components/GalaxyPanel.tsx:162-186`, per conversation, default
Parallel, sent with each question).

**Open questions**
1. Execution mode contract: how does the mode reach the orchestrator in the new product, and does it
   apply to Tool runs inside each Constellation or only to Constellation order?
2. Inheritance: can a Constellation turn off a Project-level Tool for itself? Can a chat turn off an
   inherited Tool?
3. Write safety: idempotency and retry rules for consequential Tool actions; how is an "unknown
   outcome" checked?
4. Constellation Tool management authority: the demo reuses the existing Constellation configuration
   rule (Owner / Manager). Confirm this is the right rule for Tools.

## 7. Outputs (artifacts)

**Classification:** CONFIRMED output types and destinations at UX level (Project Outputs for
Project / Constellation / Galaxy chats, simulated; Ask Luxia preview and supported actions only, no
Project required, no personal library).

**Open questions**
1. Storage: where are outputs stored (S3 was discussed), and in which format per type (chart, table,
   PDF/document, presentation, code, report)?
2. Retention: how long do unsaved outputs live inside a conversation?
3. Ownership and permissions: who owns a saved output, and who can see it in Project Outputs?
4. Chat deletion: does deleting a conversation delete its outputs, including saved ones?
5. Dashboards: which output types are compatible with Dashboards, and is adding one a copy or a link?
6. Ask Luxia: are outputs from Ask Luxia ever saved anywhere (the demo offers preview and download
   only)?
7. Save permission: the demo reuses the existing rule for creating saved outputs (Owner, Manager and
   Analyst may; Member may not). Is that the rule for outputs produced by Tools, too?
8. Output types: chart, table and report exist as saved-output types today. Are document (PDF),
   presentation and code new saved-output types, or only downloadable files?
9. Identity: is a saved output a copy of the result at save time, or a live link to the run? What
   happens when the same run is saved twice, or from a re-run?
10. Download: which formats does each type download as (for example PDF, PPTX, .py, CSV), and is the
    file generated on demand or stored?
11. "Not now": the demo remembers the choice per run and keeps the output in the conversation. Should
    the offer reappear later (for example from the conversation's outputs), and is there a list of a
    conversation's unsaved outputs?

**What the demo does (UX proposal, simulated):** the output appears inline at the end of the run with
a progressive preview (first slide / first section / first lines; Expand shows everything, no modal).
In a Project, Constellation or Galaxy chat: Save output → "Saved to <Project> outputs" with View;
Not now → "Kept in this conversation." with Save still available. Chart, table and report can then be
added to a Dashboard (optional step). Saved outputs appear on the Project's Dashboards page under
"Saved in this demo"; the real saved outputs and Dashboards are never written. Ask Luxia: preview,
Copy (code) and a simulated Download only.

## 8. Luxia AI workspace

**Classification:** VERIFIED blocker. The `/luxia-ai` route redirects to Home because
`LUXIA_AI_WORKSPACE_AVAILABLE` is false in the prototype.

**Open question:** when will the workspace be enabled, and should concept conversations (namespaced in
the demo) appear in its history?

## 9. Not built on purpose

| Item | Why it is not built |
|---|---|
| AI-suggested instructions / guidance | Unconfirmed; needs an LLM service contract and review rules |
| Autonomous or scheduled agent runs | Out of scope (no autonomous execution) |
| Sharing saved configurations | Sharing permissions are an engineering decision |
| Credentials / connection setup UI | Belongs to the internal Admin Panel |
| Separate "Agent" product, editor or avatar picker | Rejected: one chat system, Home appearance owns styling |
