import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Check, ChevronRight, ChevronsUpDown, Compass, History, LayoutGrid, MoreHorizontal, Plus, Search, SquarePen, Users, WandSparkles } from "lucide-react";
import { LuxiaPipelineIcon, LuxiaSidebarIcons, type LuxiaIconProps } from "@/assets/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { ResourceFinder, type FinderItem } from "./ResourceFinder";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import type { ProjectNavSection } from "@/app/features/project-overview/types";

/**
 * Simplified Core UX · unified sidebar (Refined Architecture R). One navigation model for the whole
 * app. A row with a destination navigates from its label or icon and, when it has children, a
 * right-hand chevron only expands or collapses them. A group without a destination (More,
 * Organization) is one toggle. Exactly one row is the current page. Long lists open the existing
 * browse panels (search) from Find a Project and the section search buttons.
 */

export type WorkspaceChatKind = "ask" | "galaxy" | "constellation";

export interface SidebarWorkspace {
  /**
   * Accessible, non-archived Projects in sidebar order: the order this user last opened them at the
   * start of the session (a Project opened from outside the visible rows is inserted at the top), then
   * the most recently updated. The order does not change while the user moves between listed Projects.
   */
  projects: { id: string; name: string; role?: string }[];
  /** Projects this user opened, most recent first (Find a Project: Recently opened). */
  recentProjectIds?: string[];
  /** Per-user key prefix for remembered expansion state. */
  storageScope?: string;
  /** Recent conversations of every kind, most recent first. */
  recent: { key: string; id: string; title: string; kind: WorkspaceChatKind; projectId?: string; projectName?: string; pinned?: boolean }[];
  /**
   * Every conversation this user can open (Find a chat), most recent first: Ask Luxia, Galaxy and
   * Constellation chats from the accessible data. `detail` names the knowledge (Constellation).
   */
  conversations?: { key: string; id: string; title: string; kind: WorkspaceChatKind; projectId?: string; projectName?: string; detail?: string }[];
  activeChatId: string | null;
  activeAskId: string | null;
  /** The All conversations view is open. */
  allChatsActive: boolean;
  canCreateProject: boolean;
  onOpenProject: (projectId: string) => void;
  onOpenChat: (chatId: string) => void;
  onOpenAsk: (conversationId: string) => void;
  onNewProject: () => void;
  onNewChat: () => void;
  onAllChats: () => void;
  /** Conversation actions (one ⋯ menu per conversation row). Rename returns an error message or null. */
  onRenameConversation?: (item: { id: string; kind: WorkspaceChatKind }, title: string) => string | null;
  onTogglePinConversation?: (item: { id: string; kind: WorkspaceChatKind }) => void;
  /** Opens the existing delete confirmation. Only offered where the existing rule allows deleting. */
  onDeleteConversation?: (item: { id: string; kind: WorkspaceChatKind }) => void;
  canDeleteConversation?: (item: { id: string; kind: WorkspaceChatKind }) => boolean;
}

type Icon = (props: LuxiaIconProps) => ReactElement;
export type UnifiedPanelKind = "projects" | "constellations" | "chats" | "dashboard" | "vidgets" | "pipelines";

export interface UnifiedSidebarProject {
  id: string;
  label: string;
  section: ProjectNavSection | null;
  showGalaxy: boolean;
  /** The Galaxy can hold a conversation (the Project has knowledge this user can use). */
  galaxyReady: boolean;
  showPipelines: boolean;
  counts: { constellations: number; chats: number; dashboards: number; vidgets: number; pipelines: number };
  onSection: (section: ProjectNavSection) => void;
}

export interface UnifiedSidebarProps {
  workspace: SidebarWorkspace;
  /** The Project the user is in (null on Home and organization pages). */
  project: UnifiedSidebarProject | null;
  /**
   * The last Project this user worked in, shown in the switcher (with its pages, none selected) while no
   * Project is current, so the sidebar keeps one shape. Home itself stays global and unfiltered.
   */
  lastProject?: UnifiedSidebarProject | null;
  mode: "full" | "rail" | "drawer";
  active: { home?: boolean; dataSources?: boolean; tools?: boolean; explore?: boolean; users?: boolean; accessLevels?: boolean; adminPipelines?: boolean };
  exploreUnread: number;
  canAdministerPipelines: boolean;
  openPanel: UnifiedPanelKind | null;
  /** DOM id of the browse panel for each kind (aria-controls). */
  panelIds: Record<UnifiedPanelKind, string>;
  onTogglePanel: (kind: UnifiedPanelKind, trigger: HTMLElement | null) => void;
  onHome: () => void;
  onDataSources: () => void;
  onTools: () => void;
  onExplore: () => void;
  onUsers: () => void;
  onAccessLevels: () => void;
  onAdminPipelines: () => void;
  /** Runs after any navigation (closes panels and the phone drawer). */
  onNavigated: () => void;
}

export const SIDEBAR_PROJECT_ROWS = 4;
const PROJECT_CHAT_LIMIT = 4;
const RECENT_LIMIT = 4;
const STORAGE = "luxia-sidebar-unified:v1:";
// Opaque focus ring: visible on the sidebar and on a selected row (WCAG 1.4.11).
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96dbfb]";
const TEXT = "rgba(255,255,255,0.78)";
const MUTED = "rgba(255,255,255,0.64)";

/** A remembered on/off choice whose key can change (per user, per Project). `null` until the user chooses. */
function useScopedChoice(key: string): [boolean | null, (next: boolean) => void] {
  const read = (k: string): boolean | null => {
    try {
      const saved = window.localStorage.getItem(STORAGE + k);
      return saved === null ? null : saved === "1";
    } catch {
      return null;
    }
  };
  const [state, setState] = useState<{ key: string; value: boolean | null }>(() => ({ key, value: read(key) }));
  const value = state.key === key ? state.value : read(key);
  useEffect(() => {
    if (state.key !== key) setState({ key, value: read(key) });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [value, (next) => {
    setState({ key, value: next });
    try { window.localStorage.setItem(STORAGE + key, next ? "1" : "0"); } catch { /* prototype only */ }
  }];
}

// One icon system in the sidebar: Luxia artwork from the normalised sidebar set; lucide icons at the
// same 16 px box and the same effective line weight (1.9 on a 24 grid ≈ 1.85 on the Luxia 25 grid).
const STROKE = 1.9;
const LuxiaChatIcon: Icon = LuxiaSidebarIcons.chat;
const LuxiaConstellationIcon: Icon = LuxiaSidebarIcons.constellation;
const LuxiaDashboardIcon: Icon = LuxiaSidebarIcons.dashboard;
const LuxiaDatasourceIcon: Icon = LuxiaSidebarIcons.datasource;
const LuxiaGalaxyIcon: Icon = LuxiaSidebarIcons.galaxy;
const LuxiaHomeIcon: Icon = LuxiaSidebarIcons.home;
const LuxiaProjectsIcon: Icon = LuxiaSidebarIcons.projects;
const LuxiaToolsGalleryIcon: Icon = LuxiaSidebarIcons.tools;
const LuxiaUserPermissionsIcon: Icon = LuxiaSidebarIcons.userPermission;
const LuxiaVirtualAssistantIcon: Icon = LuxiaSidebarIcons.vidgets;
const ExploreIcon: Icon = ({ size = 16, color }) => <Compass size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const OrgUsersIcon: Icon = ({ size = 16, color }) => <Users size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const NewChatIcon: Icon = ({ size = 16, color }) => <SquarePen size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const AskIcon: Icon = ({ size = 16, color }) => <WandSparkles size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const FindIcon: Icon = ({ size = 16, color }) => <Search size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const NewProjectIcon: Icon = ({ size = 16, color }) => <Plus size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const OverviewIcon: Icon = ({ size = 16, color }) => <LayoutGrid size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const RecentIcon: Icon = ({ size = 16, color }) => <History size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const MoreIcon: Icon = ({ size = 16, color }) => <MoreHorizontal size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;

/** A sidebar row that opens a finder (Find a Project, Find a chat): same geometry as a navigation row. */
const FinderTriggerRow = forwardRef<HTMLButtonElement, { icon: Icon; label: string; meta?: string; ariaLabel?: string; touch?: boolean; open: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(
  function FinderTriggerRow({ icon: RowIcon, label, meta, ariaLabel, touch, open, className: _ignored, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        {...rest}
        aria-label={ariaLabel ?? label}
        aria-haspopup="dialog"
        title={label}
        className={`luxia-sidebar-row flex ${touch ? "h-[44px]" : "h-[36px]"} w-full min-w-0 items-center gap-3 rounded-[10px] pl-3.5 pr-3 text-left ${FOCUS}`}
        style={open ? { background: "rgba(255,255,255,0.06)" } : undefined}
      >
        <span className="flex-shrink-0" aria-hidden><RowIcon size={16} color="rgba(255,255,255,0.6)" /></span>
        <span className="min-w-0 flex-1 truncate luxia-type-nav-sidebar font-semibold" style={{ color: TEXT }}>{label}</span>
        {meta ? <span aria-hidden className="flex-shrink-0 luxia-type-caption tabular-nums" style={{ color: MUTED }}>{meta}</span> : null}
      </button>
    );
  },
);

/**
 * The Project switcher: shows the Project the sidebar is about and opens Find a Project. It reads as a
 * control (outlined, "Switch" with an up/down mark), not as a navigation row.
 */
const ProjectSwitcher = forwardRef<HTMLButtonElement, { name: string; caption?: string; placeholder?: boolean; open: boolean; touch?: boolean; current: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(
  function ProjectSwitcher({ name, caption, placeholder, open, touch, current, className: _ignored, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        {...rest}
        aria-haspopup="dialog"
        aria-label={placeholder ? `Choose a Project${caption ? `, ${caption}` : ""}` : `${current ? "Current Project" : "Last Project"}: ${name}${caption ? `, ${caption}` : ""}. Switch Project`}
        title={placeholder ? "Find a Project" : `${name} · Switch Project`}
        className={`flex ${touch ? "min-h-[52px]" : "min-h-[48px]"} w-full min-w-0 items-center gap-3 rounded-[10px] border px-3 py-1.5 text-left transition-colors duration-150 hover:bg-[rgba(255,255,255,0.06)] motion-reduce:transition-none ${FOCUS}`}
        style={{ borderColor: open ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.16)", background: open ? "rgba(255,255,255,0.06)" : undefined }}
        data-sidebar-switcher=""
        data-sidebar-active-project={current ? "" : undefined}
      >
        <span aria-hidden className="flex-shrink-0"><LuxiaProjectsIcon size={16} color="rgba(255,255,255,0.72)" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-nav-sidebar" style={{ color: placeholder ? TEXT : "white" }} data-sidebar-switcher-name="">{name}</span>
          {caption ? <span className="block truncate luxia-type-caption" style={{ color: MUTED }}>{caption}</span> : null}
        </span>
        <span aria-hidden className="flex flex-shrink-0 items-center gap-1 luxia-type-caption" style={{ color: MUTED }}>
          Switch
          <ChevronsUpDown size={14} strokeWidth={STROKE} />
        </span>
      </button>
    );
  },
);

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

function kindIcon(kind: WorkspaceChatKind): Icon {
  if (kind === "ask") return AskIcon;
  if (kind === "galaxy") return LuxiaGalaxyIcon;
  return LuxiaChatIcon;
}

type RowState = "selected" | "ancestor" | "idle";

/**
 * The one sidebar row. Label and icon navigate (or open a panel when `opens` is set); an optional
 * search button opens the browse panel and an optional trailing chevron toggles children.
 */
function SidebarRow({
  icon: RowIcon,
  label,
  meta,
  count,
  state = "idle",
  depth = 0,
  rail = false,
  touch = false,
  indicator = false,
  ariaLabel,
  onNavigate,
  opens,
  disclosure,
  search,
  reserveAction = false,
  reserveToggle = false,
  actions,
  rename,
  dataGuide,
  dataAttrs,
}: {
  icon: Icon;
  label: string;
  meta?: string;
  count?: number;
  state?: RowState;
  depth?: 0 | 1 | 2;
  rail?: boolean;
  touch?: boolean;
  indicator?: boolean;
  ariaLabel?: string;
  onNavigate: (trigger: HTMLElement) => void;
  /** The row opens a panel instead of a page. */
  opens?: { expanded: boolean; controls: string };
  disclosure?: { expanded: boolean; controls: string; label: string; onToggle: () => void };
  search?: { label: string; open: boolean; controls: string; onOpen: (trigger: HTMLElement) => void };
  /** Keeps counts aligned with sibling rows that have a search button. */
  reserveAction?: boolean;
  /** Keeps counts aligned with sibling rows that have an expand chevron. */
  reserveToggle?: boolean;
  /** Secondary actions behind a ⋯ button that appears on hover and focus (always on touch). */
  actions?: { label: string; items: { key: string; label: string; icon: ReactNode; onSelect: () => void; destructive?: boolean; separatorBefore?: boolean; opensDialog?: boolean }[] };
  /** Inline rename: the label becomes a text field. */
  rename?: { value: string; error: string | null; onChange: (value: string) => void; onCommit: () => void; onCancel: () => void; onBlur?: () => void };
  dataGuide?: string;
  dataAttrs?: Record<string, string>;
}) {
  const selected = state === "selected";
  const menuOpensDialog = useRef(false);
  const height = touch ? "h-[44px]" : "h-[36px]";
  const slot = touch ? "size-[44px]" : "h-[36px] w-[28px]";
  const iconColor = selected ? "white" : state === "ancestor" ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.6)";
  const textColor = selected || state === "ancestor" ? "white" : TEXT;
  const name = ariaLabel ?? (meta ? `${label}, ${meta}` : label);
  const pad = depth === 2 ? "pl-[62px]" : depth === 1 ? "pl-[38px]" : "pl-3.5";
  if (rail) {
    return (
      <Tooltip delayDuration={250}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(event) => onNavigate(event.currentTarget)}
            aria-label={name}
            aria-current={selected ? "page" : undefined}
            aria-expanded={opens?.expanded}
            aria-controls={opens?.controls}
            data-guide={dataGuide}
            data-sidebar-row=""
            data-selected={selected ? "" : undefined}
            className={`luxia-sidebar-row flex ${height} w-full items-center justify-center rounded-[10px] ${FOCUS}`}
            {...dataAttrs}
          >
            <span className="relative" aria-hidden>
              <RowIcon size={16} color={iconColor} />
              {indicator ? <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: "var(--luxia-cyan-40, #96dbfb)" }} /> : null}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10} data-sidebar-tooltip="">{meta ? `${label} · ${meta}` : label}</TooltipContent>
      </Tooltip>
    );
  }
  if (rename) {
    return (
      <div className={`luxia-sidebar-row relative flex ${height} min-w-0 items-center gap-3 rounded-[10px] ${pad} pr-2`} data-sidebar-row="" data-depth={depth} data-sidebar-renaming="" {...dataAttrs}>
        <span className="relative flex-shrink-0" aria-hidden><RowIcon size={16} color="white" /></span>
        <input
          autoFocus
          value={rename.value}
          maxLength={80}
          aria-label={`Rename ${label}`}
          aria-invalid={rename.error ? true : undefined}
          onChange={(event) => rename.onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") { event.preventDefault(); rename.onCommit(); }
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); rename.onCancel(); }
          }}
          onBlur={rename.onBlur ?? rename.onCancel}
          className="h-[28px] min-w-0 flex-1 rounded-[6px] border bg-transparent px-2 luxia-type-nav-sidebar outline-none focus-visible:ring-2 focus-visible:ring-[#96dbfb]"
          style={{ color: "white", borderColor: rename.error ? "var(--luxia-error, #f87171)" : "rgba(255,255,255,0.28)" }}
        />
        {rename.error ? (
          <span role="alert" className="absolute left-3 top-full z-10 mt-0.5 rounded-[6px] px-2 py-1 luxia-type-caption shadow-md" style={{ background: "white", color: "var(--luxia-error, #b42318)" }}>{rename.error}</span>
        ) : null}
      </div>
    );
  }
  return (
    <div
      className={`luxia-sidebar-row group/row relative flex ${height} min-w-0 items-center rounded-[10px]`}
      data-selected={selected ? "" : undefined}
      data-sidebar-row=""
      data-depth={depth}
      {...dataAttrs}
    >
      <button
        type="button"
        onClick={(event) => onNavigate(event.currentTarget)}
        aria-label={name}
        aria-current={selected ? "page" : undefined}
        aria-expanded={opens?.expanded}
        aria-controls={opens?.controls}
        title={meta ? `${label} · ${meta}` : label}
        data-guide={dataGuide}
        className={`flex h-full min-w-0 flex-1 items-center gap-3 rounded-[10px] text-left ${pad} ${disclosure || search || reserveAction ? "pr-1" : "pr-3"} ${FOCUS}`}
      >
        <span className="relative flex-shrink-0" aria-hidden>
          <RowIcon size={16} color={iconColor} />
          {indicator ? (
            <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: "var(--luxia-cyan-40, #96dbfb)", boxShadow: "0 0 0 2px #110B24" }} data-nav-indicator="" />
          ) : null}
        </span>
        <span className={`${meta ? "max-w-[64%] flex-none" : "min-w-0 flex-1"} truncate luxia-type-nav-sidebar ${state === "idle" ? "font-semibold" : ""}`} style={{ color: textColor }}>{label}</span>
        {meta ? <span aria-hidden className="ml-auto min-w-0 flex-1 truncate text-right luxia-type-caption" style={{ color: MUTED }}>{meta}</span> : null}
        {typeof count === "number" ? <span aria-hidden className="flex-shrink-0 luxia-type-caption tabular-nums" style={{ color: MUTED }}>{count}</span> : null}
      </button>
      {!search && reserveAction && !touch ? <span aria-hidden className={`${touch ? "w-[44px]" : "w-[28px]"} flex-shrink-0`} /> : null}
      {search ? (
        <button
          type="button"
          onClick={(event) => search.onOpen(event.currentTarget)}
          aria-label={search.label}
          aria-expanded={search.open}
          aria-controls={search.controls}
          title={search.label}
          // Always visible (quietly) so the search and bulk actions behind it can be found.
          className={`inline-flex ${slot} flex-shrink-0 items-center justify-center rounded-[10px] transition-opacity ${search.open ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100"} ${FOCUS}`}
          style={{ color: "rgba(255,255,255,0.8)" }}
          data-sidebar-browse=""
        >
          <Search size={14} strokeWidth={2} aria-hidden />
        </button>
      ) : null}
      {disclosure ? (
        <button
          type="button"
          onClick={disclosure.onToggle}
          aria-expanded={disclosure.expanded}
          aria-controls={disclosure.controls}
          aria-label={disclosure.label}
          title={disclosure.label}
          className={`inline-flex ${slot} flex-shrink-0 items-center justify-center rounded-[10px] ${FOCUS}`}
          style={{ color: "rgba(255,255,255,0.72)" }}
          data-sidebar-disclosure=""
        >
          <ChevronRight size={16} strokeWidth={2} aria-hidden style={{ transform: disclosure.expanded ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
        </button>
      ) : reserveToggle ? <span aria-hidden className={`${touch ? "w-[44px]" : "w-[28px]"} flex-shrink-0`} /> : null}
      {actions ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={actions.label}
              className={`absolute right-0 top-1/2 flex ${touch ? "h-11 w-11" : "h-7 w-7"} -translate-y-1/2 items-center justify-center rounded-[8px] opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 data-[state=open]:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ${FOCUS}`}
              style={{ color: "rgba(255,255,255,0.85)", background: "rgba(24,16,46,0.92)" }}
              data-sidebar-row-actions=""
            >
              <MoreHorizontal size={16} strokeWidth={STROKE} aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={touch ? "bottom" : "right"} align={touch ? "end" : "start"} sideOffset={touch ? 4 : 8} className="min-w-[188px]" data-sidebar-row-menu=""
            // An action that opens a dialog keeps focus for the dialog (the menu does not pull it back).
            onCloseAutoFocus={(event) => { if (menuOpensDialog.current) { event.preventDefault(); menuOpensDialog.current = false; } }}>
            {actions.items.map((item) => (
              <div key={item.key}>
                {item.separatorBefore ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem variant={item.destructive ? "destructive" : undefined} className="gap-2" onSelect={() => { menuOpensDialog.current = Boolean(item.opensDialog); item.onSelect(); }} data-sidebar-row-action={item.key}>
                  {item.icon}{item.label}
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}

type RailMenuItem = { key: string; label: string; meta?: string; icon: Icon; current?: boolean; onSelect: () => void };

/** Rail: one icon that opens a short menu (Recent conversations, More pages, Organization). */
function RailMenu({ icon: MenuIcon, label, title, items, footer, active }: { icon: Icon; label: string; title: string; items: RailMenuItem[]; footer?: RailMenuItem; active: boolean }) {
  return (
    <DropdownMenu>
      <Tooltip delayDuration={250}>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={label}
              data-sidebar-row=""
              data-selected={active ? "" : undefined}
              data-sidebar-rail-menu={title}
              className={`luxia-sidebar-row flex h-[36px] w-full items-center justify-center rounded-[10px] ${FOCUS}`}
            >
              <span className="relative" aria-hidden>
                <MenuIcon size={16} color={active ? "white" : "rgba(255,255,255,0.6)"} />
                <ChevronRight size={9} strokeWidth={2.5} className="absolute -right-2.5 top-1/2 -translate-y-1/2" style={{ color: "rgba(255,255,255,0.5)" }} data-rail-menu-caret="" />
              </span>
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>{title}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="right" align="start" sideOffset={10} className="w-[min(320px,calc(100vw-96px))]" data-sidebar-rail-menu-content={title}>
        <DropdownMenuLabel className="luxia-type-overline-form" style={{ color: "var(--luxia-text-secondary)" }}>{title}</DropdownMenuLabel>
        {items.map((item) => (
          <DropdownMenuItem key={item.key} onSelect={item.onSelect} aria-current={item.current ? "page" : undefined} data-rail-menu-item={item.key}>
            <item.icon size={16} color="var(--luxia-brand-primary)" />
            <span className={`min-w-0 flex-1 truncate ${item.current ? "font-bold" : ""}`}>{item.label}</span>
            {item.meta ? <span className="max-w-[46%] flex-shrink-0 truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{item.meta}</span> : null}
            {item.current ? <Check size={14} aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
        {footer ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={footer.onSelect} aria-current={footer.current ? "page" : undefined} data-rail-menu-item={footer.key}>
              <footer.icon size={16} color="var(--luxia-brand-primary)" />
              <span className="min-w-0 flex-1 truncate">{footer.label}</span>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A group without a page of its own (More, Organization): the whole row toggles, chevron on the right. */
function GroupToggle({ icon: GroupIcon, label, open, controls, onToggle, depth = 0, touch, emphasis }: { icon: Icon; label: string; open: boolean; controls: string; onToggle: () => void; depth?: 0 | 1; touch: boolean; emphasis: boolean }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      className={`luxia-sidebar-row flex ${touch ? "h-[44px]" : "h-[36px]"} w-full min-w-0 items-center gap-3 rounded-[10px] ${depth === 1 ? "pl-[38px]" : "pl-3.5"} pr-0 text-left ${FOCUS}`}
      data-sidebar-group-toggle=""
    >
      <GroupIcon size={16} color={emphasis ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.6)"} />
      <span className={`min-w-0 flex-1 truncate luxia-type-nav-sidebar ${emphasis ? "" : "font-semibold"}`} style={{ color: emphasis ? "white" : TEXT }}>{label}</span>
      <span className={`inline-flex ${touch ? "size-[44px]" : "h-[36px] w-[28px]"} flex-shrink-0 items-center justify-center`} style={{ color: "rgba(255,255,255,0.72)" }} aria-hidden>
        <ChevronRight size={16} strokeWidth={2} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
      </span>
    </button>
  );
}

function GroupLabel({ id, label, action }: { id: string; label: string; action?: ReactNode }) {
  return (
    <div className="mt-3 mb-0.5 flex h-[36px] items-center gap-1 pl-3.5 pr-0">
      <span id={id} className="min-w-0 flex-1 truncate luxia-type-overline-form" style={{ color: MUTED }}>{label}</span>
      {action}
    </div>
  );
}

function Divider({ rail, label }: { rail: boolean; label?: string }) {
  return <div className={`my-2 ${rail ? "mx-2" : "mx-3.5"}`} style={{ height: 1, background: "rgba(255,255,255,0.1)" }} role="separator" aria-label={label} />;
}

const MORE_SECTIONS: ProjectNavSection[] = ["vidgets", "virtual-assistant", "pipelines", "members"];

export function UnifiedSidebar(props: UnifiedSidebarProps) {
  const { workspace, project, mode, active } = props;
  const id = useId();
  const rail = mode === "rail";
  const touch = mode === "drawer";
  const go = (run: () => void) => () => { run(); props.onNavigated(); };

  // Rows never move while the user is in the sidebar (pointer or keyboard focus): the recency order of
  // conversations is applied when the user leaves it, so a clicked row does not jump under the pointer.
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const holdOrder = pointerInside || focusInside;
  const heldOrder = useRef<string[] | null>(null);
  const conversations = (() => {
    const items = workspace.recent;
    const prev = heldOrder.current;
    if (holdOrder && prev) {
      const rank = new Map(prev.map((key, index) => [key, index]));
      const fresh = items.filter((item) => !rank.has(item.key));
      const known = items.filter((item) => rank.has(item.key)).sort((a, b) => rank.get(a.key)! - rank.get(b.key)!);
      return [...fresh, ...known];
    }
    heldOrder.current = items.map((item) => item.key);
    return items;
  })();
  const navHold = {
    onPointerEnter: () => setPointerInside(true),
    onPointerLeave: () => setPointerInside(false),
    onFocus: () => setFocusInside(true),
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusInside(false);
    },
  };

  // Finders (one component): Find a Project and Find a chat. Light, anchored, modal while open.
  const [finder, setFinder] = useState<null | "project" | "chat">(null);
  const [chatScope, setChatScope] = useState<"all" | "project">("all");
  const finderIcon = (RowIcon: Icon) => <RowIcon size={16} color="currentColor" />;
  const projectFinder = (trigger: ReactElement) => {
    const all = workspace.projects.slice().sort(byName);
    const toItem = (entry: { id: string; name: string; role?: string }): FinderItem => ({
      id: entry.id, label: entry.name, trailing: entry.role, current: project?.id === entry.id, icon: finderIcon(LuxiaProjectsIcon),
    });
    const byId = new Map(all.map((entry) => [entry.id, entry]));
    const recentlyOpened = (workspace.recentProjectIds ?? []).filter((projectId) => byId.has(projectId) && projectId !== project?.id).slice(0, 5);
    const groups = all.length > 7 && recentlyOpened.length
      ? [{ heading: "Recently opened", items: recentlyOpened.map((projectId) => ({ ...toItem(byId.get(projectId)!), id: `recent:${projectId}` })) }, { heading: `All Projects (${all.length})`, items: all.map(toItem) }]
      : [{ heading: `All Projects (${all.length})`, items: all.map(toItem) }];
    return (
      <ResourceFinder
        open={finder === "project"}
        onOpenChange={(open) => setFinder(open ? "project" : null)}
        trigger={trigger}
        title="Find a Project"
        scopeLine={`${all.length} ${all.length === 1 ? "Project" : "Projects"} you're a member of`}
        placeholder="Search Projects"
        groups={groups}
        all={all.map(toItem)}
        noun={["Project", "Projects"]}
        emptyText="No matching Projects."
        onSelect={(item) => { setFinder(null); go(() => workspace.onOpenProject(item.id.replace(/^recent:/, "")))(); }}
        footer={workspace.canCreateProject ? { label: "New Project", icon: "plus", onSelect: () => { setFinder(null); go(workspace.onNewProject)(); } } : undefined}
        sheet={touch}
        dataAttr="data-find-project-finder"
      />
    );
  };
  const chatFinder = (trigger: ReactElement) => {
    const source = workspace.conversations ?? workspace.recent;
    const inScope = chatScope === "project" && project ? source.filter((item) => item.projectId === project.id) : source;
    const openId = (item: { kind: WorkspaceChatKind; id: string }) => (item.kind === "ask" ? item.id === workspace.activeAskId : item.id === workspace.activeChatId);
    const toItem = (item: (typeof source)[number]): FinderItem => {
      const detail = "detail" in item ? item.detail : undefined;
      return {
        id: item.key,
        label: item.title,
        detail: item.kind === "ask" ? "Ask Luxia" : item.kind === "galaxy" ? `${item.projectName ?? ""} · Galaxy` : [item.projectName, detail].filter(Boolean).join(" · "),
        keywords: [item.projectName ?? "", detail ?? "", item.kind === "galaxy" ? "Galaxy" : ""],
        current: openId(item),
        currentLabel: "Open",
        icon: finderIcon(kindIcon(item.kind)),
      };
    };
    const byKey = new Map(source.map((item) => [item.key, item]));
    return (
      <ResourceFinder
        open={finder === "chat"}
        onOpenChange={(open) => { setFinder(open ? "chat" : null); if (open) setChatScope("all"); }}
        trigger={trigger}
        title="Find a chat"
        scopeLine={chatScope === "project" && project ? `Every conversation you can open in ${project.label}` : "Every conversation you can open"}
        scopes={project ? [{ value: "all", label: "All Projects" }, { value: "project", label: project.label }] : undefined}
        scope={chatScope}
        onScopeChange={(value) => setChatScope(value === "project" ? "project" : "all")}
        placeholder="Search by chat, Project or Constellation"
        groups={[{ heading: "Recent", items: inScope.slice(0, 8).map(toItem) }]}
        all={inScope.map(toItem)}
        noun={["conversation", "conversations"]}
        emptyText="No matching conversations."
        onSelect={(item) => {
          const target = byKey.get(item.id);
          setFinder(null);
          if (target) go(() => (target.kind === "ask" ? workspace.onOpenAsk(target.id) : workspace.onOpenChat(target.id)))();
        }}
        footer={{ label: "Open All conversations", icon: "arrow", onSelect: () => { setFinder(null); go(workspace.onAllChats)(); } }}
        sheet={touch}
        dataAttr="data-find-chat-finder"
      />
    );
  };

  // Expansion is remembered per user and per Project; the open Project's pages show until collapsed.
  const scope = workspace.storageScope ? `${workspace.storageScope}:` : "";
  const [projectOpenChoice, setProjectOpenChoice] = useScopedChoice(`${scope}project-open:${project?.id ?? "none"}`);
  const projectOpen = Boolean(project) && projectOpenChoice !== false;
  const section = project?.section ?? null;
  const onMorePage = Boolean(section && MORE_SECTIONS.includes(section));
  const [moreChoice, setMoreOpen] = useScopedChoice(`${scope}project-more-open:${(project ?? props.lastProject)?.id ?? "none"}`);
  const moreOpen = moreChoice === true || onMorePage;
  const orgActive = Boolean(active.users || active.accessLevels || active.adminPipelines);
  const [orgChoice, setOrgOpen] = useScopedChoice(`${scope}organization-open`);
  const orgOpen = orgChoice === true || orgActive;

  // The current Project's latest chats sit under its Chats row (open by default while one of them is shown).
  const projectChats = project
    ? conversations.filter((item) => item.kind === "constellation" && item.projectId === project.id)
    : [];
  const shownProjectChats = projectChats.slice(0, PROJECT_CHAT_LIMIT);
  const activeChatInProject = Boolean(project && workspace.activeChatId && projectChats.some((item) => item.id === workspace.activeChatId));
  const [chatsChoice, setChatsOpen] = useScopedChoice(`${scope}project-chats-open:${project?.id ?? "none"}`);
  const chatsOpen = shownProjectChats.length > 0 && (chatsChoice ?? activeChatInProject);
  const nestedVisible = Boolean(project) && projectOpenChoice !== false && chatsOpen;
  const shownUnderProjectKeys = new Set<string>(!rail && nestedVisible ? shownProjectChats.map((item) => item.key) : []);

  // One current row: the open conversation (under its Project's Chats, else in Recent) wins; its section and Project are parents.
  const recent = conversations.filter((item) => !shownUnderProjectKeys.has(item.key)).slice(0, RECENT_LIMIT);
  const shownUnderProject = shownUnderProjectKeys;
  const nestedSelectedKey = projectOpen && chatsOpen ? shownProjectChats.find((item) => item.id === workspace.activeChatId)?.key ?? null : null;
  const recentMatchKey = recent.find((item) => (item.kind === "ask" ? item.id === workspace.activeAskId : item.id === workspace.activeChatId))?.key ?? null;
  const galaxyRowCurrent = Boolean(project && projectOpen && project.showGalaxy && workspace.activeChatId
    && workspace.recent.some((item) => item.kind === "galaxy" && item.id === workspace.activeChatId && item.projectId === project.id));
  const recentSelectedKey = nestedSelectedKey || galaxyRowCurrent || (recentMatchKey && shownUnderProject.has(recentMatchKey)) ? null : recentMatchKey;
  const conversationSelected = Boolean(nestedSelectedKey || recentMatchKey);
  const inChat = Boolean(workspace.activeChatId);
  const sectionMatch = (target: ProjectNavSection | ProjectNavSection[]) => Boolean(section && (Array.isArray(target) ? target : [target]).includes(section));
  const sectionState = (target: ProjectNavSection | ProjectNavSection[]): RowState => {
    if (!sectionMatch(target)) return "idle";
    return inChat && conversationSelected ? "ancestor" : "selected";
  };
  // Overview, or a Project view without a row of its own, makes the Project row current.
  const knownSections: ProjectNavSection[] = ["galaxy", "constellations", "chats", "dashboard", ...MORE_SECTIONS];
  const projectRowState: RowState = !project ? "idle" : (!section || section === "overview" || !knownSections.includes(section)) && !inChat ? "selected" : "ancestor";
  const homeState: RowState = active.home && !workspace.allChatsActive ? (recentSelectedKey ? "ancestor" : "selected") : "idle";

  // The same number of Project rows everywhere, in the given (stable) order. The current Project opens in
  // place; it is only moved when it was not among the visible rows (then it is inserted at the top).
  const firstRows = workspace.projects.slice(0, SIDEBAR_PROJECT_ROWS);
  const listed = project && !firstRows.some((entry) => entry.id === project.id)
    ? [{ id: project.id, name: project.label }, ...firstRows.slice(0, SIDEBAR_PROJECT_ROWS - 1)]
    : firstRows;
  // Keep the current Project's row in view after switching Projects (the list never scrolls it away).
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!project?.id) return;
    const frame = window.requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>("[data-sidebar-active-project]")?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [project?.id]);
  const childrenId = `${id}-project-pages`;
  const projectChatsId = `${id}-project-chats`;

  // Conversation management (progressive disclosure: one ⋯ menu per conversation row).
  const [renaming, setRenaming] = useState<{ key: string; value: string; error: string | null } | null>(null);
  type RecentItem = SidebarWorkspace["recent"][number];
  const focusRow = (key: string) => window.requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-sidebar-conversation="${CSS.escape(key)}"] > button`)?.focus();
  });
  const renameFor = (item: RecentItem) => (renaming?.key === item.key && workspace.onRenameConversation ? {
    value: renaming.value,
    error: renaming.error,
    onChange: (value: string) => setRenaming({ key: item.key, value, error: null }),
    onCommit: () => {
      const title = renaming.value.trim();
      const error = title ? workspace.onRenameConversation!({ id: item.id, kind: item.kind }, title) : "Enter a name.";
      if (error) { setRenaming({ ...renaming, error }); return; }
      setRenaming(null);
      focusRow(item.key);
    },
    onCancel: () => { setRenaming(null); focusRow(item.key); },
    onBlur: () => {
      const title = renaming.value.trim();
      if (title && title !== item.title) {
        const error = workspace.onRenameConversation!({ id: item.id, kind: item.kind }, title);
        if (error) { setRenaming({ ...renaming, error }); return; }
      }
      setRenaming(null);
    },
  } : undefined);
  const actionsFor = (item: RecentItem) => {
    if (!workspace.onRenameConversation || item.kind === "galaxy") return undefined;
    const target = { id: item.id, kind: item.kind };
    const items: NonNullable<Parameters<typeof SidebarRow>[0]["actions"]>["items"] = [
      { key: "rename", label: "Rename", icon: <Pencil size={14} aria-hidden />, onSelect: () => window.setTimeout(() => setRenaming({ key: item.key, value: item.title, error: null }), 0) },
    ];
    if (workspace.onDeleteConversation && (workspace.canDeleteConversation?.(target) ?? false)) {
      items.push({ key: "delete", label: item.kind === "ask" ? "Delete conversation…" : "Delete chat…", icon: <Trash2 size={14} aria-hidden />, onSelect: () => window.setTimeout(() => workspace.onDeleteConversation!(target), 0), destructive: true, separatorBefore: true, opensDialog: true });
    }
    return { label: `Actions for ${item.title}`, items };
  };
  const moreId = `${id}-project-more`;
  const orgId = `${id}-organization`;
  const projectsLabelId = `${id}-projects-label`;
  const recentLabelId = `${id}-recent-label`;
  const panel = (kind: UnifiedPanelKind) => ({ expanded: props.openPanel === kind, controls: props.panelIds[kind] });
  const searchFor = (kind: UnifiedPanelKind, label: string, count: number) => count > 0 && !touch
    ? { label, open: props.openPanel === kind, controls: props.panelIds[kind], onOpen: (trigger: HTMLElement) => props.onTogglePanel(kind, trigger) }
    : undefined;

  if (rail) {
    // The same destinations as icons. Projects opens Find a Project; the open conversation's section is current.
    const railState = (target: ProjectNavSection | ProjectNavSection[]): RowState => (sectionMatch(target) ? "selected" : "idle");
    const recentItems: RailMenuItem[] = recent.map((item) => ({
      key: item.key,
      label: item.title,
      meta: item.kind === "ask" ? "Ask Luxia" : item.projectName,
      icon: kindIcon(item.kind),
      current: item.key === recentMatchKey,
      onSelect: go(() => (item.kind === "ask" ? workspace.onOpenAsk(item.id) : workspace.onOpenChat(item.id))),
    }));
    const moreItems: RailMenuItem[] = project ? [
      { key: "vidgets", label: "Vidgets", icon: LuxiaVirtualAssistantIcon, current: sectionMatch(["vidgets", "virtual-assistant"]), onSelect: go(() => project.onSection("vidgets")) },
      ...(project.showPipelines ? [{ key: "pipelines", label: "Pipelines", icon: LuxiaPipelineIcon as Icon, current: sectionMatch("pipelines"), onSelect: go(() => project.onSection("pipelines")) }] : []),
      { key: "members", label: "Members & Roles", icon: LuxiaUserPermissionsIcon, current: sectionMatch("members"), onSelect: go(() => project.onSection("members")) },
    ] : [];
    const orgItems: RailMenuItem[] = [
      { key: "users", label: "Users", icon: OrgUsersIcon, current: Boolean(active.users), onSelect: go(props.onUsers) },
      { key: "access-levels", label: "Access Levels", icon: LuxiaUserPermissionsIcon, current: Boolean(active.accessLevels), onSelect: go(props.onAccessLevels) },
      ...(props.canAdministerPipelines ? [{ key: "pipeline-admin", label: "Pipeline Admin", icon: LuxiaPipelineIcon as Icon, current: Boolean(active.adminPipelines), onSelect: go(props.onAdminPipelines) }] : []),
    ];
    return (
      <nav aria-label="Global workspace" className="space-y-0.5 px-2" data-core-ux-workspace-nav="rail" data-unified-sidebar="rail" {...navHold}>
        <SidebarRow rail icon={NewChatIcon} label={project ? `New chat in ${project.label}` : "New chat with Ask Luxia"} onNavigate={go(workspace.onNewChat)} dataGuide="sidebar-new-chat" />
        <SidebarRow rail icon={LuxiaHomeIcon} label="Home" state={active.home && !workspace.allChatsActive ? "selected" : "idle"} onNavigate={go(props.onHome)} />
        {workspace.projects.length > 1 ? (
          <SidebarRow rail icon={FindIcon} label={`Find a Project (${workspace.projects.length})`} opens={panel("projects")} onNavigate={(trigger) => props.onTogglePanel("projects", trigger)} dataGuide="sidebar-projects" dataAttrs={{ "data-sidebar-find-project": "" }} />
        ) : workspace.projects.length === 0 && workspace.canCreateProject ? (
          <SidebarRow rail icon={NewProjectIcon} label="Create your first Project" onNavigate={go(workspace.onNewProject)} dataGuide="sidebar-projects" dataAttrs={{ "data-sidebar-create-first-project": "" }} />
        ) : null}
        {recentItems.length > 0 ? <RailMenu icon={RecentIcon} label="Recent conversations" title="Recent" items={recentItems} active={workspace.allChatsActive}
          footer={{ key: "all", label: "All conversations", icon: LuxiaChatIcon, current: workspace.allChatsActive, onSelect: go(workspace.onAllChats) }} /> : null}
        {project ? (
          <>
            <Divider rail label={project.label} />
            <SidebarRow rail icon={LuxiaProjectsIcon} label={project.label} meta="Project overview" state={projectRowState} onNavigate={go(() => project.onSection("overview"))} />
            {project.showGalaxy ? <SidebarRow rail icon={LuxiaGalaxyIcon} label="Galaxy" meta={project.galaxyReady ? undefined : "ready once documents or data are added"} state={railState("galaxy")} onNavigate={go(() => project.onSection("galaxy"))} /> : null}
            <SidebarRow rail icon={LuxiaConstellationIcon} label="Constellations" state={railState("constellations")} onNavigate={go(() => project.onSection("constellations"))} />
            <SidebarRow rail icon={LuxiaChatIcon} label="Chats" state={railState("chats")} onNavigate={go(() => project.onSection("chats"))} />
            <SidebarRow rail icon={LuxiaDashboardIcon} label="Dashboards" state={railState("dashboard")} onNavigate={go(() => project.onSection("dashboard"))} />
            <RailMenu icon={MoreIcon} label={`More ${project.label} pages`} title="More" items={moreItems} active={moreItems.some((item) => item.current)} />
          </>
        ) : null}
        <Divider rail />
        <SidebarRow rail icon={LuxiaDatasourceIcon} label="Data Sources" state={active.dataSources ? "selected" : "idle"} onNavigate={go(props.onDataSources)} />
        <SidebarRow rail icon={LuxiaToolsGalleryIcon} label="Tools" state={active.tools ? "selected" : "idle"} onNavigate={go(props.onTools)} />
        <SidebarRow rail icon={ExploreIcon} label="Explore Luxia" meta={props.exploreUnread > 0 ? `${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : undefined} ariaLabel={props.exploreUnread > 0 ? `Explore Luxia, ${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : "Explore Luxia"} indicator={props.exploreUnread > 0} state={active.explore ? "selected" : "idle"} onNavigate={go(props.onExplore)} />
        <RailMenu icon={OrgUsersIcon} label="Organization" title="Organization" items={orgItems} active={orgActive} />
      </nav>
    );
  }

  // Model C: one Project workspace (switcher + fixed pages), two finders, Recent, global pages.
  const navProject = project ?? props.lastProject ?? null;
  const isCurrent = Boolean(project);
  const conversationIndex = workspace.conversations ?? workspace.recent;
  const galaxyChatOpen = Boolean(isCurrent && workspace.activeChatId
    && conversationIndex.some((item) => item.kind === "galaxy" && item.id === workspace.activeChatId));
  const constellationChatOpen = Boolean(isCurrent && workspace.activeChatId && !galaxyChatOpen);
  const pageSelected = (target: ProjectNavSection | ProjectNavSection[]) => isCurrent && !inChat && sectionMatch(target);
  const overviewSelected = isCurrent && !inChat && (!section || section === "overview" || !knownSections.includes(section));
  const pageState = (selected: boolean): RowState => (selected ? "selected" : "idle");
  const homeSelected = Boolean(active.home && !workspace.allChatsActive);
  const recentRows = conversations.slice(0, RECENT_LIMIT);
  const navMoreOpen = moreChoice === true || (isCurrent && onMorePage);
  const roleOf = (projectId: string) => workspace.projects.find((entry) => entry.id === projectId)?.role;
  const switcherCaption = navProject
    ? (isCurrent ? roleOf(navProject.id) : ["Last opened", roleOf(navProject.id)].filter(Boolean).join(" · "))
    : `${workspace.projects.length} ${workspace.projects.length === 1 ? "Project" : "Projects"}`;

  return (
    <nav aria-label="Global workspace" className="space-y-0.5 px-3" data-core-ux-workspace-nav="" data-unified-sidebar="" {...navHold}>
      <SidebarRow
        icon={NewChatIcon}
        label="New chat"
        meta={project ? project.label : "Ask Luxia"}
        ariaLabel={project ? `New chat in ${project.label}` : "New chat with Ask Luxia"}
        touch={touch}
        onNavigate={go(workspace.onNewChat)}
        dataGuide="sidebar-new-chat"
      />
      <div data-sidebar-find-chat="">
        {chatFinder(<FinderTriggerRow icon={FindIcon} label="Find a chat" touch={touch} open={finder === "chat"} />)}
      </div>
      <SidebarRow icon={LuxiaHomeIcon} label="Home" touch={touch} state={pageState(homeSelected)} onNavigate={go(props.onHome)} />

      <Divider rail={false} />
      <div role="group" aria-labelledby={projectsLabelId} data-guide="sidebar-projects">
        <GroupLabel
          id={projectsLabelId}
          label="Project"
          action={workspace.canCreateProject ? (
            <button
              type="button"
              onClick={go(workspace.onNewProject)}
              aria-label="New Project"
              title="New Project"
              className={`inline-flex ${touch ? "size-[44px]" : "size-[36px]"} items-center justify-center rounded-[10px] ${FOCUS}`}
              style={{ color: "rgba(255,255,255,0.72)" }}
              data-sidebar-new-project=""
            >
              <Plus size={16} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
        />
        {workspace.projects.length === 0 && !project ? (
          <div className="px-3.5 pb-1.5 pt-0.5">
            <p className="luxia-type-caption" style={{ color: MUTED }}>
              {workspace.canCreateProject ? "No Projects yet. A Project keeps your knowledge and the chats about it together." : "No Projects yet. They appear here once you are invited."}
            </p>
            {workspace.canCreateProject ? (
              <button type="button" onClick={go(workspace.onNewProject)} className={`mt-1 rounded-[6px] luxia-type-caption font-semibold underline-offset-2 hover:underline ${FOCUS}`} style={{ color: "#96dbfb" }} data-sidebar-create-first-project="">
                Create your first Project
              </button>
            ) : null}
          </div>
        ) : (
          <div className="pb-1.5" data-sidebar-find-project="">
            {projectFinder(
              <ProjectSwitcher
                name={navProject ? navProject.label : "Choose a Project"}
                caption={switcherCaption}
                placeholder={!navProject}
                current={isCurrent}
                touch={touch}
                open={finder === "project"}
              />,
            )}
          </div>
        )}
        {navProject ? (
          <div className="space-y-0.5" role="group" aria-label={`${navProject.label} pages`} data-sidebar-project-pages={navProject.id}>
            <SidebarRow icon={OverviewIcon} label="Overview" touch={touch} state={pageState(overviewSelected)} onNavigate={go(() => navProject.onSection("overview"))} ariaLabel={`Overview of ${navProject.label}`} dataAttrs={{ "data-sidebar-section": "overview" }} />
            {navProject.showGalaxy ? (
              <SidebarRow icon={LuxiaGalaxyIcon} label="Galaxy" meta={navProject.galaxyReady ? undefined : "Not ready"} ariaLabel={navProject.galaxyReady ? `Galaxy of ${navProject.label}` : "Galaxy, ready once documents or data are added"} touch={touch} state={pageState(pageSelected("galaxy") || galaxyChatOpen)} onNavigate={go(() => navProject.onSection("galaxy"))} dataAttrs={{ "data-sidebar-section": "galaxy", ...(navProject.galaxyReady ? {} : { "data-sidebar-not-ready": "" }) }} />
            ) : null}
            <SidebarRow icon={LuxiaConstellationIcon} label="Constellations" touch={touch} state={pageState(pageSelected("constellations"))} onNavigate={go(() => navProject.onSection("constellations"))} dataAttrs={{ "data-sidebar-section": "constellations" }} />
            <SidebarRow icon={LuxiaChatIcon} label="Chats" ariaLabel={`Chats in ${navProject.label}`} touch={touch} state={pageState(pageSelected("chats") || constellationChatOpen)} onNavigate={go(() => navProject.onSection("chats"))} dataAttrs={{ "data-sidebar-section": "chats" }} />
            <SidebarRow icon={LuxiaDashboardIcon} label="Dashboards" touch={touch} state={pageState(pageSelected("dashboard"))} onNavigate={go(() => navProject.onSection("dashboard"))} dataAttrs={{ "data-sidebar-section": "dashboard" }} />
            <div data-sidebar-more="">
              <GroupToggle icon={MoreIcon} label="More" touch={touch} open={navMoreOpen} controls={moreId} emphasis={isCurrent && onMorePage && !navMoreOpen} onToggle={() => setMoreOpen(!navMoreOpen)} />
              <div id={moreId} hidden={!navMoreOpen} className="space-y-0.5" role="group" aria-label={`More ${navProject.label} pages`}>
                <SidebarRow icon={LuxiaVirtualAssistantIcon} label="Vidgets" depth={1} touch={touch} state={pageState(pageSelected(["vidgets", "virtual-assistant"]))} onNavigate={go(() => navProject.onSection("vidgets"))} dataAttrs={{ "data-sidebar-section": "vidgets" }} />
                {navProject.showPipelines ? (
                  <SidebarRow icon={LuxiaPipelineIcon} label="Pipelines" depth={1} touch={touch} state={pageState(pageSelected("pipelines"))} onNavigate={go(() => navProject.onSection("pipelines"))} dataAttrs={{ "data-sidebar-section": "pipelines" }} />
                ) : null}
                <SidebarRow icon={LuxiaUserPermissionsIcon} label="Members & Roles" depth={1} touch={touch} state={pageState(pageSelected("members"))} onNavigate={go(() => navProject.onSection("members"))} dataAttrs={{ "data-sidebar-section": "members" }} />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <Divider rail={false} />
      <div role="group" aria-labelledby={recentLabelId} data-guide="sidebar-chats">
        <GroupLabel id={recentLabelId} label="Recent chats" />
        {recentRows.length === 0 ? (
          <p className="px-3.5 pb-1.5 luxia-type-caption" style={{ color: MUTED }}>Your Ask Luxia and Project chats appear here.</p>
        ) : null}
        <div className="space-y-0.5">
          {recentRows.map((item) => (
            <SidebarRow
              key={item.key}
              icon={kindIcon(item.kind)}
              label={item.title}
              meta={item.kind === "ask" ? "Ask Luxia" : item.projectName}
              ariaLabel={`${item.title}, ${item.kind === "ask" ? "Ask Luxia" : `in ${item.projectName}`}`}
              touch={touch}
              state="idle"
              onNavigate={go(() => (item.kind === "ask" ? workspace.onOpenAsk(item.id) : workspace.onOpenChat(item.id)))}
              actions={actionsFor(item)}
              rename={renameFor(item)}
              dataAttrs={{ "data-sidebar-conversation": item.key }}
            />
          ))}
          <SidebarRow icon={RecentIcon} label="All conversations" touch={touch} state={pageState(workspace.allChatsActive)} onNavigate={go(workspace.onAllChats)} dataAttrs={{ "data-sidebar-all-chats": "" }} />
        </div>
      </div>

      <Divider rail={false} />
      <SidebarRow icon={LuxiaDatasourceIcon} label="Data Sources" touch={touch} state={active.dataSources ? "selected" : "idle"} onNavigate={go(props.onDataSources)} />
      <SidebarRow icon={LuxiaToolsGalleryIcon} label="Tools" touch={touch} state={active.tools ? "selected" : "idle"} onNavigate={go(props.onTools)} />
      <SidebarRow
        icon={ExploreIcon}
        label="Explore Luxia"
        touch={touch}
        indicator={props.exploreUnread > 0}
        ariaLabel={props.exploreUnread > 0 ? `Explore Luxia, ${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : undefined}
        state={active.explore ? "selected" : "idle"}
        onNavigate={go(props.onExplore)}
      />
      <div data-sidebar-organization="">
        <GroupToggle icon={OrgUsersIcon} label="Organization" touch={touch} open={orgOpen} controls={orgId} emphasis={orgActive && !orgOpen} onToggle={() => setOrgOpen(!orgOpen)} />
        <div id={orgId} hidden={!orgOpen} className="space-y-0.5" role="group" aria-label="Organization">
          <SidebarRow icon={OrgUsersIcon} label="Users" depth={1} touch={touch} state={active.users ? "selected" : "idle"} onNavigate={go(props.onUsers)} />
          <SidebarRow icon={LuxiaUserPermissionsIcon} label="Access Levels" depth={1} touch={touch} state={active.accessLevels ? "selected" : "idle"} onNavigate={go(props.onAccessLevels)} />
          {props.canAdministerPipelines ? (
            <SidebarRow icon={LuxiaPipelineIcon} label="Pipeline Admin" depth={1} touch={touch} state={active.adminPipelines ? "selected" : "idle"} onNavigate={go(props.onAdminPipelines)} />
          ) : null}
        </div>
      </div>
    </nav>
  );
}
