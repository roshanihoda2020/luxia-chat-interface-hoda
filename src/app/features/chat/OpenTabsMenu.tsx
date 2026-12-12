/**
 * [connected-tabs experiment · open tabs menu] Chrome-like "Search open tabs" menu at the start of the
 * Project Chat / Galaxy tab strip. Lists EVERY open tab (not only the ones visible in the strip) with
 * its full name, source identifier (DB / PDF / CSV / Galaxy), pin and active state; choosing one
 * activates that existing tab (never creates a chat) and the strip reveals it.
 *
 * Independent from the Chats sidebar (all Project conversations) and Find chats. Built on the existing
 * Popover + Command (cmdk) primitives: search, arrow-key navigation, Enter, Escape, outside click and
 * focus return to the trigger come from them.
 */
import { useRef, useState } from "react";
import { Check, ChevronDown, MessageSquare, Pin, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/app/components/ui/command";
import { LuxiaGalaxyIcon } from "@/assets/icons";

export type OpenTabEntry = {
  id: string;
  /** Full conversation name (Galaxy: as shown on its tab). */
  name: string;
  /** "DB" | "PDF" | "CSV" | "Galaxy" | null. */
  source: string | null;
  sourceColor?: string;
  galaxy: boolean;
  pinned: boolean;
  active: boolean;
};

export function OpenTabsMenu({ tabs, onActivate, className = "", count, total, onCloseAll }: {
  tabs: readonly OpenTabEntry[];
  onActivate: (id: string) => void;
  className?: string;
  /** Number of open tabs not shown in the strip ("+2" on the button). */
  count?: number;
  total?: number;
  /** "Close all tabs" at the end of the menu (closing never deletes a chat). */
  onCloseAll?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={count ? `Open tabs: ${total ?? tabs.length} open, ${count} not shown` : "Search open tabs"}
          title="Search open tabs"
          data-chat-tabs-menu=""
          data-open-count={count ?? undefined}
          className={`flex h-9 ${count ? "min-w-9 gap-0.5 px-1.5" : "size-9"} shrink-0 items-center justify-center rounded-[8px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)] ${className}`}
        >
          {count ? <span className="luxia-type-body-dense-strong tabular-nums" style={{ color: "var(--luxia-text-primary)" }}>+{count}</span> : null}
          <ChevronDown size={16} aria-hidden style={{ color: "var(--luxia-text-secondary)" }} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        collisionPadding={12}
        className="w-[min(320px,calc(100vw-24px))] rounded-[var(--luxia-radius-12)] p-0"
        data-chat-tabs-menu-content=""
        // Focus returns to the button WITHOUT scrolling: the button is pinned, and a scroll-to-focus would
        // undo revealing the tab just chosen.
        onCloseAutoFocus={(event) => { event.preventDefault(); triggerRef.current?.focus({ preventScroll: true }); }}
      >
        <Command
          // Search the full name and the source identifier; ids keep same-named tabs distinct.
          filter={(value, search) => (value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0)}
        >
          <div className="px-3 pb-1 pt-2.5 luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }} data-chat-tabs-menu-heading="">
            Open tabs
          </div>
          <CommandInput placeholder="Search open tabs" aria-label="Search open tabs" />
          <CommandList className="max-h-[min(360px,60vh)]">
            <CommandEmpty>No open tabs match.</CommandEmpty>
            {tabs.map((tab) => (
              <CommandItem
                key={tab.id}
                value={`${tab.name} ${tab.source ?? ""} ${tab.id}`}
                onSelect={() => { setOpen(false); onActivate(tab.id); }}
                aria-current={tab.active ? "page" : undefined}
                data-chat-tabs-menu-item={tab.id}
                data-active={tab.active ? "" : undefined}
                className="gap-2 rounded-[8px] px-2.5 py-2"
                style={tab.active ? { background: "var(--luxia-opacity-brand-secondary-08)" } : undefined}
              >
                {tab.galaxy
                  ? <LuxiaGalaxyIcon size={13} style={{ color: "var(--luxia-brand-secondary, #8E63EB)", flexShrink: 0 }} />
                  : <MessageSquare size={14} aria-hidden className="shrink-0" style={{ color: "var(--luxia-text-muted)" }} />}
                <span className={`min-w-0 flex-1 truncate luxia-type-body-dense${tab.active ? "-strong" : ""}`} title={tab.name} style={{ color: "var(--luxia-text-primary)" }}>
                  {tab.name}
                </span>
                {tab.pinned ? <Pin size={11} aria-label="Pinned" className="shrink-0" style={{ color: "var(--luxia-text-muted)" }} /> : null}
                {tab.source && !tab.galaxy ? (
                  <span className="luxia-type-overline-data shrink-0" style={{ color: tab.sourceColor ?? "var(--luxia-text-secondary)" }}>{tab.source}</span>
                ) : null}
                {tab.active ? <Check size={14} aria-label="Active tab" className="shrink-0" style={{ color: "var(--luxia-purple-60)" }} /> : null}
              </CommandItem>
            ))}
          </CommandList>
          {onCloseAll && tabs.some((tab) => !tab.pinned) ? (
            <div className="border-t p-1.5" style={{ borderColor: "var(--luxia-border-default)" }}>
              <button
                type="button"
                onClick={() => { setOpen(false); onCloseAll(); }}
                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left luxia-type-body-dense outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                style={{ color: "var(--luxia-text-primary)" }}
                data-chat-tabs-close-all=""
              >
                <X size={14} aria-hidden style={{ color: "var(--luxia-text-muted)" }} />
                <span className="min-w-0 flex-1">Close all tabs</span>
                <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{tabs.some((tab) => tab.pinned) ? "Pinned stay · chats kept" : "Chats are kept"}</span>
              </button>
            </div>
          ) : null}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
