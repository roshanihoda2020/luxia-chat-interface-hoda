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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { HOME_BUILDER_UNDO_EVENT, readHomeBuilderUndo, type HomeBuilderUndoDetail } from "./useHomeLayout";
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
   * Recommended layouts (ENABLE_HOME_RECOMMENDED_LAYOUTS): `onOpen` opens the chooser; `current` names
   * the Home's layout and its status ("Applied", "Customized"); `onReturnToPrevious` is set while the
   * layout from before recommended layouts is kept.
   */
  recommendedLayouts?: {
    onOpen: () => void;
    /** Applies the Luxia Default directly (the same apply, Undo and earlier-Home recovery as the chooser). */
    onApplyDefault?: () => void;
    /** The Home already is the Luxia Default. */
    defaultActive?: boolean;
    current: { name: string; status: string | null } | null;
    onReturnToPrevious?: () => void;
  };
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
 * Status messages for the toolbar's status line (detail: the text), for feedback that has no toast
 * of its own, such as the confirmation after an Undo ("Undone: Dashboards is back where it was.").
 * The line is also a polite live region, so each message is announced once.
 */
export const HOME_BUILDER_STATUS_EVENT = "luxia:home-builder-status";
/** How long a status message stays in the status line. */
const STATUS_MS = 5000;

const SECTION_ROWS = [
  { key: "updates", label: "What's New", icon: Megaphone },
  { key: "getStarted", label: "Get started", icon: ListChecks },
  { key: "discover", label: "Discover", icon: Sparkles },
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
 * action, Done the exit. The Layout menu leads with Choose a layout (the recommended layouts, Luxia
 * Default included) and the Home's current layout, then Show on Home (Updates, Get started, Discover),
 * then Save and restore (Save current layout, Restore saved layout, and More recovery options: Reset
 * to Luxia default, Back to Home before recommended layouts). Undo stays here for the latest
 * change of this session, and a status line under the title confirms what an Undo restored.
 * Renders nothing outside Customize mode.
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
  /** More recovery options, revealed inside the Layout menu. */
  const [moreOpen, setMoreOpen] = useState(false);
  const [status, setStatus] = useState<{ text: string; key: number } | null>(null);
  /** The latest change that can still be undone in this edit session (outlives its 8s toast). */
  const [undo, setUndo] = useState<HomeBuilderUndoDetail>(() => (editing ? readHomeBuilderUndo() : null));

  /** Done was pressed from the keyboard (a click with no pointer). */
  const doneByKeyboardRef = useRef(false);

  // Entering Customize Home focuses Add Tile; leaving returns focus to the header's Customize Home
  // (it renders again in this spot) and keeps the scroll position. From the keyboard, when that
  // button is out of view, it is scrolled into view so the focus stays visible.
  useEffect(() => {
    if (!editing) return;
    addTileRef.current?.focus({ preventScroll: true });
    doneByKeyboardRef.current = false;
    return () => {
      const byKeyboard = doneByKeyboardRef.current;
      requestAnimationFrame(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        const entry = document.querySelector<HTMLElement>("[data-home-customize-entry]");
        if (!entry) return;
        entry.focus({ preventScroll: true });
        if (!byKeyboard) return;
        const rect = entry.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) entry.scrollIntoView({ block: "nearest" });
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

  useEffect(() => {
    if (!editing) {
      setUndo(null);
      return;
    }
    const onUndo = (event: Event) => {
      const detail = (event as CustomEvent<HomeBuilderUndoDetail>).detail ?? null;
      setUndo(detail);
      // A newer change makes an earlier "Undone: …" confirmation stale.
      if (detail) setStatus(null);
    };
    window.addEventListener(HOME_BUILDER_UNDO_EVENT, onUndo);
    setUndo(readHomeBuilderUndo());
    return () => window.removeEventListener(HOME_BUILDER_UNDO_EVENT, onUndo);
  }, [editing]);

  // Undoing from the toolbar moves focus nowhere else: keep it in the bar once the button goes away.
  const undoRef = useRef<HTMLButtonElement>(null);
  function runUndo() {
    if (!undo) return;
    const hadFocus = document.activeElement === undoRef.current;
    undo.run();
    if (hadFocus) requestAnimationFrame(() => layoutMenuRef.current?.focus({ preventScroll: true }));
  }

  // While customizing, focused content scrolls clear of the sticky toolbar (WCAG 2.4.11): the Home
  // scroll area's top scroll padding follows the toolbar's height plus a margin.
  useLayoutEffect(() => {
    const el = toolbarRef.current;
    const shell = el?.closest<HTMLElement>(".luxia-home-shell");
    if (!editing || !el || !shell) return;
    const previous = shell.style.scrollPaddingTop;
    const fit = () => {
      shell.style.scrollPaddingTop = `${Math.ceil(el.offsetHeight) + 16}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => {
      observer.disconnect();
      shell.style.scrollPaddingTop = previous;
    };
  }, [editing]);

  // Status line: the latest message without a toast of its own (e.g. after Undo), for a few seconds.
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
            {/* Always present, so each new message is announced (the visible line above is hidden from it). */}
            <p role="status" className="sr-only">{status?.text ?? ""}</p>
          </div>
        </div>
        <div className="luxia-home-builder-toolbar-actions flex shrink-0 items-center gap-1.5 sm:gap-2">
          {undo ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  ref={undoRef}
                  type="button"
                  variant="tertiary"
                  onClick={runUndo}
                  aria-label={`Undo: ${undo.title}`}
                  data-home-toolbar-action="undo"
                  className="luxia-home-touch-target luxia-home-toolbar-undo"
                >
                  <Undo2 size={15} strokeWidth={2} aria-hidden />
                  <span className="luxia-home-toolbar-undo-label">Undo</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{`Undo: ${undo.title}`}</TooltipContent>
            </Tooltip>
          ) : null}
          <DropdownMenu modal={false} onOpenChange={(open) => { if (!open) setMoreOpen(false); }}>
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
              className="luxia-home-layout-menu w-[18rem] max-w-[calc(100vw-32px)] overflow-y-auto"
            >
              {/* Luxia Default in one step, then the chooser with what the Home is now. */}
              {recommendedLayouts ? (
                <>
                  {recommendedLayouts.onApplyDefault ? (
                    <DropdownMenuItem
                      aria-current={recommendedLayouts.defaultActive ? "true" : undefined}
                      onSelect={() => { if (!recommendedLayouts.defaultActive) recommendedLayouts.onApplyDefault?.(); }}
                      className="luxia-home-layout-menu-item items-center! min-h-0! py-2!"
                      data-home-layout-default={recommendedLayouts.defaultActive ? "current" : ""}
                    >
                      <span aria-hidden className="luxia-home-layout-menu-chip">
                        <LayoutTemplate size={16} strokeWidth={2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="luxia-home-layout-menu-label block luxia-type-body-dense-strong">Luxia Default</span>
                        <span className="luxia-home-layout-menu-detail block truncate luxia-type-caption">
                          {recommendedLayouts.defaultActive ? "Current · " : ""}Recommended for everyday use.
                        </span>
                      </span>
                      {recommendedLayouts.defaultActive ? (
                        <Check size={16} strokeWidth={2.25} aria-hidden className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} />
                      ) : null}
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem onSelect={recommendedLayouts.onOpen} className="luxia-home-layout-menu-item items-center! min-h-0! py-2! bg-[var(--luxia-opacity-brand-secondary-08)]" data-home-layout-choose="">
                    <span aria-hidden className="luxia-home-layout-menu-chip" style={{ background: "var(--luxia-purple-60)" }}>
                      <LayoutTemplate size={16} strokeWidth={2} className="text-[var(--luxia-text-inverse)]!" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="luxia-home-layout-menu-label block luxia-type-body-dense-strong">{recommendedLayouts.onApplyDefault ? "Choose another layout…" : "Choose a layout…"}</span>
                      {recommendedLayouts.current ? (
                        <span className="luxia-home-layout-menu-detail block truncate luxia-type-caption" data-home-layout-current="">
                          {recommendedLayouts.current.name}
                          {recommendedLayouts.current.status ? ` · ${recommendedLayouts.current.status}` : ""}
                        </span>
                      ) : null}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              ) : null}
              {sections ? (
                <>
                  <MenuGroupLabel>Show on Home</MenuGroupLabel>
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
                        // The switch shows the state; the menu's own check mark is not needed here.
                        className="luxia-home-layout-menu-item items-center! min-h-0! py-1.5! pl-2 [&>span:first-child]:hidden"
                        data-home-section-toggle={row.key}
                      >
                        <span aria-hidden className="luxia-home-layout-menu-chip">
                          <Icon size={16} strokeWidth={2} />
                        </span>
                        <span className="luxia-home-layout-menu-label min-w-0 flex-1 luxia-type-body-dense-strong">{row.label}</span>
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
              {/* Save and restore: the one copy the user keeps on purpose, plus the other whole-Home recoveries. */}
              <MenuGroupLabel>Save and restore</MenuGroupLabel>
              <LayoutMenuItem
                icon={isMyDefaultLayout ? BookmarkCheck : BookmarkPlus}
                label="Save current layout"
                detail={isMyDefaultLayout ? "Already saved" : undefined}
                disabled={isMyDefaultLayout}
                onSelect={saveAsMyDefault}
                data="save"
              />
              <LayoutMenuItem
                icon={History}
                label="Restore saved layout"
                detail={!hasMyDefault ? "Nothing saved yet" : isMyDefaultLayout ? "Your Home already matches it" : `Saved ${savedLabel}`}
                disabled={!hasMyDefault || isMyDefaultLayout}
                onSelect={() => setConfirm("restore")}
                data="restore"
              />
              {/* Less common whole-Home recoveries, revealed in place (works at every width, no flyout). */}
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  setMoreOpen((open) => !open);
                }}
                aria-expanded={moreOpen}
                className="luxia-home-layout-menu-item min-h-0! items-center! py-2!"
                data-home-layout-more=""
              >
                <span aria-hidden className="luxia-home-layout-menu-chip">
                  <RotateCcw size={16} strokeWidth={2} />
                </span>
                <span className="luxia-home-layout-menu-label min-w-0 flex-1 luxia-type-body-dense-strong">More recovery options</span>
                <ChevronDown
                  size={16}
                  strokeWidth={2}
                  aria-hidden
                  className={`shrink-0 transition-transform duration-150 motion-reduce:transition-none ${moreOpen ? "rotate-180" : ""}`}
                  style={{ color: "var(--luxia-text-secondary)" }}
                />
              </DropdownMenuItem>
              {moreOpen ? (
                <div className="ml-[23px] border-l pl-1.5" style={{ borderColor: "var(--luxia-border-default)" }} data-home-layout-more-menu="">
                  <LayoutMenuItem
                    icon={RotateCcw}
                    label="Reset to Luxia default"
                    detail={isDefaultLayout ? "Already the Luxia default" : undefined}
                    disabled={isDefaultLayout}
                    onSelect={() => setConfirm("reset")}
                    data="reset"
                  />
                  <LayoutMenuItem
                    icon={Undo2}
                    label="Back to Home before recommended layouts"
                    detail={recommendedLayouts?.onReturnToPrevious ? undefined : "No earlier Home kept"}
                    disabled={!recommendedLayouts?.onReturnToPrevious}
                    onSelect={() => setConfirm("before-presets")}
                    data="before-presets"
                  />
                </div>
              ) : null}
              <DropdownMenuSeparator />
              {/* Automatic saving vs the kept copy, said once. */}
              <p className="px-2 pt-1 pb-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }} data-home-layout-menu-note="">
                Changes save automatically. Save current layout keeps a copy you can restore.
              </p>
            </DropdownMenuContent>
          </DropdownMenu>
          <span aria-hidden className="mx-0.5 hidden h-6 w-px sm:block" style={{ background: "var(--luxia-border-default)" }} />
          <Button
            ref={addTileRef}
            type="button"
            variant="primary"
            onClick={onAddTile}
            aria-label="Add Tile"
            className="luxia-home-touch-target"
            data-home-toolbar-action="add"
          >
            <Plus size={16} strokeWidth={2.25} aria-hidden />
            <span className="luxia-home-tb-add-long">Add Tile</span>
            <span aria-hidden className="luxia-home-tb-add-short">Add</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={(event) => {
              doneByKeyboardRef.current = event.detail === 0;
              onDone();
            }}
            className="luxia-home-touch-target"
            data-home-customize-done=""
            data-home-toolbar-action="done"
          >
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

/** A small uppercase group heading inside the Layout menu. */
function MenuGroupLabel({ children }: { children: string }) {
  return (
    <DropdownMenuLabel className="px-2 pt-1.5 pb-1 luxia-type-caption uppercase tracking-wide" style={{ color: "var(--luxia-text-secondary)" }}>
      {children}
    </DropdownMenuLabel>
  );
}

/**
 * A Layout menu action; `detail` is a short reason or fact, only where it is needed. An unavailable
 * action stays focusable (aria-disabled) so keyboard and screen-reader users reach it and hear its
 * reason, which is part of its name; choosing it does nothing and keeps the menu open.
 */
function LayoutMenuItem({
  icon: Icon,
  label,
  detail,
  disabled,
  onSelect,
  data,
}: {
  icon: typeof History;
  label: string;
  detail?: string;
  disabled?: boolean;
  onSelect: () => void;
  data?: string;
}) {
  return (
    <DropdownMenuItem
      aria-disabled={disabled || undefined}
      onSelect={(event) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onSelect();
      }}
      className={`luxia-home-layout-menu-item min-h-0! py-2! ${detail ? "" : "items-center!"} ${disabled ? "cursor-default [&_.luxia-home-layout-menu-chip]:opacity-45 [&_.luxia-home-layout-menu-label]:opacity-45 [&_.luxia-home-layout-menu-detail]:opacity-80" : ""}`}
      data-home-layout-action={data}
      data-unavailable={disabled ? "" : undefined}
    >
      <span aria-hidden className="luxia-home-layout-menu-chip">
        <Icon size={16} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span className="luxia-home-layout-menu-label block luxia-type-body-dense-strong">{label}</span>
        {detail ? <span className="luxia-home-layout-menu-detail block luxia-type-caption">{detail}</span> : null}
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

  // One structure for every whole-Home change: what replaces what, then what is kept or reversible.
  const copy = {
    reset: {
      title: "Reset to the Luxia default?",
      body: "Your current Home will be replaced with the official Luxia layout.",
      reassurance: hasMyDefault ? "Your saved layout is kept. You can also undo this." : "You can undo this right after.",
      action: "Reset Home",
    },
    restore: {
      title: "Restore saved layout?",
      body: `Your current Home will be replaced with the layout you saved ${savedLabel}.`,
      reassurance: "Your saved layout is kept. You can also undo this.",
      action: "Restore layout",
    },
    "before-presets": {
      title: "Go back to your earlier Home?",
      body: "Your current Home will be replaced with your Home from before you applied recommended layouts.",
      reassurance: "Recommended layouts stay available in Layout. You can also undo this.",
      action: "Go back",
    },
    replace: {
      title: "Replace saved layout?",
      body: `The layout you saved ${savedLabel} will be replaced with your current Home.`,
      reassurance: "Your current Home won't change.",
      action: "Replace saved layout",
    },
  }[current];

  return (
    <AlertDialog open={kind !== null} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <AlertDialogContent
        data-home-layout-confirm={current}
        className="luxia-home-layout-confirm sm:max-w-[420px]"
        aria-describedby="home-layout-confirm-body home-layout-confirm-note"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusTo.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription id="home-layout-confirm-body">{copy.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <p id="home-layout-confirm-note" className="luxia-home-layout-confirm-note luxia-type-body-dense">
          <ShieldCheck size={16} strokeWidth={2} aria-hidden />
          {copy.reassurance}
        </p>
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
