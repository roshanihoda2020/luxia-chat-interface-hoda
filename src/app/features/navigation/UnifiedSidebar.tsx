import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Compass, History, LayoutGrid, MoreHorizontal, Plus, Search, SquarePen, Users, WandSparkles } from "lucide-react";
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
 * Simplified Core UX · Left Sidebar v3.1 (preview). Three zones: start and find (fixed), where I work
 * (the only part that scrolls: Your Projects, or the current Project's pages, then Recent chats) and the
 * library and account (fixed). Browsing happens in the owner's original Secondary Sidebar (the › on a
 * collection row, Find a chat, All Projects); the PROJECT header opens a small quick switch in the same
 * dark language. Exactly one row is filled: the most specific visible place.
 */

export type WorkspaceChatKind = "ask" | "galaxy" | "constellation";

export interface SidebarWorkspace {
  /** Accessible, non-archived Projects, A–Z. */
  projects: { id: string; name: string; role?: string }[];
  /** Projects this user opened, most recent first (Recently opened). */
  recentProjectIds?: string[];
  /** Projects this user pinned (the existing Home pin preference). */
  pinnedProjectIds?: string[];
  /** Where switching to a Project resumes ("Chat name 01", "Constellations"); undefined = Overview. */
  /** Per-user key prefix for remembered state. */
  storageScope?: string;
  /** Recent conversations of every kind, most recent first. */
  recent: { key: string; id: string; title: string; kind: WorkspaceChatKind; projectId?: string; projectName?: string; pinned?: boolean; draft?: boolean }[];
  /** Every conversation this user can open (Find a chat), newest first. `at` = last activity (ms). */
  conversations?: { key: string; id: string; title: string; kind: WorkspaceChatKind; projectId?: string; projectName?: string; detail?: string; at?: number }[];
  activeChatId: string | null;
  activeAskId: string | null;
  /** The All conversations view is open. */
  allChatsActive: boolean;
  /** The Projects page (All Projects) is open. */
  projectsPageActive?: boolean;
  canCreateProject: boolean;
  onOpenProject: (projectId: string) => void;
  onOpenChat: (chatId: string) => void;
  onOpenAsk: (conversationId: string) => void;
  onNewProject: () => void;
  onNewChat: () => void;
  onAllChats: () => void;
  /** Opens the existing Projects page. */
  onAllProjects?: () => void;
  onRenameConversation?: (item: { id: string; kind: WorkspaceChatKind }, title: string) => string | null;
  onTogglePinConversation?: (item: { id: string; kind: WorkspaceChatKind }) => void;
  onDeleteConversation?: (item: { id: string; kind: WorkspaceChatKind }) => void;
  canDeleteConversation?: (item: { id: string; kind: WorkspaceChatKind }) => boolean;
}

type Icon = (props: LuxiaIconProps) => ReactElement;
export type UnifiedPanelKind = "projects" | "findchat" | "constellations" | "chats" | "dashboard" | "vidgets" | "pipelines";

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
  mode: "full" | "rail" | "drawer";
  active: { home?: boolean; dataSources?: boolean; tools?: boolean; explore?: boolean; users?: boolean; accessLevels?: boolean; adminPipelines?: boolean };
  exploreUnread: number;
  canAdministerPipelines: boolean;
  /** The open Secondary Sidebar panel. */
  openPanel: UnifiedPanelKind | null;
  /** The open panel lists the item the user is on (it then carries the one selected row). */
  openPanelShowsCurrent: boolean;
  /** DOM id of each panel (aria-controls). */
  panelIds: Record<UnifiedPanelKind, string>;
  /** Opens (or closes) a Secondary Sidebar panel; `query` pre-fills its search. */
  onTogglePanel: (kind: UnifiedPanelKind, trigger: HTMLElement | null, query?: string) => void;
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

const RECENT_MAX = 5;
const SHORTLIST_MAX = 5;
const STORAGE = "luxia-sidebar-unified:v1:";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]";
const TEXT = "rgba(255,255,255,0.74)";
const MUTED = "rgba(255,255,255,0.5)";
const OVERLINE = "rgba(150,219,251,0.65)";

/** A remembered on/off choice whose key can change (per user). `null` until the user chooses. "session" keeps it
 * for the browser session only (a new session starts from the default). */
function useScopedChoice(key: string, scope: "local" | "session" = "local"): [boolean | null, (next: boolean) => void] {
  const store = () => (scope === "session" ? window.sessionStorage : window.localStorage);
  const read = (k: string): boolean | null => {
    try {
      const saved = store().getItem(STORAGE + k);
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
    try { store().setItem(STORAGE + key, next ? "1" : "0"); } catch { /* prototype only */ }
  }];
}

/** Compact rows below 800 px of viewport height (so Organization keeps its place on short laptops). */
function useCompactHeight() {
  const read = () => (typeof window === "undefined" ? false : window.innerHeight < 800);
  const [compact, setCompact] = useState(read);
  useEffect(() => {
    const onResize = () => setCompact(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return compact;
}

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

function kindIcon(kind: WorkspaceChatKind): Icon {
  if (kind === "ask") return AskIcon;
  if (kind === "galaxy") return LuxiaGalaxyIcon;
  return LuxiaChatIcon;
}

/** Similar names keep their distinguishing end: "Market Research… Q3 2025" (only when two visible names collide). */
function distinguishNames(names: string[]): string[] {
  const PREFIX = 16;
  return names.map((name, index) => {
    if (name.length <= 26) return name;
    const head = name.slice(0, PREFIX).toLowerCase();
    const collides = names.some((other, j) => j !== index && other.slice(0, PREFIX).toLowerCase() === head);
    if (!collides) return name;
    const tail = name.slice(-9).trim();
    return `${name.split(/[–—-]/)[0].trim().slice(0, 18).trim()}… ${tail}`;
  });
}

type RowState = "selected" | "ancestor" | "idle";

/**
 * The one sidebar row. The label navigates; an optional › opens the row's Secondary Sidebar panel
 * (original grammar); an optional ⋯ holds actions; an optional chevron toggles children.
 */
function SidebarRow({
  icon: RowIcon,
  label,
  meta,
  metaStrong,
  state = "idle",
  depth = 0,
  rail = false,
  height,
  indicator = false,
  ariaLabel,
  title,
  expanded,
  controls,
  keyShortcuts,
  onNavigate,
  panel,
  disclosure,
  actions,
  rename,
  dataGuide,
  dataAttrs,
}: {
  icon: Icon;
  label: string;
  meta?: string;
  /** Meta in white (the Draft marker). */
  metaStrong?: boolean;
  state?: RowState;
  depth?: 0 | 1;
  rail?: boolean;
  height: number;
  indicator?: boolean;
  ariaLabel?: string;
  title?: string;
  /** For a row that opens a panel itself (Find a chat): its state and the panel it controls. */
  expanded?: boolean;
  controls?: string;
  /** aria-keyshortcuts for a row with a keyboard shortcut (Find a chat). */
  keyShortcuts?: string;
  onNavigate: (trigger: HTMLElement) => void;
  /** The › that opens this row's Secondary Sidebar panel. */
  panel?: { label: string; open: boolean; controls: string; onToggle: (trigger: HTMLElement) => void };
  disclosure?: { expanded: boolean; controls: string; label: string; onToggle: () => void };
  actions?: { label: string; items: { key: string; label: string; icon: ReactNode; onSelect: () => void; destructive?: boolean; separatorBefore?: boolean; opensDialog?: boolean }[] };
  rename?: { value: string; error: string | null; onChange: (value: string) => void; onCommit: () => void; onCancel: () => void; onBlur?: () => void };
  dataGuide?: string;
  dataAttrs?: Record<string, string>;
}) {
  const selected = state === "selected";
  const strong = selected || state === "ancestor";
  const menuOpensDialog = useRef(false);
  const iconColor = strong ? "white" : "rgba(255,255,255,0.6)";
  const textColor = selected ? "white" : state === "ancestor" ? "rgba(255,255,255,0.95)" : TEXT;
  const name = ariaLabel ?? (meta ? `${label}, ${meta}` : label);
  const pad = depth === 1 ? "pl-[38px]" : "pl-2.5";
  const slotW = height >= 44 ? "w-[44px]" : "w-[28px]";
  if (rail) {
    return (
      <Tooltip delayDuration={250}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(event) => (panel ? panel.onToggle(event.currentTarget) : onNavigate(event.currentTarget))}
            aria-label={panel ? panel.label : name}
            aria-description={panel ? `${panel.open ? "Hides" : "Shows"} the ${panel.label} panel` : undefined}
            aria-current={selected ? "page" : undefined}
            aria-expanded={panel?.open}
            aria-controls={panel?.controls}
            data-guide={dataGuide}
            data-sidebar-row=""
            data-selected={selected ? "" : undefined}
            className={`luxia-sidebar-row flex w-full items-center justify-center rounded-[8px] ${FOCUS}`}
            style={{ height }}
            {...dataAttrs}
          >
            <span className="relative" aria-hidden>
              <RowIcon size={18} color={iconColor} />
              {indicator ? <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: "#96dbfb" }} /> : null}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10} data-sidebar-tooltip="">{title ?? (meta ? `${label} · ${meta}` : label)}</TooltipContent>
      </Tooltip>
    );
  }
  if (rename) {
    return (
      <div className={`luxia-sidebar-row relative flex min-w-0 items-center gap-2.5 rounded-[8px] ${pad} pr-2`} style={{ height }} data-sidebar-row="" data-depth={depth} data-sidebar-renaming="" {...dataAttrs}>
        <span className="relative flex-shrink-0" aria-hidden><RowIcon size={18} color="white" /></span>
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
          className="h-[28px] min-w-0 flex-1 rounded-[6px] border bg-transparent px-2 luxia-type-nav-item outline-none focus-visible:ring-2 focus-visible:ring-[#96dbfb]"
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
      className="luxia-sidebar-row group/row relative flex min-w-0 items-center rounded-[8px]"
      style={{ height }}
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
        aria-expanded={expanded}
        aria-controls={controls}
        aria-keyshortcuts={keyShortcuts}
        title={title ?? (meta ? `${label} · ${meta}` : label)}
        data-guide={dataGuide}
        className={`flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-[8px] text-left ${pad} ${panel || disclosure || actions ? "pr-1" : "pr-2.5"} ${FOCUS}`}
      >
        <span className="relative flex-shrink-0" aria-hidden>
          <RowIcon size={18} color={iconColor} />
          {indicator ? (
            <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: "#96dbfb", boxShadow: "0 0 0 2px #110B24" }} data-nav-indicator="" />
          ) : null}
        </span>
        <span className={`min-w-0 flex-1 truncate luxia-type-nav-item ${strong ? "font-semibold" : ""}`} style={{ color: textColor }}>{label}</span>
        {meta ? (
          <span aria-hidden className={`ml-1 max-w-[42%] flex-shrink truncate text-right luxia-type-caption ${actions ? "group-hover/row:invisible group-focus-within/row:invisible" : ""}`} style={{ color: metaStrong ? "rgba(255,255,255,0.92)" : MUTED, fontWeight: metaStrong ? 600 : undefined }}>{meta}</span>
        ) : null}
      </button>
      {panel ? (
        <button
          type="button"
          onClick={(event) => panel.onToggle(event.currentTarget)}
          aria-label={`${panel.open ? "Hide" : "Show"} ${panel.label} panel`}
          aria-expanded={panel.open}
          aria-controls={panel.controls}
          title={panel.open ? `Hide ${panel.label} panel` : "Browse in side panel"}
          className={`inline-flex h-full ${slotW} flex-shrink-0 items-center justify-center rounded-[8px] ${FOCUS}`}
          style={{ color: panel.open ? "white" : "rgba(255,255,255,0.5)" }}
          data-sidebar-panel-toggle={panel.label}
        >
          {panel.open ? <ChevronLeft size={16} strokeWidth={2} aria-hidden /> : <ChevronRight size={16} strokeWidth={2} aria-hidden />}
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
          className={`inline-flex h-full ${slotW} flex-shrink-0 items-center justify-center rounded-[8px] ${FOCUS}`}
          style={{ color: "rgba(255,255,255,0.6)" }}
          data-sidebar-disclosure=""
        >
          <ChevronRight size={16} strokeWidth={2} aria-hidden style={{ transform: disclosure.expanded ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
        </button>
      ) : null}
      {actions ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={actions.label}
              className={`absolute right-0.5 top-1/2 flex ${height >= 44 ? "h-11 w-11" : "h-7 w-7"} -translate-y-1/2 items-center justify-center rounded-[8px] opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 data-[state=open]:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ${FOCUS}`}
              style={{ color: "rgba(255,255,255,0.85)" }}
              data-sidebar-row-actions=""
            >
              <MoreHorizontal size={16} strokeWidth={STROKE} aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={height >= 44 ? "bottom" : "right"} align={height >= 44 ? "end" : "start"} sideOffset={height >= 44 ? 4 : 8} className="min-w-[188px]" data-sidebar-row-menu=""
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

/** Rail: one icon that opens a short menu (Organization). */
function RailMenu({ icon: MenuIcon, label, title, items, active, height }: { icon: Icon; label: string; title: string; items: RailMenuItem[]; active: boolean; height: number }) {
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
              className={`luxia-sidebar-row flex w-full items-center justify-center rounded-[8px] ${FOCUS}`}
              style={{ height }}
            >
              <span className="relative" aria-hidden>
                <MenuIcon size={18} color={active ? "white" : "rgba(255,255,255,0.6)"} />
                <ChevronRight size={9} strokeWidth={2.5} className="absolute -right-2.5 top-1/2 -translate-y-1/2" style={{ color: "rgba(255,255,255,0.5)" }} data-rail-menu-caret="" />
              </span>
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>{title}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="right" align="end" sideOffset={10} className="w-[min(280px,calc(100vw-96px))]" data-sidebar-rail-menu-content={title}>
        <DropdownMenuLabel className="luxia-type-overline-form" style={{ color: "var(--luxia-text-secondary)" }}>{title}</DropdownMenuLabel>
        {items.map((item) => (
          <DropdownMenuItem key={item.key} onSelect={item.onSelect} aria-current={item.current ? "page" : undefined} data-rail-menu-item={item.key}>
            <item.icon size={16} color="var(--luxia-brand-primary)" />
            <span className={`min-w-0 flex-1 truncate ${item.current ? "font-bold" : ""}`}>{item.label}</span>
            {item.current ? <Check size={14} aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A group without a page of its own (Organization): the whole row toggles, chevron on the right. */
function GroupToggle({ icon: GroupIcon, label, open, controls, onToggle, height, emphasis }: { icon: Icon; label: string; open: boolean; controls: string; onToggle: () => void; height: number; emphasis: boolean }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      className={`luxia-sidebar-row flex w-full min-w-0 items-center gap-2.5 rounded-[8px] pl-2.5 pr-0 text-left ${FOCUS}`}
      style={{ height }}
      data-sidebar-group-toggle=""
    >
      <GroupIcon size={18} color={emphasis ? "white" : "rgba(255,255,255,0.6)"} />
      <span className={`min-w-0 flex-1 truncate luxia-type-nav-item ${emphasis ? "font-semibold" : ""}`} style={{ color: emphasis ? "rgba(255,255,255,0.95)" : TEXT }}>{label}</span>
      <span className={`inline-flex h-full ${height >= 44 ? "w-[44px]" : "w-[28px]"} flex-shrink-0 items-center justify-center`} style={{ color: "rgba(255,255,255,0.6)" }} aria-hidden>
        <ChevronRight size={16} strokeWidth={2} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
      </span>
    </button>
  );
}

/** Section overline (YOUR PROJECTS / PROJECT / RECENT CHATS): the original cyan tint, AA at 0.65. */
function Overline({ id, label, action, compact }: { id: string; label: string; action?: ReactNode; compact: boolean }) {
  return (
    <div className={`${compact ? "mt-1.5" : "mt-2"} flex min-h-5 items-center gap-1 pl-2.5 pr-1`}>
      <span id={id} className="min-w-0 flex-1 truncate text-[11px] font-bold uppercase leading-4 tracking-[0.12em]" style={{ color: OVERLINE }} data-sidebar-overline="">{label}</span>
      {action}
    </div>
  );
}

/** The PROJECT header: names the current Project and opens the quick switch. A plain row, not a box. */
const ProjectHeader = forwardRef<HTMLButtonElement, { name: string; role?: string; open: boolean; height: number } & ButtonHTMLAttributes<HTMLButtonElement>>(
  function ProjectHeader({ name, role, open, height, className: _ignored, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        {...rest}
        aria-haspopup="dialog"
        aria-label={`Current Project: ${name}${role ? `, ${role}` : ""}. Switch Project`}
        title={`${name} · Switch Project`}
        className={`luxia-sidebar-row flex w-full min-w-0 items-center gap-2.5 rounded-[8px] pl-2.5 pr-2 text-left ${FOCUS}`}
        // Compact (below 800 px height): 40 px, so the header and all eight pages fit at 1280×720 (F12).
        style={{ minHeight: height <= 32 ? 40 : Math.max(height + 8, 44) }}
        data-sidebar-switcher=""
        data-sidebar-active-project=""
      >
        <span aria-hidden className="flex-shrink-0"><LuxiaProjectsIcon size={18} color="white" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-nav-item font-semibold" style={{ color: "white" }} data-sidebar-switcher-name="">{name}</span>
          {role ? <span className="block truncate luxia-type-caption" style={{ color: "rgba(255,255,255,0.56)" }}>{role}</span> : null}
        </span>
        <ChevronsUpDown size={16} strokeWidth={STROKE} aria-hidden style={{ color: open ? "white" : "rgba(255,255,255,0.56)", flexShrink: 0 }} />
      </button>
    );
  },
);

/** Rail: the Project icon (names the Project on hover and focus; opens the quick switch). */
const RailProjectTile = forwardRef<HTMLButtonElement, { name: string; role?: string; open: boolean; height: number } & ButtonHTMLAttributes<HTMLButtonElement>>(
  function RailProjectTile({ name, role, open, height, className: _ignored, ...rest }, ref) {
    return (
      <Tooltip delayDuration={250}>
        <TooltipTrigger asChild>
          <button
            ref={ref}
            type="button"
            {...rest}
            aria-haspopup="dialog"
            aria-label={`Current Project: ${name}${role ? `, ${role}` : ""}. Switch Project`}
            className={`luxia-sidebar-row flex w-full items-center justify-center rounded-[8px] ${FOCUS}`}
            style={{ height }}
            data-sidebar-switcher=""
            data-sidebar-active-project=""
          >
            <LuxiaProjectsIcon size={18} color={open ? "white" : "rgba(255,255,255,0.92)"} />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10} data-sidebar-tooltip="">{`${name}${role ? ` · ${role}` : ""} — Switch Project`}</TooltipContent>
      </Tooltip>
    );
  },
);

/** Relative time for captions ("3h", "Mon", "14 Nov"). */
/** Review M5: the shortcut hint names the platform's key (⌘K on Apple devices, Ctrl K elsewhere). */
const FIND_SHORTCUT = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K";

export function relativeTime(at: number | undefined, now = Date.now()): string {
  if (!at) return "";
  const diff = now - at;
  if (diff < 60_000) return "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  if (diff < 7 * 86_400_000) return new Date(at).toLocaleDateString("en-GB", { weekday: "short" });
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function UnifiedSidebar(props: UnifiedSidebarProps) {
  const { workspace, project, mode, active, openPanel } = props;
  const id = useId();
  const rail = mode === "rail";
  const touch = mode === "drawer";
  const compact = useCompactHeight();
  const rowH = touch ? 44 : compact ? 32 : 36;
  const go = (run: () => void) => () => { run(); props.onNavigated(); };

  // Rows never move while the user is in the sidebar (pointer or keyboard focus).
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
    // Keyboard (v3.1): ↑/↓ move between rows, → opens a row's panel, Shift+F10 opens a row's ⋯ menu.
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [role=menu]")) return;
      const nav = event.currentTarget;
      const row = target.closest<HTMLElement>("[data-sidebar-row]");
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const items = [...nav.querySelectorAll<HTMLElement>("[data-sidebar-row] > button:first-of-type, button[data-sidebar-row], [data-sidebar-switcher], [data-sidebar-group-toggle], [data-sidebar-rail-menu]")]
          .filter((item, index, all) => item.getClientRects().length > 0 && all.indexOf(item) === index);
        const current = items.findIndex((item) => item === target || item.contains(target) || (row !== null && row.contains(item) && row.contains(target)));
        const next = items[event.key === "ArrowDown" ? Math.min(items.length - 1, current + 1) : Math.max(0, current - 1)];
        if (next) { event.preventDefault(); next.focus(); }
        return;
      }
      if (event.key === "ArrowRight" && row) {
        const toggle = row.querySelector<HTMLElement>("[data-sidebar-panel-toggle]");
        if (toggle && toggle.getAttribute("aria-expanded") !== "true") { event.preventDefault(); toggle.click(); }
        return;
      }
      if (event.key === "F10" && event.shiftKey && row) {
        const more = row.querySelector<HTMLElement>("[data-sidebar-row-actions]");
        if (more) { event.preventDefault(); more.focus(); more.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" })); }
      }
    },
    onPointerEnter: () => setPointerInside(true),
    onPointerLeave: () => setPointerInside(false),
    onFocus: () => setFocusInside(true),
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusInside(false);
    },
  };

  // Quick switch: recently opened and pinned Projects; its search covers every accessible Project and
  // hands off to the original Projects panel ("See all N matches").
  const [quickOpen, setQuickOpen] = useState(false);
  const headerRef = useRef<HTMLButtonElement | null>(null);
  const byId = new Map(workspace.projects.map((entry) => [entry.id, entry]));
  const roleOf = (projectId: string) => byId.get(projectId)?.role;
  const projectItem = (entry: { id: string; name: string; role?: string }): FinderItem => {
    return {
      id: entry.id,
      label: entry.name,
      detail: entry.role || undefined,
      current: project?.id === entry.id,
      currentLabel: "",
      icon: <LuxiaProjectsIcon size={16} color="currentColor" />,
    };
  };
  const recentIds = [...new Set(workspace.recentProjectIds ?? [])].filter((projectId) => byId.has(projectId)).slice(0, 5);
  const pinnedIds = (workspace.pinnedProjectIds ?? []).filter((projectId) => byId.has(projectId) && !recentIds.includes(projectId)).slice(0, 3);
  const quickSwitch = (trigger: ReactElement) => (
    <ResourceFinder
      open={quickOpen}
      onOpenChange={(next) => {
        // v3.1 §3: opening the quick switch closes the Projects panel first (never both at once).
        if (next && openPanel === "projects") props.onTogglePanel("projects", headerRef.current);
        setQuickOpen(next);
      }}
      trigger={trigger}
      tone="dark"
      compactHeader
      title="Switch Project"
      scopeLine={`${workspace.projects.length} ${workspace.projects.length === 1 ? "Project" : "Projects"} you're a member of`}
      placeholder="Switch Project"
      groups={[
        { heading: "Recently opened", items: recentIds.map((projectId) => projectItem(byId.get(projectId)!)) },
        { heading: "Pinned", items: pinnedIds.map((projectId) => projectItem(byId.get(projectId)!)) },
      ]}
      all={workspace.projects.map(projectItem)}
      resultLimit={8}
      matchPhrase
      noun={["Project", "Projects"]}
      emptyText="No matching Projects."
      emptyAllText="No Projects yet."
      onSelect={(item) => { setQuickOpen(false); go(() => workspace.onOpenProject(item.id))(); }}
      footers={(query, total) => [
        query
          ? { key: "all", label: `See all ${total} ${total === 1 ? "match" : "matches"}`, icon: "arrow" as const, onSelect: () => { setQuickOpen(false); props.onTogglePanel("projects", headerRef.current, query); } }
          : { key: "all", label: "Browse all Projects", meta: String(workspace.projects.length), icon: "arrow" as const, onSelect: () => { setQuickOpen(false); props.onTogglePanel("projects", headerRef.current); } },
        ...(workspace.canCreateProject ? [{ key: "new", label: "New Project", icon: "plus" as const, onSelect: () => { setQuickOpen(false); go(workspace.onNewProject)(); } }] : []),
      ]}
      sheet={touch}
      side={rail ? "right" : "bottom"}
      width={rail ? 300 : 264}
      dataAttr="data-quick-project-switch"
    />
  );

  const scope = workspace.storageScope ? `${workspace.storageScope}:` : "";
  const section = project?.section ?? null;
  const orgActive = Boolean(active.users || active.accessLevels || active.adminPipelines);
  // Review M3: an opened Organization group lasts for the session only, so it never keeps pushing Recent chats
  // and the lower Project pages out on later visits. It still opens by itself on Organization pages.
  const [orgChoice, setOrgOpen] = useScopedChoice(`${scope}organization-open`, "session");
  const orgOpen = orgChoice === true || orgActive;
  const inChat = Boolean(workspace.activeChatId);
  const sectionMatch = (target: ProjectNavSection | ProjectNavSection[]) => Boolean(section && (Array.isArray(target) ? target : [target]).includes(section));
  const knownSections: ProjectNavSection[] = ["galaxy", "constellations", "chats", "dashboard", "vidgets", "virtual-assistant", "pipelines", "members"];

  // Conversation management (one ⋯ menu per conversation row).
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
  const orgId = `${id}-organization`;
  const projectsLabelId = `${id}-projects-label`;
  const recentLabelId = `${id}-recent-label`;

  // One filled row: the most specific visible place.
  const isCurrent = Boolean(project);
  const conversationIndex = workspace.conversations ?? workspace.recent;
  const galaxyChatOpen = Boolean(isCurrent && inChat && conversationIndex.some((item) => item.kind === "galaxy" && item.id === workspace.activeChatId));
  const constellationChatOpen = Boolean(isCurrent && inChat && !galaxyChatOpen);
  const panelCarries = (kind: UnifiedPanelKind) => openPanel === kind && props.openPanelShowsCurrent;
  // Find a chat lists the open conversation too: it then carries the one filled row.
  const findCarries = openPanel === "findchat" && props.openPanelShowsCurrent;
  const recentKeyOfCurrent = workspace.activeChatId ? `chat:${workspace.activeChatId}` : workspace.activeAskId ? `ask:${workspace.activeAskId}` : null;
  const pageState = (row: { section: ProjectNavSection | ProjectNavSection[]; panel?: UnifiedPanelKind; chat?: boolean }): RowState => {
    const onPage = isCurrent && !inChat && sectionMatch(row.section);
    const ownsChat = row.chat && (row.section === "galaxy" ? galaxyChatOpen : constellationChatOpen);
    if (!onPage && !ownsChat) return "idle";
    if (row.panel && panelCarries(row.panel)) return "ancestor";
    if (ownsChat && (recentListed || findCarries)) return "ancestor";
    return "selected";
  };
  const overviewState: RowState = isCurrent && !inChat && (!section || section === "overview" || !knownSections.includes(section)) ? "selected" : "idle";
  const homeSelected = Boolean(active.home && !workspace.allChatsActive && !workspace.projectsPageActive);

  // Recent chats fit the height that is left (never a clipped header; fewer than 2 rows → one row).
  const midRef = useRef<HTMLDivElement | null>(null);
  const aboveRef = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState<number>(RECENT_MAX);
  const [overflowBelow, setOverflowBelow] = useState(false);
  useLayoutEffect(() => {
    const mid = midRef.current;
    const above = aboveRef.current;
    if (!mid || !above || rail) return;
    const measure = () => {
      const label = compact ? 26 : 28; // the Recent chats overline (margin + line)
      // Where the content above ends (getBoundingClientRect includes its first overline's collapsed margin).
      const aboveBottom = above.getBoundingClientRect().bottom - mid.getBoundingClientRect().top + mid.scrollTop;
      const room = mid.clientHeight - aboveBottom - label - 8;
      // n rows take n × rowH plus 2 px between them.
      setFit(Math.max(0, Math.min(RECENT_MAX, Math.floor((room + 2) / (rowH + 2)))));
      setOverflowBelow(mid.scrollHeight - mid.scrollTop - mid.clientHeight > 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(mid);
    observer.observe(above);
    mid.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); mid.removeEventListener("scroll", measure); };
  }, [rail, rowH, compact, project?.id, workspace.projects.length]);
  const recentCount = touch ? (fit >= 2 ? Math.min(fit, 3) : 0) : fit >= 2 ? fit : 0;
  const recentRows = conversations.slice(0, recentCount);
  // The rail shows no Recent chats, so there the page row keeps the selection.
  const recentListed = !rail && Boolean(recentKeyOfCurrent && recentRows.some((item) => item.key === recentKeyOfCurrent));

  const shortlistIds = [...new Set([...(workspace.pinnedProjectIds ?? []), ...(workspace.recentProjectIds ?? [])])].filter((projectId) => byId.has(projectId)).slice(0, SHORTLIST_MAX);
  const shortlistNames = distinguishNames(shortlistIds.map((projectId) => byId.get(projectId)!.name));
  const panelToggle = (kind: UnifiedPanelKind, label: string) => ({
    label,
    open: openPanel === kind,
    controls: props.panelIds[kind],
    onToggle: (trigger: HTMLElement) => props.onTogglePanel(kind, trigger),
  });

  const orgRows = (
    <div data-sidebar-organization="">
      <GroupToggle icon={OrgUsersIcon} label="Organization" height={rowH} open={orgOpen} controls={orgId} emphasis={orgActive && !orgOpen} onToggle={() => setOrgOpen(!orgOpen)} />
      <div id={orgId} hidden={!orgOpen} className="space-y-0.5" role="group" aria-label="Organization">
        <SidebarRow icon={OrgUsersIcon} label="Users" depth={1} height={rowH} state={active.users ? "selected" : "idle"} onNavigate={go(props.onUsers)} />
        <SidebarRow icon={LuxiaUserPermissionsIcon} label="Access Levels" depth={1} height={rowH} state={active.accessLevels ? "selected" : "idle"} onNavigate={go(props.onAccessLevels)} />
        {props.canAdministerPipelines ? (
          <SidebarRow icon={LuxiaPipelineIcon} label="Pipeline Admin" depth={1} height={rowH} state={active.adminPipelines ? "selected" : "idle"} onNavigate={go(props.onAdminPipelines)} />
        ) : null}
      </div>
    </div>
  );

  if (rail) {
    const railH = compact ? 34 : 38;
    const st = (selected: boolean): RowState => (selected ? "selected" : "idle");
    const orgItems: RailMenuItem[] = [
      { key: "users", label: "Users", icon: OrgUsersIcon, current: Boolean(active.users), onSelect: go(props.onUsers) },
      { key: "access-levels", label: "Access Levels", icon: LuxiaUserPermissionsIcon, current: Boolean(active.accessLevels), onSelect: go(props.onAccessLevels) },
      ...(props.canAdministerPipelines ? [{ key: "pipeline-admin", label: "Pipeline Admin", icon: LuxiaPipelineIcon as Icon, current: Boolean(active.adminPipelines), onSelect: go(props.onAdminPipelines) }] : []),
    ];
    const railPage = (target: ProjectNavSection | ProjectNavSection[], panel?: UnifiedPanelKind, chat?: boolean) => pageState({ section: target, panel, chat });
    return (
      <nav aria-label="Main" className="flex h-full min-h-0 flex-col px-2" data-core-ux-workspace-nav="rail" data-unified-sidebar="rail" {...navHold}>
        <div className="flex-none space-y-0.5">
          <SidebarRow rail height={railH} icon={NewChatIcon} label={project ? `New chat in ${project.label}` : "New chat with Ask Luxia"} onNavigate={go(workspace.onNewChat)} dataGuide="sidebar-new-chat" />
          <SidebarRow rail height={railH} icon={FindIcon} label="Find a chat" state={openPanel === "findchat" ? "ancestor" : "idle"} onNavigate={() => {}} panel={panelToggle("findchat", "Find a chat")} dataAttrs={{ "data-sidebar-find-chat": "" }} title="Find a chat" />
          <SidebarRow rail height={railH} icon={LuxiaHomeIcon} label="Home" state={st(homeSelected)} onNavigate={go(props.onHome)} />
        </div>
        <div className="h-2.5 flex-none" />
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden luxia-scrollbar luxia-scrollbar-dark" data-guide="sidebar-projects">
          {workspace.projects.length === 0 && !project ? (
            workspace.canCreateProject ? <SidebarRow rail height={railH} icon={NewProjectIcon} label="Create your first Project" onNavigate={go(workspace.onNewProject)} dataAttrs={{ "data-sidebar-create-first-project": "" }} /> : null
          ) : project ? (
            <>
              <div data-sidebar-find-project="">
                {quickSwitch(<RailProjectTile ref={headerRef} name={project.label} role={roleOf(project.id)} open={quickOpen} height={railH + 2} />)}
              </div>
              <div className="space-y-0.5" role="group" aria-label={`${project.label} pages`} data-sidebar-project-pages={project.id}>
                <SidebarRow rail height={railH} icon={OverviewIcon} label="Overview" meta={project.label} state={overviewState} onNavigate={go(() => project.onSection("overview"))} dataAttrs={{ "data-sidebar-section": "overview" }} />
                {project.showGalaxy ? <SidebarRow rail height={railH} icon={LuxiaGalaxyIcon} label="Galaxy" meta={project.galaxyReady ? undefined : "Not ready"} state={railPage("galaxy", "chats", true)} onNavigate={go(() => project.onSection("galaxy"))} dataAttrs={{ "data-sidebar-section": "galaxy" }} /> : null}
                <SidebarRow rail height={railH} icon={LuxiaConstellationIcon} label="Constellations" state={openPanel === "constellations" ? "ancestor" : railPage("constellations", "constellations")} onNavigate={go(() => project.onSection("constellations"))} panel={panelToggle("constellations", "Constellations")} dataAttrs={{ "data-sidebar-section": "constellations" }} />
                <SidebarRow rail height={railH} icon={LuxiaChatIcon} label="Chats" state={openPanel === "chats" ? "ancestor" : railPage("chats", "chats", true)} onNavigate={go(() => project.onSection("chats"))} panel={panelToggle("chats", "Chats")} dataAttrs={{ "data-sidebar-section": "chats" }} />
                <SidebarRow rail height={railH} icon={LuxiaDashboardIcon} label="Dashboards" state={openPanel === "dashboard" ? "ancestor" : railPage("dashboard", "dashboard")} onNavigate={go(() => project.onSection("dashboard"))} panel={panelToggle("dashboard", "Dashboards")} dataAttrs={{ "data-sidebar-section": "dashboard" }} />
                <SidebarRow rail height={railH} icon={LuxiaVirtualAssistantIcon} label="Vidgets" state={openPanel === "vidgets" ? "ancestor" : railPage(["vidgets", "virtual-assistant"], "vidgets")} onNavigate={go(() => project.onSection("vidgets"))} panel={panelToggle("vidgets", "Vidgets")} dataAttrs={{ "data-sidebar-section": "vidgets" }} />
                {project.showPipelines ? <SidebarRow rail height={railH} icon={LuxiaPipelineIcon} label="Pipelines" state={openPanel === "pipelines" ? "ancestor" : railPage("pipelines", "pipelines")} onNavigate={go(() => project.onSection("pipelines"))} panel={panelToggle("pipelines", "Pipelines")} dataAttrs={{ "data-sidebar-section": "pipelines" }} /> : null}
                <SidebarRow rail height={railH} icon={LuxiaUserPermissionsIcon} label="Members & Roles" state={railPage("members")} onNavigate={go(() => project.onSection("members"))} dataAttrs={{ "data-sidebar-section": "members" }} />
              </div>
            </>
          ) : (
            <SidebarRow rail height={railH} icon={LuxiaProjectsIcon} label="All Projects" state={openPanel === "projects" ? "ancestor" : st(Boolean(workspace.projectsPageActive))} onNavigate={() => {}} panel={panelToggle("projects", "Projects")} dataAttrs={{ "data-sidebar-all-projects": "" }} title="Projects" />
          )}
        </div>
        <div className="flex-none space-y-0.5 pt-2">
          <SidebarRow rail height={railH} icon={LuxiaDatasourceIcon} label="Data Sources" state={active.dataSources ? "selected" : "idle"} onNavigate={go(props.onDataSources)} />
          <SidebarRow rail height={railH} icon={LuxiaToolsGalleryIcon} label="Tools" state={active.tools ? "selected" : "idle"} onNavigate={go(props.onTools)} />
          <SidebarRow rail height={railH} icon={ExploreIcon} label="Explore Luxia" meta={props.exploreUnread > 0 ? `${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : undefined} ariaLabel={props.exploreUnread > 0 ? `Explore Luxia, ${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : "Explore Luxia"} indicator={props.exploreUnread > 0} state={active.explore ? "selected" : "idle"} onNavigate={go(props.onExplore)} />
          <RailMenu icon={OrgUsersIcon} label="Organization" title="Organization" items={orgItems} active={orgActive} height={railH} />
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Main" className="flex h-full min-h-0 flex-col" data-core-ux-workspace-nav="" data-unified-sidebar="" {...navHold}>
      {/* Start and find (fixed). */}
      <div className="flex-none space-y-0.5 px-2">
        <SidebarRow
          icon={NewChatIcon}
          label="New chat"
          meta={project ? project.label : "Ask Luxia"}
          ariaLabel={project ? `New chat in ${project.label}` : "New chat with Ask Luxia"}
          height={rowH}
          onNavigate={go(workspace.onNewChat)}
          dataGuide="sidebar-new-chat"
        />
        <SidebarRow
          icon={FindIcon}
          label="Find a chat"
          meta={touch || openPanel === "findchat" ? undefined : FIND_SHORTCUT}
          ariaLabel="Find a chat"
          title={`Find a chat (${FIND_SHORTCUT})`}
          keyShortcuts="Meta+K Control+K"
          height={rowH}
          state={openPanel === "findchat" ? "ancestor" : "idle"}
          onNavigate={(trigger) => props.onTogglePanel("findchat", trigger)}
          expanded={openPanel === "findchat"}
          controls={props.panelIds.findchat}
          dataAttrs={{ "data-sidebar-find-chat": "" }}
        />
        <SidebarRow icon={LuxiaHomeIcon} label="Home" height={rowH} state={(recentListed || findCarries) && workspace.activeAskId ? "ancestor" : homeSelected ? "selected" : "idle"} onNavigate={go(props.onHome)} />
      </div>

      {/* Where I work (the only part that scrolls). */}
      <div className="relative min-h-0 flex-1">
        <div ref={midRef} className="h-full overflow-y-auto overflow-x-hidden px-2 pb-2 luxia-scrollbar luxia-scrollbar-dark luxia-scrollbar-vertical luxia-scrollbar-sidebar" data-sidebar-middle="">
          <div ref={aboveRef} role="group" aria-labelledby={projectsLabelId} data-guide="sidebar-projects">
            {workspace.projects.length === 0 && !project ? (
              <>
                <Overline id={projectsLabelId} label="Projects" compact={compact} />
                {workspace.canCreateProject ? (
                  <SidebarRow icon={NewProjectIcon} label="Create your first Project" height={rowH} state="ancestor" onNavigate={go(workspace.onNewProject)} dataAttrs={{ "data-sidebar-create-first-project": "" }} />
                ) : null}
                <p className="pl-[38px] pr-2.5 pt-0.5 luxia-type-caption" style={{ color: MUTED }}>
                  {workspace.canCreateProject ? "Projects hold your knowledge and chats." : "Projects you're invited to appear here."}
                </p>
              </>
            ) : project ? (
              <>
                <Overline id={projectsLabelId} label="Project" compact={compact} />
                <div data-sidebar-find-project="">
                  {quickSwitch(
                    <ProjectHeader
                      ref={headerRef}
                      name={project.label}
                      role={roleOf(project.id)}
                      open={quickOpen}
                      height={rowH}
                    />,
                  )}
                </div>
                <div className="space-y-0.5" role="group" aria-label={`${project.label} pages`} data-sidebar-project-pages={project.id}>
                  <SidebarRow icon={OverviewIcon} label="Overview" height={rowH} state={overviewState} onNavigate={go(() => project.onSection("overview"))} ariaLabel={`Overview of ${project.label}`} dataAttrs={{ "data-sidebar-section": "overview" }} />
                  {project.showGalaxy ? (
                    <SidebarRow icon={LuxiaGalaxyIcon} label="Galaxy" meta={project.galaxyReady ? undefined : "Not ready"} ariaLabel={project.galaxyReady ? `Galaxy of ${project.label}` : "Galaxy, ready once documents or data are added"} height={rowH} state={pageState({ section: "galaxy", panel: "chats", chat: true })} onNavigate={go(() => project.onSection("galaxy"))} dataAttrs={{ "data-sidebar-section": "galaxy", ...(project.galaxyReady ? {} : { "data-sidebar-not-ready": "" }) }} />
                  ) : null}
                  <SidebarRow icon={LuxiaConstellationIcon} label="Constellations" height={rowH} state={pageState({ section: "constellations", panel: "constellations" })} onNavigate={go(() => project.onSection("constellations"))} panel={panelToggle("constellations", "Constellations")} dataAttrs={{ "data-sidebar-section": "constellations" }} />
                  <SidebarRow icon={LuxiaChatIcon} label="Chats" ariaLabel={`Chats in ${project.label}`} height={rowH} state={pageState({ section: "chats", panel: "chats", chat: true })} onNavigate={go(() => project.onSection("chats"))} panel={panelToggle("chats", "Chats")} dataAttrs={{ "data-sidebar-section": "chats" }} />
                  <SidebarRow icon={LuxiaDashboardIcon} label="Dashboards" height={rowH} state={pageState({ section: "dashboard", panel: "dashboard" })} onNavigate={go(() => project.onSection("dashboard"))} panel={panelToggle("dashboard", "Dashboards")} dataAttrs={{ "data-sidebar-section": "dashboard" }} />
                  <SidebarRow icon={LuxiaVirtualAssistantIcon} label="Vidgets" height={rowH} state={pageState({ section: ["vidgets", "virtual-assistant"], panel: "vidgets" })} onNavigate={go(() => project.onSection("vidgets"))} panel={panelToggle("vidgets", "Vidgets")} dataAttrs={{ "data-sidebar-section": "vidgets" }} />
                  {project.showPipelines ? (
                    <SidebarRow icon={LuxiaPipelineIcon} label="Pipelines" height={rowH} state={pageState({ section: "pipelines", panel: "pipelines" })} onNavigate={go(() => project.onSection("pipelines"))} panel={panelToggle("pipelines", "Pipelines")} dataAttrs={{ "data-sidebar-section": "pipelines" }} />
                  ) : null}
                  <SidebarRow icon={LuxiaUserPermissionsIcon} label="Members & Roles" height={rowH} state={pageState({ section: "members" })} onNavigate={go(() => project.onSection("members"))} dataAttrs={{ "data-sidebar-section": "members" }} />
                </div>
              </>
            ) : (
              <>
                <Overline id={projectsLabelId} label="Your Projects" compact={compact} />
                <div className="space-y-0.5" data-sidebar-project-shortlist="">
                  {shortlistIds.map((projectId, index) => (
                    <SidebarRow
                      key={projectId}
                      icon={LuxiaProjectsIcon}
                      label={shortlistNames[index]}
                      title={byId.get(projectId)!.name}
                      ariaLabel={`${byId.get(projectId)!.name}${roleOf(projectId) ? `, ${roleOf(projectId)}` : ""}`}
                      height={rowH}
                      onNavigate={go(() => workspace.onOpenProject(projectId))}
                      dataAttrs={{ "data-sidebar-shortlist-project": projectId }}
                    />
                  ))}
                  <SidebarRow
                    icon={LuxiaProjectsIcon}
                    label="All Projects"
                    meta={openPanel === "projects" ? undefined : String(workspace.projects.length)}
                    ariaLabel={`All Projects, ${workspace.projects.length}`}
                    height={rowH}
                    state={workspace.projectsPageActive ? (openPanel === "projects" ? "ancestor" : "selected") : openPanel === "projects" ? "ancestor" : "idle"}
                    onNavigate={go(() => (workspace.onAllProjects ? workspace.onAllProjects() : props.onTogglePanel("projects", null)))}
                    panel={panelToggle("projects", "Projects")}
                    dataAttrs={{ "data-sidebar-all-projects": "" }}
                  />
                </div>
              </>
            )}
          </div>

          {conversations.length > 0 ? (
            recentRows.length > 0 ? (
              <div role="group" aria-labelledby={recentLabelId} data-guide="sidebar-chats" data-sidebar-recent="">
                <Overline
                  id={recentLabelId}
                  label="Recent chats"
                  compact={compact}
                  action={(
                    <button
                      type="button"
                      onClick={go(workspace.onAllChats)}
                      aria-label="View all conversations"
                      aria-current={workspace.allChatsActive ? "page" : undefined}
                      className={`rounded-[6px] px-1.5 luxia-type-caption font-semibold ${touch ? "min-h-[44px] px-2.5" : "py-0.5"} ${FOCUS}`}
                      style={{ color: workspace.allChatsActive ? "white" : "rgba(255,255,255,0.6)" }}
                      data-sidebar-all-chats=""
                    >
                      View all
                    </button>
                  )}
                />
                <div className="space-y-0.5">
                  {recentRows.map((item) => (
                    <SidebarRow
                      key={item.key}
                      icon={kindIcon(item.kind)}
                      label={item.title}
                      meta={item.draft ? "Draft" : item.kind === "ask" ? "Ask Luxia" : item.projectName}
                      metaStrong={item.draft}
                      ariaLabel={`${item.title}, ${item.kind === "ask" ? "Ask Luxia" : `in ${item.projectName}`}${item.draft ? ", unsent draft" : ""}`}
                      height={rowH}
                      state={recentKeyOfCurrent === item.key && !findCarries && !(item.kind !== "ask" && openPanel === "chats" && props.openPanelShowsCurrent) ? "selected" : "idle"}
                      onNavigate={go(() => (item.kind === "ask" ? workspace.onOpenAsk(item.id) : workspace.onOpenChat(item.id)))}
                      actions={actionsFor(item)}
                      rename={renameFor(item)}
                      dataAttrs={{ "data-sidebar-conversation": item.key }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-2.5" data-sidebar-recent-collapsed="">
                <SidebarRow icon={RecentIcon} label="Recent chats" title="All conversations" ariaLabel="Recent chats: all conversations" height={rowH} state={workspace.allChatsActive ? "selected" : "idle"} onNavigate={go(workspace.onAllChats)} dataAttrs={{ "data-sidebar-all-chats": "" }} />
              </div>
            )
          ) : null}
        </div>
        {overflowBelow ? <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-9" style={{ background: "linear-gradient(180deg, rgba(17,11,36,0), #110B24)" }} data-sidebar-scroll-cue="" /> : null}
      </div>

      {/* Library and account (fixed; the account sits below in LeftNav). */}
      <div className="flex-none space-y-0.5 px-2 pb-1 pt-1.5" style={overflowBelow ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)" } : undefined}>
        <SidebarRow icon={LuxiaDatasourceIcon} label="Data Sources" height={rowH} state={active.dataSources ? "selected" : "idle"} onNavigate={go(props.onDataSources)} />
        <SidebarRow icon={LuxiaToolsGalleryIcon} label="Tools" height={rowH} state={active.tools ? "selected" : "idle"} onNavigate={go(props.onTools)} />
        <SidebarRow
          icon={ExploreIcon}
          label="Explore Luxia"
          height={rowH}
          indicator={props.exploreUnread > 0}
          ariaLabel={props.exploreUnread > 0 ? `Explore Luxia, ${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : undefined}
          state={active.explore ? "selected" : "idle"}
          onNavigate={go(props.onExplore)}
        />
        {orgRows}
      </div>
    </nav>
  );
}
