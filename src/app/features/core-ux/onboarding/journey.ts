import type { SetupActions, SetupFacts, SetupStepId } from "./onboardingStore";
import { createStageGuide, type CreateFlowState } from "./createFlowGuide";
import { isExpertLayout, isWorkspaceSidebar } from "../previewMode";

/**
 * Simplified Core UX · the guided journey, declared once. Every stage is an ordered list of substeps;
 * each substep states its kind, where it happens, what it frames, how it is completed and what the
 * user does next. The guide controller (GuidedStepLayer) only renders the current substep and moves a
 * single pointer; it never infers the journey from the page.
 *
 * - info: read, then Next (acknowledged in progress.seen).
 * - action: the user uses the real, highlighted control; the hint names it.
 * - form: the whole form or dialog is framed, including its own buttons; the hint follows validation.
 *
 * Completion comes only from real state: workspace facts, the open dialog, the page, or the form's
 * published state. Tutorial Back/Next never change the product.
 */

export type SubstepKind = "info" | "action" | "form";
export type CardSide = "bottom" | "top" | "right" | "left";

/** Dialogs the journey leads through (marked with data-guide-dialog); any other modal is "other". */
export type GuideDialog = "" | "new-project" | "create-chat" | "other";

export interface JourneyContext {
  view: string;
  dialog: GuideDialog;
  facts: SetupFacts;
  actions: SetupActions;
  flow: CreateFlowState | null;
  seen: string[];
  orientationDone: boolean;
}

export interface Substep {
  id: string;
  kind: SubstepKind;
  title: string;
  body: string;
  /** The forward instruction for action and form substeps. "{where}" becomes "above", "on the left", … */
  hint?: string;
  target?: () => Element | null;
  side?: CardSide;
  /**
   * Inline placement: the card is rendered in the page flow inside this slot (forms, large
   * sections), so it can never cover the target or its neighbours. Without the slot it is anchored.
   */
  slot?: string;
  done: boolean;
  /** The user is where this substep happens. */
  here: boolean;
  /**
   * Not here: where to go, with a way to get there. The card points at `anchor` (default: the
   * navigation), so it is never a free-floating panel.
   */
  away?: { title?: string; body: string; go: { label: string; run: () => void }; anchor?: () => Element | null; side?: CardSide; align?: "start" | "center" | "end" };
  /** Here, but the real control is not on screen (for example a collapsed menu on a phone). */
  shortcut?: { label: string; run: () => void };
  /** Self-explanatory step (a one-field dialog): frame the target, show no card. */
  quiet?: boolean;
  /** Inline only as a one-line strip (progress and controls): the target already says what to do. */
  strip?: boolean;
}

export const JOURNEY_ORDER: SetupStepId[] = ["orientation", "project", "knowledge", "question"];

const visible = (element: Element | null | undefined): Element | null =>
  element && element.getBoundingClientRect().width > 0 ? element : null;

/** A whole component when it fits on screen; otherwise its most relevant part (phones, short windows). */
const fitting = (whole: Element | null | undefined, part: Element | null | undefined): Element | null =>
  whole && whole.getBoundingClientRect().height <= window.innerHeight * 0.5 ? whole : part ?? whole ?? null;

const homeTiles = () => Array.from(document.querySelectorAll<HTMLElement>("[data-home-tile-id]"))
  .filter((tile) => !tile.hidden && /^(projects|chats)/.test(tile.getAttribute("data-home-tile-type") ?? ""));

export const chatComposer = () => {
  const input = document.querySelector('textarea[placeholder="Ask something"]');
  const trigger = document.querySelector("[data-core-ux-context-trigger]");
  let node = input?.parentElement ?? null;
  while (node && trigger && !node.contains(trigger)) node = node.parentElement;
  return node ?? input;
};

const newChatInProject = () =>
  document.querySelector("[data-core-ux-start-chat]")
  // Stable hook, not the visible label (variants word it "New Chat" or "New chat").
  ?? document.querySelector("[data-project-overview-new-chat]")
  ?? null;

export function substepsFor(stage: SetupStepId, ctx: JourneyContext): Substep[] {
  const { view, dialog, facts, actions, flow, seen } = ctx;
  const noOtherDialog = dialog !== "other";

  switch (stage) {
    case "orientation": {
      const here = view === "home" && !dialog;
      const away = { body: "The tour runs on Home and takes a minute.", go: { label: "Go to Home", run: actions.goHome } };
      const read = (id: string) => ctx.orientationDone || seen.includes(id);
      const phoneNav = (document.querySelector("[data-luxia-nav-opener]")?.getBoundingClientRect().width ?? 0) > 0;
      const hasTiles = homeTiles().length > 0;
      if (isExpertLayout()) {
        // Only what exists today: Projects and chats are mentioned where they will appear, and the
        // workspace tip is shown only when there is something (or a sidebar section) to point at.
        const sidebar = isWorkspaceSidebar();
        const steps: Substep[] = [
          {
            id: "orientation:navigation",
            kind: "info",
            title: "Find your way",
            body: phoneNav
              ? "The menu has Home, Data Sources and Tools. Your account and settings are at the bottom."
              : sidebar
                ? "Home, Data Sources and Tools are here. Your Projects and conversations will be listed below."
                : "Home, Data Sources and Tools are here. Your account and settings are at the bottom.",
            target: phoneNav
              ? () => document.querySelector("[data-luxia-nav-opener]")
              : () => document.querySelector('[aria-label="Global workspace"]') ?? document.querySelector('[data-guide="navigation"]'),
            side: phoneNav ? "bottom" : "right",
            done: read("orientation:navigation"),
            here,
            away,
          },
          {
            id: "orientation:ask",
            kind: "info",
            title: "Ask Luxia",
            body: facts.hasProject
              ? "Ask how to do something in Luxia, or choose a Project to ask about its documents and data."
              : "Ask how to do something in Luxia. Once you have a Project, you can ask about its documents and data here too.",
            target: () => fitting(document.querySelector("[data-home-start-panel]"), document.querySelector("[data-home-ask-composer]")),
            side: "bottom",
            done: read("orientation:ask"),
            here,
            away,
          },
        ];
        if (sidebar && !phoneNav) {
          steps.push({
            id: "orientation:workspace",
            kind: "info",
            title: "Your Projects and chats",
            body: facts.hasProject
              ? "Open a Project, or expand it to see its conversations. Recent chats are listed below."
              : "Your Projects and their conversations appear here. You create your first one next.",
            target: () => document.querySelector('[data-guide="sidebar-projects"]'),
            side: "right",
            done: read("orientation:workspace"),
            here,
            away,
          });
        } else if (hasTiles) {
          steps.push({
            id: "orientation:workspace",
            kind: "info",
            title: "Your workspace",
            body: "Your Projects and recent chats, one click away. Customize Home changes what you see here.",
            target: () => { const tiles = homeTiles(); return tiles.length ? fitting(tiles[0].parentElement, tiles[0]) : null; },
            side: "top",
            done: read("orientation:workspace"),
            here,
            away,
          });
        }
        return steps;
      }
      return [
        {
          id: "orientation:navigation",
          kind: "info",
          title: "Find your way",
          body: phoneNav
            ? "Open the menu for Home, Data Sources and your Projects. Your account and settings are at the bottom."
            : "Home, Data Sources and your Projects are here. Your account and settings are at the bottom.",
          target: phoneNav
            ? () => document.querySelector("[data-luxia-nav-opener]")
            : () => document.querySelector('[data-guide="navigation"]'),
          side: phoneNav ? "bottom" : "right",
          done: read("orientation:navigation"),
          here,
          away,
        },
        {
          id: "orientation:ask",
          kind: "info",
          title: "Ask Luxia",
          body: "Ask how to do something in Luxia, or choose a Project to ask about its documents and data.",
          target: () => fitting(document.querySelector("[data-home-start-panel]"), document.querySelector("[data-home-ask-composer]")),
          side: "bottom",
          done: read("orientation:ask"),
          here,
          away,
        },
        {
          id: "orientation:workspace",
          kind: "info",
          title: "Your workspace",
          body: hasTiles
            ? "Your Projects and recent chats, one click away. Customize Home changes what you see here."
            : "Your Projects and chats appear on Home once you create them. Search finds any Project, Chat or Constellation.",
          target: hasTiles
            ? () => { const tiles = homeTiles(); return tiles.length ? fitting(tiles[0].parentElement, tiles[0]) : null; }
            : () => document.querySelector('input[aria-label^="Search Projects"]'),
          side: "top",
          done: read("orientation:workspace"),
          here,
          away,
        },
      ];
    }

    case "project":
      return [
        {
          id: "project:start",
          kind: "action",
          title: "Create your first Project",
          body: "A Project holds the documents, data and chats for one topic, client or team.",
          hint: "Select New Project {where}.",
          target: () => visible(document.querySelector('[data-guide="new-project"]')),
          side: "bottom",
          done: dialog === "new-project" || facts.hasProject,
          here: view === "home" && noOtherDialog,
          away: { body: "New Project is on Home.", go: { label: "Go to Home", run: actions.goHome } },
          shortcut: { label: "Create Project", run: actions.openNewProject },
        },
        {
          id: "project:name",
          kind: "form",
          title: "Name your Project",
          body: "A name is enough. The description is optional, and you can invite people later.",
          hint: "Enter a name, then select Create Project.",
          target: () => document.querySelector('[data-guide-dialog="new-project"]'),
          side: "right",
          done: facts.hasProject,
          here: dialog === "new-project",
          away: { body: "Your Project was not created yet. Start again with New Project.", go: { label: "Create Project", run: actions.openNewProject } },
          // A one-field dialog explains itself: frame it, no card on top of it.
          quiet: isExpertLayout(),
        },
      ];

    case "knowledge": {
      const creating = view === "constellation-create";
      const order = ["basics", "data", "review"] as const;
      const reached = flow ? order.indexOf(flow.step) : -1;
      const formStage = (stage: (typeof order)[number], index: number): Substep => {
        const text = createStageGuide(stage, flow, isExpertLayout());
        return {
          id: `knowledge:${stage}`,
          kind: "form",
          ...text,
          target: () => document.querySelector(`[data-guide-create-step="${stage}"]`),
          slot: isExpertLayout() ? undefined : "[data-core-ux-form-guide-slot]",
          done: facts.usableKnowledge || (creating && reached > index),
          here: creating && noOtherDialog,
          away: { body: "Constellations are created from your Project.", go: { label: "Open your Project", run: () => actions.openProject("knowledge") } },
        };
      };
      return [
        {
          id: "knowledge:find",
          kind: "action",
          title: isExpertLayout() ? "Add your documents or data" : "How to add knowledge",
          body: isExpertLayout()
            ? "Luxia answers your questions from what you add."
            : "In Luxia, knowledge lives in Constellations. Each one is connected to a Data Source, which stores your files or database connection.",
          hint: isExpertLayout() ? "Select Add documents or data {where}." : "Select Add Constellation {where}.",
          // The whole Constellations tile: its empty state explains, its action is the way forward.
          // Refined R (R-O): the floating card points at the action itself and never sits in the tile.
          target: () => {
            const action = document.querySelector("[data-core-ux-add-constellation]");
            return isExpertLayout() ? action : action?.closest("article") ?? action;
          },
          side: "bottom",
          // Expert layout: a one-line strip inside the empty state (no inserted sibling, no reflow);
          // the empty state's own text and Add Constellation already say what to do.
          slot: isExpertLayout() ? undefined : '[data-core-ux-guide-slot="constellations"]',
          strip: false,
          done: creating || facts.usableKnowledge,
          here: view === "project" && noOtherDialog,
          away: { body: "Knowledge is added inside a Project. Open yours to see where.", go: { label: "Open your Project", run: () => actions.openProject("knowledge") } },
          shortcut: { label: isExpertLayout() ? "Add documents or data" : "Add Constellation", run: actions.addKnowledge },
        },
        formStage("basics", 0),
        formStage("data", 1),
        formStage("review", 2),
      ];
    }

    case "question": {
      const inChat = view === "chat";
      const asked = facts.askedQuestion;
      const away = view === "constellation-settings"
        ? {
          title: isExpertLayout() ? "Your first Constellation is ready" : "Your knowledge is ready",
          body: isExpertLayout()
            ? "Luxia can now answer from it. Settings here are optional."
            : "Everything on this page is optional and can be changed later. Next, ask your first question about it.",
          go: { label: "Start a chat", run: actions.askFirstQuestion },
          // Refined R (R-O): below the settings tabs at the far end, so the title, breadcrumbs and tabs
          // all stay visible and usable.
          anchor: () => (isExpertLayout() ? document.querySelector('[role="tablist"]') : null) ?? document.querySelector("main h1, h1"),
          side: (isExpertLayout() ? "bottom" : "bottom") as CardSide,
          align: isExpertLayout() ? "end" as const : undefined,
        }
        : { body: "Chats about your knowledge start from your Project.", go: { label: "Open your Project", run: () => actions.openProject("question") } };
      const steps: Substep[] = [
        {
          id: "question:start",
          kind: "action",
          title: "Start your first chat",
          body: isExpertLayout() ? "Your Constellation is ready. Conversations about this Project start here." : "Your knowledge is ready. Conversations about this Project start here.",
          hint: isExpertLayout() ? "Select New chat {where}." : "Select New Chat {where}.",
          target: newChatInProject,
          side: "top",
          done: inChat || dialog === "create-chat" || asked,
          here: view === "project" && noOtherDialog,
          away,
          shortcut: { label: "Start a chat", run: actions.askFirstQuestion },
        },
      ];
      if (dialog === "create-chat") {
        steps.push({
          id: "question:choose",
          kind: "form",
          title: "Choose what this chat uses",
          body: "A Constellation chat answers from that knowledge. The Galaxy answers across the whole Project.",
          hint: "Choose the Galaxy or one Constellation, then select Create Chat.",
          target: () => document.querySelector('[data-guide-dialog="create-chat"]'),
          side: "right",
          done: inChat || asked,
          here: true,
        });
      }
      const chatAway = { body: "Your first question is asked in a chat.", go: { label: "Start a chat", run: actions.askFirstQuestion } };
      steps.push(
        {
          id: "question:capsule",
          kind: "info",
          title: isExpertLayout() ? "The Capsule: what this chat answers from" : "The knowledge in this chat",
          body: "The Capsule shows the Constellation this chat answers from: its documents or data, and its instructions.",
          target: () => visible(document.querySelector("[data-luxia-inspector-heading]")?.closest("aside")),
          side: "left",
          // Refined R: a tip about the Capsule is skipped when the Capsule is not on screen (phones,
          // narrow windows); it never describes something the user cannot see.
          done: asked || seen.includes("question:capsule") || (isExpertLayout() && !visible(document.querySelector("[data-luxia-inspector-heading]")?.closest("aside"))),
          here: inChat && noOtherDialog,
          away: chatAway,
        },
        {
          id: "question:ask",
          kind: "action",
          title: "Ask your first question",
          body: isExpertLayout()
            ? "The label under the message box shows the Project and Constellation this chat uses. For example: “What are the main points in this knowledge?”"
            : "The chip under the box shows the Project and Constellation this chat uses. For example: “What are the main points in this knowledge?”",
          hint: "Type a question, then press Send.",
          target: chatComposer,
          side: "top",
          done: asked,
          here: inChat && noOtherDialog,
          away: chatAway,
        },
      );
      return steps;
    }
  }
}

/** The first substep not yet completed by real state (or -1 when the stage is complete). */
export function liveIndex(substeps: Substep[]): number {
  return substeps.findIndex((substep) => !substep.done);
}
