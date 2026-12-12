import { useId, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { LX } from "@/app/features/active-data-tables/luxiaTokens";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";

/**
 * Simplified Core UX · one finder for searchable resource lists (Find a Project, Find a chat).
 * A light surface anchored to its trigger (a full-height sheet on phones). It is modal while open:
 * a press outside only closes it and never reaches the page underneath; focus stays inside and
 * returns to the trigger. Results are complete: every item the caller passes is searchable, with a
 * count line. No filtering of its own beyond the query.
 */

export interface FinderItem {
  id: string;
  label: string;
  /** Second line (e.g. "Project name 02 · Constellation name 06"). */
  detail?: string;
  /** Right-hand caption (e.g. the user's role). */
  trailing?: string;
  /** Marks the current item ("Current" + check). */
  current?: boolean;
  /** Word used for the current marker (default "Current"). */
  currentLabel?: string;
  icon?: ReactNode;
  /** Extra text the query matches (Project name, Constellation…). */
  keywords?: string[];
}

export interface FinderGroup {
  heading: string;
  items: FinderItem[];
}

export interface FinderScope {
  value: string;
  label: string;
}

export interface ResourceFinderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The element that opens the finder (the popover anchors to it and focus returns to it). */
  trigger: ReactElement;
  title: string;
  /** One line under the title saying what is searched. */
  scopeLine: string;
  /** Optional scope switch (e.g. All Projects · This Project). */
  scopes?: FinderScope[];
  scope?: string;
  onScopeChange?: (value: string) => void;
  placeholder: string;
  /** Shown while the query is empty. */
  groups: FinderGroup[];
  /** Every searchable item (complete list) for the current scope. */
  all: FinderItem[];
  noun: [singular: string, plural: string];
  emptyText: string;
  /** Shown when there is nothing at all to search (no query). */
  emptyAllText?: string;
  onSelect: (item: FinderItem) => void;
  footer?: { label: string; icon?: "plus" | "arrow"; onSelect: () => void };
  /** Several footer actions; computed from the current query and its match count. */
  footers?: (query: string, total: number) => FinderFooter[];
  /** Show at most this many matches; the rest is reached through a footer (e.g. "See all N matches"). */
  resultLimit?: number;
  /** Match the whole query as typed (the Projects panel's rule), so "See all N matches" agrees with the panel. */
  matchPhrase?: boolean;
  /** "dark": the original Secondary Sidebar's dark language (quick Project switch). Default light. */
  tone?: "light" | "dark";
  /** No visible title block (the search field leads); the title stays as the accessible name. */
  compactHeader?: boolean;
  /** Popover width in px (default 380). */
  width?: number;
  /** Phone: full-height sheet instead of an anchored popover. */
  sheet?: boolean;
  side?: "right" | "bottom";
  dataAttr: string;
}

export interface FinderFooter {
  key: string;
  label: string;
  meta?: string;
  icon?: "plus" | "arrow";
  onSelect: () => void;
}

const LIGHT = {
  ink: "var(--luxia-purple-70)",
  muted: "var(--luxia-text-muted)",
  item: "flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[10px] px-2 py-1.5 outline-none data-[selected=true]:bg-[var(--luxia-opacity-brand-secondary-08)]",
  accent: "var(--luxia-purple-60)",
  ring: "focus-visible:ring-[var(--luxia-purple-60)]",
};
// The original Secondary Sidebar's language: dark surface, white text, quiet highlight, cyan check.
const DARK = {
  ink: "rgba(255,255,255,0.92)",
  muted: "rgba(255,255,255,0.56)",
  item: "flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-1 outline-none data-[selected=true]:bg-[rgba(255,255,255,0.08)]",
  accent: "#96DBFB",
  ring: "focus-visible:ring-[#96dbfb]",
};

function matches(item: FinderItem, q: string, phrase?: boolean) {
  const text = [item.label, item.detail ?? "", ...(item.keywords ?? [])].join(" ").toLowerCase();
  if (phrase) return text.includes(q);
  return q.split(/\s+/).filter(Boolean).every((part) => text.includes(part));
}

function FinderBody({ props, titleId, onClose }: { props: ResourceFinderProps; titleId: string; onClose: () => void }) {
  const { title, scopeLine, scopes, scope, onScopeChange, placeholder, groups, all, noun, emptyText, emptyAllText, onSelect, footer, sheet, resultLimit, footers, compactHeader } = props;
  const dark = props.tone === "dark";
  const T = dark ? DARK : LIGHT;
  const INK = T.ink;
  const MUTED = T.muted;
  const ITEM = T.item;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  // Every match is listed; names that equal, start with or contain the whole query come first.
  const results = useMemo(() => {
    if (!q) return [];
    const rank = (item: FinderItem) => {
      const label = item.label.toLowerCase();
      if (label === q) return 0;
      if (label.startsWith(q)) return 1;
      if (label.includes(q)) return 2;
      return 3;
    };
    return all.filter((item) => matches(item, q, props.matchPhrase)).map((item, index) => ({ item, index, r: rank(item) }))
      .sort((a, b) => a.r - b.r || a.index - b.index).map(({ item }) => item);
  }, [all, q]);
  const shownResults = resultLimit ? results.slice(0, resultLimit) : results;
  const shownGroups = q ? [{ heading: resultLimit && results.length > resultLimit ? `Top matches · ${results.length}` : "", items: shownResults }] : groups;
  const footerItems: FinderFooter[] = footers ? footers(query.trim(), results.length) : footer ? [{ key: "__footer", ...footer }] : [];
  const row = (item: FinderItem) => (
    <CommandPrimitive.Item
      key={item.id}
      value={item.id}
      onSelect={() => onSelect(item)}
      className={ITEM}
      data-finder-item={item.id}
      aria-current={item.current ? "true" : undefined}
    >
      {item.icon ? (dark
        ? <span aria-hidden className="flex size-5 shrink-0 items-center justify-center" style={{ color: item.current ? "white" : "rgba(255,255,255,0.6)" }}>{item.icon}</span>
        : <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-[9px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}>{item.icon}</span>) : null}
      <span className="min-w-0 flex-1">
        <span className={`block ${dark ? "line-clamp-3 break-words luxia-type-nav-item" : "truncate luxia-type-body-dense-strong"} ${dark && item.current ? "font-semibold" : ""}`} style={{ color: dark && item.current ? "white" : INK }}>{item.label}</span>
        {item.detail ? <span className="block truncate luxia-type-caption" style={{ color: MUTED }}>{item.detail}</span> : null}
      </span>
      {item.current ? (
        <span className="flex shrink-0 items-center gap-1 luxia-type-caption" style={{ color: T.accent }}>
          {item.currentLabel === "" ? <span className="sr-only">Current</span> : item.currentLabel ?? "Current"}<Check size={16} aria-hidden />
        </span>
      ) : item.trailing ? <span className="shrink-0 luxia-type-caption" style={{ color: MUTED }}>{item.trailing}</span> : null}
    </CommandPrimitive.Item>
  );
  return (
    <CommandPrimitive shouldFilter={false} loop label={title} className="flex min-h-0 flex-1 flex-col">
      <div className={compactHeader && !sheet ? "sr-only" : "flex items-start gap-2 px-3 pb-1 pt-3"}>
        {sheet ? (
          <button type="button" onClick={onClose} aria-label="Back" className={`-ml-1 flex size-11 shrink-0 items-center justify-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 ${T.ring}`} style={{ color: INK }}>
            <ChevronLeft size={20} aria-hidden />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="luxia-type-title-panel" style={{ color: INK }}>{title}</h2>
          <p id={`${titleId}-scope`} className="luxia-type-caption" style={{ color: MUTED }} data-finder-scope-line="">{scopeLine}</p>
        </div>
        {!sheet ? (
          <button type="button" onClick={onClose} aria-label={`Close ${title}`} className={`flex size-8 shrink-0 items-center justify-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 ${T.ring}`} style={{ color: MUTED }}>
            <X size={18} aria-hidden />
          </button>
        ) : null}
      </div>
      {scopes && scopes.length > 1 ? (
        <div
          role="radiogroup"
          aria-label="Search in"
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const index = scopes.findIndex((option) => option.value === scope);
            const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
            const next = scopes[(index + step + scopes.length) % scopes.length];
            onScopeChange?.(next.value);
            const group = event.currentTarget as HTMLElement;
            window.requestAnimationFrame(() => group.querySelector<HTMLElement>(`[data-finder-scope="${CSS.escape(next.value)}"]`)?.focus());
          }}
          className="mx-3 mt-2 flex rounded-[10px] p-[3px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)" }} data-finder-scopes="">
          {scopes.map((option) => {
            const on = option.value === scope;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => onScopeChange?.(option.value)}
                className={`min-w-0 flex-1 truncate rounded-[8px] px-2 ${sheet ? "min-h-[44px]" : "py-1.5"} luxia-type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-purple-60)] ${on ? "font-bold" : ""}`}
                style={on ? { background: "white", color: INK, boxShadow: "0 1px 2px rgba(19,13,39,0.12)" } : { color: MUTED }}
                data-finder-scope={option.value}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className={dark
        ? `${compactHeader && !sheet ? "mx-2 mt-2" : "mx-3 mt-2.5"} mb-1 flex h-9 items-center gap-2 rounded-[8px] border px-2.5 focus-within:border-[rgba(150,219,251,0.55)]`
        : "mx-3 mb-1 mt-2.5 flex h-10 items-center gap-2 rounded-[10px] border px-2.5 focus-within:border-[var(--luxia-purple-60)] focus-within:ring-2 focus-within:ring-[var(--luxia-opacity-brand-secondary-16,rgba(91,63,184,0.16))]"}
        style={dark ? { borderColor: "rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.08)" } : { borderColor: "var(--luxia-border-default, #d9d4e6)" }}>
        <Search size={16} aria-hidden style={{ color: MUTED }} />
        <CommandPrimitive.Input
          value={query}
          onValueChange={setQuery}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`h-full min-w-0 flex-1 bg-transparent outline-none ${dark ? "luxia-type-caption placeholder:text-[rgba(255,255,255,0.45)]" : "luxia-type-body-dense placeholder:text-[var(--luxia-text-muted)]"}`}
          style={{ color: INK }}
          data-finder-input=""
        />
      </div>
      {q ? (
        <p role="status" className="px-4 pt-1 luxia-type-caption" style={{ color: MUTED }} data-finder-status="">
          {results.length} {results.length === 1 ? noun[0] : noun[1]} {results.length === 1 ? "matches" : "match"}
        </p>
      ) : null}
      <CommandPrimitive.List
        className={`min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5 ${sheet ? "" : "max-h-[min(420px,calc(var(--radix-popover-content-available-height,80vh)-150px))]"}`}
        data-finder-list=""
      >
        {q && results.length === 0 ? <p className="px-2.5 py-3 luxia-type-body-dense" style={{ color: MUTED }}>{emptyText}</p> : null}
        {!q && all.length === 0 ? <p className="px-2.5 py-3 luxia-type-body-dense" style={{ color: MUTED }} data-finder-empty="">{emptyAllText ?? emptyText}</p> : null}
        {shownGroups.map((group) => (group.items.length ? (
          <CommandPrimitive.Group
            key={group.heading || "results"}
            heading={group.heading || undefined}
            className={dark
              ? "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-[rgba(255,255,255,0.5)]"
              : "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-[var(--luxia-text-muted)]"}
          >
            {group.items.map(row)}
          </CommandPrimitive.Group>
        ) : null))}
      </CommandPrimitive.List>
      {footerItems.length ? (
        <div className="border-t px-1.5 py-1.5" style={{ borderColor: dark ? "rgba(255,255,255,0.08)" : "var(--luxia-border-subtle, #ece8f3)" }}>
          {footerItems.map((item) => (
            <CommandPrimitive.Item key={item.key} value={`__footer:${item.key}`} onSelect={item.onSelect} className={`${ITEM} ${dark ? "!min-h-[36px] luxia-type-nav-item" : "luxia-type-body-dense-strong"}`} style={{ color: dark ? "rgba(255,255,255,0.86)" : "var(--luxia-purple-60)" }} data-finder-footer={item.key}>
              {item.icon === "plus" ? <Plus size={16} aria-hidden /> : null}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.meta ? <span className="shrink-0 luxia-type-caption" style={{ color: MUTED }}>{item.meta}</span> : null}
              {item.icon === "arrow" ? <ChevronRight size={16} aria-hidden /> : null}
            </CommandPrimitive.Item>
          ))}
        </div>
      ) : null}
    </CommandPrimitive>
  );
}

export function ResourceFinder(props: ResourceFinderProps) {
  const { open, onOpenChange, trigger, sheet, side = "right", dataAttr, title } = props;
  const dark = props.tone === "dark";
  const width = props.width ?? 380;
  const titleId = useId();
  const close = () => onOpenChange(false);
  const surface = { [dataAttr]: "" } as Record<string, string>;
  // Focus starts in the search field (not on the surface itself).
  const focusSearch = (event: Event) => {
    event.preventDefault();
    const content = event.currentTarget as HTMLElement | null;
    window.requestAnimationFrame(() => content?.querySelector<HTMLInputElement>("[data-finder-input]")?.focus());
  };
  if (sheet) {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-labelledby={titleId}
            aria-describedby={`${titleId}-scope`}
            onOpenAutoFocus={focusSearch}
            className={`fixed inset-0 z-[80] flex flex-col focus:outline-none ${dark ? "" : "bg-white"}`}
            style={dark ? { background: LX.gradient.nav } : undefined}
            data-resource-finder=""
            {...surface}
          >
            <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
            <FinderBody props={props} titleId={titleId} onClose={close} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange} modal>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side={side}
          align="start"
          sideOffset={side === "right" ? (dark ? 12 : 16) : 4}
          onOpenAutoFocus={focusSearch}
          collisionPadding={12}
          aria-labelledby={titleId}
          aria-describedby={`${titleId}-scope`}
          className={`z-[70] flex flex-col overflow-hidden border focus:outline-none ${dark ? "rounded-[10px]" : "rounded-[16px] bg-white"}`}
          style={dark
            ? { width: `min(${width}px, calc(100vw - 24px))`, borderColor: "rgba(255,255,255,0.10)", background: `linear-gradient(0deg, rgba(255,255,255,0.05), rgba(255,255,255,0.05)), ${LX.gradient.nav}`, boxShadow: "0 14px 36px rgba(0,0,0,0.5)", maxHeight: "min(560px, var(--radix-popover-content-available-height))" }
            : { width: `min(${width}px, calc(100vw - 24px))`, borderColor: "var(--luxia-border-default, #e2ddec)", boxShadow: "0 10px 28px rgba(19,13,39,0.18)", maxHeight: "min(640px, var(--radix-popover-content-available-height))" }}
          data-resource-finder=""
          {...surface}
        >
          <FinderBody props={props} titleId={titleId} onClose={close} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
