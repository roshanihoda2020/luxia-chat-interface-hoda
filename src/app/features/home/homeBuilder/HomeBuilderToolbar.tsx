import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  History,
  LayoutGrid,
  LayoutTemplate,
  ListChecks,
  Megaphone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from "lucide-react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent } from "@/app/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/app/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/app/components/ui/dropdown-menu";

interface HomeBuilderToolbarProps {
  editing: boolean;
  onAddTile: () => void;
  onDone: () => void;
  onResetToDefault: () => void;
  onSaveAsMyDefault: () => void;
  onRestoreMyDefault: () => void;
  /** When the saved layout was saved, or null when the user has none. */
  myDefaultSavedAt: number | null;
  /** The current Home already matches the Luxia Default. */
  isDefaultLayout: boolean;
  /** The current Home already matches the saved layout. */
  isMyDefaultLayout: boolean;
  /**
   * System sections (not tiles): each can be hidden and shown again here. Updates is the
   * What's New notice ("Show updates on Home"); Get started and Discover sit above the tiles.
   */
  sections?: Record<"updates" | "getStarted" | "discover", { shown: boolean; onChange: (shown: boolean) => void }>;
  /**
   * Recommended layouts (ENABLE_HOME_RECOMMENDED_LAYOUTS): opens the gallery; `current` names the
   * preset the Home matches (or was customized from); `onReturnToPrevious` is set while the layout
   * from before presets is kept.
   */
  recommendedLayouts?: { onOpen: () => void; current: string | null; onReturnToPrevious?: () => void };
  /**
   * Height (px) the normal Home header took, from its top to the next section. In Customize Home the
   * toolbar takes the header's place and keeps that footprint, so nothing below moves on entering,
   * leaving, or when the toolbar compacts while stuck.
   */
  footprint?: number | null;
  /** Space above the toolbar (the header's top padding), so it sits where the header's content was. */
  topGap?: number;
}

/**
 * Status messages for the toolbar's status line (detail: the text). The Home Tile Grid fires it with
 * each live-region announcement (e.g. "Tools cannot move right: already at the right edge.").
 */
export const HOME_BUILDER_STATUS_EVENT = "luxia:home-builder-status";
/** How long a status message stays in the status line. */
const STATUS_MS = 4000;

const SECTION_ROWS = [
  { key: "updates", label: "Updates", icon: Megaphone, detail: "Notices about new Luxia updates" },
  { key: "getStarted", label: "Get started", icon: ListChecks, detail: "Short steps to your first Chat" },
  { key: "discover", label: "Discover", icon: Sparkles, detail: "What Luxia can do, illustrated" },
] as const;

type LayoutConfirm = "restore" | "reset" | "replace" | "before-presets";

/** "Nov 4 at 4:59 PM"; "earlier" when the time is unknown. */
export function formatMyDefaultSavedAt(savedAt: number): string {
  if (!savedAt) return "earlier";
  const date = new Date(savedAt);
  const day = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  // Non-breaking, so a wrapped helper never leaves "PM" on its own line.
  return `${day} at\u00a0${time.replace(/\s/g, "\u00a0")}`;
}

/**
 * Customize Home toolbar. It takes the Home header's place while customizing (same spot as the
 * Customize Home action that opened it) and keeps the header's footprint, so nothing below moves.
 * Sticky within the Home scroll area, compacting to a slim bar once stuck. Add Tile is the primary
 * action, Done the exit, and the Layout menu holds Home sections (Updates, Get started, Discover),
 * Start from (Recommended layouts, Reset to Luxia default) and My layout (Save as my layout,
 * Restore my layout, Back to Home before recommended layouts). A status line under the title shows
 * the latest move / resize message for a few seconds. Renders nothing outside Customize mode.
 */
export function HomeBuilderToolbar({
  editing,
  onAddTile,
  onDone,
  onResetToDefault,
  onSaveAsMyDefault,
  onRestoreMyDefault,
  myDefaultSavedAt,
  isDefaultLayout,
  isMyDefaultLayout,
  sections,
  recommendedLayouts,
  footprint = null,
  topGap = 0,
}: HomeBuilderToolbarProps) {
  const addTileRef = useRef<HTMLButtonElement>(null);
  const layoutMenuRef = useRef<HTMLButtonElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [confirm, setConfirm] = useState<LayoutConfirm | null>(null);
  const [status, setStatus] = useState<{ text: string; key: number } | null>(null);

  // Entering Customize Home focuses Add Tile; leaving returns focus to the header's Customize Home
  // (it renders again in this spot). Never scrolls.
  useEffect(() => {
    if (!editing) return;
    addTileRef.current?.focus({ preventScroll: true });
    return () => {
      requestAnimationFrame(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>("[data-home-customize-entry]")?.focus({ preventScroll: true });
      });
    };
  }, [editing]);

  // "Stuck" once the spot the toolbar started at has scrolled out of the Home scroll area.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!editing || !sentinel || typeof IntersectionObserver === "undefined") {
      setStuck(false);
      return;
    }
    const root = sentinel.closest<HTMLElement>(".luxia-home-shell");
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      { root, threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [editing]);

  // Keep the header's footprint: the margin below the toolbar makes up the difference, also while
  // the stuck toolbar is slimmer, so content never shifts. A taller toolbar (narrow screens) grows.
  const restingRef = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = toolbarRef.current;
    if (!editing || !el) {
      restingRef.current = null;
      return;
    }
    const fit = () => {
      const own = el.offsetHeight + topGap + (sentinelRef.current?.offsetHeight ?? 0);
      const minGap = 12;
      if (!stuck || restingRef.current === null) restingRef.current = Math.max(footprint ?? 0, own + minGap);
      el.style.marginBottom = `${Math.max(restingRef.current - own, stuck ? -1000 : minGap)}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [editing, stuck, footprint, topGap]);

  // Status line: the latest move / resize message, for a few seconds.
  useEffect(() => {
    if (!editing) return;
    let sequence = 0;
    const onStatus = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (typeof text === "string" && text) setStatus({ text, key: (sequence += 1) });
    };
    window.addEventListener(HOME_BUILDER_STATUS_EVENT, onStatus);
    return () => window.removeEventListener(HOME_BUILDER_STATUS_EVENT, onStatus);
  }, [editing]);
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(null), STATUS_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (!editing) return null;

  const hasMyDefault = myDefaultSavedAt !== null;
  const savedLabel = hasMyDefault ? formatMyDefaultSavedAt(myDefaultSavedAt) : "";

  function saveAsMyDefault() {
    if (hasMyDefault) setConfirm("replace");
    else onSaveAsMyDefault();
  }

  return (
    <>
      <div ref={sentinelRef} aria-hidden className="h-px" style={{ marginTop: topGap }} />
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label="Customize Home"
        data-home-builder-toolbar=""
        data-stuck={stuck ? "" : undefined}
        className="luxia-home-builder-toolbar sticky top-0 z-[35] flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[var(--luxia-radius-12)] border px-3 py-2 sm:px-4"
      >
        {/* Title, autosave note and status line; the wording shortens with the toolbar's own width. */}
        <div className="luxia-home-builder-toolbar-title flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="luxia-home-builder-toolbar-chip size-9 shrink-0 items-center justify-center rounded-[10px]"
            style={{ background: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }}
          >
            <LayoutGrid size={18} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="flex min-w-0 items-baseline gap-2">
              <span className="truncate luxia-type-title-component" style={{ color: "var(--luxia-purple-70)" }}>
                <span className="luxia-home-tb-short">Customizing</span>
                <span className="luxia-home-tb-long">Customizing Home</span>
              </span>
              {!status ? (
                <span className="luxia-home-tb-wide truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                  Changes save automatically. Only your Home changes.
                </span>
              ) : null}
            </p>
            {status ? (
              // Mirrors the grid's live region (spoken there), so it isn't announced twice.
              <p
                key={status.key}
                aria-hidden
                data-home-builder-status=""
                className="luxia-home-builder-status truncate luxia-type-caption"
              >
                {status.text}
              </p>
            ) : !stuck ? (
              <p className="truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }} data-home-builder-caption="">
                <span className="luxia-home-tb-wide">Drag tiles, use the arrow keys or More › Move. Drag an edge to resize.</span>
                <span className="luxia-home-tb-mid">Changes save automatically. Only your Home changes.</span>
                <span className="luxia-home-tb-cap-short">Changes save automatically</span>
              </p>
            ) : null}
          </div>
        </div>
        <div className="luxia-home-builder-toolbar-actions flex shrink-0 items-center gap-1.5 sm:gap-2">
          <DropdownMenu modal={false}>
            <Tooltip>
              <TooltipPrimitive.Trigger asChild>
                <DropdownMenuPrimitive.Trigger asChild>
                  <Button
                    ref={layoutMenuRef}
                    type="button"
                    variant="tertiary"
                    aria-label="Layout"
                    data-home-layout-menu=""
                    className="luxia-home-touch-target luxia-home-toolbar-reset"
                  >
                    <LayoutTemplate size={15} strokeWidth={2} aria-hidden />
                    <span className="luxia-home-toolbar-layout-label">Layout</span>
                    <ChevronDown size={14} strokeWidth={2} aria-hidden className="luxia-home-toolbar-layout-label" />
                  </Button>
                </DropdownMenuPrimitive.Trigger>
              </TooltipPrimitive.Trigger>
              {/* Only where the label is hidden (narrow phones). */}
              <TooltipContent side="bottom" className="luxia-home-toolbar-layout-tip">Layout</TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="end"
              side="bottom"
              sideOffset={6}
              collisionPadding={16}
              className="luxia-home-layout-menu w-[19rem] max-w-[calc(100vw-32px)] overflow-y-auto"
            >
              {sections ? (
                <>
                  {/* Home sections first: the switches people look for most, all visible at once. */}
                  <DropdownMenuLabel className="px-2 pt-1.5 pb-1 luxia-type-caption uppercase tracking-wide" style={{ color: "var(--luxia-text-secondary)" }}>
                    Home sections
                  </DropdownMenuLabel>
                  {SECTION_ROWS.map((row) => {
                    const state = sections[row.key];
                    const Icon = row.icon;
                    return (
                      <DropdownMenuCheckboxItem
                        key={row.key}
                        checked={state.shown}
                        // Keep the menu open so several sections can be switched in one go.
                        onSelect={(event) => event.preventDefault()}
                        onCheckedChange={(checked) => state.onChange(checked === true)}
                        // The row says Shown / Hidden; the menu's own check mark is not needed here.
                        className="luxia-home-layout-menu-item pl-2 [&>span:first-child]:hidden"
                        data-home-section-toggle={row.key}
                      >
                        <span aria-hidden className="luxia-home-layout-menu-chip">
                          <Icon size={16} strokeWidth={2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="luxia-home-layout-menu-label block luxia-type-body-dense-strong">{row.label}</span>
                          <span className="luxia-home-layout-menu-detail block luxia-type-caption">{row.detail}</span>
                        </span>
                        {/* On / off switch (visual; the menu item itself is the checkbox and announces its state). */}
                        <span
                          aria-hidden
                          className="relative ml-3 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150"
                          style={{ background: state.shown ? "var(--luxia-purple-60)" : "var(--luxia-border-default)" }}
                          data-home-section-switch={state.shown ? "on" : "off"}
                        >
                          <span
                            className={`absolute left-0.5 size-5 rounded-full bg-white shadow-[0_1px_2px_rgba(16,5,32,0.24)] transition-transform duration-150 motion-reduce:transition-none ${state.shown ? "translate-x-5" : "translate-x-0"}`}
                          />
                        </span>
                      </DropdownMenuCheckboxItem>
                    );
                  })}
                  <DropdownMenuSeparator />
                </>
              ) : null}
              {/* Start from: the curated layouts and the official Luxia Default. */}
              <DropdownMenuLabel className="px-2 pt-1.5 pb-1 luxia-type-caption uppercase tracking-wide" style={{ color: "var(--luxia-text-secondary)" }}>
                Start from
              </DropdownMenuLabel>
              {recommendedLayouts ? (
                <LayoutMenuItem
                  icon={LayoutGrid}
                  label="Recommended layouts…"
                  detail={recommendedLayouts.current ?? "Starting layouts for different ways of working"}
                  onSelect={recommendedLayouts.onOpen}
                />
              ) : null}
              <LayoutMenuItem
                icon={RotateCcw}
                label="Reset to Luxia default"
                detail={
                  isDefaultLayout
                    ? "Already the Luxia default"
                    : hasMyDefault
                      ? "The official Home · your saved layout stays"
                      : "The official Home"
                }
                disabled={isDefaultLayout}
                onSelect={() => setConfirm("reset")}
              />
              <DropdownMenuSeparator />
              {/* My layout: the user's own saved layout and the Home from before recommended layouts. */}
              <DropdownMenuLabel className="px-2 pt-1.5 pb-1 luxia-type-caption uppercase tracking-wide" style={{ color: "var(--luxia-text-secondary)" }}>
                My layout
              </DropdownMenuLabel>
              <LayoutMenuItem
                icon={isMyDefaultLayout ? BookmarkCheck : BookmarkPlus}
                label="Save as my layout"
                detail={
                  isMyDefaultLayout
                    ? "Already saved"
                    : hasMyDefault
                      ? `Replaces your layout from ${savedLabel}`
                      : "Keep this arrangement to come back to"
                }
                disabled={isMyDefaultLayout}
                onSelect={saveAsMyDefault}
              />
              <LayoutMenuItem
                icon={History}
                label="Restore my layout"
                detail={
                  !hasMyDefault
                    ? "No saved layout yet"
                    : isMyDefaultLayout
                      ? "Your Home already matches it"
                      : `Saved ${savedLabel}`
                }
                disabled={!hasMyDefault || isMyDefaultLayout}
                onSelect={() => setConfirm("restore")}
              />
              {recommendedLayouts?.onReturnToPrevious ? (
                <LayoutMenuItem
                  icon={Undo2}
                  label="Back to Home before recommended layouts"
                  detail="Your Home from before you applied recommended layouts"
                  onSelect={() => setConfirm("before-presets")}
                />
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
          <span aria-hidden className="mx-0.5 hidden h-6 w-px sm:block" style={{ background: "var(--luxia-border-default)" }} />
          <Button
            ref={addTileRef}
            type="button"
            variant="primary"
            onClick={onAddTile}
            className="luxia-home-touch-target"
            data-home-toolbar-action="add"
          >
            <Plus size={16} strokeWidth={2.25} aria-hidden />
            Add Tile
          </Button>
          <Button type="button" variant="secondary" onClick={onDone} className="luxia-home-touch-target" data-home-customize-done="" data-home-toolbar-action="done">
            <Check size={16} strokeWidth={2.25} aria-hidden />
            Done
          </Button>
        </div>
      </div>

      <HomeLayoutConfirmDialog
        kind={confirm}
        savedLabel={savedLabel}
        hasMyDefault={hasMyDefault}
        returnFocusTo={layoutMenuRef}
        onCancel={() => setConfirm(null)}
        onConfirm={(kind) => {
          setConfirm(null);
          if (kind === "restore") onRestoreMyDefault();
          else if (kind === "reset") onResetToDefault();
          else if (kind === "before-presets") recommendedLayouts?.onReturnToPrevious?.();
          else onSaveAsMyDefault();
        }}
      />
    </>
  );
}

function LayoutMenuItem({
  icon: Icon,
  label,
  detail,
  disabled,
  onSelect,
}: {
  icon: typeof History;
  label: string;
  detail: string;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <DropdownMenuItem disabled={disabled} onSelect={onSelect} className="luxia-home-layout-menu-item">
      <span aria-hidden className="luxia-home-layout-menu-chip">
        <Icon size={16} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span className="luxia-home-layout-menu-label block luxia-type-body-dense-strong">{label}</span>
        <span className="luxia-home-layout-menu-detail block luxia-type-caption">{detail}</span>
      </span>
    </DropdownMenuItem>
  );
}

function HomeLayoutConfirmDialog({
  kind,
  savedLabel,
  hasMyDefault,
  returnFocusTo,
  onCancel,
  onConfirm,
}: {
  kind: LayoutConfirm | null;
  savedLabel: string;
  hasMyDefault: boolean;
  returnFocusTo: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onConfirm: (kind: LayoutConfirm) => void;
}) {
  // Keeps the last dialog's copy while it animates closed.
  const [shown, setShown] = useState<LayoutConfirm>("reset");
  if (kind && kind !== shown) setShown(kind);
  const current = kind ?? shown;

  const copy = {
    reset: {
      title: "Reset Home layout?",
      body: "Your current layout will be replaced with the original Luxia layout.",
      reassurance: hasMyDefault ? "Your saved layout will remain available." : null,
      action: "Reset Home",
    },
    restore: {
      title: "Restore my layout?",
      body: `Your current layout will be replaced with the layout you saved ${savedLabel}.`,
      reassurance: "Your saved layout stays available.",
      action: "Restore layout",
    },
    "before-presets": {
      title: "Go back to your earlier Home?",
      body: "Your current layout will be replaced with your Home from before you applied recommended layouts.",
      reassurance: "Recommended layouts stay available in Layout.",
      action: "Go back",
    },
    replace: {
      title: "Replace saved layout?",
      body: `The layout you saved ${savedLabel} will be replaced with your current one.`,
      reassurance: "Your current Home won't change.",
      action: "Replace layout",
    },
  }[current];

  return (
    <AlertDialog open={kind !== null} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <AlertDialogContent
        data-home-layout-confirm={current}
        className="luxia-home-layout-confirm sm:max-w-[420px]"
        aria-describedby={copy.reassurance ? "home-layout-confirm-body home-layout-confirm-note" : "home-layout-confirm-body"}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusTo.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription id="home-layout-confirm-body">{copy.body}</AlertDialogDescription>
        </AlertDialogHeader>
        {copy.reassurance ? (
          <p id="home-layout-confirm-note" className="luxia-home-layout-confirm-note luxia-type-body-dense">
            <ShieldCheck size={16} strokeWidth={2} aria-hidden />
            {copy.reassurance}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button type="button" variant="primary" onClick={() => onConfirm(current)}>
            {copy.action}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
