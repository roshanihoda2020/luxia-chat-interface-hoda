import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/app/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent } from "@/app/components/ui/popover";
import type { HomeGuideStep } from "@/app/features/home/homeBuilder/GuideHomeTiles";
import { useCoreUxPreview } from "../previewMode";
import { updateSetupProgress, useSetupStore, type SetupEnv, type SetupStepId } from "./onboardingStore";
import { buildSetupSteps, isExperienced, nextSetupStep, setupScore, type SetupStep } from "./setupModel";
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

/** Starts (or resumes) a step: the guide follows, and the step's real action runs. */
function runStep(step: SetupStep, env: SetupEnv) {
  updateSetupProgress((current) => ({
    status: "active",
    activeStep: step.id,
    mark: current.activeStep === step.id ? current.mark : 0,
    skipped: current.skipped.filter((id) => id !== step.id),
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
  updateSetupProgress((current) => ({ status: "active", welcomed: true, activeStep: current.activeStep }));
  if (env.view !== "home") env.actions.goHome();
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
  const skippedCount = steps.filter((step) => step.state === "skipped").length;
  return {
    steps: steps.map((step) => {
      const blocked = step.state === "locked" || step.state === "not-applicable";
      return {
        id: `core-ux-${step.id}`,
        title: step.title,
        detail: step.state === "skipped" ? "Skipped. You can do it any time." : `${step.optional ? "Optional. " : ""}${step.description}`,
        done: step.state === "done",
        note: blocked && step.reason ? { kind: "waiting" as const, text: step.reason } : undefined,
        action: step.state === "todo" || step.state === "skipped"
          ? { label: ACTION_LABEL[step.id], onClick: () => runStep(step, env), primary: !resumable && step.id === next?.id }
          : step.state === "done"
            ? { label: "Review", onClick: () => reviewStep(step, env) }
            : undefined,
      };
    }),
    progress: { done: score.done, total: score.total, complete: !next },
    progressText: `${score.done} of ${score.total} steps done${skippedCount ? ` · ${skippedCount} skipped` : ""}`,
    completeText: (
      <>
        <span className="font-semibold" style={{ color: INK }}>You&rsquo;re set up.</span>{" "}
        Every step that applies to you is done.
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

/** The create page's own step, type and mode, read from the page (the guide is not part of the form). */
function createGuideFromPage(createStep: string): { title: string; body: string } {
  const surface = document.querySelector("[data-guide-create-step]");
  const type = (surface?.getAttribute("data-guide-create-type") || null) as KnowledgeType | null;
  return createGuideText(createStep || "basics", type, "new", false);
}

function marksFor(step: SetupStepId, env: SetupEnv, createStep: string): Mark[] {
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
        // Phones: the navigation is a closed drawer, so the mark points at its "Open navigation" button.
        (document.querySelector("[data-luxia-nav-opener]")?.getBoundingClientRect().width ?? 0) > 0
          ? { anchor: () => document.querySelector("[data-luxia-nav-opener]"), side: "bottom", title: "Find your way", body: "Open the menu for Home, your Projects, data and tools. Your account is at the bottom of it." }
          : { anchor: () => byText("a, button", "Home")()?.closest("nav, aside") ?? null, side: "right", title: "Find your way", body: "Home, your Projects, data and tools are here. Your account is at the bottom." },
        // The whole composer: the card sits below it and never covers its "+" or context controls.
        { anchor: () => document.querySelector("[data-home-ask-composer]") ?? document.querySelector("[data-home-ask-input]"), title: "Ask Luxia", body: "Ask about using Luxia, or choose a Project to ask about its knowledge." },
        { anchor: () => document.querySelector('input[aria-label^="Search Projects"]'), title: "Search", body: "Find any Project, Galaxy, chat or Constellation by name." },
        { anchor: () => document.querySelector("[data-home-customize-entry]"), title: "Make Home yours", body: "Add the tiles you use most. Your layout is saved for you." },
      ];
    case "project":
      return [{
        anchor: onHome ? byText("button", "New Project") : undefined,
        title: "Create your first Project",
        body: "A Project holds the documents and data Luxia answers from.",
        primary: { label: "Create Project", run: actions.openNewProject },
        waitForAction: true,
      }];
    case "knowledge":
      if (view === "constellation-create") {
        const text = createGuideFromPage(createStep);
        return [{ anchor: () => document.querySelector("[data-guide-create-step]"), side: "top", title: text.title, body: text.body, waitForAction: true }];
      }
      return [{
        anchor: () => document.querySelector("[data-core-ux-add-knowledge]"),
        title: "Add knowledge",
        body: "Upload documents or connect data. Luxia answers from it.",
        primary: { label: "Add knowledge", run: actions.addKnowledge },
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
        return [{ anchor: () => document.querySelector("[data-core-ux-start-conversation]"), title: "Ask your first question", body: "Your knowledge is ready. Start a chat and ask about it.", primary: { label: "Start a chat", run: actions.askFirstQuestion }, waitForAction: true }];
      }
      return [
        { anchor: () => document.querySelector("[data-core-ux-context-trigger]"), side: "top", title: "What this chat uses", body: "The Project and Constellation (or Galaxy) this chat answers from. Click to change." },
        { anchor: () => document.querySelector("[data-luxia-inspector-heading]")?.closest("aside") ?? null, side: "left", title: "The Capsule", body: "The documents, instructions and settings of this Constellation." },
        { anchor: () => document.querySelector('textarea[placeholder="Ask something"]'), side: "top", title: "Ask your first question", body: "Type a question about your knowledge and send it.", waitForAction: true },
      ];
  }
}

/** Page state the guide follows without the page re-rendering it: open dialogs and the create step. */
function usePageSignals() {
  const [signals, setSignals] = useState({ dialog: false, createStep: "" });
  useEffect(() => {
    const check = () => {
      // Modal dialogs pause the guide; popovers and dropdowns opened from the page (inside a Radix
      // popper wrapper) do not: the spotlight widens to include them instead.
      const dialog = Array.from(document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card]), [role="alertdialog"][data-state="open"]'))
        .some((element) => !element.closest("[data-radix-popper-content-wrapper]"));
      const createStep = document.querySelector("[data-guide-create-step]")?.getAttribute("data-guide-create-step") ?? "";
      setSignals((current) => (current.dialog === dialog && current.createStep === createStep ? current : { dialog, createStep }));
    };
    check();
    const interval = window.setInterval(check, 300);
    return () => window.clearInterval(interval);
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

  const marks = active && step && shown ? marksFor(step.id, active.env, signals.createStep) : [];
  const index = Math.min(active?.progress.mark ?? 0, Math.max(0, marks.length - 1));
  const mark = marks[index] ?? null;
  const anchorKey = `${stepId}:${index}:${active?.env.view}:${signals.createStep}`;
  const anchor = useAnchorElement(mark?.anchor, anchorKey);
  const showing = Boolean(active && !signals.dialog && shown);

  // Outline the real element the card points at, and bring it into view only when it is off screen.
  useEffect(() => {
    if (!anchor || !showing) return;
    const rect = anchor.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      anchor.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    anchor.setAttribute("data-core-ux-guide-target", "");
    return () => anchor.removeAttribute("data-core-ux-guide-target");
  }, [anchor, showing]);

  const virtualRef = useMemo(() => ({ current: anchor ? { getBoundingClientRect: () => anchor.getBoundingClientRect(), contextElement: anchor } : null }), [anchor]);

  if (!active || signals.dialog) return null;
  // Constellation create has its own inline guide (CreateConstellationGuide).
  if (active.env.view === "constellation-create" && step?.id === "knowledge" && !reviewing) return null;

  if (!step || !shown) {
    if (active.next) return null;
    return (
      <GuideCard>
        <GuideCardBody
          steps={active.steps}
          currentId={null}
          setupPercent={active.score.percent}
          title="You're set up"
          body="Replay the guide any time from your account menu."
          onClose={() => updateSetupProgress({ status: "hidden", activeStep: null, review: false })}
          primary={{ label: "Done", run: () => updateSetupProgress({ status: "hidden", activeStep: null, review: false }) }}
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
  const goBack = index > 0
    ? () => updateSetupProgress({ mark: index - 1 })
    : previous
      ? () => updateSetupProgress({
        activeStep: previous.id,
        mark: Math.max(0, marksFor(previous.id, active.env, signals.createStep).length - 1),
        review: previous.state !== "todo",
      })
      : undefined;

  const primary = reviewing
    ? { label: isLast ? "Continue" : "Next", run: goForward }
    : mark?.primary
      ? mark.primary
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
      onClose={() => updateSetupProgress({ status: "paused" })}
      onSkip={!reviewing && step.optional ? () => updateSetupProgress((current) => ({ skipped: [...current.skipped, step.id], mark: 0 })) : undefined}
      skipLabel={step.id === "orientation" ? "Skip tour" : "Skip for now"}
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
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)", zIndex: 70 }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={() => updateSetupProgress({ status: "paused" })}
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
      className="pointer-events-none fixed z-[65] rounded-[12px] transition-[top,left,width,height] duration-200 ease-out motion-reduce:transition-none"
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
      className="fixed bottom-[88px] right-6 z-[70] w-[min(340px,calc(100vw-32px))] rounded-[16px] border"
      style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)" }}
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

function GuideCardBody({ steps, currentId, setupPercent, markIndex = 0, markCount = 1, reviewing = false, title, body, primary, onBack, onClose, onSkip, skipLabel = "Skip for now" }: {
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
      <div className="mt-4 flex items-center gap-1 border-t px-3 py-2.5" style={{ borderColor: "var(--luxia-border-default)" }}>
        {onSkip ? <Button type="button" variant="tertiary" size="compact" onClick={onSkip} data-core-ux-guide-skip="">{skipLabel}</Button> : null}
        <span className="flex-1" />
        {onBack ? <Button type="button" variant="secondary" size="compact" onClick={onBack} data-core-ux-guide-back="">Back</Button> : null}
        {primary ? <Button type="button" variant="primary" size="compact" onClick={primary.run} data-core-ux-guide-primary="">{primary.label}</Button> : null}
      </div>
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
 * Constellation create · guidance inline under the step indicator (a floating card would cover the
 * form). During guided setup it shows the step and Pause; for anyone else creating knowledge it is a
 * quiet "Show guidance" link that opens the same text, so experienced users never restart setup.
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
  const text = createGuideText(step, type, mode, existingAvailable);
  if (!guided && !help) {
    return (
      <div className="mb-3 flex justify-end">
        <Button type="button" variant="tertiary" size="compact" onClick={() => setHelp(true)} data-core-ux-create-help="">Show guidance</Button>
      </div>
    );
  }
  const shown = setup.steps.filter((entry) => entry.state !== "not-applicable");
  const position = shown.findIndex((entry) => entry.id === "knowledge") + 1;
  return (
    <div
      className="mb-4 flex items-start gap-3 rounded-[12px] border px-4 py-3"
      style={{ background: "var(--luxia-opacity-brand-secondary-04)", borderColor: "var(--luxia-opacity-brand-secondary-24)" }}
      role="status"
      data-core-ux-guide-card=""
      data-core-ux-guide-inline={guided ? "setup" : "help"}
    >
      <div className="min-w-0 flex-1">
        {guided ? <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{`Step ${position} of ${shown.length} · Add knowledge`}</p> : null}
        <p className="luxia-type-body-dense-strong" style={{ color: INK }}>{text.title}</p>
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{text.body}</p>
      </div>
      {guided
        ? (
          <button
            type="button"
            onClick={() => updateSetupProgress({ status: "paused" })}
            aria-label="Close the setup guide. You can resume it from Home."
            title="Close guide"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ color: "var(--luxia-text-muted)" }}
            data-core-ux-guide-close=""
          >
            <X size={15} strokeWidth={2} aria-hidden />
          </button>
        )
        : <Button type="button" variant="tertiary" size="compact" onClick={() => setHelp(false)} data-core-ux-create-help-hide="">Hide</Button>}
    </div>
  );
}
