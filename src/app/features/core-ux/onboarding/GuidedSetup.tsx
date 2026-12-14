import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronUp, EyeOff, Lock, MousePointerClick, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/app/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent } from "@/app/components/ui/popover";
import type { HomeGuideStep } from "@/app/features/home/homeBuilder/GuideHomeTiles";
import { isExpertLayout, useCoreUxPreview, useExpertLayout } from "../previewMode";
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
  const next = nextSetupStep(steps, { requiredFirstAfterProgress: isExpertLayout() });
  const experienced = isExperienced(env.facts);
  return { env, progress, steps, score, next, experienced };
}

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The element itself when it can take focus, else its first focusable child (visible only). */
function focusableIn(element: Element | null | undefined): HTMLElement | null {
  if (!element) return null;
  const candidates = element.matches(FOCUSABLE) ? [element] : Array.from(element.querySelectorAll(FOCUSABLE));
  return (candidates.find((item) => (item as HTMLElement).offsetParent !== null) as HTMLElement | undefined) ?? null;
}

/**
 * Refined R (d, e): when the guide closes, keyboard focus is never dropped. It goes to the control the
 * guide was pointing at, else to the page heading (as the sidebar's "Skip to content" does).
 */
function restoreFocusAfterGuide(preferred: Element | null) {
  if (!isExpertLayout()) return;
  window.requestAnimationFrame(() => {
    const control = preferred && preferred.isConnected ? focusableIn(preferred) : null;
    if (control) { control.focus(); return; }
    const heading = document.querySelector<HTMLElement>("h1");
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus();
  });
}

/**
 * Refined R (d, e): keyboard users reach the control the guide points at. Tab past the guide's last
 * control (or Shift+Tab before its first) moves focus to that control instead of looping round the guide
 * or wandering through the page; the guide itself stays reachable in the normal Tab order.
 */
function handOffTabToTarget(event: React.KeyboardEvent<HTMLElement>, target: Element | null | undefined) {
  if (event.key !== "Tab" || !isExpertLayout()) return;
  const own = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((item) => item.offsetParent !== null);
  const edge = event.shiftKey ? own[0] : own[own.length - 1];
  if (own.length > 0 && document.activeElement !== edge && event.currentTarget.contains(document.activeElement)) return;
  const control = focusableIn(target);
  if (!control || event.currentTarget.contains(control)) return;
  event.preventDefault();
  event.stopPropagation();
  control.focus();
}

/**
 * Closes the whole guide (× or Escape): spotlight and card go, the page is fully usable, and the
 * exact step and substep are kept. A short notice says where to resume, with Resume right there.
 */
function closeGuide() {
  const target = document.querySelector("[data-core-ux-guide-target]");
  updateSetupProgress({ status: "paused" });
  restoreFocusAfterGuide(target);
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
  const target = document.querySelector("[data-core-ux-guide-target]");
  updateSetupProgress((current) => ({ status: "paused", deferred: [...current.deferred.filter((id) => id !== "knowledge"), "knowledge"] }));
  restoreFocusAfterGuide(target);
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
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }}>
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
    ? "Four short steps to your first answer. The tour is optional."
    : next ? NEXT_DETAIL[next.id] : "";
  // One progress model: what is left of the essential steps (the optional tour never counts).
  const left = essential.total - essential.done;
  const progressText = started && left > 0 ? `${left} essential ${left === 1 ? "step" : "steps"} left` : "";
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
          // Only the tour can be replayed; completed product steps are simply done.
          const link = view === "done" && step.id === "orientation" ? { label: "Replay", run: () => reviewStep(step, env) }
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
                // Onboarding uses the brand purple (not operational green): done = filled with a check,
                // current = filled number with a halo, skipped = dashed neutral, upcoming = neutral outline.
                style={view === "done"
                  ? { background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }
                  : current
                    ? { background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)", boxShadow: "0 0 0 4px var(--luxia-opacity-brand-secondary-12)" }
                    : view === "skipped"
                      ? { background: "var(--luxia-surface)", border: "1.5px dashed var(--luxia-border-default)", color: "var(--luxia-text-muted)" }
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
          // The open guide's card for a step that happens elsewhere is shown here, inside the panel.
          <div className="min-w-0 flex-1 empty:hidden" data-core-ux-guide-slot="home" />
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
  // Reading means an EARLIER tip: a position at or after the live one is the live tip itself (Replay starts at tip 1,
  // which may still be the live tip), so it is never shown twice.
  const reading = Boolean(viewing && viewSubsteps.length && !(livePosition && order(viewing) >= order(livePosition)));
  // Such a position is cleared at once, so a later live tip (e.g. after Skip tour) never brings it back as "earlier".
  const viewingIsLive = Boolean(viewing && livePosition && order(viewing) >= order(livePosition));
  useEffect(() => {
    if (viewingIsLive) updateSetupProgress({ viewing: null });
  }, [viewingIsLive]);
  const shownPosition: Position | null = reading && viewing
    ? { step: viewing.step, index: Math.min(viewing.index, viewSubsteps.length - 1) }
    : livePosition;
  const shownSubsteps = reading ? viewSubsteps : liveSubsteps;
  const substep: Substep | null = shownPosition ? shownSubsteps[shownPosition.index] ?? null : null;
  const stage = shownPosition && active ? active.steps.find((entry) => entry.id === shownPosition.step) ?? null : null;

  const otherDialog = dialog === "other";
  const narrow = useNarrowViewport();
  const expert = useExpertLayout();
  const located = Boolean(substep && substep.here && !otherDialog);
  const anchorKey = `${substep?.id}:${reading}:${active?.env.view}:${dialog}:${narrow}`;
  const anchor = useAnchorElement(located ? substep?.target : undefined, anchorKey);
  // Inline placement (forms, large sections): rendered in the page flow, never over anything.
  const slot = useAnchorElement(located && substep?.slot ? () => document.querySelector(substep.slot as string) : undefined, `slot:${anchorKey}`);
  // Refined R (R-O): every guide floats; nothing is placed in the page flow (layout identical on/off).
  const inline = !expert && Boolean(slot && anchor);
  // On Home, a step that happens elsewhere is shown inside the setup panel instead of over the page.
  const homeSlot = useAnchorElement(!expert && active?.env.view === "home" && substep && !reading && !otherDialog && (!substep.here || (!anchor && substep.kind !== "info"))
    ? () => document.querySelector('[data-core-ux-guide-slot="home"]') : undefined, `home:${anchorKey}`);
  // Not where the step happens, or its control is not on screen: the card points at the way there.
  const live = !reading;
  const elsewhere = Boolean(live && substep && !otherDialog && (!substep.here || (!anchor && substep.kind !== "info")));
  const awayAnchor = useAnchorElement(
    elsewhere && !narrow ? () => substep?.away?.anchor?.() ?? document.querySelector('[data-guide="navigation"]') : undefined,
    `away:${anchorKey}:${elsewhere}`,
  );
  const finishing = Boolean(active && !substep && !active.next && !reading);
  const completionSlot = useAnchorElement(finishing ? () => (expert
    ? document.querySelector('textarea[placeholder="Ask something"]')?.closest("form") ?? document.querySelector('textarea[placeholder="Ask something"]')
    : document.querySelector("[data-core-ux-completion-slot]")) : undefined, `finish:${finishing}:${active?.env.view}`);
  const completionRef = useMemo(() => ({ current: expert && completionSlot ? { getBoundingClientRect: () => completionSlot.getBoundingClientRect(), contextElement: completionSlot } : null }), [expert, completionSlot]);
  // Placement rule. Wider screens: a compact card anchored to its target (or, when elsewhere, to the
  // way there). Forms and large sections: inline. Phones: the same card as a compact bottom sheet.
  // The card goes on the preferred side when it fits there, else the opposite side, else either
  // other side; with no room anywhere (a large dialog on a small laptop) it becomes the compact sheet.
  const preferredSide: CardSide = elsewhere ? (substep?.away?.side ?? "right") : substep?.side ?? "bottom";
  const fittedSide = (() => {
    const target = elsewhere ? awayAnchor : anchor;
    if (!target || narrow || inline || homeSlot || otherDialog) return null;
    const r = target.getBoundingClientRect();
    // Refined R: measured inside the page area, so the card never lands on the sidebar.
    const sidebarEdge = expert ? document.getElementById("luxia-main-sidebar")?.getBoundingClientRect().right ?? 0 : 0;
    const bounds = { top: 0, left: Math.max(0, sidebarEdge), right: window.innerWidth, bottom: window.innerHeight };
    const room: Record<CardSide, number> = { top: r.top - bounds.top, bottom: bounds.bottom - r.bottom, left: r.left - bounds.left, right: bounds.right - r.right };
    // Refined R: the room the card really needs (its height with controls, plus the offset), so it is
    // never pushed off screen; with no side fitting it becomes the floating sheet.
    const need: Record<CardSide, number> = expert ? { top: 270, bottom: 270, left: 352, right: 352 } : { top: 200, bottom: 200, left: 336, right: 336 };
    const opposite: Record<CardSide, CardSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };
    const order: CardSide[] = [preferredSide, opposite[preferredSide], ...(["right", "bottom", "left", "top"] as CardSide[])];
    // Tall targets (a dialog) are measured by the viewport they leave beside them, not their height.
    const cardBox = (candidate: CardSide): Box => {
      const w = 320, h = need.top - 30;
      if (candidate === "right") return { left: r.right + 14, top: r.top, right: r.right + 14 + w, bottom: r.top + h };
      if (candidate === "left") return { left: r.left - 14 - w, top: r.top, right: r.left - 14, bottom: r.top + h };
      if (candidate === "top") return { left: r.left, top: r.top - 14 - h, right: r.left + w, bottom: r.top - 14 };
      return { left: r.left, top: r.bottom + 14, right: r.left + w, bottom: r.bottom + 14 + h };
    };
    // A target inside the sidebar can only have its card to the right of the sidebar (never over it).
    const inSidebar = expert && sidebarEdge > 0 && r.right <= sidebarEdge + 1;
    const fits = (candidate: CardSide) => (inSidebar ? candidate === "right" : true) && (room[candidate] >= need[candidate] || (elsewhere && candidate === preferredSide));
    if (expert) {
      return order.find((candidate) => fits(candidate) && !coversNoGo(cardBox(candidate), target))
        ?? order.find((candidate) => fits(candidate) && !coversNoGo(cardBox(candidate), target, true))
        ?? null;
    }
    return order.find(fits) ?? null;
  })();
  const popoverTarget = fittedSide ? (elsewhere ? awayAnchor : anchor) : null;
  const popoverSide: CardSide = fittedSide ?? preferredSide;
  const side = useCardSide(anchorKey);
  const showing = Boolean(active && substep);

  // Bring the framed element (or the inline guidance above it) into view when it is out of sight.
  useEffect(() => {
    if (!anchor || !showing) return;
    // Instant: a smooth scroll still running when the next card appears would carry the page past it.
    if (inline && slot) {
      const top = slot.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) slot.scrollIntoView({ block: "start", behavior: "auto" });
    } else {
      const rect = anchor.getBoundingClientRect();
      const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
      if (narrow) {
        // The sheet sits at the bottom: keep the start of the framed element in the space above it.
        const tall = rect.height > window.innerHeight * 0.5;
        if (offscreen || rect.top > window.innerHeight * 0.55) anchor.scrollIntoView({ block: tall ? "start" : "center", behavior: "auto" });
      } else {
        const room = 220;
        const preferred = substep?.side ?? "bottom";
        const cramped = rect.height < window.innerHeight - room && (
          (preferred === "top" && rect.top < room) || (preferred === "bottom" && window.innerHeight - rect.bottom < room));
        if (offscreen || cramped) anchor.scrollIntoView({ block: preferred === "bottom" ? "start" : preferred === "top" ? "end" : "center", behavior: "auto" });
      }
    }
    anchor.setAttribute("data-core-ux-guide-target", "");
    return () => anchor.removeAttribute("data-core-ux-guide-target");
  }, [anchor, showing, anchorKey, inline]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard users: when a step appears, focus moves to the guide, from where Tab reaches the control it
  // points at. Focus is never taken from an open dialog or from a field with text in it. When the guide
  // has just been started or resumed (the user asked for it), an empty field that took focus on its own
  // does not keep it; on later steps any field keeps focus.
  const lastGuideStepRef = useRef<string | null>(null);
  useEffect(() => {
    if (!showing) lastGuideStepRef.current = null;
    if (!expert || !showing || !substep || reading) return;
    const justAppeared = lastGuideStepRef.current === null;
    lastGuideStepRef.current = substep.id;
    /** "placed": focus is in the guide; "blocked": the user is in a dialog or field; "waiting": no card yet. */
    const moveToGuide = (): "placed" | "blocked" | "waiting" => {
      const card = Array.from(document.querySelectorAll<HTMLElement>("[data-core-ux-guide-card]")).pop();
      if (!card) return "waiting";
      const current = document.activeElement;
      if (current && card.contains(current)) return "placed";
      const field = Boolean(current?.matches('input, textarea, select, [contenteditable="true"]'));
      const typedIn = field && Boolean((current as HTMLInputElement).value);
      if (current && current !== document.body && (
        (field && (!justAppeared || typedIn))
        || current.closest('[role="dialog"]:not([data-core-ux-guide-card]), [role="alertdialog"]')
      )) return "blocked";
      // A strip inside an empty state has no button of its own: the empty state's primary action is the step.
      const target = card.querySelector<HTMLElement>("[data-core-ux-guide-primary]")
        ?? card.querySelector<HTMLElement>("h2[tabindex]")
        ?? (substep.strip ? document.querySelector<HTMLElement>("[data-home-empty-primary]") : null)
        // The phone sheet on an action step has neither: its first control, so Tab continues from the guide.
        ?? card.querySelector<HTMLElement>("button");
      if (!target) return "waiting";
      target.focus({ preventScroll: true });
      return target === document.activeElement ? "placed" : "waiting";
    };
    // The card can mount late (a slow device), and a closing menu or dialog can restore its own focus a
    // moment after the guide placed it. So the guide watches until it has placed focus, keeps it briefly,
    // then stops; reaching the highlighted control by Tab also ends the watch.
    const startedAt = performance.now();
    let placedAt = 0;
    const watch = window.setInterval(() => {
      const now = performance.now();
      const onTarget = Boolean(placedAt && document.activeElement?.closest("[data-core-ux-guide-target]"));
      const state = onTarget ? "blocked" : moveToGuide();
      if (state === "placed" && !placedAt) placedAt = now;
      if (state === "blocked" || (placedAt && now - placedAt > 700) || now - startedAt > 4000) window.clearInterval(watch);
    }, 150);
    return () => window.clearInterval(watch);
  }, [substep?.id, showing, expert, reading]); // eslint-disable-line react-hooks/exhaustive-deps

  // The inline completion appears below the answer: keep it in view.
  useEffect(() => {
    if (finishing && completionSlot && !expert) completionSlot.scrollIntoView({ block: "nearest", behavior: "auto" });
  }, [finishing, completionSlot]);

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
    // Nothing left to do: a short inline note under the answer (never over the conversation). Away
    // from a chat the Home panel shows the completed state instead.
    if (active.next || reading || !completionSlot) return null;
    const finish = () => {
      updateSetupProgress({ status: "hidden", activeStep: null, viewing: null });
      restoreFocusAfterGuide(completionSlot);
    };
    if (expert) {
      // Refined R (R-O): a floating note above the composer; the conversation layout does not change.
      return (
        <AnchoredCard target={completionRef} keepOffSidebar anchorKey={`finish:${active.env.view}`} side="top" align="end" label="Setup complete" state={{ "data-core-ux-guide-substep": "complete" }} onEscape={finish}>
          <div role="status" className="flex min-w-0 flex-col gap-2 px-4 py-3">
            <h2 className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>You&rsquo;re set up</h2>
            <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Your workspace is ready. Replay the guide any time from your account menu.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="secondary" size="compact" onClick={() => { finish(); active.env.actions.goHome(); }} data-core-ux-guide-secondary="">Back to Home</Button>
              <Button type="button" variant="primary" size="compact" onClick={finish} data-core-ux-guide-primary="">Continue chatting</Button>
            </div>
          </div>
        </AnchoredCard>
      );
    }
    return createPortal(
      <div
        role="status"
        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] border px-3.5 py-2.5"
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)" }}
        data-core-ux-guide-card=""
        data-placement="inline"
        data-core-ux-guide-substep="complete"
      >
        <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }}>
          <Check size={15} strokeWidth={3} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h2 className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>You&rsquo;re set up</h2>
          <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Your workspace is ready. Replay the guide any time from your account menu.</p>
        </div>
        <Button type="button" variant="secondary" size="compact" onClick={() => { finish(); active.env.actions.goHome(); }} data-core-ux-guide-secondary="">Back to Home</Button>
        <Button type="button" variant="primary" size="compact" onClick={finish} data-core-ux-guide-primary="">Continue chatting</Button>
      </div>,
      completionSlot,
    );
  }

  // Unrelated window open (confirmation, settings): the guide steps aside until it closes.
  if (otherDialog) return null;

  // Tutorial navigation. "Previous tip" only moves to guidance that belongs on this screen, so going
  // back never shows an instruction for somewhere else; the form's own "Previous step" moves the form.
  const substepsOf = (id: SetupStepId) => (id === shownPosition.step ? shownSubsteps : substepsFor(id, ctx));
  const onScreen = (candidate: Substep) => candidate.here && (candidate.kind === "info" || !candidate.target || Boolean(candidate.target()));
  const routeIndex = route.findIndex((entry) => entry.id === shownPosition.step);
  const walk = (direction: -1 | 1): Position | null => {
    let stageAt = routeIndex;
    let index = shownPosition.index + direction;
    while (stageAt >= 0 && stageAt < route.length) {
      const list = substepsOf(route[stageAt].id);
      if (index === Infinity) index = list.length - 1;
      for (; index >= 0 && index < list.length; index += direction) {
        if (onScreen(list[index])) return { step: route[stageAt].id, index };
      }
      stageAt += direction;
      index = direction === 1 ? 0 : Infinity;
    }
    return null;
  };
  const previousPosition = walk(-1);
  const followingPosition = walk(1);
  const point = (position: Position | null) => {
    const back = !position || (livePosition && order(position) >= order(livePosition));
    updateSetupProgress({ viewing: back ? null : position });
  };
  const goBack = previousPosition && (!livePosition || order(previousPosition) < order(livePosition) || reading) ? () => point(previousPosition) : undefined;

  const stageState = stage.state;
  // The tour can have two or three tips (expert layout): Done on whichever comes last.
  const lastTourMark = stage.id === "orientation" && shownPosition.index === shownSubsteps.length - 1;
  const acknowledge = () => updateSetupProgress((current) => ({
    seen: current.seen.includes(substep.id) ? current.seen : [...current.seen, substep.id],
    ...(lastTourMark ? { orientationDone: true } : {}),
  }));
  const elsewhereGo = !substep.here ? substep.away?.go : substep.shortcut ?? substep.away?.go;
  const nextIsLive = !followingPosition || (livePosition !== null && order(followingPosition) >= order(livePosition));

  const primary = reading
    ? { label: nextIsLive ? "Back to current step" : "Next tip", run: () => point(followingPosition) }
    : elsewhere
      ? elsewhereGo
      : substep.kind === "info"
        ? { label: lastTourMark ? "Done" : "Next", run: acknowledge }
        : undefined;
  const hint = live && !elsewhere && substep.hint
    ? substep.hint.replace(" {where}", popoverTarget && side ? ` ${WHERE[side]}` : inline ? "" : anchor ? " (highlighted)" : "")
    : undefined;
  const title = elsewhere && !substep.here ? substep.away?.title ?? substep.title : substep.title;
  const body = elsewhere && !substep.here ? substep.away?.body ?? substep.body : substep.body;

  const card = (
    <GuideCardBody
      steps={active.steps}
      currentId={stage.id}
      setupPercent={active.score.percent}
      status={reading ? (stageState === "done" || substep.done ? "done" : stageState === "skipped" ? "skipped" : undefined) : undefined}
      title={title}
      body={body}
      hint={hint}
      note={reading ? "Earlier tip. Nothing on the page has changed." : undefined}
      primary={primary}
      onBack={elsewhere ? undefined : goBack}
      onClose={closeGuide}
      onSkip={reading ? undefined
        : stage.optional ? () => updateSetupProgress((current) => ({ skipped: [...current.skipped.filter((id) => id !== stage.id), stage.id] }))
        : stage.id === "knowledge" ? deferKnowledge
        : undefined}
      skipLabel={stage.id === "orientation" ? "Skip tour" : stage.id === "knowledge" ? "Add knowledge later" : "Skip for now"}
      kind={substep.kind}
      layout={inline && substep.strip ? "strip" : inline || homeSlot ? "inline" : "card"}
      tip={expert && stage.id === "orientation" && shownSubsteps.length > 1 ? { index: shownPosition.index + 1, count: shownSubsteps.length } : undefined}
      dots={!expert}
    />
  );
  const guideState = { "data-core-ux-guide-substep": substep.id, "data-core-ux-guide-kind": substep.kind, "data-core-ux-guide-review": reading ? "" : undefined };

  // A self-explanatory step (expert layout: the one-field New Project dialog) is framed, with no card.
  if (substep.quiet && anchor && live) return <Spotlight target={anchor} />;
  if (homeSlot && elsewhere) {
    return createPortal(
      <div className="min-w-0 overflow-hidden rounded-[12px] border" style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", borderLeft: "3px solid var(--luxia-purple-50, #8E63EB)" }} data-core-ux-guide-card="" data-placement="inline" {...guideState}>
        {card}
      </div>,
      homeSlot,
    );
  }
  if (inline && slot && anchor) {
    return (
      <>
        <Spotlight target={anchor} include={slot} />
        {createPortal(
          <div
            role="region"
            aria-label={`Setup guide: ${title}`}
            className="min-w-0 overflow-hidden rounded-[12px] border"
            // Compact, never the full width of a column or form: guidance, not another section.
            style={substep.strip
              ? { marginTop: 12, background: "var(--luxia-opacity-brand-secondary-04)", borderColor: "var(--luxia-opacity-brand-secondary-12)" }
              : { maxWidth: slot.matches("[data-core-ux-form-guide-slot]") ? 600 : 420, background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", borderLeft: "3px solid var(--luxia-purple-50, #8E63EB)" }}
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
  if (!popoverTarget) {
    // Phones (or no element to point at): the same card as a compact bottom sheet.
    return (
      <>
        {anchor ? <Spotlight target={anchor} /> : null}
        <GuideBar
          collapsed={active.progress.collapsed}
          onCollapsedChange={(collapsed) => updateSetupProgress({ collapsed })}
          state={guideState}
          summary={{ label: `Step ${route.findIndex((entry) => entry.id === stage.id) + 1} · ${stage.title}`, line: hint ?? title, primary }}
          onClose={closeGuide}
          avoid={anchor}
          reserveSpace={!expert}
          strict={expert}
        >
          {card}
        </GuideBar>
      </>
    );
  }
  return (
    <>
      {anchor && !elsewhere ? <Spotlight target={anchor} /> : null}
      <AnchoredCard
        target={virtualRef}
        keepOffSidebar={expert}
        anchorKey={`${anchorKey}:${elsewhere}`}
        side={popoverSide}
        // From the navigation: level with its lower end, clear of page titles and header actions.
        align={elsewhere ? (substep.away?.align ?? (substep.away?.anchor ? "start" : "end")) : "start"}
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

/**
 * Refined R (R-O): areas a guide must never cover: tabs, form fields, the form's own primary actions,
 * the phone navigation button, breadcrumbs and suggested questions. Elements inside the guide's own
 * target do not count (the card already avoids the target itself).
 */
/** Never covered: tabs, form fields and the form's own primary actions, the phone menu, breadcrumbs. */
export const GUIDE_NO_GO_HARD = [
  '[role="tablist"]', '[role="tab"]', "[data-chat-tab-bar]", 'input:not([type=hidden]):not([type=search]):not([aria-label^="Search"])', "select:not([data-core-ux-variant])",
  "[data-guide-create-step] textarea", "[data-guide-create-target]", 'button[aria-label="Open navigation"]',
  'nav[aria-label*="readcrumb"]',
].join(",");
/** Avoided when possible: suggested questions and starter prompts (another way to ask). */
export const GUIDE_NO_GO_SOFT = ["[data-chat-empty-prompt]", "[data-home-ai-starter]", 'input[aria-label^="Search"]'].join(",");
type Box = { left: number; top: number; right: number; bottom: number };
function coversNoGo(box: Box, target?: Element | null, hardOnly = false): boolean {
  const selector = hardOnly ? GUIDE_NO_GO_HARD : `${GUIDE_NO_GO_HARD},${GUIDE_NO_GO_SOFT}`;
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).some((element) => {
    if (target && (target.contains(element) || element.contains(target))) return false;
    if (element.closest("[data-core-ux-guide-card]")) return false;
    const r = element.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    return box.left < r.right && r.left < box.right && box.top < r.bottom && r.top < box.bottom;
  });
}

/** How far a target's right edge sits inside the sidebar (a card beside it must start past the sidebar). */
function sidebarOverlap(target: { getBoundingClientRect: () => DOMRect } | null): number {
  const sidebar = document.getElementById("luxia-main-sidebar")?.getBoundingClientRect();
  const rect = target?.getBoundingClientRect();
  if (!sidebar || !rect || rect.right > sidebar.right) return 0;
  return Math.max(0, Math.round(sidebar.right - rect.right));
}

/** The guide card beside its target (the app's Popover: it stays on screen and flips only when needed). */
function AnchoredCard({ target, anchorKey, side, align = "start", label, state, onEscape, children, keepOffSidebar = false }: {
  /** Refined R: the card stays inside the page area (never over the navigation). */
  keepOffSidebar?: boolean;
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
        sideOffset={14 + (keepOffSidebar && side === "right" ? sidebarOverlap(target.current) : 0)}
        collisionPadding={keepOffSidebar ? { top: 16, bottom: 16, right: 16, left: Math.max(0, document.getElementById("luxia-main-sidebar")?.getBoundingClientRect().right ?? 0) + 16 } : 16}
        className="w-[min(320px,calc(100vw-32px))] rounded-[12px] p-0"
        style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-24)", boxShadow: "var(--luxia-shadow-lg)", zIndex: 90, pointerEvents: "auto" }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => { event.preventDefault(); onEscape(); }}
        onKeyDownCapture={(event) => handOffTabToTarget(event, target.current?.contextElement)}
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
function GuideBar({ children, collapsed, onCollapsedChange, state, summary, onClose, avoid, reserveSpace = true, strict = false }: {
  children: ReactNode;
  /** Refined R (R-O): never over the target or a no-go area; folds to one line when nothing is free. */
  strict?: boolean;
  /** Adds room at the page end for the bar. Off in Refined R: the page layout never changes. */
  reserveSpace?: boolean;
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
      let next = { left: Math.round(left), width: Math.round(width), bottom: Math.round(hidden + 12), keyboard: hidden > 120, top, tight };
      if (strict) {
        // Try the bottom edge, then just above the target, then the top; expanded first, then folded.
        const clearOfTarget = (box: Box) => !(target && box.left < target.right && target.left < box.right && box.top < target.bottom && target.top < box.bottom);
        let hardOnly = false;
        const free = (box: Box) => clearOfTarget(box) && !coversNoGo(box, avoid, hardOnly);
        const at = (height: number) => {
          const options: { bottom?: number; top?: boolean; box: Box }[] = [
            { bottom: hidden + 12, box: { left, right: left + width, top: window.innerHeight - hidden - 12 - height, bottom: window.innerHeight - hidden - 12 } },
          ];
          if (target && target.top > height + 60) options.push({ bottom: window.innerHeight - target.top + 12, box: { left, right: left + width, top: target.top - 12 - height, bottom: target.top - 12 } });
          options.push({ top: true, box: { left, right: left + width, top: 44, bottom: 44 + height } });
          return options.find((option) => free(option.box));
        };
        let open = at(expandedHeight.current);
        let fold = open ? null : at(56);
        if (!open && !fold) { hardOnly = true; open = at(expandedHeight.current); fold = open ? null : at(56); }
        const pick: { bottom?: number; top?: boolean } = open ?? fold ?? { bottom: hidden + 12 };
        next = { ...next, top: Boolean(pick.top), bottom: Math.round(pick.bottom ?? hidden + 12), tight: !open };
      }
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
    if (!element || !reserveSpace) return;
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
      className="fixed z-[90] rounded-[12px] border"
      style={{
        left: frame.left,
        width: frame.width || "calc(100vw - 24px)",
        // Top: below the preview toolbar and the safe area; bottom: above the keyboard and the safe area.
        ...(frame.top
          ? { top: "calc(44px + env(safe-area-inset-top, 0px))" }
          : { bottom: `calc(${frame.bottom}px + env(safe-area-inset-bottom, 0px))` }),
        maxHeight: "min(55vh, 380px)",
        overflowY: "auto",
        background: "var(--luxia-surface)",
        borderColor: "var(--luxia-opacity-brand-secondary-24)",
        boxShadow: "var(--luxia-shadow-lg)",
        pointerEvents: "auto",
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDownCapture={(event) => handOffTabToTarget(event, document.querySelector("[data-core-ux-guide-target]"))}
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
            <button type="button" onClick={() => { onCollapsedChange(true); setOpened(false); }} aria-label="Collapse the setup guide" title="Collapse" className="flex h-4 w-full items-end justify-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" data-core-ux-guide-collapse="">
              <span aria-hidden className="block h-1 w-9 rounded-full" style={{ background: "var(--luxia-border-default)" }} />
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
        // Expert layout: a lighter dim, so the page stays readable around the highlighted target.
        boxShadow: `0 0 0 2px var(--luxia-purple-50, #8E63EB), 0 0 0 100vmax rgba(24, 14, 44, ${isExpertLayout() ? 0.16 : 0.3})`,
      }}
    />
  );
}

/** Discreet progress: one dot per stage that applies (done, current, to come). */
function StageDots({ steps, currentId }: { steps: SetupStep[]; currentId: SetupStepId | null }) {
  const shown = steps.filter((entry) => entry.state !== "not-applicable");
  return (
    <span className="flex shrink-0 items-center gap-1" aria-hidden data-core-ux-guide-position="">
      {shown.map((entry) => (
        <span
          key={entry.id}
          className="block size-1.5 rounded-full"
          style={{ background: entry.id === currentId ? "var(--luxia-purple-60)" : entry.state === "done" ? "var(--luxia-purple-30, #C9B6F7)" : "var(--luxia-border-default)" }}
        />
      ))}
    </span>
  );
}

/**
 * The one guide card: stage and progress (discreet), title, a short explanation, the next action
 * when it is a real control, and only the controls this moment needs. The same body is used
 * anchored, inline and in the phone sheet.
 */
function GuideCardBody({ steps, currentId, setupPercent, status, title, body, hint, note, kind, primary, secondary, onBack, onClose, onSkip, skipLabel = "Skip for now", layout = "card", tip, dots = true }: {
  steps: SetupStep[];
  currentId: SetupStepId | null;
  /** Completed setup (real work), kept for tests and screen readers; not drawn. */
  setupPercent: number;
  /** Reading an earlier tip again: what became of that step. */
  status?: "done" | "skipped";
  title: string;
  body?: string;
  /** The way forward when it is a real control or form, not a button in this card. */
  hint?: string;
  note?: string;
  kind?: string;
  primary?: { label: string; run: () => void };
  secondary?: { label: string; run: () => void };
  onBack?: () => void;
  /** Closes the whole guide, keeping its exact position (Resume setup brings it back). */
  onClose?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
  /** strip: one line (progress and controls) inside a target that already explains the step. */
  layout?: "card" | "inline" | "strip";
  /** Several tips in one stage (the tour): "Tip 2 of 3", so the step number does not look stuck. */
  tip?: { index: number; count: number };
  dots?: boolean;
}) {
  const shown = steps.filter((entry) => entry.state !== "not-applicable");
  const number = currentId ? shown.findIndex((entry) => entry.id === currentId) + 1 : shown.length;
  const current = currentId ? shown.find((entry) => entry.id === currentId) : undefined;
  const label = currentId
    ? `Step ${number} of ${shown.length} · ${current?.title ?? ""}${tip ? ` · Tip ${tip.index} of ${tip.count}` : ""}`
    : "Setup complete";
  if (layout === "strip") {
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2" data-core-ux-guide-body="" data-core-ux-setup-percent={setupPercent}>
        <p className="min-w-0 flex-1 truncate luxia-type-caption" style={{ color: "var(--luxia-purple-70)" }} data-core-ux-guide-step="">{`Guided setup · ${label}`}</p>
        {onSkip ? (
          <button type="button" onClick={onSkip} className="rounded-[6px] px-0.5 luxia-type-caption font-semibold underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-guide-skip="">{skipLabel}</button>
        ) : null}
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close the setup guide. You can resume it from Home or your account menu." title="Close guide" className="inline-flex size-6 shrink-0 items-center justify-center rounded-full outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-close="">
            <X size={14} strokeWidth={2} aria-hidden />
          </button>
        ) : null}
      </div>
    );
  }
  const controls = Boolean(onSkip || onBack || primary || secondary);
  return (
    <div className={layout === "inline" ? "px-4 py-3" : "px-4 pb-3 pt-3"} data-core-ux-guide-body="" data-core-ux-setup-percent={setupPercent}>
      <div className="flex min-w-0 items-center gap-2">
        <p className="min-w-0 flex-1 truncate luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-core-ux-guide-step="">{label}</p>
        {status ? (
          <span className="inline-flex shrink-0 items-center gap-1 luxia-type-caption font-semibold" style={{ color: status === "done" ? "var(--luxia-purple-60)" : "var(--luxia-text-secondary)" }} data-core-ux-guide-completed={status}>
            {status === "done" ? <Check size={12} strokeWidth={3} aria-hidden /> : null}
            {status === "done" ? "Done" : "Skipped"}
          </span>
        ) : (
          dots ? <StageDots steps={steps} currentId={currentId} /> : null
        )}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the setup guide. You can resume it from Home or your account menu."
            title="Close guide"
            className="-mr-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ color: "var(--luxia-text-muted)" }}
            data-core-ux-guide-close=""
          >
            <X size={14} strokeWidth={2} aria-hidden />
          </button>
        ) : null}
      </div>
      <h2 tabIndex={-1} className="mt-1 luxia-type-body-default-strong outline-none" style={{ color: "var(--luxia-text-primary)" }} aria-live="polite">{title}</h2>
      {body ? <p className="mt-0.5 max-w-[68ch] luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{body}</p> : null}
      {hint ? (
        <p className="mt-2 flex max-w-[68ch] items-start gap-1.5 luxia-type-body-dense-strong" style={{ color: INK }} data-core-ux-guide-hint={kind ?? ""} aria-live="polite">
          <MousePointerClick size={15} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
          <span className="min-w-0">{hint}</span>
        </p>
      ) : null}
      {note ? <p className="mt-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{note}</p> : null}
      {controls ? (
        <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-1.5">
          {onSkip ? (
            <button type="button" onClick={onSkip} className="-ml-0.5 rounded-[6px] px-0.5 luxia-type-caption font-semibold underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: "var(--luxia-text-secondary)" }} data-core-ux-guide-skip="">
              {skipLabel}
            </button>
          ) : null}
          <span className="flex-1" />
          {onBack ? <Button type="button" variant="tertiary" size="compact" onClick={onBack} data-core-ux-guide-back="">Previous tip</Button> : null}
          {secondary ? <Button type="button" variant="secondary" size="compact" onClick={secondary.run} data-core-ux-guide-secondary="">{secondary.label}</Button> : null}
          {primary ? <Button type="button" variant="primary" size="compact" onClick={primary.run} data-core-ux-guide-primary="">{primary.label}</Button> : null}
        </div>
      ) : null}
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
