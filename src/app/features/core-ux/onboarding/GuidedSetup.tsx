import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Circle, Lock, Pause, X } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { useCoreUxPreview } from "../previewMode";
import { updateSetupProgress, useSetupStore, type SetupEnv, type SetupProgress, type SetupStepId } from "./onboardingStore";
import { buildSetupSteps, isExperienced, nextSetupStep, setupScore, type SetupStep } from "./setupModel";

const INK = "var(--luxia-purple-70)";
const MUTED = "var(--luxia-text-muted)";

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

export function startSetup(stepId?: SetupStepId | null) {
  updateSetupProgress({ status: "active", activeStep: stepId ?? null, mark: 0 });
}

/** Home chip when setup is paused or skipped: "Setup 40%" → resume. Null when not relevant. */
export function useSetupChip(): { label: string; progressText: string; done: number; total: number; onClick: () => void } | null {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { progress, score, next, experienced } = setup;
  if (!next || progress.status === "hidden") return null;
  if (progress.status === "new" && experienced) return null;
  if (progress.status !== "paused" && progress.status !== "skipped") return null;
  return {
    label: "Setup",
    progressText: `${score.percent}%`,
    done: score.done,
    total: score.total,
    onClick: () => startSetup(progress.activeStep ?? next.id),
  };
}

function StepIcon({ step }: { step: SetupStep }) {
  if (step.state === "done") return <span className="flex size-5 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--luxia-purple-60)", color: "white" }}><Check size={12} strokeWidth={3} aria-hidden /></span>;
  if (step.state === "locked" || step.state === "not-applicable") return <Lock size={16} aria-hidden className="shrink-0" style={{ color: MUTED }} />;
  return <Circle size={18} aria-hidden className="shrink-0" style={{ color: "var(--luxia-opacity-brand-secondary-32)" }} />;
}

function stateText(step: SetupStep) {
  if (step.state === "done") return "Done";
  if (step.state === "skipped") return "Skipped";
  if (step.state === "locked" || step.state === "not-applicable") return step.reason ?? "";
  return `${step.optional ? "Optional · " : ""}${step.minutes} min`;
}

/**
 * Home · guided setup (Simplified Core UX). Shown to people who are still setting up; experienced
 * users never see it unless they reopen it. Setup progress is shown separately from workspace
 * readiness (what the workspace can do today).
 */
export function GuidedSetupPanel() {
  const setup = useGuidedSetup();
  const [expanded, setExpanded] = useState(false);
  if (!setup) return null;
  const { env, progress, steps, score, next, experienced } = setup;
  if (progress.status === "hidden" || progress.status === "paused" || progress.status === "skipped") return null;
  if (progress.status === "new" && experienced) return null;
  if (!next && progress.status === "new") return null;
  const ready = env.facts.usableKnowledge;
  return (
    <section
      aria-labelledby="core-ux-setup-heading"
      className="mb-6 min-w-0 rounded-[20px] border px-5 py-4 sm:px-6"
      style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)" }}
      data-core-ux-setup-panel=""
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <h2 id="core-ux-setup-heading" style={{ color: INK, fontSize: 18, lineHeight: "26px", fontWeight: 700 }}>
            {next ? "Set up Luxia" : "You're set up"}
          </h2>
          <p className="mt-0.5 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-setup-next="">
            {next ? <>Next: <span className="font-semibold">{next.title}</span> · {next.minutes} min</> : "Every step that applies to you is done."}
          </p>
        </div>
        <div className="flex min-w-[180px] items-center gap-3" aria-label={`Setup progress ${score.percent}%`}>
          <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ background: "var(--luxia-opacity-brand-secondary-12)" }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score.percent} aria-label="Setup progress">
            <div className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${score.percent}%`, background: "var(--luxia-purple-60)" }} />
          </div>
          <span className="luxia-type-body-dense-strong" style={{ color: INK }} data-core-ux-setup-percent="">{score.percent}%</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {next ? (
          <Button type="button" variant="primary" size="compact" onClick={() => startSetup(progress.status === "active" ? progress.activeStep ?? next.id : next.id)} data-core-ux-setup-start="">
            {progress.status === "active" ? "Continue setup" : "Start guided setup"}
          </Button>
        ) : (
          <Button type="button" variant="primary" size="compact" onClick={() => updateSetupProgress({ status: "hidden", activeStep: null })} data-core-ux-setup-finish="">
            Done
          </Button>
        )}
        {next ? (
          <Button type="button" variant="tertiary" size="compact" onClick={() => updateSetupProgress({ status: "skipped", activeStep: null })} data-core-ux-setup-skip="">
            Skip for now
          </Button>
        ) : null}
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="ml-auto rounded-[8px] px-2 py-1 luxia-type-caption font-bold outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          style={{ color: "var(--luxia-purple-60)" }}
          data-core-ux-setup-all=""
        >
          {expanded ? "Hide steps" : `All steps (${steps.length})`}
        </button>
        <button
          type="button"
          onClick={() => updateSetupProgress({ status: "hidden", activeStep: null })}
          className="inline-flex size-8 items-center justify-center rounded-full outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          style={{ color: MUTED }}
          aria-label="Hide setup from Home"
          title="Hide setup"
          data-core-ux-setup-hide=""
        >
          <X size={16} aria-hidden />
        </button>
      </div>
      {expanded ? (
        <ol className="mt-3 grid gap-1 border-t pt-3" style={{ borderColor: "var(--luxia-border-default)" }} data-core-ux-setup-steps="">
          {steps.map((step) => (
            <li key={step.id} className="flex items-center gap-3 rounded-[10px] px-1 py-1.5" data-core-ux-setup-step={step.id} data-state={step.state}>
              <StepIcon step={step} />
              <span className="min-w-0 flex-1">
                <span className="block luxia-type-body-dense-strong" style={{ color: step.state === "not-applicable" ? MUTED : INK }}>{step.title}</span>
                <span className="block luxia-type-caption" style={{ color: MUTED }}>{step.description}</span>
              </span>
              <span className="shrink-0 luxia-type-caption" style={{ color: MUTED }}>{stateText(step)}</span>
              {step.state === "todo" ? (
                <button type="button" onClick={() => startSetup(step.id)} className="shrink-0 rounded-[8px] px-2 py-1 luxia-type-caption font-bold outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: "var(--luxia-purple-60)" }}>
                  Start
                </button>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {/* Workspace readiness is not onboarding progress: it says what the workspace can do today. */}
      <p className="mt-3 border-t pt-2.5 luxia-type-caption" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }} data-core-ux-readiness={ready ? "ready" : "not-ready"}>
        <span className="font-semibold">Workspace: </span>
        {ready
          ? "Ready. You have knowledge you can ask about."
          : env.facts.hasProject
            ? "Not ready to answer yet. A Project needs knowledge before you can ask about it."
            : "No Project yet. You can still ask Luxia about using Luxia."}
      </p>
    </section>
  );
}

/* ───────────────────────── Coach marks ───────────────────────── */

interface Mark {
  anchor?: () => Element | null;
  title: string;
  body: ReactNode;
  primary?: { label: string; run: () => void };
  /** The last mark of a step that completes by a real action (no Next). */
  waitForAction?: boolean;
}

const byText = (selector: string, text: string) => () =>
  Array.from(document.querySelectorAll(selector)).find((element) => (element as HTMLElement).innerText?.trim() === text) ?? null;

const CREATE_STEP_TEXT: Record<string, { title: string; body: string }> = {
  basics: {
    title: "Basics: what kind of knowledge?",
    body: "PDF is for documents. CSV is for tables. Database connects live data. Give it a name your team will recognise.",
  },
  data: {
    title: "Add your data",
    body: "Upload your files here, or connect a database. If you already have a suitable Data Source, choose \"Use existing\". You don't need to create a Data Source first.",
  },
  review: {
    title: "Review and create",
    body: "Check the summary, then create. You can change settings later in the Constellation.",
  },
};

function marksFor(step: SetupStepId, env: SetupEnv): Mark[] {
  const { actions, view } = env;
  const onHome = view === "home";
  switch (step) {
    case "profile":
      return [{
        anchor: () => document.querySelector('[aria-label^="Account menu"]'),
        title: "Your profile",
        body: "Your profile lives in the account menu, under Settings. Add your name and job title so your team recognises you.",
        primary: { label: "Open profile", run: actions.openProfile },
        waitForAction: true,
      }];
    case "orientation":
      if (!onHome) return [{ title: "Get to know Luxia", body: "The short tour runs on Home.", primary: { label: "Go to Home", run: actions.goHome }, waitForAction: true }];
      return [
        { anchor: () => document.querySelector('[aria-label^="Account menu"]')?.closest("aside, nav") ?? byText("a, button", "Home")()?.closest("aside, nav") ?? null, title: "Navigation", body: "Move between Home, your Projects, data and tools. Your account and settings are at the bottom." },
        { anchor: () => document.querySelector("[data-core-ux-home-context]") ?? document.querySelector("[data-home-ask-input]"), title: "Ask Luxia", body: "Ask about using Luxia, or choose a Project here to ask about its knowledge. Galaxy uses the whole Project; a Constellation answers from its own data." },
        { anchor: () => document.querySelector('input[aria-label^="Search Projects"]'), title: "Search", body: "Find Projects, Galaxies, chats and Constellations by name." },
        { anchor: () => document.querySelector("[data-home-customize-entry]"), title: "Make Home yours", body: "Customize Home adds the tiles you use most. Your layout is saved for you." },
      ];
    case "project":
      return [{
        anchor: onHome ? byText("button", "New Project") : undefined,
        title: "Create your first Project",
        body: "A Project holds the documents and data Luxia answers from, and the people who work on them.",
        primary: { label: "Create Project", run: actions.openNewProject },
        waitForAction: true,
      }];
    case "knowledge":
      if (view === "constellation-create") {
        const surface = document.querySelector<HTMLElement>("[data-guide-create-step]");
        const text = CREATE_STEP_TEXT[surface?.dataset.guideCreateStep ?? "basics"] ?? CREATE_STEP_TEXT.basics;
        return [{ title: text.title, body: text.body, waitForAction: true }];
      }
      return [{
        title: "Add knowledge your team can ask about",
        body: "Knowledge is added as a Constellation inside your Project: upload documents or connect data.",
        primary: { label: "Add knowledge", run: actions.addKnowledge },
        waitForAction: true,
      }];
    case "question":
      if (view !== "chat") {
        return [{ title: "Ask your first question", body: "Start a chat with your Project's knowledge.", primary: { label: "Start a chat", run: actions.askFirstQuestion }, waitForAction: true }];
      }
      return [
        { anchor: () => document.querySelector("[data-core-ux-context-trigger]"), title: "What this chat answers from", body: "This shows the Project and the Constellation (or Galaxy) this chat uses. Click it to change." },
        { anchor: () => document.querySelector("[data-luxia-inspector-heading]")?.closest("aside") ?? null, title: "The Capsule", body: "The active Constellation's documents, instructions and settings live here." },
        { anchor: () => document.querySelector('textarea[placeholder="Ask something"]'), title: "Ask your first question", body: "Type a question about your knowledge and send it.", waitForAction: true },
      ];
  }
}

function useAnchorRect(anchor: (() => Element | null) | undefined, key: string) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!anchor) { setRect(null); return; }
    let last = "";
    const measure = () => {
      const element = anchor();
      const next = element ? element.getBoundingClientRect() : null;
      const sig = next ? `${Math.round(next.left)},${Math.round(next.top)},${Math.round(next.width)},${Math.round(next.height)}` : "";
      if (sig !== last) { last = sig; setRect(next && next.width > 0 ? next : null); }
    };
    measure();
    const interval = window.setInterval(measure, 300);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { window.clearInterval(interval); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return rect;
}

/** Page state the guide follows without the page re-rendering it: open dialogs, the create step. */
function useDialogOpen() {
  const [open, setOpen] = useState(false);
  const [, setCreateStep] = useState("");
  useEffect(() => {
    const check = () => {
      setOpen(Boolean(document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')));
      setCreateStep(document.querySelector("[data-guide-create-step]")?.getAttribute("data-guide-create-step") ?? "");
    };
    check();
    const interval = window.setInterval(check, 300);
    return () => window.clearInterval(interval);
  }, []);
  return open;
}

/**
 * Coach marks and the docked guide card. Never modal: the real interface stays usable. Escape
 * pauses. A step completes only from real data or a real action; then the next step is offered.
 */
export function GuidedStepLayer() {
  const setup = useGuidedSetup();
  const dialogOpen = useDialogOpen();
  const cardRef = useRef<HTMLDivElement>(null);
  const progress: SetupProgress | null = setup?.progress ?? null;
  const active = setup && progress?.status === "active" ? setup : null;
  const stepId = active ? (active.progress.activeStep ?? active.next?.id ?? null) : null;
  const step = active && stepId ? active.steps.find((entry) => entry.id === stepId) ?? null : null;

  // The active step became done (real data / action): move to the next step that applies.
  useEffect(() => {
    if (!active || !step) return;
    if (step.state === "todo") return;
    const next = active.next;
    updateSetupProgress({ activeStep: next ? next.id : null, mark: 0 });
  }, [active?.progress.activeStep, step?.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const marks = active && step && step.state === "todo" ? marksFor(step.id, active.env) : [];
  const index = Math.min(active?.progress.mark ?? 0, Math.max(0, marks.length - 1));
  const mark = marks[index] ?? null;
  const rect = useAnchorRect(mark?.anchor, `${stepId}:${index}:${active?.env.view}:${mark?.title}`);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !dialogOpen && cardRef.current?.contains(document.activeElement)) {
        updateSetupProgress({ status: "paused" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [Boolean(active), dialogOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!active) return null;
  if (dialogOpen) return null;

  const score = active.score;
  // Everything that applies is done.
  if (!step || step.state !== "todo") {
    if (active.next) return null;
    return (
      <GuideCard cardRef={cardRef} rect={null} stepLabel={`Setup ${score.percent}%`} title="You're set up" body="Profile, tour, Project, knowledge and first question: every step that applies to you is done."
        onClose={() => updateSetupProgress({ status: "hidden", activeStep: null })} primary={{ label: "Done", run: () => updateSetupProgress({ status: "hidden", activeStep: null }) }} />
    );
  }

  const stepNumber = active.steps.findIndex((entry) => entry.id === step.id) + 1;
  const isLast = index >= marks.length - 1;
  return (
    <>
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[70] rounded-[12px] transition-all duration-200 motion-reduce:transition-none"
          style={{ left: rect.left - 4, top: rect.top - 4, width: rect.width + 8, height: rect.height + 8, boxShadow: "0 0 0 2px var(--luxia-purple-60), 0 0 0 6px var(--luxia-opacity-brand-secondary-24)" }}
          data-core-ux-guide-ring=""
        />
      ) : null}
      <GuideCard
        cardRef={cardRef}
        rect={rect}
        stepLabel={`Step ${stepNumber} of ${active.steps.length} · Setup ${score.percent}%${marks.length > 1 ? ` · ${index + 1}/${marks.length}` : ""}`}
        title={mark?.title ?? step.title}
        body={mark?.body ?? step.description}
        primary={mark?.primary
          ? { label: mark.primary.label, run: mark.primary.run }
          : !mark?.waitForAction
            ? {
              label: isLast ? "Done" : "Next",
              run: () => {
                if (!isLast) { updateSetupProgress({ mark: index + 1 }); return; }
                if (step.id === "orientation") updateSetupProgress({ orientationDone: true, mark: 0 });
              },
            }
            : undefined}
        onBack={index > 0 ? () => updateSetupProgress({ mark: index - 1 }) : undefined}
        onPause={() => updateSetupProgress({ status: "paused" })}
        onSkip={step.optional ? () => updateSetupProgress((current) => ({ skipped: [...current.skipped, step.id], mark: 0 })) : undefined}
        onClose={() => updateSetupProgress({ status: "paused" })}
        docked={active.env.view === "constellation-create" && step.id === "knowledge"}
      />
    </>
  );
}

function GuideCard({ cardRef, rect, stepLabel, title, body, primary, onBack, onPause, onSkip, onClose, docked = false }: {
  cardRef: React.RefObject<HTMLDivElement>;
  rect: DOMRect | null;
  stepLabel: string;
  title: string;
  body: ReactNode;
  primary?: { label: string; run: () => void };
  onBack?: () => void;
  onPause?: () => void;
  onSkip?: () => void;
  onClose: () => void;
  docked?: boolean;
}) {
  const width = 320;
  let style: React.CSSProperties;
  if (rect && !docked) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const below = rect.bottom + 12;
    const placeBelow = below + 220 < vh || rect.top < 240;
    const tall = rect.height > vh * 0.6;
    if (tall) {
      // A tall anchor (navigation, Capsule): place the card beside it.
      const right = rect.right + 16;
      style = { top: Math.max(16, Math.min(vh - 260, rect.top + 80)), left: right + width < vw ? right : Math.max(16, rect.left - width - 16) };
    } else {
      style = {
        left: Math.max(16, Math.min(vw - width - 16, rect.left)),
        ...(placeBelow ? { top: Math.min(below, vh - 240) } : { bottom: Math.max(16, vh - rect.top + 12) }),
      };
    }
  } else {
    // Bottom-right, above the floating "Ask Navigator" button; never over the form itself.
    style = docked ? { right: 24, top: 24 } : { right: 24, bottom: 88 };
  }
  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby="core-ux-guide-title"
      className="fixed z-[71] rounded-[16px] border p-4"
      style={{ width, maxWidth: "calc(100vw - 32px)", background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-32)", boxShadow: "var(--luxia-shadow-lg)", ...style }}
      data-core-ux-guide-card=""
      data-docked={docked ? "" : undefined}
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 luxia-type-caption" style={{ color: MUTED }} data-core-ux-guide-step="">{stepLabel}</p>
        <button type="button" onClick={onClose} aria-label="Pause setup" title="Pause setup" className="-mr-1 -mt-1 inline-flex size-7 items-center justify-center rounded-full outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: MUTED }}>
          <X size={15} aria-hidden />
        </button>
      </div>
      <h2 id="core-ux-guide-title" className="mt-1 luxia-type-body-default font-bold" style={{ color: INK }} aria-live="polite">{title}</h2>
      <p className="mt-1 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>{body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {onBack ? (
          <Button type="button" variant="tertiary" size="compact" onClick={onBack} data-core-ux-guide-back="">
            <ChevronLeft size={14} aria-hidden /> Back
          </Button>
        ) : null}
        {onPause ? (
          <Button type="button" variant="tertiary" size="compact" onClick={onPause} data-core-ux-guide-pause="">
            <Pause size={13} aria-hidden /> Pause
          </Button>
        ) : null}
        {onSkip ? (
          <Button type="button" variant="tertiary" size="compact" onClick={onSkip} data-core-ux-guide-skip="">Skip step</Button>
        ) : null}
        {primary ? (
          <Button type="button" variant="primary" size="compact" className="ml-auto" onClick={primary.run} data-core-ux-guide-primary="">{primary.label}</Button>
        ) : null}
      </div>
    </div>
  );
}
