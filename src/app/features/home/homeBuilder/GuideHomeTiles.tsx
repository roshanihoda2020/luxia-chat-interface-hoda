import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, EyeOff, ListChecks, Lock, Pause, Play, ShieldCheck } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { LuxiaArrowRightIcon } from "@/assets/icons";
import { DiscoverScene, type DiscoverSceneKind } from "../DiscoverScene";
import {
  HOME_TILE_CORNER_CLEARANCE,
  HT,
  HomeTileSurface,
  type HomeTileDensity,
} from "./HomeTileSurface";
import { HOME_TILE_FOCUS_RING } from "./homeTileVisuals";

export interface HomeGuideStep {
  id: string;
  title: string;
  detail: string;
  /** Reflects the user's real data (e.g. they already have a Project). */
  done: boolean;
  action?: { label: string; ariaLabel?: string; onClick: () => void };
  /** Not done yet and not fully in the user's hands: waiting for an earlier step, or for an admin. */
  note?: { kind: "waiting" | "admin"; text: string };
}

export interface HomeGuideExample {
  id: string;
  /** The outcome, in plain words ("Ask questions about a Project"). */
  title: string;
  /** A shorter title for the compact cards ("Ask a Project"). */
  chipLabel?: string;
  /** One short line on what you get ("Answers with their sources"). */
  outcome: string;
  /** The action's name ("Try it", "See Vidgets"). */
  actionLabel: string;
  /** Where the example leads, for the accessible name ("Opens New Chat"). */
  opens: string;
  art: DiscoverSceneKind;
  onTry?: () => void;
  /** Shown instead of the action when the user can't use this example. */
  unavailable?: string;
}

/**
 * How Discover presents itself. The illustration leads at every size:
 * - cards: Full width, first visit. Large illustrated cards, two per row on narrow screens, four on wide ones.
 * - compact: Full width once setup is done. Shorter cards, illustration still first.
 * - grid: Large. Two by two, the illustration filling half of each card.
 * - carousel: Medium. One capability at a time, with previous / next and dots.
 * - mini: Small. One capability at a time beside its illustration.
 * - marquee: the Home section. One compact row; a slow horizontal carousel when there are more cards than fit.
 */
export type HomeDiscoverLayout = "cards" | "compact" | "grid" | "carousel" | "mini" | "marquee";

function HideGuideButton({ label, onHide }: { label: string; onHide: () => void }) {
  return (
    <Button
      type="button"
      variant="tertiary"
      size="compact"
      onClick={onHide}
      aria-label={`Hide ${label}`}
      data-home-guide-hide=""
      className="luxia-home-touch-target shrink-0"
    >
      <EyeOff size={14} strokeWidth={2} aria-hidden />
      Hide
    </Button>
  );
}

function SetupProgressIcon({ complete }: { complete: boolean }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-[10px]"
      style={{ background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}
    >
      {complete ? <CircleCheck size={18} strokeWidth={2} /> : <ListChecks size={18} strokeWidth={2} />}
    </span>
  );
}

function SetupProgress({ done, total }: { done: number; total: number }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3" data-home-guide-progress={done}>
      <SetupProgressIcon complete={false} />
      <div className="min-w-0 w-full max-w-[320px]">
        <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{done} of {total} completed</p>
        <div
          role="progressbar"
          aria-label="Get started progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={`${done} of ${total} steps completed`}
          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
          style={{ background: "var(--luxia-opacity-brand-secondary-16)" }}
        >
          <div
            className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${percent}%`, background: "var(--luxia-purple-60)" }}
          />
        </div>
      </div>
    </div>
  );
}

export function GetStartedHomeTile({
  density,
  steps,
  onHide,
}: {
  density: HomeTileDensity;
  steps: HomeGuideStep[];
  onHide: () => void;
}) {
  const done = steps.filter((step) => step.done).length;
  if (steps.length > 0 && done === steps.length) {
    return (
      <HomeTileSurface
        density={density}
        label="Get started with Luxia"
        corner={{ icon: (size) => <ListChecks size={size} strokeWidth={2} /> }}
      >
        <div className={`flex min-w-0 flex-wrap items-center gap-3 ${HOME_TILE_CORNER_CLEARANCE[density]}`} data-home-guide-complete="">
          <SetupProgressIcon complete />
          <p className="min-w-[12rem] flex-1 luxia-type-body-dense" style={{ color: HT.secondary }}>
            <span className="font-semibold" style={{ color: "var(--luxia-purple-70)" }}>You've covered the basics.</span>{" "}
            Your data, a Project, a Constellation and a Chat are all set up.
          </p>
          <HideGuideButton label="Get started" onHide={onHide} />
        </div>
      </HomeTileSurface>
    );
  }
  return (
    <HomeTileSurface
      density={density}
      label="Get started with Luxia"
      corner={{ icon: (size) => <ListChecks size={size} strokeWidth={2} /> }}
    >
      <div className={`flex min-w-0 items-center justify-between gap-3 ${HOME_TILE_CORNER_CLEARANCE[density]}`}>
        <SetupProgress done={done} total={steps.length} />
        <HideGuideButton label="Get started" onHide={onHide} />
      </div>
      <ol className="mt-3 grid min-w-0 gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        {steps.map((step, index) => (
          <li
            key={step.id}
            data-home-guide-step={step.id}
            className="flex min-w-0 flex-col gap-1.5 rounded-[var(--luxia-radius-12)] border px-3.5 py-3"
            style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)" }}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full luxia-type-caption font-bold"
                style={step.done
                  ? { background: "var(--luxia-success)", color: "var(--luxia-text-inverse)" }
                  : { border: "2px solid var(--luxia-purple-20)", color: "var(--luxia-purple-60)" }}
              >
                {step.done ? <Check size={14} strokeWidth={3} /> : index + 1}
              </span>
              <span className="sr-only">{step.done ? "Done:" : `Step ${index + 1}:`}</span>
              <span className="min-w-0 luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>
                {step.title}
              </span>
            </span>
            <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{step.detail}</span>
            {!step.done && step.note ? (
              <span
                className="inline-flex items-start gap-1.5 luxia-type-caption"
                style={{ color: step.note.kind === "admin" ? "var(--luxia-purple-60)" : "var(--luxia-text-muted)" }}
                data-home-guide-note={step.note.kind}
              >
                {step.note.kind === "admin"
                  ? <ShieldCheck size={13} strokeWidth={2.25} aria-hidden className="mt-0.5 shrink-0" />
                  : <Clock3 size={13} strokeWidth={2.25} aria-hidden className="mt-0.5 shrink-0" />}
                <span><span className="font-semibold">{step.note.kind === "admin" ? "Needs an admin: " : "Waiting: "}</span>{step.note.text}</span>
              </span>
            ) : null}
            {step.action ? (
              <Button
                type="button"
                variant="secondary"
                size="compact"
                onClick={step.action.onClick}
                aria-label={step.action.ariaLabel ?? step.action.label}
                className="mt-auto self-start"
              >
                {step.action.label}
              </Button>
            ) : null}
          </li>
        ))}
      </ol>
    </HomeTileSurface>
  );
}

function exampleLabel(example: HomeGuideExample) {
  return example.unavailable
    ? `${example.title}. ${example.outcome} ${example.unavailable}`
    : `${example.actionLabel}: ${example.title}. ${example.outcome} ${example.opens}`;
}

function ActionLabel({ example }: { example: HomeGuideExample }) {
  const disabled = !example.onTry || Boolean(example.unavailable);
  return (
    <span className="inline-flex items-center gap-1 luxia-type-label-small" style={{ color: disabled ? HT.secondary : HT.link }}>
      {disabled ? <Lock size={12} strokeWidth={2.25} aria-hidden /> : null}
      {disabled ? example.unavailable ?? "Not available yet" : example.actionLabel}
      {disabled ? null : (
        <LuxiaArrowRightIcon size={12} color="currentColor" aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5" />
      )}
    </span>
  );
}

/** One capability as an illustrated preview: the picture first, one title, one action. The whole card is the action. */
function DiscoverCard({
  example,
  shape,
  clone = false,
}: {
  example: HomeGuideExample;
  /** stacked: picture above the words. side: picture beside them. */
  shape:
    | { kind: "stacked"; art: string; showOutcome: boolean; short?: boolean; artFills?: boolean; narrowSide?: boolean }
    | { kind: "side"; art: string; textClass?: string; short?: boolean };
  /**
   * A visual copy for the carousel's seamless loop: hidden from assistive technology and the Tab order
   * (the original card is the accessible one) but it still opens the feature when clicked or tapped.
   */
  clone?: boolean;
}) {
  const disabled = !example.onTry || Boolean(example.unavailable);
  const title = shape.short ? example.chipLabel ?? example.title : example.title;
  return (
    <button
      type="button"
      onClick={disabled ? undefined : example.onTry}
      onMouseDown={clone ? (event) => event.preventDefault() : undefined}
      aria-disabled={disabled || undefined}
      aria-label={exampleLabel(example)}
      title={clone ? undefined : example.unavailable ?? example.opens}
      tabIndex={clone ? -1 : undefined}
      {...(clone ? { "data-home-guide-clone": example.id } : { "data-home-guide-example": example.id })}
      className={`group flex h-full w-full min-w-0 rounded-[14px] p-1.5 text-left transition-colors ${HOME_TILE_FOCUS_RING} ${
        shape.kind === "stacked"
          ? shape.narrowSide ? "flex-row items-stretch gap-3 @lg:flex-col @lg:gap-2" : "flex-col gap-2"
          : "items-stretch gap-3"
      } ${disabled ? "cursor-default" : "hover:bg-[var(--home-tile-panel-hover)]"}`}
      style={{ background: HT.panel, border: `1px solid ${HT.chipBorder}` }}
    >
      <DiscoverScene kind={example.art} className={shape.art} />
      <span
        className={`flex min-w-0 flex-col ${
          shape.kind === "stacked"
            ? `gap-0.5 px-1.5 pb-1 ${shape.artFills ? "shrink-0" : "flex-1"} ${shape.narrowSide ? "py-1 pl-0 @lg:py-0 @lg:pl-1.5" : ""}`
            : `flex-1 justify-center gap-1.5 py-1 pr-1 ${shape.textClass ?? ""}`
        }`}
      >
        <span className="line-clamp-2 luxia-type-body-dense-strong" style={{ color: HT.title }}>{title}</span>
        {/* Shown for unavailable capabilities too, so users learn what it does as well as what it needs. */}
        {shape.kind === "side" || shape.showOutcome ? (
          <span
            className={`luxia-type-caption ${shape.kind === "side" ? (shape.short ? "hidden @[210px]:block" : "hidden @[460px]:block") : ""}`}
            style={{ color: HT.muted }}
            data-home-guide-description=""
          >
            {example.outcome}
          </span>
        ) : null}
        <span className={shape.kind === "stacked" ? "mt-auto pt-1" : ""}><ActionLabel example={example} /></span>
      </span>
    </button>
  );
}

const DISCOVER_MOTION_PAUSED_KEY = "luxia-home-discover-motion-paused";
const motionListeners = new Set<() => void>();
let motionPausedMemo: boolean | null = null;

function readMotionPaused(): boolean {
  if (motionPausedMemo === null) {
    try {
      motionPausedMemo = window.localStorage.getItem(DISCOVER_MOTION_PAUSED_KEY) === "1";
    } catch {
      motionPausedMemo = false;
    }
  }
  return motionPausedMemo;
}

/** Pause or resume Discover's looping illustrations (remembered on this device). */
export function setDiscoverMotionPaused(paused: boolean) {
  motionPausedMemo = paused;
  try {
    window.localStorage.setItem(DISCOVER_MOTION_PAUSED_KEY, paused ? "1" : "0");
  } catch {
    // Storage unavailable: the choice lasts for this page only.
  }
  motionListeners.forEach((listener) => listener());
}

function subscribeMotionPaused(listener: () => void) {
  motionListeners.add(listener);
  return () => motionListeners.delete(listener);
}

/** The user's Pause choice, shared by the section menu and the illustrations. */
export function useDiscoverMotionPaused(): boolean {
  return useSyncExternalStore(subscribeMotionPaused, readMotionPaused, () => false);
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(listener: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** True when the system asks for reduced motion (then there is nothing to pause). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(REDUCED_MOTION_QUERY).matches : false),
    () => false,
  );
}

/** A compact icon-only ghost button for the Discover heading: no border or fill until hover/focus. */
function DiscoverHeadingButton({
  label,
  onClick,
  children,
  ...data
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
} & Record<`data-${string}`, string>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          {...data}
          className="inline-flex size-8 items-center justify-center rounded-[var(--luxia-radius-8,8px)] transition-colors duration-150 hover:bg-[var(--luxia-opacity-brand-secondary-12)] hover:text-[var(--luxia-purple-70)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-purple-50)] focus-visible:ring-offset-2"
          style={{ color: "var(--luxia-text-secondary)" }}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Discover's controls, at the far right of the section heading (outside the dark container): pause or
 * resume the illustrations' motion, and hide Discover (Customize Home › Layout › Home sections shows it
 * again). Pause is not offered when the system asks for reduced motion (nothing moves then).
 */
export function DiscoverSectionControls({ onHide }: { onHide: () => void }) {
  const paused = useDiscoverMotionPaused();
  const reducedMotion = usePrefersReducedMotion();
  return (
    <div className="flex items-center gap-0.5" data-home-discover-controls="">
      {reducedMotion ? null : (
        <DiscoverHeadingButton
          label={paused ? "Resume animations" : "Pause animations"}
          onClick={() => setDiscoverMotionPaused(!paused)}
          data-discover-motion-toggle=""
        >
          {paused ? <Play size={16} strokeWidth={2} aria-hidden /> : <Pause size={16} strokeWidth={2} aria-hidden />}
        </DiscoverHeadingButton>
      )}
      <DiscoverHeadingButton label="Hide Discover" onClick={onHide} data-home-guide-hide="">
        <EyeOff size={16} strokeWidth={2} aria-hidden />
      </DiscoverHeadingButton>
    </div>
  );
}

/**
 * Discover's looping illustrations run only while they can be seen: paused when the section is off
 * screen, when the browser tab is hidden, or when the user pauses them (section menu).
 * With prefers-reduced-motion nothing animates (discoverScene.css).
 */
function useDiscoverMotion() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const userPaused = useDiscoverMotionPaused();
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => typeof document === "undefined" || document.visibilityState !== "hidden");

  useEffect(() => {
    if (!element || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const toggle = () => setDiscoverMotionPaused(!userPaused);

  return {
    setElement,
    userPaused,
    toggle,
    state: !userPaused && onScreen && tabVisible ? ("running" as const) : ("paused" as const),
  };
}

/**
 * Pause or resume control for the Small (mini) Discover tile, which has no section heading: an icon
 * button beside its Hide button. Not shown with reduced motion.
 */
function MotionToggle({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  const Icon = paused ? Play : Pause;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? "Resume illustration animations" : "Pause illustration animations"}
      title={paused ? "Resume animations" : "Pause animations"}
      data-discover-motion-toggle=""
      className={`inline-flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`}
      style={{ color: HT.muted }}
    >
      <Icon size={14} strokeWidth={2.25} aria-hidden />
    </button>
  );
}

/** Medium and Small: one capability at a time, with previous / next and a dot for each. */
function DiscoverCarousel({ examples, size, onHide, extraControl }: { examples: HomeGuideExample[]; size: "medium" | "small"; onHide?: () => void; extraControl?: ReactNode }) {
  const [index, setIndex] = useState(0);
  const count = examples.length;
  const current = examples[Math.min(index, count - 1)];
  if (!current) return null;
  const go = (step: number) => setIndex((value) => (value + step + count) % count);
  const navButton = `inline-flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2" data-home-discover-carousel="">
      <div className="min-h-0 flex-1" aria-live="polite">
        <DiscoverCard
          key={current.id}
          example={current}
          shape={size === "medium"
            ? { kind: "stacked", art: "min-h-0 w-full flex-1", showOutcome: true, artFills: true }
            : { kind: "side", art: "h-full w-[48%] shrink-0", textClass: HOME_TILE_CORNER_CLEARANCE.small, short: true }}
        />
      </div>
      {count > 1 ? (
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span className="flex items-center gap-1.5" role="group" aria-label="Choose a capability">
            {examples.map((example, position) => (
              <button
                key={example.id}
                type="button"
                onClick={() => setIndex(position)}
                aria-label={`Show ${example.title}`}
                aria-current={position === index ? "true" : undefined}
                className={`h-2 rounded-full transition-all ${HOME_TILE_FOCUS_RING} ${position === index ? "w-5" : "w-2"}`}
                style={{ background: position === index ? HT.link : HT.chipBorder }}
              />
            ))}
          </span>
          <span className="flex items-center gap-0.5">
            <button type="button" onClick={() => go(-1)} aria-label="Previous capability" className={navButton} style={{ color: HT.link }}>
              <ChevronLeft size={16} strokeWidth={2.25} aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next capability" className={navButton} style={{ color: HT.link }}>
              <ChevronRight size={16} strokeWidth={2.25} aria-hidden />
            </button>
            {extraControl}
            {onHide ? (
              <button
                type="button"
                onClick={onHide}
                aria-label="Hide Discover"
                title="Hide"
                data-home-guide-hide=""
                className={navButton}
                style={{ color: HT.muted }}
              >
                <EyeOff size={15} strokeWidth={2} aria-hidden />
              </button>
            ) : null}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/** Cards visible at once in the Discover carousel, by the carousel's own width. */
function marqueeVisibleCount(width: number): number {
  if (width >= 1000) return 4;
  if (width >= 740) return 3;
  if (width >= 470) return 2;
  return 1;
}

const MARQUEE_GAP = 10;
/** Seconds each card takes to pass by one position: 8 cards ≈ 60 s per full loop. */
const MARQUEE_SECONDS_PER_CARD = 7.5;
/** Reading time after the user navigates, drags or leaves focus, before the slow drift resumes. */
const MARQUEE_RESUME_AFTER_MS = 8000;
const MARQUEE_NAV_MS = 450;

/**
 * Discover as a slow, continuous horizontal carousel: about four cards at once on wide screens, fewer
 * on narrow ones, moving forward in reading order (LTR: the track moves right to left, the next card
 * enters from the right; mirrored for RTL) in a seamless loop. A visual copy of the cards follows the
 * originals; copies are hidden from assistive technology and the Tab order but still clickable.
 * When every card fits, nothing moves and there are no copies or controls. The drift pauses while the
 * pointer is over the cards, while a card has keyboard focus, while dragging or swiping, for a reading
 * pause after Previous / Next, off screen, in a hidden tab and with the section's Pause control; with
 * reduced motion it never drifts and Previous / Next jump without animation. Only the transform of the
 * track changes (no layout work), and the animation frame loop stops whenever the drift is paused.
 */
function DiscoverMarquee({ examples, paused, reducedMotion }: { examples: HomeGuideExample[]; paused: boolean; reducedMotion: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const count = examples.length;
  const visible = Math.min(count, marqueeVisibleCount(width));
  const loops = count > visible && width > 0;
  const cardWidth = width > 0 ? (width - MARQUEE_GAP * (visible - 1)) / visible : 0;
  const step = cardWidth + MARQUEE_GAP;
  const setWidthPx = step * count;

  // Mutable motion state, read inside the frame loop without re-rendering.
  const motion = useRef({ position: 0, velocity: 0, hover: false, focus: false, dragging: false, resumeAt: 0, tween: null as null | { from: number; to: number; start: number; duration: number } });

  // The page's reading direction (dir="rtl" mirrors order, movement and Previous / Next).
  const [rtl, setRtl] = useState(false);
  // A first reading pause, so the first cards are seen in their intended order before the drift starts.
  useEffect(() => {
    motion.current.resumeAt = performance.now() + 3500;
  }, []);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    setRtl(getComputedStyle(element).direction === "rtl");
    const measure = () => setWidth(element.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const apply = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const state = motion.current;
    const shown = loops ? ((state.position % setWidthPx) + setWidthPx) % setWidthPx : Math.max(0, Math.min(state.position, step * (count - visible)));
    track.style.transform = `translate3d(${rtl ? shown : -shown}px, 0, 0)`;
    const next = step > 0 ? Math.round(shown / step) % count : 0;
    setIndex((current) => (current === next ? current : next));
  }, [loops, setWidthPx, step, count, visible, rtl]);

  // Keep the current card in place when the width changes.
  useLayoutEffect(() => {
    motion.current.position = index * step;
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const drifting = loops && !paused && !reducedMotion;
  useEffect(() => {
    if (!loops) return undefined;
    let frame = 0;
    let last = performance.now();
    const speed = step / MARQUEE_SECONDS_PER_CARD; // px per second
    const tick = (now: number) => {
      const state = motion.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (state.tween) {
        const t = Math.min(1, (now - state.tween.start) / state.tween.duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        state.position = state.tween.from + (state.tween.to - state.tween.from) * eased;
        if (t >= 1) state.tween = null;
      } else if (!state.dragging) {
        const holding = !drifting || state.hover || state.focus || now < state.resumeAt;
        // Forward in reading order: in LTR the track moves right to left (the next card enters from
        // the right), so the position increases; RTL mirrors it (see apply). Speed eases in and out.
        const target = holding ? 0 : speed;
        state.velocity += (target - state.velocity) * Math.min(1, dt * 2.5);
        state.position += state.velocity * dt;
      }
      apply();
      const settled = !drifting && !state.tween && !state.dragging && Math.abs(state.velocity) < 0.5;
      if (settled) {
        state.velocity = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loops, drifting, step, apply]);

  // Wake the frame loop for a manual move even while the drift is paused.
  const [wake, setWake] = useState(0);
  useEffect(() => {
    if (!wake || drifting) return undefined;
    let frame = 0;
    const tick = (now: number) => {
      const state = motion.current;
      if (state.tween) {
        const t = Math.min(1, (now - state.tween.start) / state.tween.duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        state.position = state.tween.from + (state.tween.to - state.tween.from) * eased;
        if (t >= 1) state.tween = null;
      }
      apply();
      if (state.tween) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [wake, drifting, apply]);

  const moveTo = (target: number) => {
    const state = motion.current;
    state.velocity = 0;
    state.resumeAt = performance.now() + MARQUEE_RESUME_AFTER_MS;
    if (reducedMotion) {
      state.tween = null;
      state.position = target;
      apply();
      return;
    }
    state.tween = { from: state.position, to: target, start: performance.now(), duration: MARQUEE_NAV_MS };
    setWake((value) => value + 1);
  };
  const go = (direction: 1 | -1) => {
    const state = motion.current;
    const current = Math.round(state.position / step);
    let target = (current + direction) * step;
    if (!loops) target = Math.max(0, Math.min(target, step * (count - visible)));
    moveTo(target);
  };

  // Drag / swipe (horizontal); vertical page scrolling stays with the browser (touch-action: pan-y).
  const drag = useRef<{ x: number; position: number; moved: boolean; id: number } | null>(null);
  const suppressClick = useRef(false);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !loops) return;
    drag.current = { x: event.clientX, position: motion.current.position, moved: false, id: event.pointerId };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    if (!current.moved && Math.abs(dx) < 6) return;
    if (!current.moved) {
      current.moved = true;
      motion.current.dragging = true;
      motion.current.tween = null;
      motion.current.velocity = 0;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    motion.current.position = current.position + (rtl ? dx : -dx);
    apply();
  };
  const endDrag = () => {
    const current = drag.current;
    drag.current = null;
    if (!current?.moved) return;
    suppressClick.current = true;
    motion.current.dragging = false;
    // Settle on the nearest card, then give time to read.
    moveTo(Math.round(motion.current.position / step) * step);
  };

  // Keyboard focus: hold the drift and make sure the focused card is fully in view.
  const onFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    motion.current.focus = true;
    // Stop at once (no ease-out) so the focused card stays exactly where it is brought into view.
    motion.current.velocity = 0;
    // The browser scrolls a clipped box to reveal a focused child; the carousel moves by transform only.
    event.currentTarget.scrollLeft = 0;
    const id = (event.target as HTMLElement).closest("[data-home-guide-example]")?.getAttribute("data-home-guide-example");
    const cardIndex = examples.findIndex((example) => example.id === id);
    if (cardIndex < 0 || step <= 0) return;
    const state = motion.current;
    const shown = loops ? ((state.position % setWidthPx) + setWidthPx) % setWidthPx : state.position;
    const left = cardIndex * step;
    if (left < shown - 1 || left + cardWidth > shown + width + 1) {
      const target = loops ? Math.min(left, setWidthPx) : Math.min(left, step * (count - visible));
      state.position = target;
      state.tween = null;
      apply();
    }
  };
  const onBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    motion.current.focus = false;
    motion.current.resumeAt = performance.now() + 3000;
  };

  const shape = { kind: "stacked" as const, art: "aspect-[3/1] w-full", showOutcome: true, short: true };
  const navButton = "absolute top-[18%] z-[2] inline-flex size-8 items-center justify-center rounded-full shadow-[0_2px_8px_rgba(20,10,40,0.35)] transition-[opacity,background-color] duration-150 hover:bg-[var(--luxia-purple-70)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-purple-20)] disabled:opacity-0";
  return (
    <div className="relative min-w-0" role="region" aria-roledescription="carousel" aria-label="Discover what Luxia can do" data-discover-marquee="" data-discover-drifting={drifting ? "true" : "false"}>
      <div
        ref={viewportRef}
        className="min-w-0 overflow-hidden"
        style={{ touchAction: "pan-y" }}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") motion.current.hover = true; }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") motion.current.hover = false; endDrag(); }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onFocus={onFocus}
        onBlur={onBlur}
        onScroll={(event) => { if (event.currentTarget.scrollLeft !== 0) event.currentTarget.scrollLeft = 0; }}
      >
        <div ref={trackRef} className="flex w-max items-stretch will-change-transform" style={{ gap: MARQUEE_GAP }}>
          <ul className="contents" aria-label="Discover what Luxia can do" data-home-discover-layout="marquee">
            {examples.map((example) => (
              <li key={example.id} className="flex shrink-0" style={{ width: cardWidth || undefined }}>
                <DiscoverCard example={example} shape={shape} />
              </li>
            ))}
          </ul>
          {loops
            ? examples.map((example) => (
              <div key={`clone-${example.id}`} className="flex shrink-0" style={{ width: cardWidth }} aria-hidden data-discover-clone="">
                <DiscoverCard example={example} shape={shape} clone />
              </div>
            ))
            : null}
        </div>
      </div>
      {loops ? (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Previous capability" className={`${navButton} left-1`} style={{ background: "rgba(36, 22, 62, 0.82)", color: "var(--luxia-surface)" }} data-discover-nav="previous">
            <ChevronLeft size={16} strokeWidth={2.25} aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next capability" className={`${navButton} right-1`} style={{ background: "rgba(36, 22, 62, 0.82)", color: "var(--luxia-surface)" }} data-discover-nav="next">
            <ChevronRight size={16} strokeWidth={2.25} aria-hidden />
          </button>
          {/* Position: which card leads the view (decorative; the cards themselves are the content). */}
          <span className="pointer-events-none absolute -bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1" aria-hidden data-discover-position={index}>
            {examples.map((example, position) => (
              <span key={example.id} className="h-1 rounded-full transition-all duration-300" style={{ width: position === index ? 12 : 4, background: position === index ? "var(--luxia-purple-20)" : "rgba(255, 255, 255, 0.22)" }} />
            ))}
          </span>
        </>
      ) : null}
    </div>
  );
}

/**
 * Discover what Luxia can do: the capabilities that work today as illustrated
 * previews, each opening the real feature. A Home Tile like any other: it can
 * be moved, resized, restyled, hidden and removed.
 */
export function TryExampleHomeTile({
  density,
  examples,
  onHide,
  layout = "grid",
}: {
  density: HomeTileDensity;
  examples: HomeGuideExample[];
  onHide: () => void;
  layout?: HomeDiscoverLayout;
}) {
  const carousel = layout === "carousel" || layout === "mini";
  const motion = useDiscoverMotion();
  const reducedMotion = usePrefersReducedMotion();
  // The section heading carries the title, the sparkle identity and the Pause / Hide controls, so the
  // dark container holds only the cards: no control row and no corner marker.
  return (
    <HomeTileSurface density={density} label="Discover what Luxia can do" className={`@container p-3! ${layout === "marquee" ? "pb-4!" : ""}`}>
      {layout === "marquee" ? (
        <div ref={motion.setElement} className="min-w-0" data-discover-motion={motion.state}>
          <DiscoverMarquee examples={examples} paused={motion.state === "paused"} reducedMotion={reducedMotion} />
        </div>
      ) : carousel ? (
        <div
          ref={motion.setElement}
          className="flex min-h-0 min-w-0 flex-1 flex-col"
          data-home-discover-layout={layout}
          data-discover-motion={motion.state}
        >
          <DiscoverCarousel
            examples={examples}
            size={layout === "carousel" ? "medium" : "small"}
            onHide={layout === "mini" ? onHide : undefined}
            extraControl={layout === "mini" ? <MotionToggle paused={motion.userPaused} onToggle={motion.toggle} /> : undefined}
          />
        </div>
      ) : (
        <ul
          ref={motion.setElement}
          className={`grid min-w-0 gap-2.5 ${
            layout === "grid" ? "min-h-0 flex-1 grid-cols-2 grid-rows-2" : examples.length === 3 ? "grid-cols-1 @lg:grid-cols-3" : "grid-cols-2 @3xl:grid-cols-4"
          }`}
          aria-label="Discover what Luxia can do"
          data-home-discover-layout={layout}
          data-discover-motion={motion.state}
        >
          {examples.map((example) => (
            <li key={example.id} className="min-h-0 min-w-0">
              <DiscoverCard
                example={example}
                shape={layout === "grid"
                  ? { kind: "side", art: "h-full w-[56%] shrink-0" }
                  : layout === "compact"
                    // Compact stage: the artwork keeps its proportions (scaled, never cropped or stretched).
                    ? { kind: "stacked", art: "aspect-[3/1] w-full", showOutcome: true, short: true }
                    // Three cards stack in one column on narrow tiles: there the picture sits beside the words,
                    // which keeps the section compact on phones; from 32rem the cards stand side by side again.
                    : examples.length === 3
                      ? { kind: "stacked", art: "w-[40%] shrink-0 self-start aspect-[4/3] @lg:w-full @lg:aspect-[5/2]", showOutcome: true, narrowSide: true }
                      : { kind: "stacked", art: "aspect-[5/2] w-full", showOutcome: true }}
              />
            </li>
          ))}
        </ul>
      )}
    </HomeTileSurface>
  );
}

/** A hidden Guide tile, in its own place. Hiding is not removing: Show brings the tile back here. */
export function HiddenGuideBar({ label, showLabel, onShow }: { label: string; showLabel: string; onShow: () => void }) {
  return (
    <div
      data-home-guide-hidden=""
      className="flex min-w-0 flex-wrap items-center gap-3 rounded-[var(--luxia-radius-12)] border border-dashed px-4 py-2.5"
      style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-opacity-brand-secondary-32)" }}
    >
      <EyeOff size={16} strokeWidth={2} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
      <p className="min-w-0 flex-1 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
        <span className="font-semibold" style={{ color: "var(--luxia-purple-70)" }}>{label} is hidden.</span>{" "}
        Your other tiles stay where they are.
      </p>
      <Button type="button" variant="secondary" size="compact" onClick={onShow}>
        {showLabel}
      </Button>
    </div>
  );
}
