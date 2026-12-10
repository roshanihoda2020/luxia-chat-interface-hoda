import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/app/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent } from "@/app/components/ui/popover";
import type { HomeGuideStep } from "@/app/features/home/homeBuilder/GuideHomeTiles";
import { useCoreUxPreview } from "../previewMode";
import { updateSetupProgress, useSetupStore, type SetupEnv, type SetupStepId } from "./onboardingStore";
import { buildSetupSteps, essentialScore, isExperienced, nextSetupStep, setupScore, type SetupStep } from "./setupModel";
import { createPhases, useCreateFlow } from "./createFlowGuide";
import "./guidedSetup.css";

const INK = "var(--luxia-purple-70)";

/** Current guided-setup state for the signed-in demo user (null outside the preview). */
export function useGuidedSetup() {
  const preview = useCoreUxPreview();
  const { env, progress } = useSetupStore();
  if (!preview || !env) return null;
  const steps = buildSetupSteps(env.facts, progress);
  const score = setupScore(steps);
  const next = nextSetupStep(steps);
  const experienced = isExperienced(env.facts);
  return { env, progress, steps, score, next, experienced };
}

/**
 * Closes the whole guide (× or Escape): spotlight and card go, the page is fully usable, and the
 * exact step and substep are kept. A short notice says where to resume, with Resume right there.
 */
function closeGuide() {
  updateSetupProgress({ status: "paused" });
  toast("Setup guide closed", {
    id: "core-ux-guide-closed",
    description: "Resume it any time from Home or your account menu.",
    action: { label: "Resume setup", onClick: () => updateSetupProgress({ status: "active", review: false }) },
  });
}

/**
 * "Add knowledge later": for users without documents or data at hand. Knowledge stays not done
 * (no credit), the guide closes, and nothing in the workspace changes. Resume picks it up again.
 */
function deferKnowledge() {
  updateSetupProgress((current) => ({ status: "paused", deferred: [...current.deferred.filter((id) => id !== "knowledge"), "knowledge"] }));
  toast("Knowledge can wait", {
    id: "core-ux-knowledge-later",
    description: "Add documents or data when you have them. Meanwhile, Ask Luxia can help with using Luxia. Resume setup from Home or your account menu.",
  });
}

/** Starts (or resumes) a step: the guide follows, and the step's real action runs. */
function runStep(step: SetupStep, env: SetupEnv) {
  updateSetupProgress((current) => ({
    status: "active",
    activeStep: step.id,
    mark: current.activeStep === step.id ? current.mark : 0,
    skipped: current.skipped.filter((id) => id !== step.id),
    deferred: current.deferred.filter((id) => id !== step.id),
  }));
  const { actions } = env;
  if (step.id === "profile") actions.openProfile();
  else if (step.id === "orientation") { if (env.view !== "home") actions.goHome(); }
  else if (step.id === "project") actions.openNewProject();
  else if (step.id === "knowledge") actions.addKnowledge();
  else if (step.id === "question") actions.askFirstQuestion();
}

/** Back to the exact step and mark where the user chose "Continue later". */
function resumeSetup(env: SetupEnv) {
  updateSetupProgress((current) => ({ status: "active", welcomed: true, activeStep: current.activeStep, review: false, deferred: [] }));
  if (env.view !== "home") env.actions.goHome();
}

/**
 * Account menu · when setup is closed with work left, resume it right where the user is (for
 * example inside Create Constellation); the guide reconciles with the page and the real data.
 */
export function useResumeSetupHere(): (() => void) | null {
  const setup = useGuidedSetup();
  if (!setup || !setup.next) return null;
  const { status, welcomed } = setup.progress;
  if (!(status === "paused" || (status === "new" && welcomed))) return null;
  return () => updateSetupProgress({ status: "active", welcomed: true, review: false, deferred: [] });
}

/** Opens a completed step's guidance again (review: Next instead of the real action). */
function reviewStep(step: SetupStep, env: SetupEnv) {
  updateSetupProgress({ status: "active", activeStep: step.id, mark: 0, review: true });
  if (step.id === "orientation" && env.view !== "home") env.actions.goHome();
}

const ACTION_LABEL: Record<SetupStepId, string> = {
  profile: "Edit profile",
  orientation: "Take the tour",
  project: "Create Project",
  knowledge: "Add knowledge",
  question: "Ask a question",
};

/**
 * Home · the setup section, in the existing Get started design. Null when it should not show:
 * outside the preview, hidden by the user, or for experienced users who never started it.
 */
export function useSetupSection(): {
  steps: HomeGuideStep[];
  progress: { done: number; total: number; complete: boolean };
  progressText: string;
  completeText: ReactNode;
  footer: ReactNode;
  onHide: () => void;
} | null {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { env, progress, steps, score, next, experienced } = setup;
  if (progress.status === "hidden") return null;
  if (progress.status === "new" && experienced) return null;
  const ready = env.facts.usableKnowledge;
  // "Continue later" (or "Not now" on the welcome) leaves the guide paused at its exact position.
  const resumable = Boolean(next) && (progress.status === "paused" || (progress.status === "new" && progress.welcomed));
  const essential = essentialScore(steps);
  const optional = steps.filter((step) => step.optional && step.state !== "not-applicable");
  const optionalDone = optional.filter((step) => step.state === "done").length;
  const optionalSkipped = optional.filter((step) => step.state === "skipped").length;
  const optionalText = optional.length
    ? ` · Optional: ${[optionalDone ? `${optionalDone} done` : "", optionalSkipped ? `${optionalSkipped} skipped` : "", optional.length - optionalDone - optionalSkipped ? `${optional.length - optionalDone - optionalSkipped} to do` : ""].filter(Boolean).join(", ")}`
    : "";
  return {
    steps: steps.map((step) => {
      const blocked = step.state === "locked" || step.state === "not-applicable";
      return {
        id: `core-ux-${step.id}`,
        title: step.title,
        detail: step.state === "skipped"
          ? "Optional, skipped. You can do it any time."
          : step.deferred
            ? "You chose to do this later. Pick it up when you have documents or data."
            : `${step.optional ? "Optional. " : ""}${step.description}`,
        done: step.state === "done",
        note: blocked && step.reason ? { kind: "waiting" as const, text: step.reason } : undefined,
        action: step.state === "todo" || step.state === "skipped"
          ? { label: ACTION_LABEL[step.id], onClick: () => runStep(step, env), primary: !resumable && step.id === next?.id }
          : step.state === "done"
            ? { label: "Review", onClick: () => reviewStep(step, env) }
            : undefined,
      };
    }),
    // Complete once the essential journey is done; optional steps never block it.
    progress: { done: score.done, total: score.total, complete: essential.complete },
    progressText: `Essential setup: ${essential.done} of ${essential.total} done${optionalText}`,
    completeText: (
      <>
        <span className="font-semibold" style={{ color: INK }}>You&rsquo;re set up.</span>{" "}
        Your Project has knowledge and you have asked your first question. Replay the guide any time from your account menu.
      </>
    ),
    footer: (
      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        {/* Workspace readiness is not setup progress: it says what the workspace can do today. */}
        <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-readiness={ready ? "ready" : "not-ready"}>
          <span className="font-semibold">Workspace: </span>
          {ready
            ? "ready. You have knowledge you can ask about."
            : env.facts.hasProject
              ? "not ready to answer yet. A Project needs knowledge first."
              : "no Project yet. You can already ask Luxia about using Luxia."}
        </p>
        {resumable ? (
          <Button type="button" variant="primary" size="compact" onClick={() => resumeSetup(env)} data-core-ux-resume-setup="">
            Resume setup
          </Button>
        ) : null}
      </div>
    ),
    onHide: () => updateSetupProgress({ status: "hidden", activeStep: null }),
  };
}

/** Header chip while setup is hidden but unfinished: "Setup 40%" brings it back. */
export function useSetupChip(): { label: string; progressText: string; done: number; total: number; onClick: () => void } | null {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { progress, score, next } = setup;
  if (!next || progress.status !== "hidden") return null;
  return {
    label: "Setup",
    progressText: `${score.percent}%`,
    done: score.done,
    total: score.total,
    onClick: () => {
      updateSetupProgress({ status: "paused" });
      window.requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>('[data-home-section="get-started"]');
        target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      });
    },
  };
}

/* ───────────────────────── Coach marks ───────────────────────── */

interface Mark {
  anchor?: () => Element | null;
  /** Card side relative to the anchor (Radix flips it when there is no room). */
  side?: "bottom" | "right" | "left" | "top";
  title: string;
  body: string;
  primary?: { label: string; run: () => void };
  /** The step completes by a real action, not by Next. */
  waitForAction?: boolean;
  /**
   * Shown only when the real control is not on screen (another page): a way to get there. When the
   * control is spotlighted the user uses it directly, so the card never repeats it.
   */
  fallbackPrimary?: { label: string; run: () => void };
}

/** A whole component when it fits on screen; otherwise its most relevant part (phones, short windows). */
const fitting = (whole: Element | null | undefined, part: Element | null | undefined): Element | null =>
  whole && whole.getBoundingClientRect().height <= window.innerHeight * 0.6 ? whole : part ?? whole ?? null;

/**
 * Home tour · "Your workspace": the Projects and Recent chats tiles when the user's Home shows them
 * (the whole region, or the Projects tile on small screens). A brand-new user has none yet, so the
 * mark frames Search instead and says what will appear, never pointing at an empty area.
 */
function workspaceMark(): Mark {
  const tiles = Array.from(document.querySelectorAll<HTMLElement>("[data-home-tile-id]"))
    .filter((tile) => !tile.hidden && /^(projects|chats)/.test(tile.getAttribute("data-home-tile-type") ?? ""));
  if (tiles.length > 0) {
    return {
      anchor: () => {
        const current = Array.from(document.querySelectorAll<HTMLElement>("[data-home-tile-id]"))
          .filter((tile) => !tile.hidden && /^(projects|chats)/.test(tile.getAttribute("data-home-tile-type") ?? ""));
        return current.length ? fitting(current[0].parentElement, current[0]) : null;
      },
      side: "top",
      title: "Your workspace",
      body: "Your Projects and recent chats, one click away. Customize Home changes what you see here.",
    };
  }
  return {
    anchor: () => document.querySelector('input[aria-label^="Search Projects"]'),
    side: "top",
    title: "Your workspace",
    body: "Your Projects and chats appear on Home once you create them. Search finds any Project, Chat or Constellation.",
  };
}

const byText = (selector: string, text: string) => () =>
  Array.from(document.querySelectorAll(selector)).find((element) => (element as HTMLElement).innerText?.trim() === text) ?? null;

type KnowledgeType = "pdf" | "csv" | "database";

/**
 * Constellation create · what the user needs to do now, for the chosen step, knowledge type and
 * Data Source mode. Only fields the existing form has; everything else can wait.
 */
export function createGuideText(step: string, type: KnowledgeType | null, mode: "new" | "existing", existingAvailable: boolean): { title: string; body: string } {
  const existingHint = existingAvailable && mode === "new" ? " Already in Luxia? Choose Use existing." : "";
  if (step === "data") {
    if (type === "pdf") return mode === "existing"
      ? { title: "Pick your documents", body: "Choose the Data Source, then the PDFs this Constellation should answer from." }
      : { title: "Upload your PDFs", body: `Add the documents and give the Data Source a name.${existingHint}` };
    if (type === "csv") return mode === "existing"
      ? { title: "Pick your table", body: "Choose the Data Source and the table to use." }
      : { title: "Upload a CSV file", body: `Luxia reads its columns as a table. Keep the comma delimiter unless your file uses another.${existingHint}` };
    if (type === "database") return mode === "existing"
      ? { title: "Pick your tables", body: "Choose the Data Source, then the tables Luxia may query. Views are optional." }
      : { title: "Name it and pick tables", body: `Name the Data Source, then select the tables Luxia may query. Views are optional.${existingHint}` };
    return { title: "Add your data", body: "Upload files or connect a database." };
  }
  if (step === "review") return { title: "Review and create", body: "Only a name and data are required. Instructions and other settings can wait." };
  if (type) return { title: "Name your Constellation", body: "Give it a name your team will recognise, then Continue." };
  return { title: "Choose the kind of knowledge", body: "PDF for documents, CSV for tables, Database for live data." };
}

function marksFor(step: SetupStepId, env: SetupEnv): Mark[] {
  const { actions, view } = env;
  const onHome = view === "home";
  switch (step) {
    case "profile":
      return [{
        anchor: () => document.querySelector('[aria-label^="Account menu"]'),
        side: "right",
        title: "Set up your profile",
        body: "Your profile is in the account menu. Add your name and job title so your team recognises you.",
        primary: { label: "Edit profile", run: actions.openProfile },
        waitForAction: true,
      }];
    case "orientation":
      if (!onHome) return [{ title: "Get to know Luxia", body: "The tour takes a minute and runs on Home.", primary: { label: "Go to Home", run: actions.goHome }, waitForAction: true }];
      return [
        // Three sections, not single buttons: the navigation, Ask Luxia, and the user's workspace.
        // Phones: the navigation is a closed drawer, so the mark points at its "Open navigation" button.
        (document.querySelector("[data-luxia-nav-opener]")?.getBoundingClientRect().width ?? 0) > 0
          ? { anchor: () => document.querySelector("[data-luxia-nav-opener]"), side: "bottom", title: "Find your way", body: "Open the menu for Home, Data Sources and your Projects. Your account and settings are at the bottom." }
          : { anchor: () => byText("a, button", "Home")()?.closest("nav, aside") ?? null, side: "right", title: "Find your way", body: "Home, Data Sources and your Projects are here. Your account and settings are at the bottom." },
        { anchor: () => fitting(document.querySelector("[data-home-start-panel]"), document.querySelector("[data-home-ask-composer]")), side: "bottom", title: "Ask Luxia", body: "Ask how to do something in Luxia, or choose a Project to ask about its documents and data." },
        workspaceMark(),
      ];
    case "project":
      // The real New Project button on Home; the card repeats the action only away from it.
      return [{
        anchor: onHome ? byText("button", "New Project") : undefined,
        side: "bottom",
        title: "Create your first Project",
        body: "A Project holds the documents, data and chats for one topic, client or team. Start with New Project.",
        fallbackPrimary: { label: "Create Project", run: actions.openNewProject },
        waitForAction: true,
      }];
    case "knowledge":
      if (view === "constellation-create") {
        // Reached only while reviewing a done step, or before the form has published its state.
        return [{ anchor: () => document.querySelector("[data-guide-create-step]"), side: "top", title: "Add knowledge", body: "Create a Constellation: choose the kind of knowledge, add the data, then create it.", waitForAction: true }];
      }
      // The goal ("Add knowledge") meets the product: the Project's Constellations container, whose
      // empty state is the real Add Constellation action, so the user learns where it lives.
      return [{
        anchor: () => document.querySelector("[data-core-ux-add-constellation]"),
        side: "top",
        title: "How to add knowledge",
        body: "In Luxia, knowledge lives in Constellations. Each one is connected to a Data Source, which stores your files or database connection.",
        fallbackPrimary: { label: "Add Constellation", run: actions.addKnowledge },
        waitForAction: true,
      }];
    case "question":
      if (view === "constellation-settings") {
        // Just created: say what is done and what can wait, then lead to the first question.
        return [{
          anchor: () => document.querySelector("main h1, h1"),
          title: "Your knowledge is ready",
          body: "Required setup is done. Everything on this page is optional and can be changed later.",
          primary: { label: "Start a chat", run: actions.askFirstQuestion },
          waitForAction: true,
        }];
      }
      if (view !== "chat") {
        return [{ anchor: () => document.querySelector("[data-core-ux-start-chat]") ?? byText("button", "New Chat")(), side: "top", title: "Ask your first question", body: "Your knowledge is ready. Conversations about this Project start here.", fallbackPrimary: { label: "Start a chat", run: actions.askFirstQuestion }, waitForAction: true }];
      }
      return [
        // Two marks: what this chat knows (the Capsule), then the composer with its context, where the
        // user asks. The question is never typed or sent for them.
        { anchor: () => document.querySelector("[data-luxia-inspector-heading]")?.closest("aside") ?? null, side: "left", title: "The knowledge in this chat", body: "The Capsule shows the Constellation this chat answers from: its documents or data, and its instructions." },
        {
          anchor: () => {
            const input = document.querySelector('textarea[placeholder="Ask something"]');
            const trigger = document.querySelector("[data-core-ux-context-trigger]");
            let node = input?.parentElement ?? null;
            while (node && trigger && !node.contains(trigger)) node = node.parentElement;
            return node ?? input;
          },
          side: "top",
          title: "Ask your first question",
          body: "The chip under the box shows the Project and Constellation this chat uses. Type a question and send it, for example: \u201cWhat are the main points in this knowledge?\u201d",
          waitForAction: true,
        },
      ];
  }
}

interface PageSignals {
  /** The top modal dialog: one the setup leads through, another one, or none. */
  dialog: "" | "new-project" | "settings" | "other";
  /** Where the user is inside that dialog's task. */
  dialogStep: string;
  createStep: string;
  focused: string;
}

const inDialog = (selector: string) => () => {
  const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card])');
  return dialogs[dialogs.length - 1]?.querySelector(selector) ?? null;
};
const buttonInDialog = (text: string) => () => {
  const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card])');
  const top = dialogs[dialogs.length - 1];
  return top ? Array.from(top.querySelectorAll("button")).find((button) => button.textContent?.trim() === text) ?? null : null;
};

/**
 * The task inside a dialog the setup opened: one mark at a time, chosen from what the user has
 * done in the dialog (nothing is filled in or submitted for them).
 */
function dialogMark(step: SetupStepId, signals: PageSignals): Mark | null {
  // The whole form, once: the user fills it in naturally; the guide moves on when it is saved.
  if (step === "project" && signals.dialog === "new-project") {
    return { anchor: () => inDialog("input")()?.closest('[role="dialog"]') ?? null, side: "right", title: "Name your Project", body: "A Project groups the documents, data and chats for one topic, client or team. A name is enough; you can add people later.", waitForAction: true };
  }
  if (step === "profile" && signals.dialog === "settings") {
    if (signals.dialogStep === "edit") return { anchor: buttonInDialog("Edit profile"), side: "bottom", title: "Edit your profile", body: "Add your name and job title so your team recognises you.", waitForAction: true };
    return { anchor: () => inDialog("#settings-profile-job-title")()?.closest(".space-y-4") ?? null, side: "top", title: "Add your name and job title", body: "Your team sees them on shared Projects and chats. Save when you are done.", waitForAction: true };
  }
  return null;
}

/** Page state the guide follows without the page re-rendering it: open dialogs and the create step. */
function usePageSignals() {
  const [signals, setSignals] = useState<PageSignals>({ dialog: "", dialogStep: "", createStep: "", focused: "" });
  useEffect(() => {
    const check = () => {
      // Modal dialogs the setup leads through (New Project, profile) get their own marks; any other
      // modal dialog shows a docked card until it closes. Popovers and dropdowns opened from the page
      // (inside a Radix popper wrapper) are not dialogs: the spotlight widens to include them.
      const open = Array.from(document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card]), [role="alertdialog"][data-state="open"]'))
        .filter((element) => !element.closest("[data-radix-popper-content-wrapper]"));
      const top = open[open.length - 1];
      const focused = (document.activeElement as HTMLElement | null)?.id ?? "";
      let dialog: PageSignals["dialog"] = "";
      let dialogStep = "";
      if (top) {
        if (top.getAttribute("role") !== "alertdialog" && top.querySelector("h2")?.textContent?.trim() === "New Project") {
          dialog = "new-project";
          dialogStep = "form";
        } else if (top.getAttribute("role") !== "alertdialog" && top.textContent?.includes("Personal information")) {
          dialog = "settings";
          const job = top.querySelector<HTMLInputElement>("#settings-profile-job-title");
          dialogStep = !job ? "edit" : "form";
        } else {
          dialog = "other";
        }
      }
      const createStep = document.querySelector("[data-guide-create-step]")?.getAttribute("data-guide-create-step") ?? "";
      // The field being typed in: a mark stays on it until the user moves on.
      setSignals((current) => (current.dialog === dialog && current.dialogStep === dialogStep && current.createStep === createStep && current.focused === focused
        ? current
        : { dialog, dialogStep, createStep, focused }));
    };
    check();
    const interval = window.setInterval(check, 300);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", check);
    };
  }, []);
  return signals;
}

/** Resolves a mark's anchor once it is in the page (it may render after navigation). */
function useAnchorElement(resolve: (() => Element | null) | undefined, key: string) {
  const [element, setElement] = useState<Element | null>(null);
  useEffect(() => {
    if (!resolve) { setElement(null); return; }
    const find = () => {
      const found = resolve();
      setElement((current) => (current === found ? current : found));
    };
    find();
    const interval = window.setInterval(find, 300);
    return () => window.clearInterval(interval);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return element;
}

/**
 * Coach marks: the app's own Popover, anchored to the real element (Radix collision handling keeps
 * it on screen and next to its target; it flips only when there is no room). Never modal: the
 * interface stays usable, outside clicks do not close it, focus stays where the user is. Escape
 * pauses. A step completes only from real data or a real action; then the next step follows.
 * Back moves through every mark of every step that applies; completed steps open in review (the
 * same guidance with Next), so nothing real is done twice.
 */
export function GuidedStepLayer() {
  const setup = useGuidedSetup();
  const signals = usePageSignals();
  const active = setup && setup.progress.status === "active" ? setup : null;
  const stepId = active ? (active.progress.activeStep ?? active.next?.id ?? null) : null;
  const step = active && stepId ? active.steps.find((entry) => entry.id === stepId) ?? null : null;
  const reviewing = Boolean(active && step && active.progress.review && (step.state === "done" || step.state === "skipped"));
  const shown = Boolean(step && (step.state === "todo" || reviewing));

  // A todo step ends review; a step completed by real work moves on to the next one that applies.
  useEffect(() => {
    if (!active || !step) return;
    if (step.state === "todo") {
      if (active.progress.review) updateSetupProgress({ review: false });
      return;
    }
    if (reviewing) return;
    updateSetupProgress({ activeStep: active.next ? active.next.id : null, mark: 0, review: false });
  }, [active?.progress.activeStep, step?.state, reviewing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Add knowledge inside Create Constellation: contextual substeps derived from the real form state.
  // The current substep is the first one the form does not yet satisfy; Back looks at earlier ones
  // (lookBack) without touching the form, and doing the work moves the guide on by itself.
  const flow = useCreateFlow();
  const phases = active && step?.id === "knowledge" && !reviewing && active.env.view === "constellation-create" && flow
    ? createPhases(flow, signals.focused || null)
    : null;
  const currentPhase = phases ? Math.max(0, phases.findIndex((phase) => !phase.done)) : 0;
  // An earlier substep the user went Back to (absolute index), kept while they read it even if the
  // form changes underneath; cleared when they return to the current one or the form step changes.
  const [viewPhase, setViewPhase] = useState<number | null>(null);
  useEffect(() => { setViewPhase(null); }, [signals.createStep, flow?.type, flow?.mode]);
  const lookBack = phases && viewPhase !== null && viewPhase < currentPhase ? currentPhase - viewPhase : 0;
  const inDialogMark = active && step && shown && signals.dialog ? dialogMark(step.id, signals) : null;
  const marks: Mark[] = inDialogMark
    ? [inDialogMark]
    : phases
    ? phases.map((phase) => ({ anchor: () => document.querySelector(phase.target), side: phase.side, title: phase.title, body: phase.body, waitForAction: true }))
    : active && step && shown ? marksFor(step.id, active.env) : [];
  const index = inDialogMark
    ? 0
    : phases
    ? Math.max(0, currentPhase - lookBack)
    : Math.min(active?.progress.mark ?? 0, Math.max(0, marks.length - 1));
  const mark = marks[index] ?? null;
  const anchorKey = `${stepId}:${index}:${active?.env.view}:${signals.createStep}:${phases?.[index]?.id ?? ""}:${signals.dialog}:${signals.dialogStep}`;
  const anchor = useAnchorElement(mark?.anchor, anchorKey);
  const showing = Boolean(active && shown && (!signals.dialog || inDialogMark));

  // Outline the real element the card points at, and bring it into view only when it is off screen.
  useEffect(() => {
    if (!anchor || !showing) return;
    const rect = anchor.getBoundingClientRect();
    // Off screen, or no room for the card on its preferred side (it would flip over other content):
    // centre the target.
    const room = 240;
    const cramped = rect.height < window.innerHeight - room * 2 && (
      (mark?.side === "top" && rect.top < room) || ((mark?.side ?? "bottom") === "bottom" && window.innerHeight - rect.bottom < room));
    const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
    if (offscreen || cramped) {
      // Instant: a smooth scroll still running when the next mark appears would carry the page past it.
      anchor.scrollIntoView({ block: "center", behavior: "auto" });
    }
    anchor.setAttribute("data-core-ux-guide-target", "");
    return () => anchor.removeAttribute("data-core-ux-guide-target");
  }, [anchor, showing, anchorKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const virtualRef = useMemo(() => ({ current: anchor ? { getBoundingClientRect: () => anchor.getBoundingClientRect(), contextElement: anchor } : null }), [anchor]);

  if (!active) return null;
  // Another dialog is open (for example a confirmation): the guide stays, docked, and waits for it.
  if (signals.dialog && !inDialogMark) {
    if (!step || !shown) return null;
    return (
      <GuideCard>
        <GuideCardBody
          steps={active.steps}
          currentId={step.id}
          setupPercent={active.score.percent}
          title={step.title}
          body={signals.dialog === "settings" ? "Close Settings to continue the guide." : "Finish or close this window to continue the guide."}
          onClose={closeGuide}
        />
      </GuideCard>
    );
  }

  if (!step || !shown) {
    if (active.next) return null;
    return (
      <GuideCard>
        <GuideCardBody
          steps={active.steps}
          currentId={null}
          setupPercent={active.score.percent}
          title="You're set up"
          body={active.env.view === "chat"
            ? "You asked your first question about your own knowledge. Keep chatting, or go back to Home. Replay the guide any time from your account menu."
            : "Your workspace is ready. Replay the guide any time from your account menu."}
          onClose={() => updateSetupProgress({ status: "hidden", activeStep: null, review: false })}
          secondary={active.env.view !== "home" ? { label: "Back to Home", run: () => { updateSetupProgress({ status: "hidden", activeStep: null, review: false }); active.env.actions.goHome(); } } : undefined}
          primary={{ label: active.env.view === "chat" ? "Continue chatting" : "Done", run: () => updateSetupProgress({ status: "hidden", activeStep: null, review: false }) }}
        />
      </GuideCard>
    );
  }

  // Every step that applies, in order (Back and Next move through them).
  const sequence = active.steps.filter((entry) => entry.state !== "not-applicable");
  const position = sequence.findIndex((entry) => entry.id === step.id);
  const isLast = index >= marks.length - 1;
  const goForward = () => {
    if (!isLast) { updateSetupProgress({ mark: index + 1 }); return; }
    const following = sequence[position + 1];
    if (!following || following.state === "locked") {
      updateSetupProgress({ activeStep: active.next ? active.next.id : null, mark: 0, review: false });
      return;
    }
    updateSetupProgress({ activeStep: following.id, mark: 0, review: following.state !== "todo" });
  };
  const previous = sequence.slice(0, Math.max(0, position)).reverse().find((entry) => entry.state !== "locked");
  const goBack = inDialogMark
    ? undefined
    : phases && index > 0
    ? () => setViewPhase(index - 1)
    : index > 0
    ? () => updateSetupProgress({ mark: index - 1 })
    : previous
      ? () => updateSetupProgress({
        activeStep: previous.id,
        mark: Math.max(0, marksFor(previous.id, active.env).length - 1),
        review: previous.state !== "todo",
      })
      : undefined;

  const primary = phases
    ? lookBack > 0 ? { label: "Next", run: () => setViewPhase(index + 1 >= currentPhase ? null : index + 1) } : undefined
    : reviewing
    ? { label: !isLast ? "Next" : sequence[position + 1]?.state === "todo" || !sequence[position + 1] ? `Back to ${(sequence[position + 1] ?? active.next)?.title ?? "setup"}` : "Next", run: goForward }
    : mark?.primary
      ? mark.primary
      : mark?.fallbackPrimary && !anchor
      ? mark.fallbackPrimary
      : !mark?.waitForAction
        ? {
          label: isLast ? "Done" : "Next",
          run: () => {
            if (!isLast) updateSetupProgress({ mark: index + 1 });
            else if (step.id === "orientation") updateSetupProgress({ orientationDone: true, mark: 0 });
          },
        }
        : undefined;
  const card = (
    <GuideCardBody
      steps={active.steps}
      currentId={step.id}
      setupPercent={active.score.percent}
      markIndex={index}
      markCount={marks.length}
      reviewing={reviewing}
      title={mark?.title ?? step.title}
      body={mark?.body ?? step.description}
      primary={primary}
      onBack={goBack}
      onClose={closeGuide}
      onSkip={reviewing ? undefined
        : step.optional ? () => updateSetupProgress((current) => ({ skipped: [...current.skipped, step.id], mark: 0 }))
        : step.id === "knowledge" ? deferKnowledge
        : undefined}
      skipLabel={step.id === "orientation" ? "Skip tour" : step.id === "knowledge" ? "Add knowledge later" : "Skip for now"}
    />
  );

  if (!anchor) return <GuideCard>{card}</GuideCard>;
  return (
    <>
    <Spotlight target={anchor} />
    <Popover open modal={false}>
      <PopoverAnchor virtualRef={virtualRef as React.RefObject<{ getBoundingClientRect: () => DOMRect }>} />
      <PopoverContent
        key={anchorKey}
        side={mark?.side ?? "bottom"}
        align="start"
        sideOffset={14}
        collisionPadding={16}
        className="w-[min(340px,calc(100vw-32px))] rounded-[16px] p-0"
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)", zIndex: 90, pointerEvents: "auto" }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          // Escape over a dialog keeps closing that dialog (its own behaviour), not the guide.
          if (signals.dialog) {
            event.preventDefault();
            ((buttonInDialog("Close")() ?? buttonInDialog("Cancel")()) as HTMLElement | null)?.click();
            return;
          }
          closeGuide();
        }}
        // Over a modal dialog: clicks on the card must not count as "outside" and close the dialog.
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={`Setup guide: ${mark?.title ?? step.title}`}
        data-core-ux-guide-card=""
        data-core-ux-guide-review={reviewing ? "" : undefined}
      >
        {card}
      </PopoverContent>
    </Popover>
    </>
  );
}

/**
 * Soft spotlight: the page is gently dimmed except around the element the guide points at (and any
 * dropdown or popover opened from the page, so its options stay readable). It never takes clicks:
 * the highlighted control and the rest of the page stay usable. It follows the target as the page
 * moves and eases between targets (instant with reduced motion).
 */
function Spotlight({ target }: { target: Element }) {
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const r = target.getBoundingClientRect();
      let left = r.left, top = r.top, right = r.right, bottom = r.bottom;
      document.querySelectorAll("[data-radix-popper-content-wrapper]").forEach((wrapper) => {
        if (wrapper.querySelector("[data-core-ux-guide-card]")) return;
        const p = wrapper.getBoundingClientRect();
        if (!p.width || !p.height) return;
        left = Math.min(left, p.left); top = Math.min(top, p.top); right = Math.max(right, p.right); bottom = Math.max(bottom, p.bottom);
      });
      const next = { top: Math.round(top), left: Math.round(left), width: Math.round(right - left), height: Math.round(bottom - top) };
      setBox((current) => (current && current.top === next.top && current.left === next.left && current.width === next.width && current.height === next.height ? current : next));
      frame = window.requestAnimationFrame(update);
    };
    update();
    return () => window.cancelAnimationFrame(frame);
  }, [target]);
  if (!box || box.width === 0) return null;
  const pad = 6;
  return (
    <div
      aria-hidden
      data-core-ux-spotlight=""
      className="pointer-events-none fixed z-[85] rounded-[12px] transition-[top,left,width,height] duration-200 ease-out motion-reduce:transition-none"
      style={{
        top: box.top - pad,
        left: box.left - pad,
        width: box.width + pad * 2,
        height: box.height + pad * 2,
        boxShadow: "0 0 0 2px var(--luxia-purple-50, #8E63EB), 0 0 0 100vmax rgba(24, 14, 44, 0.3)",
      }}
    />
  );
}

/** A guide card with no element to point at: docked bottom-right, above the page's floating button. */
function GuideCard({ children }: { children: ReactNode }) {
  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Setup guide"
      className="fixed bottom-[88px] right-6 z-[90] w-[min(340px,calc(100vw-32px))] rounded-[16px] border"
      style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)", pointerEvents: "auto" }}
      onPointerDown={(event) => event.stopPropagation()}
      data-core-ux-guide-card=""
      data-docked=""
    >
      {children}
    </div>
  );
}

/**
 * Where the user is in the guide: one segment per step that applies; steps before the current one are
 * filled, the current one fills as its marks advance, so every Next moves it. Completed setup (real
 * work) is shown on Home, not here.
 */
function GuidePosition({ steps, currentId, markIndex, markCount }: { steps: SetupStep[]; currentId: SetupStepId | null; markIndex: number; markCount: number }) {
  const shown = steps.filter((entry) => entry.state !== "not-applicable");
  const current = currentId ? shown.findIndex((entry) => entry.id === currentId) : shown.length;
  return (
    <div className="flex gap-1" aria-hidden data-core-ux-guide-position={current + 1}>
      {shown.map((entry, i) => {
        const fill = i < current ? 1 : i === current ? (markIndex + 1) / Math.max(1, markCount) : 0;
        return (
          <span key={entry.id} className="relative h-1 flex-1 overflow-hidden rounded-full" style={{ background: "var(--luxia-opacity-brand-secondary-12)" }}>
            <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${fill * 100}%`, background: "var(--luxia-purple-60)" }} />
          </span>
        );
      })}
    </div>
  );
}

function GuideCardBody({ steps, currentId, setupPercent, markIndex = 0, markCount = 1, reviewing = false, title, body, primary, secondary, onBack, onClose, onSkip, skipLabel = "Skip for now" }: {
  steps: SetupStep[];
  currentId: SetupStepId | null;
  /** Completed setup (real work), kept for tests and screen readers; not drawn as a second bar. */
  setupPercent: number;
  markIndex?: number;
  markCount?: number;
  reviewing?: boolean;
  title: string;
  body: string;
  primary?: { label: string; run: () => void };
  secondary?: { label: string; run: () => void };
  onBack?: () => void;
  /** Closes the whole guide, keeping its exact position ("Resume setup" on Home brings it back). */
  onClose?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  const shown = steps.filter((entry) => entry.state !== "not-applicable");
  const number = currentId ? shown.findIndex((entry) => entry.id === currentId) + 1 : shown.length;
  const current = currentId ? shown.find((entry) => entry.id === currentId) : undefined;
  // The step name only when the card's title is a different mark inside that step.
  const label = currentId ? `Step ${number} of ${shown.length}${current && current.title !== title ? ` · ${current.title}` : ""}` : "Setup complete";
  return (
    <div data-core-ux-guide-body="" data-core-ux-setup-percent={setupPercent}>
      <div className="relative px-4 pt-4">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the setup guide. You can resume it from Home."
            title="Close guide"
            className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ color: "var(--luxia-text-muted)" }}
            data-core-ux-guide-close=""
          >
            <X size={15} strokeWidth={2} aria-hidden />
          </button>
        ) : null}
        <div className={onClose ? "pr-7" : undefined}>
          <GuidePosition steps={steps} currentId={currentId} markIndex={markIndex} markCount={markCount} />
        </div>
        <p className="mt-3 flex items-center gap-2 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-step="">
          <span className="min-w-0 truncate">{label}</span>
          {reviewing ? (
            current?.state === "skipped" ? (
              <span className="ml-auto shrink-0 font-semibold" style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-guide-completed="skipped">Skipped</span>
            ) : (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-semibold" style={{ color: "var(--luxia-success-70, #15803D)" }} data-core-ux-guide-completed="done">
                <Check size={12} strokeWidth={3} aria-hidden /> Done
              </span>
            )
          ) : null}
        </p>
        <h2 className="mt-1 luxia-type-title-section" style={{ color: INK }} aria-live="polite">{title}</h2>
        <p className="mt-1 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{body}</p>
      </div>
      {onSkip || onBack || primary || secondary ? (
      <div className="mt-4 flex items-center gap-1 border-t px-3 py-2.5" style={{ borderColor: "var(--luxia-border-default)" }}>
        {onSkip ? <Button type="button" variant="tertiary" size="compact" onClick={onSkip} data-core-ux-guide-skip="">{skipLabel}</Button> : null}
        <span className="flex-1" />
        {onBack ? <Button type="button" variant="secondary" size="compact" onClick={onBack} data-core-ux-guide-back="">Back</Button> : null}
        {secondary ? <Button type="button" variant="secondary" size="compact" onClick={secondary.run} data-core-ux-guide-secondary="">{secondary.label}</Button> : null}
        {primary ? <Button type="button" variant="primary" size="compact" onClick={primary.run} data-core-ux-guide-primary="">{primary.label}</Button> : null}
      </div>
      ) : <div className="h-4" aria-hidden />}
    </div>
  );
}

/**
 * First entry: a short welcome on Home for a genuinely new user (no setup record, not experienced).
 * Start begins the guide at the first step that applies; Not now leaves it paused on Home.
 */
export function SetupWelcome() {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { env, progress, steps, next, experienced } = setup;
  const open = env.view === "home" && progress.status === "new" && !progress.welcomed && !experienced && Boolean(next);
  if (!open) return null;
  const shown = steps.filter((entry) => entry.state !== "not-applicable");
  const minutes = shown.filter((entry) => entry.state !== "done").reduce((sum, entry) => sum + entry.minutes, 0);
  const start = () => updateSetupProgress({ welcomed: true, status: "active", activeStep: next?.id ?? null, mark: 0, review: false });
  const later = () => updateSetupProgress({ welcomed: true, status: "paused" });
  return (
    <Dialog open onOpenChange={(value) => { if (!value) later(); }}>
      <DialogContent
        hideCloseButton
        className="overflow-hidden p-0"
        style={{ width: "min(92vw, 480px)", maxWidth: "min(92vw, 480px)" }}
        data-core-ux-guide-card=""
        data-core-ux-welcome=""
      >
        <div className="px-6 pt-6">
          <p className="luxia-type-overline-form" style={{ color: "var(--luxia-purple-60)" }}>Welcome to Luxia</p>
          <DialogTitle className="mt-1.5 luxia-type-heading-h3" style={{ color: INK }}>Let&rsquo;s get you started</DialogTitle>
          <DialogDescription className="mt-2 luxia-type-body-default" style={{ color: "var(--luxia-text-secondary)" }}>
            {`A short guide shows you around and helps you get your first answer from your own documents or data. About ${minutes} minutes.`}
          </DialogDescription>
          <ol className="mt-5 flex flex-col gap-2.5" aria-label="Setup steps">
            {shown.map((entry, i) => (
              <li key={entry.id} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-6 shrink-0 items-center justify-center rounded-full luxia-type-caption font-semibold"
                  style={entry.state === "done"
                    ? { background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }
                    : { background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}
                >
                  {entry.state === "done" ? <Check size={13} strokeWidth={3} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1 luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{entry.title}</span>
                <span className="shrink-0 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
                  {entry.state === "done" ? "Done" : entry.optional ? "Optional" : `${entry.minutes} min`}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-6 flex items-center gap-2 border-t px-6 py-4" style={{ borderColor: "var(--luxia-border-default)" }}>
          <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Replay it later from the account menu.</p>
          <Button type="button" variant="secondary" size="compact" onClick={later} data-core-ux-welcome-later="">Not now</Button>
          <Button type="button" variant="primary" size="compact" onClick={start} data-core-ux-welcome-start="">Start guided setup</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Constellation create · for anyone not in guided setup: a quiet "Show guidance" link that opens
 * short help for the current step inline. During guided setup the spotlight coach marks lead the
 * form instead (GuidedStepLayer), so nothing is shown here.
 */
export function CreateConstellationGuide({ step, type, mode, existingAvailable }: {
  step: string;
  type: KnowledgeType | null;
  mode: "new" | "existing";
  existingAvailable: boolean;
}) {
  const setup = useGuidedSetup();
  const [help, setHelp] = useState(false);
  if (!setup) return null;
  const guided = setup.progress.status === "active" && (setup.progress.activeStep ?? setup.next?.id) === "knowledge";
  if (guided) return null;
  const text = createGuideText(step, type, mode, existingAvailable);
  if (!help) {
    return (
      <div className="mb-3 flex justify-end">
        <Button type="button" variant="tertiary" size="compact" onClick={() => setHelp(true)} data-core-ux-create-help="">Show guidance</Button>
      </div>
    );
  }
  return (
    <div
      className="mb-4 flex items-start gap-3 rounded-[12px] border px-4 py-3"
      style={{ background: "var(--luxia-opacity-brand-secondary-04)", borderColor: "var(--luxia-opacity-brand-secondary-24)" }}
      role="status"
      data-core-ux-guide-inline="help"
    >
      <div className="min-w-0 flex-1">
        <p className="luxia-type-body-dense-strong" style={{ color: INK }}>{text.title}</p>
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{text.body}</p>
      </div>
      <Button type="button" variant="tertiary" size="compact" onClick={() => setHelp(false)} data-core-ux-create-help-hide="">Hide</Button>
    </div>
  );
}
