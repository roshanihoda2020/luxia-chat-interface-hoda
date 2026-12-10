import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronUp, EyeOff, Lock, MousePointerClick, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/app/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent } from "@/app/components/ui/popover";
import type { HomeGuideStep } from "@/app/features/home/homeBuilder/GuideHomeTiles";
import { useCoreUxPreview } from "../previewMode";
import { updateSetupProgress, useSetupStore, type SetupEnv, type SetupProgress, type SetupStepId } from "./onboardingStore";
import { buildSetupSteps, essentialScore, isExperienced, nextSetupStep, setupScore, type SetupStep } from "./setupModel";
import { useCreateFlow } from "./createFlowGuide";
import { JOURNEY_ORDER, chatComposer, liveIndex, substepsFor, type CardSide, type GuideDialog, type JourneyContext, type Substep } from "./journey";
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
    action: { label: "Resume setup", onClick: () => updateSetupProgress({ status: "active", viewing: null }) },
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
    viewing: null,
    skipped: current.skipped.filter((id) => id !== step.id),
    deferred: current.deferred.filter((id) => id !== step.id),
  }));
  const { actions } = env;
  if (step.id === "orientation") { if (env.view !== "home") actions.goHome(); }
  else if (step.id === "project") actions.openNewProject();
  // The guide shows where knowledge is added (the Project's Constellations) instead of skipping past it.
  else if (step.id === "knowledge") { if (env.view !== "project" && env.view !== "constellation-create") actions.openProject("knowledge"); }
  else if (step.id === "question") actions.askFirstQuestion();
}

/** Back to the exact step and mark where the user chose "Continue later". */
function resumeSetup(env: SetupEnv) {
  updateSetupProgress((current) => ({ status: "active", welcomed: true, activeStep: current.activeStep, viewing: null, deferred: [] }));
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
  return () => updateSetupProgress({ status: "active", welcomed: true, viewing: null, deferred: [] });
}

/** Opens a completed stage's guidance again (read-only, with Next; nothing is done twice). */
function reviewStep(step: SetupStep, env: SetupEnv) {
  updateSetupProgress({ status: "active", viewing: { step: step.id, index: 0 } });
  if (step.id === "orientation" && env.view !== "home") env.actions.goHome();
}

/** The journey was started (Start guided setup, a stage opened, or a resumed guide). */
const startedJourney = (progress: SetupProgress) => progress.welcomed;

type StageView = "done" | "current" | "upcoming" | "skipped" | "unavailable";

/**
 * Home · the guided setup as one journey: four stages in order, each clearly done, current, upcoming
 * or unavailable, and one primary action for what really comes next. While setup is unfinished it
 * leads the first-entry Home (above Ask Luxia); completed or hidden, Home returns to its normal order.
 */
export function useSetupPanel(): { leads: boolean; panel: ReactNode; onHide: () => void } | null {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { env, progress, steps, next, experienced } = setup;
  if (progress.status === "hidden") return null;
  if (progress.status === "new" && experienced) return null;
  const essential = essentialScore(steps);
  const onHide = () => updateSetupProgress({ status: "hidden", activeStep: null, viewing: null });
  return { leads: !essential.complete, panel: <SetupJourneyPanel setup={setup} onHide={onHide} />, onHide };
}

function SetupJourneyPanel({ setup, onHide }: { setup: NonNullable<ReturnType<typeof useGuidedSetup>>; onHide: () => void }) {
  const { env, progress, steps, next } = setup;
  const essential = essentialScore(steps);
  const started = startedJourney(progress);
  const viewOf = (step: SetupStep): StageView =>
    step.state === "done" ? "done"
      : step.state === "skipped" ? "skipped"
      : step.state === "locked" || step.state === "not-applicable" ? "unavailable"
      : step.id === next?.id ? "current" : "upcoming";
  const remaining = steps.filter((step) => step.state === "todo").reduce((sum, step) => sum + step.minutes, 0);
  const start = () => {
    if (!next) return;
    updateSetupProgress({ welcomed: true, status: "active", activeStep: next.id, viewing: null });
    if (next.id === "orientation" && env.view !== "home") env.actions.goHome();
  };
  const exploreAlone = () => {
    updateSetupProgress({ status: "hidden", activeStep: null, viewing: null });
    toast("Explore at your own pace", {
      id: "core-ux-explore-alone",
      description: "Setup waits under Setup at the top of Home whenever you want it.",
    });
  };
  const hideButton = (
    <Button type="button" variant="tertiary" size="compact" onClick={onHide} data-home-guide-hide="" className="luxia-home-touch-target shrink-0">
      <EyeOff size={14} strokeWidth={2} aria-hidden />
      Hide setup
    </Button>
  );

  if (essential.complete) {
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-3" data-core-ux-setup-panel="complete">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--luxia-success)", color: "var(--luxia-text-inverse)" }}>
          <Check size={18} strokeWidth={2.5} />
        </span>
        <p className="min-w-[12rem] flex-1 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          <span className="font-semibold" style={{ color: "var(--luxia-text-primary)" }}>You&rsquo;re set up.</span>{" "}
          Your Project has knowledge and you have asked your first question. Replay the guide any time from your account menu.
        </p>
        {hideButton}
      </div>
    );
  }

  // Natural, step-specific wording: what to do now, and only a short reason when it helps.
  const NEXT_TITLE: Record<SetupStepId, string> = {
    orientation: "Take a one-minute tour",
    project: env.facts.hasProject ? "Open your Project" : "Create your first Project",
    knowledge: env.facts.knowledgeProjectName ? `Add knowledge to ${env.facts.knowledgeProjectName}` : "Add knowledge to your Project",
    question: "Ask your first question",
  };
  const NEXT_DETAIL: Record<SetupStepId, string> = {
    orientation: "See where things are, then create your first Project.",
    project: "A Project holds the documents, data and chats for one topic, client or team.",
    knowledge: next?.deferred ? "You chose to do this later. Pick it up when you have documents or data." : "Upload documents or connect data, so Luxia can answer from it.",
    question: "Start a chat and ask about your knowledge.",
  };
  const title = !started ? "Get your first answer from your own knowledge" : next ? NEXT_TITLE[next.id] : "Almost there";
  const detail = !started
    ? `Four short steps, about ${remaining} minutes. The tour is optional.`
    : next ? NEXT_DETAIL[next.id] : "";
  // One progress model: what is left of the essential steps (the optional tour never counts).
  const left = essential.total - essential.done;
  const leftMinutes = steps.filter((step) => !step.optional && step.state !== "done" && step.state !== "not-applicable").reduce((sum, step) => sum + step.minutes, 0);
  const progressText = started && left > 0 ? `${left} ${left === 1 ? "step" : "steps"} left · about ${leftMinutes} ${leftMinutes === 1 ? "minute" : "minutes"}` : "";
  const active = progress.status === "active";

  return (
    <div className="min-w-0" data-core-ux-setup-panel={started ? "started" : "new"}>
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="luxia-type-overline-form" style={{ color: "var(--luxia-purple-60)" }}>Get started</p>
          <h2 className="mt-1 luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }} data-core-ux-setup-headline="">{title}</h2>
          <p className="mt-0.5 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{detail}</p>
        </div>
        <span className="hidden sm:block">{hideButton}</span>
      </div>

      {/* One journey: a horizontal stepper on every screen size (labels shorten on phones). */}
      <ol className="mt-4 grid min-w-0 grid-cols-4 gap-1.5 sm:gap-3" aria-label="Setup steps" data-core-ux-setup-stages="">
        {steps.map((step, index) => {
          const view = viewOf(step);
          const current = view === "current";
          const status = view === "done" ? "Done"
            : view === "skipped" ? "Optional"
            : view === "unavailable" ? step.reason ?? "Not available yet"
            : current ? (step.optional ? "Optional · now" : "Now")
            : step.optional ? "Optional" : step.id === "knowledge" && !env.facts.hasProject ? "After your Project" : "Next";
          const link = view === "done" ? { label: "Review", run: () => reviewStep(step, env) }
            : view === "skipped" ? { label: "Take the tour", run: () => runStep(step, env) }
            : null;
          const ink = view === "upcoming" || view === "unavailable" || view === "skipped" ? "var(--luxia-text-secondary)" : "var(--luxia-text-primary)";
          return (
            <li
              key={step.id}
              className="relative flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:items-start sm:gap-2.5 sm:text-left"
              data-home-guide-step={`core-ux-${step.id}`}
              data-core-ux-stage-state={view}
              aria-current={current ? "step" : undefined}
            >
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full luxia-type-caption font-bold"
                style={view === "done"
                  ? { background: "var(--luxia-success)", color: "var(--luxia-text-inverse)" }
                  : current
                    ? { background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)", boxShadow: "0 0 0 4px var(--luxia-opacity-brand-secondary-12)" }
                    : { background: "var(--luxia-surface)", border: "1.5px solid var(--luxia-border-default)", color: "var(--luxia-text-muted)" }}
              >
                {view === "done" ? <Check size={14} strokeWidth={3} /> : view === "unavailable" ? <Lock size={12} strokeWidth={2.5} /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className="sr-only">{`Step ${index + 1}, ${status}: `}</span>
                <span className={`block luxia-type-caption sm:luxia-type-body-dense ${current ? "font-semibold" : "sm:font-semibold"}`} style={{ color: current ? "var(--luxia-purple-70)" : ink }}>{step.title}</span>
                <span className="hidden luxia-type-caption sm:block" style={{ color: current ? "var(--luxia-purple-60)" : "var(--luxia-text-muted)" }} aria-hidden>
                  {status}
                  {link ? (
                    <>
                      <span aria-hidden> · </span>
                      <button type="button" onClick={link.run} className="font-semibold underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none" style={{ color: "var(--luxia-purple-60)" }} aria-label={`${link.label}: ${step.title}`}>
                        {link.label}
                      </button>
                    </>
                  ) : null}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3" style={{ borderColor: "var(--luxia-border-default)" }}>
        {!active ? (
          started ? (
            <Button type="button" variant="primary" onClick={() => resumeSetup(env)} className="w-full sm:w-auto" data-core-ux-resume-setup="">Resume setup</Button>
          ) : (
            <>
              <Button type="button" variant="primary" onClick={start} className="w-full sm:w-auto" data-core-ux-start-setup="">Start guided setup</Button>
              <Button type="button" variant="tertiary" onClick={exploreAlone} className="w-full sm:w-auto" data-core-ux-explore-alone="">Explore on my own</Button>
            </>
          )
        ) : (
          <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>The guide is open on this page.</p>
        )}
        {progressText ? (
          <p className="luxia-type-caption sm:ml-auto" style={{ color: "var(--luxia-text-muted)" }} data-core-ux-setup-progress={`${essential.done}/${essential.total}`}>{progressText}</p>
        ) : null}
        <span className="sm:hidden">{hideButton}</span>
      </div>
    </div>
  );
}

/** Header chip while setup is hidden but unfinished: brings the Get started panel back. */
export function useSetupChip(): { label: string; progressText: string; done: number; total: number; onClick: () => void } | null {
  const setup = useGuidedSetup();
  if (!setup) return null;
  const { progress, steps, next } = setup;
  if (!next || progress.status !== "hidden") return null;
  const essential = essentialScore(steps);
  return {
    label: "Setup",
    progressText: `${essential.done}/${essential.total}`,
    done: essential.done,
    total: essential.total,
    onClick: () => {
      // Never started: back to the start choice, not to "Resume".
      updateSetupProgress({ status: startedJourney(progress) ? "paused" : "new" });
      window.requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>('[data-home-section="get-started"]');
        target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      });
    },
  };
}

/* ───────────────────────── Guide layer ───────────────────────── */

/** The top modal dialog: one the journey leads through (data-guide-dialog), another one, or none. */
function usePageDialog(): GuideDialog {
  const [dialog, setDialog] = useState<GuideDialog>("");
  useEffect(() => {
    const check = () => {
      // Popovers and dropdowns opened from the page (Radix popper wrapper) are not dialogs: the
      // spotlight widens to include them instead.
      const open = Array.from(document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card]), [role="alertdialog"][data-state="open"], [data-guide-dialog="create-chat"]'))
        .filter((element) => !element.closest("[data-radix-popper-content-wrapper]"));
      const top = open[open.length - 1];
      const kind = top?.getAttribute("data-guide-dialog");
      const next: GuideDialog = !top ? "" : kind === "new-project" || kind === "create-chat" ? kind : "other";
      setDialog((current) => (current === next ? current : next));
    };
    check();
    const interval = window.setInterval(check, 300);
    return () => window.clearInterval(interval);
  }, []);
  return dialog;
}

const topDialogButton = (text: string) => {
  const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]:not([data-core-ux-guide-card]), [data-guide-dialog="create-chat"]');
  const top = dialogs[dialogs.length - 1];
  return top ? Array.from(top.querySelectorAll("button")).find((button) => button.textContent?.trim() === text || button.getAttribute("aria-label") === text) ?? null : null;
};

/** Resolves a substep's target once it is in the page (it may render after navigation). */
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

/** Where the anchored card ended up (Radix may flip it), so the hint can say "above", "on the left"… */
function useCardSide(key: string): CardSide | null {
  const [side, setSide] = useState<CardSide | null>(null);
  useEffect(() => {
    const read = () => {
      const value = document.querySelector("[data-core-ux-guide-card][data-side]")?.getAttribute("data-side") as CardSide | null;
      setSide((current) => (current === value ? current : value ?? null));
    };
    read();
    const interval = window.setInterval(read, 250);
    return () => window.clearInterval(interval);
  }, [key]);
  return side;
}

const WHERE: Record<CardSide, string> = { bottom: "above", top: "below", right: "on the left", left: "on the right" };

type Position = { step: SetupStepId; index: number };

/**
 * The guided journey (journey.ts), rendered one substep at a time. One pointer decides what is shown:
 * the live substep (the first one real state has not completed) or, after Back / Review / Replay, an
 * earlier one the user is reading again. Back and Next only move that pointer; they never change a
 * form, a dialog or a resource. Every card states the way forward: Next for information, the
 * highlighted real control for actions and forms, or a way to get there when the user is elsewhere.
 */
export function GuidedStepLayer() {
  const setup = useGuidedSetup();
  const dialog = usePageDialog();
  const flow = useCreateFlow();
  const active = setup && setup.progress.status === "active" ? setup : null;
  const ctx: JourneyContext | null = active
    ? { view: active.env.view, dialog, facts: active.env.facts, actions: active.env.actions, flow, seen: active.progress.seen, orientationDone: active.progress.orientationDone }
    : null;

  // Stages Back and Next walk through: those that apply and can be reached now.
  const route = active ? active.steps.filter((entry) => entry.state !== "not-applicable" && entry.state !== "locked") : [];
  const activeId = active ? active.progress.activeStep ?? active.next?.id ?? null : null;
  const activeEntry = active && activeId ? active.steps.find((entry) => entry.id === activeId) ?? null : null;
  const liveStage = activeEntry && activeEntry.state === "todo" ? activeEntry : null;
  const liveSubsteps = ctx && liveStage ? substepsFor(liveStage.id, ctx) : [];
  const liveAt = liveSubsteps.length ? liveIndex(liveSubsteps) : -1;
  const order = (position: Position) => JOURNEY_ORDER.indexOf(position.step) * 100 + position.index;
  const livePosition: Position | null = liveStage && liveAt >= 0 ? { step: liveStage.id, index: liveAt } : null;

  // A stage completed by real work (or skipped, or not reachable) hands over to the next one.
  useEffect(() => {
    if (!active) return;
    if (activeEntry && activeEntry.state === "todo") return;
    const nextId = active.next ? active.next.id : null;
    if (active.progress.activeStep !== nextId) updateSetupProgress({ activeStep: nextId });
  }, [active?.progress.activeStep, activeEntry?.state, active?.next?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real progress while the user reads an earlier substep brings the guide back to the live one.
  const liveKey = livePosition ? order(livePosition) : -1;
  const lastLive = useRef(liveKey);
  useEffect(() => {
    // Only while the guide is already running: switching it on (Resume, Replay) is not progress.
    if (lastLive.current >= 0 && liveKey > lastLive.current && active?.progress.viewing) updateSetupProgress({ viewing: null });
    lastLive.current = liveKey;
  }, [liveKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const viewing = active?.progress.viewing ?? null;
  const viewSubsteps = ctx && viewing ? substepsFor(viewing.step, ctx) : [];
  const reading = Boolean(viewing && viewSubsteps.length);
  const shownPosition: Position | null = reading && viewing
    ? { step: viewing.step, index: Math.min(viewing.index, viewSubsteps.length - 1) }
    : livePosition;
  const shownSubsteps = reading ? viewSubsteps : liveSubsteps;
  const substep: Substep | null = shownPosition ? shownSubsteps[shownPosition.index] ?? null : null;
  const stage = shownPosition && active ? active.steps.find((entry) => entry.id === shownPosition.step) ?? null : null;

  const otherDialog = dialog === "other";
  const located = Boolean(substep && substep.here && !otherDialog);
  const anchorKey = `${substep?.id}:${reading}:${active?.env.view}:${dialog}`;
  const anchor = useAnchorElement(located ? substep?.target : undefined, anchorKey);
  const narrow = useNarrowViewport();
  // Placement rule: on wider screens a card points at its control or dialog from beside it; page
  // forms, cards without an on-screen target and every card on a phone use the guidance bar.
  const finishing = Boolean(active && !substep && !active.next && !reading);
  const completionAnchor = useAnchorElement(finishing && active?.env.view === "chat" && !narrow ? chatComposer : undefined, `finish:${finishing}:${active?.env.view}:${narrow}`);
  const anchored = Boolean(anchor && !otherDialog && !narrow && !substep?.beside);
  const popoverTarget = anchored ? anchor : finishing ? completionAnchor : null;
  const side = useCardSide(anchorKey);
  const showing = Boolean(active && substep);

  // Bring the framed element into view when it is off screen or has no room for the card.
  useEffect(() => {
    if (!anchor || !showing) return;
    const rect = anchor.getBoundingClientRect();
    const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
    // Instant: a smooth scroll still running when the next card appears would carry the page past it.
    const formSlot = substep?.beside ? document.querySelector("[data-core-ux-form-guide-slot]") : null;
    if (formSlot) {
      // Inline form guidance: bring its start into view only when it is out of sight.
      const top = formSlot.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) formSlot.scrollIntoView({ block: "start", behavior: "auto" });
    } else if (!anchored) {
      // The bar sits at the bottom: keep the start of the framed element in the free space above it.
      const tall = rect.height > window.innerHeight * 0.5;
      if (offscreen || rect.top > window.innerHeight * 0.55) anchor.scrollIntoView({ block: tall ? "start" : "center", behavior: "auto" });
    } else {
      const room = 240;
      const preferred = substep?.side ?? "bottom";
      const cramped = rect.height < window.innerHeight - room && (
        (preferred === "top" && rect.top < room) || (preferred === "bottom" && window.innerHeight - rect.bottom < room));
      if (offscreen || cramped) anchor.scrollIntoView({ block: preferred === "bottom" ? "start" : preferred === "top" ? "end" : "center", behavior: "auto" });
    }
    anchor.setAttribute("data-core-ux-guide-target", "");
    return () => anchor.removeAttribute("data-core-ux-guide-target");
  }, [anchor, showing, anchorKey, anchored]); // eslint-disable-line react-hooks/exhaustive-deps

  const virtualRef = useMemo(() => ({ current: popoverTarget ? { getBoundingClientRect: () => popoverTarget.getBoundingClientRect(), contextElement: popoverTarget } : null }), [popoverTarget]);

  // Escape closes the guide when nothing else on the page claims it (a dialog closes itself first).
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || dialog) return;
      if (document.querySelector("[data-radix-popper-content-wrapper]:not(:has([data-core-ux-guide-card]))")) return;
      if (popoverTarget) return; // the anchored card handles Escape itself
      closeGuide();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, dialog, popoverTarget]);

  if (!active || !ctx) return null;

  if (!substep || !stage || !shownPosition) {
    // Nothing left to do: the clear hand-over to independent use.
    if (active.next || reading) return null;
    const finish = () => updateSetupProgress({ status: "hidden", activeStep: null, viewing: null });
    const completion = (
        <GuideCardBody
          steps={active.steps}
          currentId={null}
          setupPercent={active.score.percent}
          title="You're set up"
          body={active.env.view === "chat"
            ? "You asked your first question. Keep chatting, or replay the guide any time from your account menu."
            : "Your workspace is ready. Add more knowledge from your Project or start new chats any time."}
          footnote={active.env.view === "chat" ? undefined : "Replay the guide any time from your account menu."}
          compact
          onClose={finish}
          secondary={active.env.view !== "home" ? { label: "Back to Home", run: () => { finish(); active.env.actions.goHome(); } } : undefined}
          primary={{ label: active.env.view === "chat" ? "Continue chatting" : "Done", run: finish }}
        />
    );
    // In a chat: just above the composer, clear of the Capsule and of the composer itself.
    if (popoverTarget) {
      return <AnchoredCard target={virtualRef} anchorKey="finish" side="top" align="center" label="Setup complete" state={{ "data-core-ux-guide-substep": "complete" }} onEscape={finish}>{completion}</AnchoredCard>;
    }
    return <GuideBar collapsed={false} state={{ "data-core-ux-guide-substep": "complete" }} avoid={active.env.view === "chat" ? chatComposer() : null}>{completion}</GuideBar>;
  }

  // Tutorial navigation: one pointer over the declared journey.
  const substepsOf = (id: SetupStepId) => (id === shownPosition.step ? shownSubsteps : substepsFor(id, ctx));
  const routeIndex = route.findIndex((entry) => entry.id === shownPosition.step);
  const previousPosition = ((): Position | null => {
    if (shownPosition.index > 0) return { step: shownPosition.step, index: shownPosition.index - 1 };
    for (let i = routeIndex - 1; i >= 0; i--) {
      const count = substepsOf(route[i].id).length;
      if (count) return { step: route[i].id, index: count - 1 };
    }
    return null;
  })();
  const followingPosition = ((): Position | null => {
    if (shownPosition.index + 1 < shownSubsteps.length) return { step: shownPosition.step, index: shownPosition.index + 1 };
    for (let i = routeIndex + 1; i < route.length; i++) {
      if (substepsOf(route[i].id).length) return { step: route[i].id, index: 0 };
    }
    return null;
  })();
  const point = (position: Position | null) => {
    const live = !position || (livePosition && order(position) >= order(livePosition));
    updateSetupProgress({ viewing: live ? null : position });
  };
  const goBack = previousPosition ? () => point(previousPosition) : undefined;

  const stageState = stage.state;
  const live = !reading;
  const lastTourMark = substep.id === "orientation:workspace";
  const acknowledge = () => updateSetupProgress((current) => ({
    seen: current.seen.includes(substep.id) ? current.seen : [...current.seen, substep.id],
    ...(lastTourMark ? { orientationDone: true } : {}),
  }));

  // Not where this substep happens (or the real control is not on screen): say where, offer the way.
  const elsewhere = live && !otherDialog && (!substep.here || (!anchor && substep.kind !== "info"));
  const elsewhereGo = !substep.here ? substep.away?.go : substep.shortcut ?? substep.away?.go;

  const primary = otherDialog
    ? undefined
    : reading
      ? { label: "Next", run: () => point(followingPosition) }
      : elsewhere
        ? elsewhereGo
        : substep.kind === "info"
          ? { label: lastTourMark ? "Done" : "Next", run: acknowledge }
          : undefined;
  const hint = live && !otherDialog && !elsewhere && substep.hint
    ? substep.hint.replace(" {where}", anchored && side ? ` ${WHERE[side]}` : anchor ? " (highlighted)" : "")
    : undefined;
  const title = otherDialog ? stage.title : elsewhere && !substep.here ? substep.away?.title ?? substep.title : substep.title;
  const body = otherDialog
    ? "Finish or close this window to continue the guide."
    : elsewhere && !substep.here ? substep.away?.body ?? substep.body : substep.body;

  const stageSubstepCount = shownSubsteps.length;
  const card = (
    <GuideCardBody
      steps={active.steps}
      currentId={stage.id}
      setupPercent={active.score.percent}
      markIndex={shownPosition.index}
      markCount={stageSubstepCount}
      status={reading ? (stageState === "done" ? "done" : stageState === "skipped" ? "skipped" : substep.done ? "done" : undefined) : undefined}
      title={title}
      body={body}
      hint={hint}
      footnote={reading ? "Looking back at earlier guidance. Nothing on the page has changed; Next returns to where you are." : undefined}
      primary={primary}
      onBack={otherDialog ? undefined : goBack}
      onClose={closeGuide}
      onSkip={reading || otherDialog ? undefined
        : stage.optional ? () => updateSetupProgress((current) => ({ skipped: [...current.skipped.filter((id) => id !== stage.id), stage.id] }))
        : stage.id === "knowledge" ? deferKnowledge
        : undefined}
      skipLabel={stage.id === "orientation" ? "Skip tour" : stage.id === "knowledge" ? "Add knowledge later" : "Skip for now"}
      kind={substep.kind}
    />
  );
  const guideState = { "data-core-ux-guide-substep": substep.id, "data-core-ux-guide-kind": substep.kind, "data-core-ux-guide-review": reading ? "" : undefined };

  const slot = substep.beside && anchor && !otherDialog ? document.querySelector("[data-core-ux-form-guide-slot]") : null;
  if (slot) {
    return (
      <>
        <Spotlight target={anchor as Element} include={slot} />
        {createPortal(
          <div
            role="region"
            aria-label={`Setup guide: ${title}`}
            className="min-w-0 rounded-[16px] border"
            style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-sm, 0 1px 2px rgba(16,5,32,0.06))" }}
            data-core-ux-guide-card=""
            data-placement="inline"
            {...guideState}
          >
            {card}
          </div>,
          slot,
        )}
      </>
    );
  }
  if (!anchored) {
    return (
      <>
        {anchor && !otherDialog ? <Spotlight target={anchor} /> : null}
        <GuideBar
          collapsed={active.progress.collapsed}
          onCollapsedChange={(collapsed) => updateSetupProgress({ collapsed })}
          state={guideState}
          summary={{ label: `Step ${route.findIndex((entry) => entry.id === stage.id) + 1} · ${stage.title}`, line: hint ?? title, primary }}
          onClose={closeGuide}
          avoid={otherDialog ? null : anchor}
        >
          {card}
        </GuideBar>
      </>
    );
  }
  return (
    <>
      <Spotlight target={anchor as Element} />
      <AnchoredCard
        target={virtualRef}
        anchorKey={anchorKey}
        side={substep.side ?? "bottom"}
        label={`Setup guide: ${title}`}
        state={guideState}
        onEscape={() => {
          // Escape over a dialog keeps closing that dialog (its own behaviour), not the guide.
          if (dialog) {
            ((topDialogButton("Close") ?? topDialogButton("Cancel")) as HTMLElement | null)?.click();
            return;
          }
          closeGuide();
        }}
      >
        {card}
      </AnchoredCard>
    </>
  );
}

function useNarrowViewport() {
  const query = "(max-width: 639px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setNarrow(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return narrow;
}

/** The guide card beside its target (the app's Popover: it stays on screen and flips only when needed). */
function AnchoredCard({ target, anchorKey, side, align = "start", label, state, onEscape, children }: {
  target: { current: { getBoundingClientRect: () => DOMRect; contextElement: Element } | null };
  anchorKey: string;
  side: CardSide;
  align?: "start" | "center" | "end";
  label: string;
  state: Record<string, string | undefined>;
  onEscape: () => void;
  children: ReactNode;
}) {
  return (
    <Popover open modal={false}>
      <PopoverAnchor virtualRef={target as React.RefObject<{ getBoundingClientRect: () => DOMRect }>} />
      <PopoverContent
        key={anchorKey}
        side={side}
        align={align}
        sideOffset={14}
        collisionPadding={16}
        className="w-[min(340px,calc(100vw-32px))] rounded-[16px] p-0"
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)", zIndex: 90, pointerEvents: "auto" }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => { event.preventDefault(); onEscape(); }}
        // Over a modal dialog: clicks on the card must not count as "outside" and close the dialog.
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={label}
        data-core-ux-guide-card=""
        {...state}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The guidance bar: page forms, cards whose control is not on screen, other open windows, and every
 * card on a phone. It sits at the bottom of the content column (never over the navigation), above
 * the on-screen keyboard and the safe area, and the page gains the same room at its end so the form's
 * own buttons can always be scrolled above it. It can be collapsed to one line (remembered); with the
 * keyboard open it collapses by itself.
 */
function GuideBar({ children, collapsed, onCollapsedChange, state, summary, onClose, avoid }: {
  children: ReactNode;
  /** The framed element: when it is in the lower half of the screen (a chat composer), the bar moves to the top. */
  avoid?: Element | null;
  collapsed: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  state: Record<string, string | undefined>;
  summary?: { label: string; line: string; primary?: { label: string; run: () => void } };
  onClose?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ left: 12, width: 0, bottom: 12, keyboard: false, top: false, tight: false });
  // Height of the bar when expanded (measured), to decide where it fits without covering the target.
  const expandedHeight = useRef(240);
  useEffect(() => {
    const place = () => {
      const nav = document.querySelector('[data-guide="navigation"]')?.getBoundingClientRect();
      // The navigation is a column only when it is visible beside the content (not a phone drawer).
      const navRight = nav && nav.width > 0 && nav.width < window.innerWidth * 0.5 && nav.left >= 0 ? nav.right : 0;
      const space = window.innerWidth - navRight;
      const width = Math.min(720, space - 24);
      const left = navRight + Math.max(12, (space - width) / 2);
      const viewport = window.visualViewport;
      const hidden = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      // Never over the framed target: below it when there is room, otherwise above it, otherwise
      // folded to one line on the side with more room.
      const target = avoid?.getBoundingClientRect();
      const need = expandedHeight.current + 24;
      const below = target ? window.innerHeight - hidden - target.bottom : Infinity;
      const aboveRoom = target ? target.top - 44 : 0;
      const top = Boolean(target && below < need && (aboveRoom >= need || aboveRoom > below));
      const tight = Boolean(target && below < need && aboveRoom < need);
      const next = { left: Math.round(left), width: Math.round(width), bottom: Math.round(hidden + 12), keyboard: hidden > 120, top, tight };
      setFrame((current) => (current.left === next.left && current.width === next.width && current.bottom === next.bottom && current.keyboard === next.keyboard && current.top === next.top && current.tight === next.tight ? current : next));
    };
    place();
    const interval = window.setInterval(place, 400);
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => { window.clearInterval(interval); window.removeEventListener("resize", place); window.visualViewport?.removeEventListener("resize", place); };
  }, [avoid]);
  // Room at the end of the page, so nothing stays hidden behind the bar.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const body = document.body;
    const apply = () => body.style.setProperty("--core-ux-guide-bar-space", `${Math.round(element.getBoundingClientRect().height + 24)}px`);
    apply();
    body.setAttribute("data-core-ux-guide-bar", "");
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => { observer.disconnect(); body.removeAttribute("data-core-ux-guide-bar"); body.style.removeProperty("--core-ux-guide-bar-space"); };
  }, []);
  // An automatic fold (keyboard, no room) gives way when the user expands it, until the target changes.
  const [opened, setOpened] = useState(false);
  useEffect(() => { setOpened(false); }, [avoid]);
  const folded = Boolean(summary) && (collapsed || ((frame.keyboard || frame.tight) && !opened));
  useEffect(() => {
    if (!folded && ref.current) expandedHeight.current = ref.current.getBoundingClientRect().height;
  });
  const iconButton = "inline-flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-label="Setup guide"
      className="fixed z-[90] rounded-[16px] border"
      style={{
        left: frame.left,
        width: frame.width || "calc(100vw - 24px)",
        // Top: below the preview toolbar and the safe area; bottom: above the keyboard and the safe area.
        ...(frame.top
          ? { top: "calc(44px + env(safe-area-inset-top, 0px))" }
          : { bottom: `calc(${frame.bottom}px + env(safe-area-inset-bottom, 0px))` }),
        maxHeight: "min(60vh, 420px)",
        overflowY: "auto",
        background: "var(--luxia-surface)",
        borderColor: "var(--luxia-opacity-brand-secondary-24)",
        boxShadow: "var(--luxia-shadow-lg)",
        pointerEvents: "auto",
      }}
      onPointerDown={(event) => event.stopPropagation()}
      data-core-ux-guide-card=""
      data-placement="bar"
      data-collapsed={folded ? "" : undefined}
      {...state}
    >
      {folded && summary ? (
        <div className="flex min-w-0 items-center gap-2 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{summary.label}</p>
            <p className="line-clamp-2 luxia-type-body-dense-strong" style={{ color: INK }} data-core-ux-guide-hint="collapsed">{summary.line}</p>
          </div>
          {summary.primary ? <Button type="button" variant="primary" size="compact" onClick={summary.primary.run} data-core-ux-guide-primary="">{summary.primary.label}</Button> : null}
          <button type="button" onClick={() => { onCollapsedChange?.(false); setOpened(true); }} aria-label="Expand the setup guide" className={iconButton} style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-guide-expand="">
            <ChevronUp size={16} strokeWidth={2} aria-hidden />
          </button>
          {onClose ? (
            <button type="button" onClick={onClose} aria-label="Close the setup guide. You can resume it from Home." className={iconButton} style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-close="">
              <X size={15} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
        </div>
      ) : (
        <div className="relative">
          {summary && onCollapsedChange ? (
            <button type="button" onClick={() => { onCollapsedChange(true); setOpened(false); }} aria-label="Collapse the setup guide" title="Collapse" className={`absolute right-10 top-2 z-[1] ${iconButton.replace("size-8", "size-7")}`} style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-collapse="">
              <ChevronDown size={16} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
          {children}
        </div>
      )}
    </div>
  );
}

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

/**
 * Soft spotlight: the page is gently dimmed except around the element the guide points at (and any
 * dropdown or popover opened from the page, so its options stay readable). It never takes clicks:
 * the highlighted control and the rest of the page stay usable. It follows the target as the page
 * moves and eases between targets (instant with reduced motion).
 */
function Spotlight({ target, include }: { target: Element; include?: Element | null }) {
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const r = target.getBoundingClientRect();
      let left = r.left, top = r.top, right = r.right, bottom = r.bottom;
      if (include) {
        const extra = include.getBoundingClientRect();
        if (extra.width && extra.height) { left = Math.min(left, extra.left); top = Math.min(top, extra.top); right = Math.max(right, extra.right); bottom = Math.max(bottom, extra.bottom); }
      }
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
  }, [target, include]);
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

function GuideCardBody({ steps, currentId, setupPercent, markIndex = 0, markCount = 1, status, title, body, hint, footnote, kind, primary, secondary, onBack, onClose, onSkip, skipLabel = "Skip for now", compact = false }: {
  /** Short card (completion above a chat composer): no stage bar, tighter spacing. */
  compact?: boolean;
  steps: SetupStep[];
  currentId: SetupStepId | null;
  /** Completed setup (real work), kept for tests and screen readers; not drawn as a second bar. */
  setupPercent: number;
  markIndex?: number;
  markCount?: number;
  /** Reading an earlier substep again: what became of it. */
  status?: "done" | "skipped";
  title: string;
  body: string;
  /** The way forward when it is a real control or form, not a button in this card. */
  hint?: string;
  footnote?: string;
  kind?: string;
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
        {compact ? null : (
          <div className={onClose ? "pr-7" : undefined}>
            <GuidePosition steps={steps} currentId={currentId} markIndex={markIndex} markCount={markCount} />
          </div>
        )}
        <p className={`${compact ? "sr-only" : "mt-3 flex items-center gap-2"} luxia-type-caption`} style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-step="">
          <span className="min-w-0 truncate">{label}</span>
          {status ? (
            status === "skipped" ? (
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
        {hint ? (
          <p
            className="mt-3 flex items-start gap-2 rounded-[10px] px-3 py-2 luxia-type-body-dense-strong"
            style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: INK }}
            data-core-ux-guide-hint={kind ?? ""}
            aria-live="polite"
          >
            <MousePointerClick size={16} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
            <span className="min-w-0">{hint}</span>
          </p>
        ) : null}
        {footnote ? <p className="mt-2 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{footnote}</p> : null}
      </div>
      {onSkip || onBack || primary || secondary ? (
      <div className={`${compact ? "mt-3" : "mt-4"} flex items-center gap-1 border-t px-3 py-2.5`} style={{ borderColor: "var(--luxia-border-default)" }}>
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
  // During guided setup the guide's card is placed here, in the page flow right above the form, so
  // it can never cover the form's fields, lists or buttons.
  if (guided) return <div data-core-ux-form-guide-slot="" className="mb-3 min-w-0 empty:hidden" />;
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
