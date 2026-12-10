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
  action?: { label: string; ariaLabel?: string; onClick: () => void; primary?: boolean };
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

function SetupProgress({ done, total, text }: { done: number; total: number; text?: string }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3" data-home-guide-progress={done}>
      <SetupProgressIcon complete={false} />
      <div className="min-w-0 w-full max-w-[320px]">
        <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{text ?? `${done} of ${total} completed`}</p>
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
  progressText,
  completeText,
  footer,
  progress,
}: {
  /**
   * Progress from the caller (done, total, and whether nothing is left to do), when steps that do not
   * apply are still listed or a skipped step should not block completion.
   */
  progress?: { done: number; total: number; complete: boolean };
  density: HomeTileDensity;
  steps: HomeGuideStep[];
  onHide: () => void;
  /** Optional progress wording (default "N of M completed"). */
  progressText?: string;
  completeText?: ReactNode;
  footer?: ReactNode;
}) {
  const done = progress?.done ?? steps.filter((step) => step.done).length;
  const total = progress?.total ?? steps.length;
  if (progress ? progress.complete : steps.length > 0 && done === steps.length) {
    return (
      <HomeTileSurface
        density={density}
        label="Get started with Luxia"
        corner={{ icon: (size) => <ListChecks size={size} strokeWidth={2} /> }}
      >
        <div className={`flex min-w-0 flex-wrap items-center gap-3 ${HOME_TILE_CORNER_CLEARANCE[density]}`} data-home-guide-complete="">
          <SetupProgressIcon complete />
          <p className="min-w-[12rem] flex-1 luxia-type-body-dense" style={{ color: HT.secondary }}>
            {completeText ?? (<><span className="font-semibold" style={{ color: "var(--luxia-purple-70)" }}>You've covered the basics.</span>{" "}
            Your data, a Project, a Constellation and a Chat are all set up.</>)}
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
        <SetupProgress done={done} total={total} text={progressText} />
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
                variant={step.action.primary ? "primary" : "secondary"}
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
      {footer}
    </HomeTileSurface>
  );
}

/** The card's name in reading order: the title shown, the outcome, then the action (or what it needs). */
function exampleLabel(example: HomeGuideExample, title: string) {
  const disabled = !example.onTry || Boolean(example.unavailable);
  return `${title}. ${example.outcome} ${disabled ? example.unavailable ?? "Not available yet" : example.actionLabel}`;
}

// The Discover card that last opened something, so a dialog it opened can return focus to it.
let discoverTriggerId: string | null = null;

/**
 * Return focus to the original (never the loop copy) Discover card that opened a dialog. The carousel's
 * focus handling brings it into view. False when that card is no longer on the page.
 */
export function focusDiscoverTrigger(): boolean {
  if (!discoverTriggerId || typeof document === "undefined") return false;
  const card = [...document.querySelectorAll<HTMLElement>(`[data-home-guide-example="${CSS.escape(discoverTriggerId)}"]`)]
    .find((element) => element.getClientRects().length > 0);
  if (!card) return false;
  card.focus();
  return true;
}

function ActionLabel({ example }: { example: HomeGuideExample }) {
  const disabled = !example.onTry || Boolean(example.unavailable);
  return (
    <span className="inline-flex items-center gap-1 luxia-type-label-form" style={{ color: disabled ? HT.secondary : HT.link }} data-home-guide-action="">
      {disabled ? <Lock size={13} strokeWidth={2.25} aria-hidden /> : null}
      {disabled ? example.unavailable ?? "Not available yet" : example.actionLabel}
      {disabled ? null : (
        <LuxiaArrowRightIcon size={13} color="currentColor" aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5" />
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
      onClick={disabled ? undefined : () => {
        discoverTriggerId = example.id;
        example.onTry?.();
      }}
      onMouseDown={clone ? (event) => event.preventDefault() : undefined}
      aria-disabled={disabled || undefined}
      aria-label={exampleLabel(example, title)}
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
            ? `gap-1 px-1.5 pb-1 ${shape.artFills ? "shrink-0" : "flex-1"} ${shape.narrowSide ? "py-1 pl-0 @lg:py-0 @lg:pl-1.5" : ""}`
            : `flex-1 justify-center gap-1.5 py-1 pr-1 ${shape.textClass ?? ""}`
        }`}
      >
        {/* Hierarchy: the title leads (14px bold, title ink), the outcome reads as body text (13px regular,
            secondary ink), and the action closes the card in the link colour with its arrow. */}
        <span className="line-clamp-2 luxia-type-body-small-strong" style={{ color: HT.title }} data-home-guide-title="">{title}</span>
        {/* Shown for unavailable capabilities too, so users learn what it does as well as what it needs. */}
        {shape.kind === "side" || shape.showOutcome ? (
          <span
            className={`luxia-type-body-dense ${shape.kind === "side" ? (shape.short ? "hidden @[210px]:block" : "hidden @[460px]:block") : ""}`}
            style={{ color: HT.secondary }}
            data-home-guide-description=""
          >
            {example.outcome}
          </span>
        ) : null}
        <span className={shape.kind === "stacked" ? "mt-auto pt-2" : ""}><ActionLabel example={example} /></span>
      </span>
    </button>
  );
}

const DISCOVER_MOTION_PAUSED_KEY = "luxia-home-discover-motion-paused";
const motionListeners = new Set<() => void>();
let motionPausedMemo: boolean | null = null;
/**
 * Touch devices start held for this page session (not stored); it reads as paused everywhere, so the
 * control offers Resume. Only the explicit Pause control is remembered on this device. Moving the
 * carousel by hand is a short local hold inside the carousel, never a paused state.
 */
let motionHeldMemo: boolean | null = null;

function readStoredMotionPaused(): boolean {
  if (motionPausedMemo === null) {
    try {
      motionPausedMemo = window.localStorage.getItem(DISCOVER_MOTION_PAUSED_KEY) === "1";
    } catch {
      motionPausedMemo = false;
    }
  }
  return motionPausedMemo;
}

function readMotionHeld(): boolean {
  if (motionHeldMemo === null) {
    motionHeldMemo = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
  }
  return motionHeldMemo;
}

function readMotionPaused(): boolean {
  return readStoredMotionPaused() || readMotionHeld();
}

/** Pause or resume all of Discover's motion: the carousel and the illustrations (remembered on this device). */
export function setDiscoverMotionPaused(paused: boolean) {
  motionPausedMemo = paused;
  motionHeldMemo = false;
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

/**
 * One Discover section control: the shared ghost Button at compact size (32px), a 16px icon and a short
 * visible label. Below 640px the label collapses and the button becomes a 32px icon button with a
 * tooltip; the accessible name (which starts with the visible label) is the same at every width.
 */
function DiscoverHeadingButton({
  label,
  name,
  icon,
  onClick,
  ...data
}: {
  /** Visible label ("Pause"). */
  label: string;
  /** Accessible name and tooltip ("Pause animations"). */
  name: string;
  icon: ReactNode;
  onClick: () => void;
} & Record<`data-${string}`, string>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="compact"
          onClick={onClick}
          aria-label={name}
          {...data}
          className="max-sm:w-8 max-sm:px-0!"
        >
          {icon}
          <span className="max-sm:hidden">{label}</span>
        </Button>
      </TooltipTrigger>
      {/* The tooltip names icon-only buttons; with the label visible it would only repeat it. */}
      <TooltipContent side="bottom" className="sm:hidden">{name}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Discover's section controls, one group at the far right of the section heading (outside the dark
 * container and before the cards in the Tab order): pause or resume all of Discover's motion (the
 * carousel drift and the looping illustrations), and hide Discover (Customize Home › Layout › Home
 * sections shows it again). Pause is not offered when the system asks for reduced motion (nothing
 * moves then); Hide keeps its place at the end of the group.
 */
export function DiscoverSectionControls({ onHide }: { onHide: () => void }) {
  const paused = useDiscoverMotionPaused();
  const reducedMotion = usePrefersReducedMotion();
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Discover controls" data-home-discover-controls="">
      {reducedMotion ? null : (
        <DiscoverHeadingButton
          label={paused ? "Resume" : "Pause"}
          name={paused ? "Resume animations" : "Pause animations"}
          icon={paused ? <Play size={16} strokeWidth={2} aria-hidden /> : <Pause size={16} strokeWidth={2} aria-hidden />}
          onClick={() => setDiscoverMotionPaused(!paused)}
          data-discover-motion-toggle=""
        />
      )}
      <DiscoverHeadingButton
        label="Hide"
        name="Hide Discover"
        icon={<EyeOff size={16} strokeWidth={2} aria-hidden />}
        onClick={onHide}
        data-home-guide-hide=""
      />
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
    // Several changes can arrive in one callback (fast scrolling, a layout change): the last one is current.
    const observer = new IntersectionObserver((entries) => setOnScreen(Boolean(entries[entries.length - 1]?.isIntersecting)));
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
/**
 * Seconds each card takes to pass by one position (continuous drift): 8 cards ≈ 60 s per full loop, about
 * 35 px/s at 1440. Every card is fully readable for most of its pass, and the motion stays calm.
 */
const MARQUEE_SECONDS_PER_CARD = 7.5;
/** How quickly the drift eases back to full speed after a hold (per second; full speed in about 1 s). */
const MARQUEE_EASE_IN = 2.5;
/**
 * A short first reading pause, so the first cards are seen at rest, in their intended order, before the
 * drift starts. It starts when the cards are actually in view (not on mount: for returning users Discover
 * sits below their tiles), and it starts over if they leave the view before it has run out.
 */
const MARQUEE_FIRST_PAUSE_MS = 2500;
/** Share of the card row that must be in view for the first reading pause to start. */
const MARQUEE_SEEN_RATIO = 0.6;
/** Reading time after keyboard focus leaves the cards, before the drift resumes. */
const MARQUEE_AFTER_FOCUS_MS = 3000;
/** Reading time after Previous / Next or a drag, before the drift resumes by itself. */
const MARQUEE_AFTER_NAV_MS = 3500;
const MARQUEE_NAV_MS = 450;
/** Time to ease onto the nearest card boundary when the drift holds. */
const MARQUEE_SETTLE_MS = 500;
/** Widest edge fade: only a card that is cut by the edge fades out, so nothing fades at rest. */
const MARQUEE_FADE = 40;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clampFade = (value: number) => Math.max(0, Math.min(MARQUEE_FADE, value));

/**
 * Discover as a slow, continuous horizontal carousel: about four cards at once on wide screens, fewer on
 * narrow ones, drifting at a constant speed in reading order (LTR: the track moves right to left, the
 * next card enters from the right; mirrored for RTL) in a seamless loop. A visual copy of the cards
 * follows the originals; copies are hidden from assistive technology and the Tab order but still
 * clickable.
 * - When every card fits, nothing moves: the cards rest at the start, with no copies or controls.
 * - The drift holds while the pointer is over the cards, while a card has keyboard focus, off screen,
 *   in a hidden tab and with the section's Pause control; holding, the track eases onto the nearest
 *   card boundary, so no card is cut at rest. Cards cut by the edges while moving fade out (40px).
 * - Previous / Next and dragging move by whole cards, then the drift resumes by itself after a short
 *   reading hold; only the explicit Pause stops it until Resume. Every resume eases the speed back in.
 *   Touch devices start paused. With reduced motion it never drifts and Previous / Next jump.
 * - Previous / Next sit in a row below the cards (off the artwork) but come before the cards in the
 *   Tab order. Only the transform of the track changes, and the frame loop stops when settled.
 */
function DiscoverMarquee({ examples, paused, reducedMotion }: { examples: HomeGuideExample[]; paused: boolean; reducedMotion: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  // The page's reading direction (dir="rtl" mirrors order, movement and Previous / Next).
  const [rtl, setRtl] = useState(false);
  const count = examples.length;
  const visible = Math.min(count, marqueeVisibleCount(width));
  const loops = count > visible && width > 0;
  const cardWidth = width > 0 ? (width - MARQUEE_GAP * (visible - 1)) / visible : 0;
  const step = cardWidth + MARQUEE_GAP;
  const setWidthPx = step * count;
  const drifting = loops && !paused && !reducedMotion;

  // Mutable motion state, read inside the frame loop without re-rendering.
  // resumeAt starts unbounded: nothing drifts until the first reading pause has run in view.
  const motion = useRef({ position: 0, velocity: 0, hover: false, focus: false, dragging: false, resumeAt: Number.POSITIVE_INFINITY, firstRead: "waiting" as "waiting" | "reading" | "done", tween: null as null | { from: number; to: number; start: number; duration: number } });
  // The latest geometry and settings, so a frame never works from an earlier layout.
  const geometry = useRef({ loops, count, cardWidth, step, setWidthPx, rtl, drifting, reducedMotion });
  const frame = useRef(0);
  const lastFrame = useRef(0);
  // Wakes the frame loop at the end of a timed hold, so no frames run while the cards rest.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lead = useRef(0);

  useLayoutEffect(() => {
    geometry.current = { loops, count, cardWidth, step, setWidthPx, rtl, drifting, reducedMotion };
  });

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    clearTimeout(holdTimer.current);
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
    const viewport = viewportRef.current;
    if (!track || !viewport) return;
    const g = geometry.current;
    const state = motion.current;
    if (!g.loops || g.step <= 0) state.position = 0;
    const shown = g.loops && g.step > 0 ? ((state.position % g.setWidthPx) + g.setWidthPx) % g.setWidthPx : 0;
    track.style.transform = `translate3d(${g.rtl ? shown : -shown}px, 0, 0)`;
    // Edge fades follow how far a card is cut: the leaving card at the start edge, the entering card at
    // the end edge. Each grows from 0 and returns to 0, so the fade never pops in or out.
    const offset = g.step > 0 ? shown % g.step : 0;
    const leaving = clampFade(Math.min(offset, g.cardWidth - offset));
    const entering = offset - MARQUEE_GAP;
    const arriving = entering > 0 ? clampFade(Math.min(entering, g.cardWidth - entering)) : 0;
    viewport.style.setProperty("--discover-fade-left", `${g.rtl ? arriving : leaving}px`);
    viewport.style.setProperty("--discover-fade-right", `${g.rtl ? leaving : arriving}px`);
    const next = g.step > 0 && g.count > 0 ? Math.round(shown / g.step) % g.count : 0;
    lead.current = next;
    setIndex((current) => (current === next ? current : next));
  }, []);

  const tick = useCallback(function frameStep(now: number) {
    frame.current = 0;
    const g = geometry.current;
    const state = motion.current;
    const dt = Math.min(0.05, Math.max(0, now - lastFrame.current) / 1000);
    lastFrame.current = now;
    if (!g.loops || g.step <= 0) {
      state.tween = null;
      state.velocity = 0;
      apply();
      return;
    }
    if (state.tween) {
      const t = state.tween.duration > 0 ? Math.min(1, (now - state.tween.start) / state.tween.duration) : 1;
      state.position = state.tween.from + (state.tween.to - state.tween.from) * easeInOut(t);
      if (t >= 1) state.tween = null;
    } else if (!state.dragging) {
      const holding = !g.drifting || state.hover || state.focus || now < state.resumeAt;
      const boundary = Math.round(state.position / g.step) * g.step;
      if (holding) {
        state.velocity = 0;
        if (Math.abs(boundary - state.position) > 0.5 && !g.reducedMotion) {
          state.tween = { from: state.position, to: boundary, start: now, duration: MARQUEE_SETTLE_MS };
        } else {
          state.position = boundary;
        }
      } else {
        // Forward in reading order at a constant speed (the position increases; apply mirrors it for
        // RTL). The speed eases in from rest, so resuming never jumps.
        const speed = g.step / MARQUEE_SECONDS_PER_CARD;
        state.velocity += (speed - state.velocity) * Math.min(1, dt * MARQUEE_EASE_IN);
        state.position += state.velocity * dt;
      }
    }
    apply();
    const aligned = Math.abs(state.position - Math.round(state.position / g.step) * g.step) < 0.5;
    const free = g.drifting && !state.hover && !state.focus && !state.dragging;
    if (state.tween || (!aligned && !state.dragging) || (free && now >= state.resumeAt)) {
      frame.current = requestAnimationFrame(frameStep);
    } else if (free && Number.isFinite(state.resumeAt)) {
      // At rest during a timed hold: sleep until it ends instead of running empty frames.
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        holdTimer.current = undefined;
        if (!frame.current) {
          lastFrame.current = performance.now();
          frame.current = requestAnimationFrame(frameStep);
        }
      }, Math.max(0, state.resumeAt - now));
    }
  }, [apply]);

  /** Run the frame loop (once) until the track settles. */
  const kick = useCallback(() => {
    clearTimeout(holdTimer.current);
    if (frame.current) return;
    lastFrame.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  }, [tick]);

  // Whenever the layout changes (width, cards per view, number of cards, looping or direction): drop
  // any frame from the earlier layout, keep the leading card, and apply at once. Without looping the
  // cards rest at the start.
  useLayoutEffect(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const state = motion.current;
    state.tween = null;
    state.velocity = 0;
    state.position = loops ? (lead.current < count ? lead.current : 0) * step : 0;
    apply();
    kick();
  }, [loops, count, visible, step, rtl, apply, kick]);

  // Start drifting (easing in), or settle onto a card boundary when the drift holds.
  useEffect(() => {
    kick();
  }, [drifting, reducedMotion, kick]);

  // The first reading pause runs only while the cards are in view (see MARQUEE_FIRST_PAUSE_MS).
  useEffect(() => {
    const element = viewportRef.current;
    const state = motion.current;
    const startReading = () => {
      state.firstRead = "reading";
      state.resumeAt = performance.now() + MARQUEE_FIRST_PAUSE_MS;
      kick();
    };
    if (!element || typeof IntersectionObserver === "undefined") {
      if (state.firstRead === "waiting") startReading();
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (state.firstRead === "reading" && performance.now() >= state.resumeAt) state.firstRead = "done";
      if (state.firstRead === "done") {
        observer.disconnect();
        return;
      }
      const seen = Boolean(entry?.isIntersecting) && entry.intersectionRatio >= MARQUEE_SEEN_RATIO;
      if (seen && state.firstRead === "waiting") startReading();
      else if (!seen && state.firstRead === "reading") {
        state.firstRead = "waiting";
        state.resumeAt = Number.POSITIVE_INFINITY;
      }
    }, { threshold: [0, MARQUEE_SEEN_RATIO] });
    observer.observe(element);
    return () => observer.disconnect();
  }, [kick]);

  const moveTo = (target: number) => {
    const state = motion.current;
    state.velocity = 0;
    // Moving by hand: a short reading hold on the chosen card, then the drift resumes by itself.
    state.resumeAt = Math.max(state.resumeAt, performance.now() + MARQUEE_NAV_MS + MARQUEE_AFTER_NAV_MS);
    if (reducedMotion) {
      state.tween = null;
      state.position = target;
      apply();
      return;
    }
    state.tween = { from: state.position, to: target, start: performance.now(), duration: MARQUEE_NAV_MS };
    kick();
  };
  const go = (direction: 1 | -1) => {
    if (step <= 0) return;
    const state = motion.current;
    const base = state.tween ? state.tween.to : state.position;
    moveTo((Math.round(base / step) + direction) * step);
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
    // Settle on the nearest card and stay there until Resume.
    moveTo(Math.round(motion.current.position / step) * step);
  };

  // Keyboard focus: hold the drift and make sure the focused card is fully in view.
  const onFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    const state = motion.current;
    state.focus = true;
    // The browser scrolls a clipped box to reveal a focused child; the carousel moves by transform only.
    event.currentTarget.scrollLeft = 0;
    const id = (event.target as HTMLElement).closest("[data-home-guide-example]")?.getAttribute("data-home-guide-example");
    const cardIndex = examples.findIndex((example) => example.id === id);
    if (loops && cardIndex >= 0 && step > 0) {
      const shown = ((state.position % setWidthPx) + setWidthPx) % setWidthPx;
      const left = cardIndex * step;
      if (left < shown - 1 || left + cardWidth > shown + width + 1) {
        state.position = left;
        state.tween = null;
        apply();
      }
    }
    kick();
  };
  const onBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    motion.current.focus = false;
    // Never shortens a first reading pause that is still waiting or running.
    motion.current.resumeAt = Math.max(motion.current.resumeAt, performance.now() + MARQUEE_AFTER_FOCUS_MS);
    kick();
  };

  const shape = { kind: "stacked" as const, art: "aspect-[3/1] w-full", showOutcome: true, short: true };
  const navButton = "inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)] transition-colors duration-150 hover:bg-[rgba(255,255,255,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-purple-20)]";
  return (
    <div className="flex min-w-0 flex-col" role="region" aria-roledescription="carousel" aria-label="Discover what Luxia can do" data-discover-marquee="" data-discover-drifting={drifting ? "true" : "false"}>
      {/* Controls come first in the Tab order (before the cards) and are shown below them, off the artwork. */}
      {loops ? (
        <div className="order-last mt-2 flex items-center justify-center gap-3" data-discover-nav-row="">
          <button type="button" onClick={() => go(-1)} aria-label="Previous capability" className={navButton} style={{ color: "var(--luxia-surface)" }} data-discover-nav="previous">
            <ChevronLeft size={18} strokeWidth={2.25} aria-hidden className="rtl:-scale-x-100" />
          </button>
          {/* Position: which card leads the view (decorative; the cards themselves are the content). */}
          <span className="flex items-center gap-1.5" aria-hidden data-discover-position={index}>
            {examples.map((example, position) => (
              <span
                key={example.id}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{ width: position === index ? 16 : 6, background: position === index ? "var(--luxia-surface)" : "rgba(255, 255, 255, 0.45)" }}
              />
            ))}
          </span>
          <button type="button" onClick={() => go(1)} aria-label="Next capability" className={navButton} style={{ color: "var(--luxia-surface)" }} data-discover-nav="next">
            <ChevronRight size={18} strokeWidth={2.25} aria-hidden className="rtl:-scale-x-100" />
          </button>
        </div>
      ) : null}
      <div
        ref={viewportRef}
        // 2px of room above and below so a focused card's ring is not clipped.
        className="-my-0.5 min-w-0 overflow-hidden py-0.5"
        style={{
          touchAction: "pan-y",
          maskImage: "linear-gradient(to right, transparent 0, #000 var(--discover-fade-left, 0px), #000 calc(100% - var(--discover-fade-right, 0px)), transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 var(--discover-fade-left, 0px), #000 calc(100% - var(--discover-fade-right, 0px)), transparent 100%)",
        }}
        data-discover-viewport=""
        onPointerEnter={(event) => { if (event.pointerType === "mouse") { motion.current.hover = true; kick(); } }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            motion.current.hover = false;
            kick();
          }
          endDrag();
        }}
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
    <HomeTileSurface density={density} label="Discover what Luxia can do" className="@container p-3!">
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
