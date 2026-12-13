/**
 * [chats bulk delete] The sidebar's selection pattern, shared by every Secondary Sidebar collection: a "Select"
 * button beside the search, a toolbar under it (Select all / count / hidden-by-search chip / actions / exit) that
 * stays outside the scrolling list, and rows that become checkbox labels. Markup, tokens and wording are the
 * established Project Chats design (first shipped there); only the noun and the automation prefix vary.
 *
 * Scope rules: "Select all" acts on the visible (search-matching) eligible rows; selections hidden by the search
 * stay counted and are shown as "N hidden" with a one-click clear, so nothing hidden is acted on silently.
 */
import { useCallback, useState, type ReactNode } from "react";
import { ListChecks, Trash2, X, type LucideIcon } from "lucide-react";
import { SelectionCheckbox } from "@/app/features/navigation/SelectionCheckbox";

export type BulkSelection = {
  selecting: boolean;
  selected: ReadonlySet<string>;
  start: () => void;
  exit: () => void;
  toggle: (id: string) => void;
  set: (ids: Iterable<string>) => void;
};

export function useBulkSelection(): BulkSelection {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
  const exit = useCallback(() => { setSelecting(false); setSelected(new Set()); }, []);
  const start = useCallback(() => setSelecting(true), []);
  const toggle = useCallback((id: string) => setSelected((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  }), []);
  const set = useCallback((ids: Iterable<string>) => setSelected(new Set(ids)), []);
  return { selecting, selected, start, exit, toggle, set };
}

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]";

/** The "Select" button beside a panel's search. */
export function BulkSelectButton({ onClick, title, prefix }: { onClick: () => void; title: string; prefix: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 luxia-type-caption font-semibold transition-colors hover:bg-[rgba(255,255,255,0.1)] ${FOCUS}`}
      style={{ borderColor: "rgba(255,255,255,0.14)", color: "rgba(255,255,255,0.85)" }}
      {...{ [`data-${prefix}-select-start`]: "" }}
    >
      <ListChecks size={14} aria-hidden />
      Select
    </button>
  );
}

export type BulkAction = { key: string; label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean; ariaLabel?: string };

/**
 * The selection toolbar. `eligibleIds` = every selectable row of the collection; `visibleIds` = the selectable
 * rows the search currently shows. `onDelete` receives only selected, eligible ids. Extra actions (Pin / Unpin)
 * sit before Delete in the same style.
 */
export function BulkSelectionToolbar({ selection, eligibleIds, visibleIds, searching, noun, prefix, onDelete, deleteDisabled, actions = [] }: {
  selection: BulkSelection;
  eligibleIds: readonly string[];
  visibleIds: readonly string[];
  searching: boolean;
  /** Singular and plural, capitalised as in the product ("Chat"/"Chats", "Project"/"Projects"). */
  noun: [string, string];
  prefix: string;
  onDelete?: (ids: string[]) => void;
  /** Delete stays visible but unavailable (e.g. none of the selected may be deleted by this user). */
  deleteDisabled?: boolean;
  actions?: BulkAction[];
}) {
  const eligible = new Set(eligibleIds);
  const selectedList = [...selection.selected].filter((id) => eligible.has(id));
  const visible = new Set(visibleIds);
  const hidden = selectedList.filter((id) => !visible.has(id)).length;
  const allVisible = visibleIds.length > 0 && visibleIds.every((id) => selection.selected.has(id));
  const someVisible = visibleIds.some((id) => selection.selected.has(id));
  const toggleAllVisible = () => {
    const next = new Set(selection.selected);
    if (allVisible) visibleIds.forEach((id) => next.delete(id));
    else visibleIds.forEach((id) => next.add(id));
    selection.set(next);
  };
  const [one, many] = noun;
  const data = (name: string) => ({ [`data-${prefix}-${name}`]: "" });
  return (
    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1 pl-1" {...data("selection")}>
      <label className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-2 luxia-type-caption font-semibold" style={{ color: "rgba(255,255,255,0.9)" }}>
        <SelectionCheckbox
          checked={allVisible}
          indeterminate={someVisible}
          onChange={toggleAllVisible}
          disabled={visibleIds.length === 0}
          label={searching ? `Select all matching ${many}` : `Select all ${many}`}
          dataAttr={`data-${prefix}-select-all`}
        />
        <span role="status" aria-live="polite" className="whitespace-nowrap" {...data("selected-count")}>
          {selectedList.length > 0 ? `${selectedList.length} selected` : searching ? "Select all matches" : "Select all"}
        </span>
      </label>
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => selection.set([])}
          aria-label={`${hidden} selected ${hidden === 1 ? `${one} is` : `${many} are`} hidden by the search. Clear all selections`}
          title="Hidden by the search · click to clear all selections"
          className={`inline-flex h-6 shrink-0 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold ${FOCUS}`}
          style={{ background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.85)" }}
          {...data("deselect-all")}
        >
          {hidden} hidden
          <X size={11} aria-hidden />
        </button>
      ) : null}
      <span className="ml-auto flex shrink-0 items-center gap-0.5">
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={action.onClick}
            disabled={action.disabled || selectedList.length === 0}
            aria-label={action.ariaLabel ?? action.label}
            title={action.ariaLabel ?? action.label}
            className={`flex size-8 items-center justify-center rounded-[8px] transition-colors enabled:hover:bg-[rgba(255,255,255,0.1)] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
            style={{ color: "rgba(255,255,255,0.85)" }}
            {...data(`bulk-${action.key}`)}
          >
            {/* Icon-only in the narrow panel (named by aria-label and tooltip), so the count stays readable. */}
            <action.icon size={15} aria-hidden />
          </button>
        ))}
        {onDelete ? (
          <button
            type="button"
            onClick={() => { if (selectedList.length) onDelete(selectedList); }}
            disabled={selectedList.length === 0 || deleteDisabled}
            aria-label={selectedList.length > 0 ? `Delete ${selectedList.length} selected ${selectedList.length === 1 ? one : many}` : `Delete selected ${many}`}
            className={`inline-flex h-8 items-center gap-1 rounded-[8px] px-1.5 luxia-type-caption font-semibold transition-colors enabled:hover:bg-[rgba(248,113,113,0.14)] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
            style={{ color: "#FCA5A5" }}
            {...data("delete-selected")}
          >
            <Trash2 size={14} aria-hidden />
            Delete
          </button>
        ) : null}
        <button
          type="button"
          onClick={selection.exit}
          aria-label="Exit selection mode"
          title="Exit selection mode"
          className={`flex size-8 items-center justify-center rounded-[8px] transition-colors hover:bg-[rgba(255,255,255,0.08)] ${FOCUS}`}
          style={{ color: "rgba(255,255,255,0.7)" }}
          {...data("select-cancel")}
        >
          <X size={15} aria-hidden />
        </button>
      </span>
    </div>
  );
}

/**
 * A row in selection mode: the whole row is the checkbox's label (a click toggles, it never opens the resource).
 * Rows that may not be selected are shown dimmed with the reason as a tooltip.
 */
export function SelectableRow({ id, label, icon, meta, checked, onToggle, eligible, ineligibleTitle, current, prefix, noun }: {
  id: string;
  label: string;
  icon: ReactNode;
  meta?: string;
  checked: boolean;
  onToggle: () => void;
  eligible: boolean;
  ineligibleTitle?: string;
  current?: boolean;
  prefix: string;
  noun: string;
}) {
  const height = meta ? "min-h-[48px] py-1" : "h-[40px]";
  const text = (
    <span className="min-w-0 flex-1">
      <span className="block truncate luxia-type-nav-sidebar" style={{ color: checked || current ? "rgba(255,255,255,0.95)" : eligible ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.7)" }}>{label}</span>
      {meta ? <span className="block truncate luxia-type-caption" style={{ color: "rgba(255,255,255,0.5)" }}>{meta}</span> : null}
    </span>
  );
  if (!eligible) {
    return (
      <div key={id} aria-disabled="true" title={ineligibleTitle} className={`flex ${height} w-full items-center gap-3 rounded-[10px] px-3.5 opacity-45`} {...{ [`data-${prefix}-select-row`]: id }} data-ineligible="">
        <span className="flex size-5 shrink-0 items-center justify-center" aria-hidden>{icon}</span>
        {text}
      </div>
    );
  }
  return (
    <label
      key={id}
      className={`flex ${height} w-full cursor-pointer items-center gap-3 rounded-[10px] px-3.5 transition-colors hover:bg-[rgba(255,255,255,0.05)]`}
      style={checked ? { background: "rgba(142,99,235,0.24)" } : undefined}
      {...{ [`data-${prefix}-select-row`]: id }}
      data-selected={checked ? "" : undefined}
    >
      <SelectionCheckbox checked={checked} onChange={onToggle} label={`Select ${noun} ${label}`} dataAttr={`data-${prefix}-select`} />
      {text}
      {current ? <span className="shrink-0 luxia-type-caption" style={{ color: "rgba(150,219,251,0.85)" }} {...{ [`data-${prefix}-select-current`]: "" }}>Open</span> : null}
    </label>
  );
}
