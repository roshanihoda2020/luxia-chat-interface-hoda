import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { Building2, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, Compass, Info, LayoutGrid, Plus, Search, Shield, SquarePen, Users, WandSparkles } from "lucide-react";
import { LuxiaPipelineIcon, LuxiaSidebarIcons, type LuxiaIconProps } from "@/assets/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { conversationActions, projectRowActions, RowActionsMenu, RowTouchContext } from "@/app/features/navigation/RowActionsMenu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import type { ProjectNavSection } from "@/app/features/project-overview/types";

/**
 * Primary Sidebar (contextual). Home, New chat and Search sit in a fixed top zone, the same in
 * every context. Below, on global pages: the two collections, Projects and Chats (each opens its Secondary Sidebar
 * panel), then a short Recent Activity list. Inside a Project the same area shows CURRENT PROJECT: the Project's
 * identity (opens the Projects panel to switch) and its pages. The library, Organization and account stay fixed.
 * Grammar: › opens a side panel, ⌄/⌃ expands in place, ⇅ switches Project. At most one row is filled.
 */

export type WorkspaceChatKind = "ask" | "galaxy" | "constellation";

export interface SidebarConversation {
  key: string;
  id: string;
  title: string;
  kind: WorkspaceChatKind;
  projectId?: string;
  projectName?: string;
  /** The Constellation a chat answers from. */
  detail?: string;
  /** Last activity (ms). */
  at?: number;
  pinned?: boolean;
  /** An unsent draft is waiting in this chat. */
  draft?: boolean;
}

/** One entry of Recent Activity: a Project or a chat the user opened, newest first. */
export interface SidebarActivity {
  key: string;
  type: "project" | "chat";
  id: string;
  title: string;
  /** Chats: Ask Luxia, Galaxy or a Constellation chat. */
  chatKind?: WorkspaceChatKind;
  /** Chats: the Project the chat belongs to (absent for Ask Luxia). */
  projectName?: string;
}

export interface SidebarWorkspace {
  /** Accessible, non-archived Projects, A–Z. */
  projects: { id: string; name: string; role?: string }[];
  /** Constellations this user can open (Search). */
  constellations: { id: string; label: string; projectId: string; projectName?: string }[];
  onOpenConstellation: (projectId: string, constellationId: string) => void;
  /** Projects this user opened, most recent first (the panel's Recently opened group). */
  recentProjectIds?: string[];
  /** Projects this user pinned (shared with Home). */
  pinnedProjectIds?: string[];
  /** Per-user key prefix for remembered state. */
  storageScope?: string;
  /** Every conversation this user can open, newest first. */
  conversations: SidebarConversation[];
  /** Pinned conversations, in pin order. */
  pinnedChats: SidebarConversation[];
  /** Projects and chats this user opened, newest first (accessible items only). */
  recentActivity: SidebarActivity[];
  activeChatId: string | null;
  activeAskId: string | null;
  /** The All chats page is open. */
  allChatsActive: boolean;
  /** The Projects page is open. */
  projectsPageActive?: boolean;
  canCreateProject: boolean;
  onOpenProject: (projectId: string) => void;
  onOpenChat: (chatId: string) => void;
  onOpenAsk: (conversationId: string) => void;
  onNewProject: () => void;
  onNewChat: () => void;
  onAllChats: () => void;
  /** Opens the existing Projects page. */
  onAllProjects: () => void;
  onTogglePinProject: (projectId: string) => void;
  onTogglePinChat: (item: { id: string; kind: WorkspaceChatKind }) => void;
  onDeleteConversation: (item: { id: string; kind: WorkspaceChatKind }) => void;
  canDeleteConversation: (item: { id: string; kind: WorkspaceChatKind }) => boolean;
  /** Bulk: delete chats and Ask Luxia conversations by key (`chat:<id>`, `ask:<id>`) after one confirmation. */
  onDeleteConversations: (keys: string[], done: (failedKeys: string[]) => void) => void;
  /** Bulk Pin / Unpin (no confirmation). */
  onSetChatsPinned: (items: { id: string; kind: WorkspaceChatKind }[], pinned: boolean) => void;
  onSetProjectsPinned: (projectIds: string[], pinned: boolean) => void;
  canRenameConversation: (item: { id: string; kind: WorkspaceChatKind }) => boolean;
  /** Opens the rename dialog (Enter saves, Escape cancels); the name updates everywhere. */
  onRenameConversation: (item: { id: string; kind: WorkspaceChatKind }) => void;
  /** What this user may do with a Project, from the existing Project-role rules (Org Admin is not Owner). */
  projectPermissions: (projectId: string) => { rename: boolean; archive: boolean; delete: boolean };
  onRenameProject: (projectId: string) => void;
  /** The existing Archive and Delete Project confirmations. */
  onArchiveProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onDeleteProjects: (projectIds: string[], done: (failedIds: string[]) => void) => void;
  /** The current Project's Dashboards: Rename / Delete by the existing Dashboard rules (Owner, Manager or creator). */
  dashboardPermissions: (dashboardId: string) => { rename: boolean; delete: boolean };
  onRenameDashboard: (dashboardId: string) => void;
  onDeleteDashboards: (dashboardIds: string[], done: (failedIds: string[]) => void) => void;
  /** The current Project's Constellations: Delete by the existing rule (Owner, Manager). */
  canDeleteConstellations: boolean;
  onDeleteConstellations: (constellationIds: string[], done: (failedIds: string[]) => void) => void;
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
  /** The open Secondary Sidebar panel; the global Chats panel opens either for Search or for browsing Chats. */
  openPanel: UnifiedPanelKind | null;
  chatsPanelOpenedBy: "search" | "chats" | null;
  /** The open panel lists the item the user is on (it then carries the filled row). */
  openPanelShowsCurrent: boolean;
  /** DOM id of each panel (aria-controls). */
  panelIds: Record<UnifiedPanelKind, string>;
  /** Opens (or closes) a Secondary Sidebar panel. */
  onTogglePanel: (kind: UnifiedPanelKind, trigger: HTMLElement | null) => void;
  /** Opens global chat search (the Chats panel with its search field focused). */
  onSearch: (trigger: HTMLElement | null) => void;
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

const STORAGE = "luxia-sidebar-unified:v1:";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]";
const TEXT = "rgba(255,255,255,0.74)";
const MUTED = "rgba(255,255,255,0.5)";
const ACCENT = "#96dbfb";
const OVERLINE = "rgba(255,255,255,0.5)";
const DIVIDER = "rgba(255,255,255,0.08)";
const RECENT_MAX = 3;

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

/** Compact rows below 800 px of viewport height. */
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
const OrgIcon: Icon = ({ size = 16, color }) => <Building2 size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const OrgUsersIcon: Icon = ({ size = 16, color }) => <Users size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const OrgAccessIcon: Icon = ({ size = 16, color }) => <Shield size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const NewChatIcon: Icon = ({ size = 16, color }) => <SquarePen size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const SearchIcon: Icon = ({ size = 16, color }) => <Search size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const NewProjectIcon: Icon = ({ size = 16, color }) => <Plus size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const OverviewIcon: Icon = ({ size = 16, color }) => <LayoutGrid size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;
const AskIcon: Icon = ({ size = 16, color }) => <WandSparkles size={size} color={color ?? "currentColor"} strokeWidth={STROKE} aria-hidden />;

/** The platform's search shortcut (⌘K on Apple devices, Ctrl K elsewhere). */
const FIND_SHORTCUT = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K";

/** Relative time for captions ("3h", "Mon", "14 Nov"). */
export function relativeTime(at: number | undefined, now = Date.now()): string {
  if (!at) return "";
  const diff = now - at;
  if (diff < 60_000) return "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  if (diff < 7 * 86_400_000) return new Date(at).toLocaleDateString("en-GB", { weekday: "short" });
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** The disclosure mark for "expands in place": ⌄ when closed, ⌃ when open. */
function DisclosureChevron({ open, size = 16 }: { open: boolean; size?: number }) {
  return <ChevronDown size={size} strokeWidth={2} aria-hidden style={{ transform: open ? "rotate(180deg)" : "none" }} />;
}

/** A chat's icon by kind (the same icons as the Secondary Sidebar). */
function chatIcon(kind: WorkspaceChatKind | undefined): Icon {
  if (kind === "ask") return AskIcon;
  if (kind === "galaxy") return LuxiaGalaxyIcon;
  return LuxiaChatIcon;
}

type RowState = "selected" | "ancestor" | "idle";

/**
 * The one sidebar row. The main button navigates (or opens the row's panel); an optional › opens a Project page's
 * panel. `subline` adds a second line (Recent Activity: the resource type and its context).
 */
function SidebarRow({
  icon: RowIcon,
  label,
  subline,
  meta,
  trailing,
  state = "idle",
  depth = 0,
  rail = false,
  height,
  accent = false,
  indicator = false,
  ariaLabel,
  title,
  expanded,
  controls,
  keyShortcuts,
  onNavigate,
  panel,
  dataGuide,
  dataAttrs,
}: {
  icon: Icon;
  label: string;
  subline?: string;
  meta?: string;
  /** A mark at the right edge (› for a row whose main button opens a panel). */
  trailing?: ReactNode;
  state?: RowState;
  depth?: 0 | 1;
  rail?: boolean;
  height: number;
  /** An action row (New chat): accent icon, never selected. */
  accent?: boolean;
  indicator?: boolean;
  ariaLabel?: string;
  title?: string;
  /** For a row whose main button opens a panel: its state and the panel it controls. */
  expanded?: boolean;
  controls?: string;
  keyShortcuts?: string;
  onNavigate: (trigger: HTMLElement) => void;
  /** The › that opens this row's Secondary Sidebar panel (Project pages with their own page). */
  panel?: { label: string; open: boolean; controls: string; onToggle: (trigger: HTMLElement) => void };
  dataGuide?: string;
  dataAttrs?: Record<string, string>;
}) {
  const selected = state === "selected";
  const strong = selected || state === "ancestor";
  const iconColor = accent ? ACCENT : strong ? "white" : "rgba(255,255,255,0.6)";
  const textColor = selected ? "white" : state === "ancestor" ? "rgba(255,255,255,0.95)" : accent ? "rgba(255,255,255,0.92)" : TEXT;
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
            aria-expanded={panel?.open ?? expanded}
            aria-controls={panel?.controls ?? controls}
            aria-keyshortcuts={keyShortcuts}
            data-guide={dataGuide}
            data-sidebar-row=""
            data-selected={selected ? "" : undefined}
            className={`luxia-sidebar-row flex w-full items-center justify-center rounded-[8px] ${FOCUS}`}
            style={{ height }}
            {...dataAttrs}
          >
            <span className="relative" aria-hidden>
              <RowIcon size={18} color={iconColor} />
              {indicator ? <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: ACCENT }} /> : null}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10} data-sidebar-tooltip="">{title ?? (meta ? `${label} · ${meta}` : label)}</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <div
      className="luxia-sidebar-row group/row relative flex min-w-0 items-center rounded-[8px]"
      style={{ minHeight: height }}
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
        title={title ?? label}
        data-guide={dataGuide}
        className={`flex min-w-0 flex-1 items-center gap-2.5 self-stretch rounded-[8px] text-left ${subline ? "py-1" : ""} ${pad} ${panel || trailing ? "pr-1" : "pr-2.5"} ${FOCUS}`}
        style={{ minHeight: height }}
      >
        <span className={`relative flex-shrink-0 ${subline ? "self-start pt-[3px]" : ""}`} aria-hidden>
          <RowIcon size={18} color={iconColor} />
          {indicator ? (
            <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full" style={{ background: ACCENT, boxShadow: "0 0 0 2px #110B24" }} data-nav-indicator="" />
          ) : null}
        </span>
        {subline ? (
          <span className="min-w-0 flex-1">
            <span className={`block truncate luxia-type-nav-item ${strong ? "font-semibold" : ""}`} style={{ color: textColor }}>{label}</span>
            <span className="block truncate luxia-type-caption" style={{ color: MUTED }} aria-hidden>{subline}</span>
          </span>
        ) : (
          <span className={`min-w-0 flex-1 truncate luxia-type-nav-item ${strong || accent ? "font-semibold" : ""}`} style={{ color: textColor }}>{label}</span>
        )}
        {meta ? <span aria-hidden className="ml-1 flex-shrink-0 luxia-type-caption tabular-nums" style={{ color: MUTED }}>{meta}</span> : null}
        {trailing}
      </button>
      {panel ? (
        <button
          type="button"
          onClick={(event) => panel.onToggle(event.currentTarget)}
          aria-label={`${panel.open ? "Hide" : "Show"} ${panel.label} panel`}
          aria-expanded={panel.open}
          aria-controls={panel.controls}
          title={panel.open ? `Hide ${panel.label} panel` : "Browse in side panel"}
          className={`inline-flex self-stretch ${slotW} flex-shrink-0 items-center justify-center rounded-[8px] ${FOCUS}`}
          style={{ color: panel.open ? "white" : "rgba(255,255,255,0.5)" }}
          data-sidebar-panel-toggle={panel.label}
        >
          {panel.open ? <ChevronLeft size={16} strokeWidth={2} aria-hidden /> : <ChevronRight size={16} strokeWidth={2} aria-hidden />}
        </button>
      ) : null}
    </div>
  );
}

/** The › of a row whose main button opens a side panel (‹ while it is open). */
function PanelMark({ open, height }: { open: boolean; height: number }) {
  return (
    <span className={`inline-flex ${height >= 44 ? "w-[34px]" : "w-[18px]"} flex-shrink-0 items-center justify-center`} style={{ color: open ? "white" : "rgba(255,255,255,0.5)" }} aria-hidden data-sidebar-panel-mark="">
      {open ? <ChevronLeft size={16} strokeWidth={2} /> : <ChevronRight size={16} strokeWidth={2} />}
    </span>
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

/** A group without a page of its own (Organization): the whole row expands it in place (⌄/⌃). */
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
      <span className={`inline-flex h-full ${height >= 44 ? "w-[44px]" : "w-[28px]"} flex-shrink-0 items-center justify-center`} style={{ color: "rgba(255,255,255,0.55)" }} aria-hidden>
        <DisclosureChevron open={open} size={15} />
      </span>
    </button>
  );
}

/**
 * A section title (CURRENT PROJECT, RECENT ACTIVITY). An optional ⌄/⌃ makes the section collapsible; an optional
 * ⓘ explains the section in a tooltip (never as permanent text). The collapse button spans the row underneath, so
 * the ⓘ can sit beside the label as its own control.
 */
function SectionTitle({ id, label, collapse, info, height }: { id: string; label: string; collapse?: { open: boolean; controls: string; onToggle: () => void }; info?: string; height: number }) {
  const text = <span id={id} className={`min-w-0 ${info ? "" : "flex-1"} truncate text-left text-[11px] font-bold uppercase leading-4 tracking-[0.12em]`} style={{ color: OVERLINE }} data-sidebar-overline="">{label}</span>;
  const infoButton = info ? (
    <Tooltip delayDuration={250}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`About ${label}: ${info}`}
          className={`relative z-[1] ml-0.5 inline-flex ${height >= 44 ? "h-11 w-11" : "h-6 w-6"} flex-shrink-0 items-center justify-center rounded-[6px] ${FOCUS}`}
          style={{ color: "rgba(255,255,255,0.45)" }}
          data-sidebar-section-info=""
        >
          <Info size={12} strokeWidth={2} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="max-w-[240px]" data-sidebar-tooltip="">{info}</TooltipContent>
    </Tooltip>
  ) : null;
  // Compact (below 800 px height): a tighter title, so the Project identity and all eight pages fit at 1280×720.
  if (!collapse) return <div className={`flex items-center pl-2.5 pr-1 ${height <= 32 ? "min-h-[18px]" : "min-h-6 pt-1"}`}>{text}{infoButton}</div>;
  return (
    <div className="relative flex w-full items-center pl-2.5 pr-0 pt-1" style={{ minHeight: height >= 44 ? 44 : 26 }}>
      <button
        type="button"
        onClick={collapse.onToggle}
        aria-expanded={collapse.open}
        aria-controls={collapse.controls}
        aria-label={`${label}, ${collapse.open ? "hide" : "show"}`}
        className={`absolute inset-0 rounded-[6px] ${FOCUS}`}
        data-sidebar-section-toggle=""
      />
      <span className="pointer-events-none flex min-w-0 items-center">{text}</span>
      {infoButton}
      <span className="pointer-events-none flex-1" aria-hidden />
      <span className={`pointer-events-none inline-flex ${height >= 44 ? "w-[44px]" : "w-[28px]"} flex-shrink-0 items-center justify-center`} style={{ color: "rgba(255,255,255,0.45)" }} aria-hidden>
        <DisclosureChevron open={collapse.open} size={14} />
      </span>
    </div>
  );
}

/** The current Project: its name and the user's Project role; opens the Projects panel to switch (⇅). */
const ProjectIdentity = forwardRef<HTMLButtonElement, { name: string; role?: string; open: boolean; controls: string; height: number; rail?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(
  function ProjectIdentity({ name, role, open, controls, height, rail = false, className: _ignored, ...rest }, ref) {
    const label = `Current Project: ${name}${role ? `, ${role}` : ""}. Switch Project`;
    if (rail) {
      return (
        <Tooltip delayDuration={250}>
          <TooltipTrigger asChild>
            <button ref={ref} type="button" {...rest} aria-label={label} aria-expanded={open} aria-controls={controls}
              className={`luxia-sidebar-row flex w-full items-center justify-center rounded-[8px] ${FOCUS}`} style={{ height }} data-sidebar-switcher="" data-sidebar-active-project="">
              <LuxiaProjectsIcon size={18} color={open ? "white" : "rgba(255,255,255,0.92)"} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={10} data-sidebar-tooltip="">{`${name}${role ? ` · ${role}` : ""} — Switch Project`}</TooltipContent>
        </Tooltip>
      );
    }
    return (
      <button
        ref={ref}
        type="button"
        {...rest}
        aria-label={label}
        aria-expanded={open}
        aria-controls={controls}
        title={`${name} · Switch Project`}
        className={`luxia-sidebar-row flex w-full min-w-0 items-center gap-2.5 rounded-[8px] pl-2.5 pr-0 text-left ${FOCUS}`}
        style={{ minHeight: height >= 44 ? 52 : height <= 32 ? 36 : 44, background: open ? "rgba(255,255,255,0.06)" : undefined }}
        data-sidebar-switcher=""
        data-sidebar-active-project=""
      >
        <span aria-hidden className="flex-shrink-0"><LuxiaProjectsIcon size={18} color="white" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate luxia-type-nav-item font-semibold" style={{ color: "white" }} data-sidebar-switcher-name="">{name}</span>
          {role ? <span className="block truncate luxia-type-caption" style={{ color: "rgba(255,255,255,0.56)" }} data-sidebar-switcher-role="">{role}</span> : null}
        </span>
        <span className={`inline-flex ${height >= 44 ? "w-[44px]" : "w-[28px]"} flex-shrink-0 items-center justify-center`} style={{ color: open ? "white" : "rgba(255,255,255,0.55)" }} aria-hidden>
          <ChevronsUpDown size={15} strokeWidth={2} />
        </span>
      </button>
    );
  },
);

export function UnifiedSidebar(props: UnifiedSidebarProps) {
  const { workspace, project, mode, active, openPanel } = props;
  const id = useId();
  const rail = mode === "rail";
  const touch = mode === "drawer";
  const compact = useCompactHeight();
  const rowH = touch ? 44 : compact ? 32 : 36;
  const activityH = touch ? 52 : compact ? 40 : 44;
  const go = (run: () => void) => () => { run(); props.onNavigated(); };

  // Recent Activity never moves while the user is in the sidebar (pointer or keyboard focus).
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  // The pointer counts only while it is really over the sidebar or one of its row menus: an open menu disables pointer
  // events on the page, so the sidebar may never receive its pointerleave.
  useEffect(() => {
    if (!pointerInside) return;
    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest("[data-unified-sidebar], [data-panel-row-menu], [role=menu]")) setPointerInside(false);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [pointerInside]);
  // Focus counts only while it is really in the sidebar: a focused row that unmounts (navigation) sends no blur.
  const focusStillInside = focusInside && typeof document !== "undefined" && Boolean(document.activeElement?.closest("[data-unified-sidebar]"));
  const holdOrder = pointerInside || focusStillInside;
  const heldActivity = useRef<string[] | null>(null);
  const recentActivity = (() => {
    const items = workspace.recentActivity.slice(0, RECENT_MAX);
    const held = heldActivity.current;
    if (holdOrder && held) {
      // Same entries, same order; an entry that is no longer accessible drops out (never added while held).
      const byKey = new Map(workspace.recentActivity.map((item) => [item.key, item]));
      return held.map((key) => byKey.get(key)).filter((item): item is SidebarActivity => Boolean(item));
    }
    heldActivity.current = items.map((item) => item.key);
    return items;
  })();

  const navKeys = {
    // Keyboard: ↑/↓ move between rows, → opens a row's panel.
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [role=menu]")) return;
      const nav = event.currentTarget;
      const row = target.closest<HTMLElement>("[data-sidebar-row]");
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const items = [...nav.querySelectorAll<HTMLElement>("[data-sidebar-row] > button:first-of-type, button[data-sidebar-row], [data-sidebar-switcher], [data-sidebar-section-toggle]")]
          .filter((item, index, all) => item.getClientRects().length > 0 && all.indexOf(item) === index);
        const current = items.findIndex((item) => item === target || item.contains(target) || (row !== null && row.contains(item) && row.contains(target)));
        const next = items[event.key === "ArrowDown" ? Math.min(items.length - 1, current + 1) : Math.max(0, current - 1)];
        if (next) { event.preventDefault(); next.focus(); }
        return;
      }
      if (event.key === "ArrowRight" && row) {
        const toggle = row.querySelector<HTMLElement>("[data-sidebar-panel-toggle]");
        if (toggle && toggle.getAttribute("aria-expanded") !== "true") { event.preventDefault(); toggle.click(); return; }
        const opener = row.querySelector<HTMLElement>(":scope > button[aria-controls]");
        if (opener && opener.getAttribute("aria-expanded") === "false") { event.preventDefault(); opener.click(); }
      }
    },
    onPointerEnter: () => setPointerInside(true),
    onPointerLeave: () => setPointerInside(false),
    onFocus: () => setFocusInside(true),
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusInside(false);
    },
  };

  const byId = new Map(workspace.projects.map((entry) => [entry.id, entry]));
  const roleOf = (projectId: string) => byId.get(projectId)?.role;
  const scope = workspace.storageScope ? `${workspace.storageScope}:` : "";
  const section = project?.section ?? null;
  const inProject = Boolean(project);
  const orgActive = Boolean(active.users || active.accessLevels || active.adminPipelines);
  // Organization opens its own Secondary Sidebar (no layout shift). On an Organization page the row carries the fill
  // until its panel opens; the panel then lists the page.
  const [orgChoice, setOrgOpen] = useScopedChoice(`${scope}organization-open`, "session");
  const orgOpen = orgChoice === true || orgActive;
  const [recentChoice, setRecentOpen] = useScopedChoice(`${scope}recent-activity-open`);
  const recentOpen = recentChoice !== false;
  const inChat = Boolean(workspace.activeChatId);
  const sectionMatch = (target: ProjectNavSection | ProjectNavSection[]) => Boolean(section && (Array.isArray(target) ? target : [target]).includes(section));
  const knownSections: ProjectNavSection[] = ["galaxy", "constellations", "chats", "dashboard", "vidgets", "virtual-assistant", "pipelines", "members"];

  // Selection: at most one filled row (the page the user is on). A row whose panel is open is bright, unfilled.
  const searchOpen = openPanel === "findchat" && props.chatsPanelOpenedBy === "search";
  const globalChatsOpen = openPanel === "findchat" && props.chatsPanelOpenedBy !== "search";
  const homeState: RowState = active.home && !workspace.allChatsActive && !workspace.projectsPageActive ? "selected" : "idle";
  const projectsState: RowState = openPanel === "projects" && !inProject ? "ancestor" : workspace.projectsPageActive ? "selected" : "idle";
  const chatsState: RowState = globalChatsOpen ? "ancestor" : workspace.allChatsActive ? "selected" : "idle";
  const galaxyChatOpen = Boolean(inProject && inChat && workspace.conversations.some((item) => item.kind === "galaxy" && item.id === workspace.activeChatId));
  const constellationChatOpen = Boolean(inProject && inChat && !galaxyChatOpen);
  const pageState = (row: { section: ProjectNavSection | ProjectNavSection[]; panel?: UnifiedPanelKind; chat?: boolean }): RowState => {
    const onPage = inProject && !inChat && sectionMatch(row.section);
    const ownsChat = row.chat && (row.section === "galaxy" ? galaxyChatOpen : constellationChatOpen);
    if (!onPage && !ownsChat) return "idle";
    if (row.panel && openPanel === row.panel) return "ancestor";
    // An open panel that lists the current chat (the Project's Chats panel, or Search) carries the one fill.
    if (ownsChat && (openPanel === "chats" || openPanel === "findchat") && props.openPanelShowsCurrent) return "ancestor";
    return "selected";
  };
  const overviewState: RowState = inProject && !inChat && (!section || section === "overview" || !knownSections.includes(section)) ? "selected" : "idle";
  const panelToggle = (kind: UnifiedPanelKind, label: string) => ({
    label,
    open: openPanel === kind,
    controls: props.panelIds[kind],
    onToggle: (trigger: HTMLElement) => props.onTogglePanel(kind, trigger),
  });
  const recentId = `${id}-recent-activity`;
  const recentTitleId = `${id}-recent-title`;
  const projectTitleId = `${id}-project-title`;

  // The scroll cue appears only when the middle zone holds more than it shows.
  const midRef = useRef<HTMLDivElement | null>(null);
  const [overflowBelow, setOverflowBelow] = useState(false);
  useLayoutEffect(() => {
    const mid = midRef.current;
    if (!mid || rail) return;
    const measure = () => setOverflowBelow(mid.scrollHeight - mid.scrollTop - mid.clientHeight > 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(mid);
    if (mid.firstElementChild) observer.observe(mid.firstElementChild);
    mid.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); mid.removeEventListener("scroll", measure); };
  }, [rail]);

  const orgId = `${id}-organization`;
  // An opened Organization group lasts for the session only; it still opens by itself on Organization pages.
  const orgRows = (
    <div data-sidebar-organization="">
      <GroupToggle icon={OrgIcon} label="Organization" height={rowH} open={orgOpen} controls={orgId} emphasis={orgActive && !orgOpen} onToggle={() => setOrgOpen(!orgOpen)} />
      <div id={orgId} hidden={!orgOpen} className="space-y-0.5" role="group" aria-label="Organization">
        <SidebarRow icon={OrgUsersIcon} label="Users" depth={1} height={rowH} state={active.users ? "selected" : "idle"} onNavigate={go(props.onUsers)} />
        <SidebarRow icon={OrgAccessIcon} label="Access Levels" depth={1} height={rowH} state={active.accessLevels ? "selected" : "idle"} onNavigate={go(props.onAccessLevels)} />
        {props.canAdministerPipelines ? (
          <SidebarRow icon={LuxiaPipelineIcon} label="Pipeline Admin" depth={1} height={rowH} state={active.adminPipelines ? "selected" : "idle"} onNavigate={go(props.onAdminPipelines)} />
        ) : null}
      </div>
    </div>
  );

  const newChatLabel = project ? `New chat in ${project.label}` : "New chat with Ask Luxia";
  const searchTitle = `Search chats, Projects and Constellations (${FIND_SHORTCUT})`;
  const projectPages = (railMode: boolean, height: number) => project ? (
    <div className="space-y-0.5" role="group" aria-label={`${project.label} pages`} data-sidebar-project-pages={project.id}>
      <SidebarRow rail={railMode} height={height} icon={OverviewIcon} label="Overview" ariaLabel={`Overview of ${project.label}`} state={overviewState} onNavigate={go(() => project.onSection("overview"))} dataAttrs={{ "data-sidebar-section": "overview" }} />
      {project.showGalaxy ? (
        <SidebarRow rail={railMode} height={height} icon={LuxiaGalaxyIcon} label="Galaxy" meta={project.galaxyReady ? undefined : "Not ready"} ariaLabel={project.galaxyReady ? `Galaxy of ${project.label}` : "Galaxy, ready once documents or data are added"} state={pageState({ section: "galaxy", panel: "chats", chat: true })} onNavigate={go(() => project.onSection("galaxy"))} dataAttrs={{ "data-sidebar-section": "galaxy", ...(project.galaxyReady ? {} : { "data-sidebar-not-ready": "" }) }} />
      ) : null}
      <SidebarRow rail={railMode} height={height} icon={LuxiaConstellationIcon} label="Constellations" state={pageState({ section: "constellations", panel: "constellations" })} onNavigate={go(() => project.onSection("constellations"))} panel={panelToggle("constellations", "Constellations")} dataAttrs={{ "data-sidebar-section": "constellations" }} />
      <SidebarRow rail={railMode} height={height} icon={LuxiaChatIcon} label="Chats" ariaLabel={`Chats in ${project.label}`} state={pageState({ section: "chats", panel: "chats", chat: true })} onNavigate={go(() => project.onSection("chats"))} panel={panelToggle("chats", "Chats")} dataAttrs={{ "data-sidebar-section": "chats" }} />
      <SidebarRow rail={railMode} height={height} icon={LuxiaDashboardIcon} label="Dashboards" state={pageState({ section: "dashboard", panel: "dashboard" })} onNavigate={go(() => project.onSection("dashboard"))} panel={panelToggle("dashboard", "Dashboards")} dataAttrs={{ "data-sidebar-section": "dashboard" }} />
      <SidebarRow rail={railMode} height={height} icon={LuxiaVirtualAssistantIcon} label="Vidgets" state={pageState({ section: ["vidgets", "virtual-assistant"], panel: "vidgets" })} onNavigate={go(() => project.onSection("vidgets"))} panel={panelToggle("vidgets", "Vidgets")} dataAttrs={{ "data-sidebar-section": "vidgets" }} />
      {project.showPipelines ? (
        <SidebarRow rail={railMode} height={height} icon={LuxiaPipelineIcon} label="Pipelines" state={pageState({ section: "pipelines", panel: "pipelines" })} onNavigate={go(() => project.onSection("pipelines"))} panel={panelToggle("pipelines", "Pipelines")} dataAttrs={{ "data-sidebar-section": "pipelines" }} />
      ) : null}
      <SidebarRow rail={railMode} height={height} icon={LuxiaUserPermissionsIcon} label="Members & Roles" state={pageState({ section: "members" })} onNavigate={go(() => project.onSection("members"))} dataAttrs={{ "data-sidebar-section": "members" }} />
    </div>
  ) : null;

  if (rail) {
    const railH = compact ? 34 : 38;
    const orgItems: RailMenuItem[] = [
      { key: "users", label: "Users", icon: OrgUsersIcon, current: Boolean(active.users), onSelect: go(props.onUsers) },
      { key: "access-levels", label: "Access Levels", icon: OrgAccessIcon, current: Boolean(active.accessLevels), onSelect: go(props.onAccessLevels) },
      ...(props.canAdministerPipelines ? [{ key: "pipeline-admin", label: "Pipeline Admin", icon: LuxiaPipelineIcon as Icon, current: Boolean(active.adminPipelines), onSelect: go(props.onAdminPipelines) }] : []),
    ];
    return (
      <nav aria-label="Main" className="flex h-full min-h-0 flex-col px-2" data-core-ux-workspace-nav="rail" data-unified-sidebar="rail" {...navKeys}>
        <div className="flex-none space-y-0.5">
          <SidebarRow rail height={railH} icon={LuxiaHomeIcon} label="Home" state={homeState} onNavigate={go(props.onHome)} />
          <SidebarRow rail height={railH} icon={NewChatIcon} accent label={newChatLabel} title="New chat" onNavigate={go(workspace.onNewChat)} dataGuide="sidebar-new-chat" />
          <SidebarRow rail height={railH} icon={SearchIcon} label="Search" title={searchTitle} state={searchOpen ? "ancestor" : "idle"} expanded={searchOpen} controls={props.panelIds.findchat} keyShortcuts="Meta+K Control+K" onNavigate={(trigger) => props.onSearch(trigger)} dataAttrs={{ "data-sidebar-search": "" }} />
        </div>
        <div className="mx-1 my-2 h-px flex-none" style={{ background: DIVIDER }} />
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden luxia-scrollbar luxia-scrollbar-dark" data-guide="sidebar-projects">
          {project ? (
            <>
              <ProjectIdentity rail name={project.label} role={roleOf(project.id)} open={openPanel === "projects"} controls={props.panelIds.projects} height={railH + 2} onClick={(event) => props.onTogglePanel("projects", event.currentTarget)} />
              {projectPages(true, railH)}
            </>
          ) : (
            <>
              <SidebarRow rail height={railH} icon={LuxiaProjectsIcon} label="Projects" title="Projects" state={projectsState} expanded={openPanel === "projects"} controls={props.panelIds.projects} onNavigate={(trigger) => props.onTogglePanel("projects", trigger)} dataAttrs={{ "data-sidebar-projects": "" }} />
              <SidebarRow rail height={railH} icon={LuxiaChatIcon} label="Chats" title="Chats" state={chatsState} expanded={globalChatsOpen} controls={props.panelIds.findchat} onNavigate={(trigger) => props.onTogglePanel("findchat", trigger)} dataAttrs={{ "data-sidebar-chats": "" }} />
            </>
          )}
        </div>
        <div className="flex-none space-y-0.5 pt-2" style={{ boxShadow: `inset 0 1px 0 ${DIVIDER}` }}>
          <SidebarRow rail height={railH} icon={LuxiaDatasourceIcon} label="Data Sources" state={active.dataSources ? "selected" : "idle"} onNavigate={go(props.onDataSources)} />
          <SidebarRow rail height={railH} icon={LuxiaToolsGalleryIcon} label="Tools" state={active.tools ? "selected" : "idle"} onNavigate={go(props.onTools)} />
          <SidebarRow rail height={railH} icon={ExploreIcon} label="Explore Luxia" meta={props.exploreUnread > 0 ? `${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : undefined} ariaLabel={props.exploreUnread > 0 ? `Explore Luxia, ${props.exploreUnread} new ${props.exploreUnread === 1 ? "update" : "updates"}` : "Explore Luxia"} indicator={props.exploreUnread > 0} state={active.explore ? "selected" : "idle"} onNavigate={go(props.onExplore)} />
          <RailMenu icon={OrgIcon} label="Organization" title="Organization" items={orgItems} active={orgActive} height={railH} />
        </div>
      </nav>
    );
  }

  const noProjects = workspace.projects.length === 0;
  const activityRow = (item: SidebarActivity) => {
    const isProject = item.type === "project";
    const context = isProject ? "Project" : `Chat · ${item.chatKind === "ask" ? "Ask Luxia" : item.projectName ?? ""}`;
    const isOpen = isProject ? false : item.chatKind === "ask" ? item.id === workspace.activeAskId : item.id === workspace.activeChatId;
    // The same ⋯ menu and rules as the Projects and Chats panels.
    const pinned = isProject
      ? Boolean(workspace.pinnedProjectIds?.includes(item.id))
      : workspace.pinnedChats.some((chat) => chat.key === item.key);
    const actions = isProject
      ? projectRowActions(workspace, { id: item.id, label: item.title })
      : conversationActions(workspace, { id: item.id, kind: item.chatKind ?? "constellation", title: item.title, pinned });
    return (
      <div key={item.key} className="group/prow relative">
      <SidebarRow
        icon={isProject ? LuxiaProjectsIcon : chatIcon(item.chatKind)}
        label={item.title}
        subline={context}
        ariaLabel={isProject ? `${item.title}, Project` : `${item.title}, chat${item.chatKind === "ask" ? ", Ask Luxia" : `, in ${item.projectName}`}`}
        title={`${item.title} · ${context}`}
        height={activityH}
        state={isOpen && !openPanel ? "ancestor" : "idle"}
        onNavigate={go(() => (isProject ? workspace.onOpenProject(item.id) : item.chatKind === "ask" ? workspace.onOpenAsk(item.id) : workspace.onOpenChat(item.id)))}
        dataAttrs={{ "data-sidebar-activity": item.key }}
        trailing={<span aria-hidden className={`${activityH >= 44 ? "w-11" : "w-7"} flex-shrink-0`} />}
      />
      <RowActionsMenu actions={actions} />
      </div>
    );
  };

  return (
    <RowTouchContext.Provider value={touch}>
    <nav aria-label="Main" className="flex h-full min-h-0 flex-col" data-core-ux-workspace-nav="" data-unified-sidebar="" {...navKeys}>
      {/* Home, New chat and Search (fixed, the same in every context). */}
      <div className="flex-none space-y-0.5 px-2">
        <SidebarRow icon={LuxiaHomeIcon} label="Home" height={rowH} state={homeState} onNavigate={go(props.onHome)} />
        {/* Outside a Project the row says where a new chat goes (Ask Luxia); inside a Project it stays "New chat". */}
        <SidebarRow icon={NewChatIcon} accent label="New chat" meta={project ? undefined : "Ask Luxia"} ariaLabel={newChatLabel} title={newChatLabel} height={rowH} onNavigate={go(workspace.onNewChat)} dataGuide="sidebar-new-chat" />
        <SidebarRow
          icon={SearchIcon}
          label="Search"
          meta={touch || searchOpen ? undefined : FIND_SHORTCUT}
          ariaLabel="Search"
          title={searchTitle}
          keyShortcuts="Meta+K Control+K"
          height={rowH}
          state={searchOpen ? "ancestor" : "idle"}
          expanded={searchOpen}
          controls={props.panelIds.findchat}
          onNavigate={(trigger) => props.onSearch(trigger)}
          dataAttrs={{ "data-sidebar-search": "" }}
        />
      </div>
      <div className={`mx-4 ${compact && !touch ? "mt-1" : "mt-2"} h-px flex-none`} style={{ background: DIVIDER }} />

      {/* Global: the collections and Recent Activity. In a Project: CURRENT PROJECT. The only part that scrolls. */}
      <div className="relative min-h-0 flex-1">
        <div ref={midRef} className={`h-full overflow-y-auto overflow-x-hidden px-2 ${compact && !touch ? "pb-1 pt-1" : "pb-2 pt-2"} luxia-scrollbar luxia-scrollbar-dark luxia-scrollbar-vertical luxia-scrollbar-sidebar`} data-sidebar-middle="">
          {project ? (
            <div role="group" aria-labelledby={projectTitleId} data-sidebar-project-block="">
              <SectionTitle id={projectTitleId} label="Current Project" height={rowH} />
              <div className={compact && !touch ? "" : "mt-0.5"}>
                <ProjectIdentity name={project.label} role={roleOf(project.id)} open={openPanel === "projects"} controls={props.panelIds.projects} height={rowH} onClick={(event) => props.onTogglePanel("projects", event.currentTarget)} />
              </div>
              <div className={compact && !touch ? "" : "mt-0.5"}>{projectPages(false, rowH)}</div>
            </div>
          ) : (
            <>
              <div className="space-y-0.5" data-guide="sidebar-projects">
                <SidebarRow
                  icon={LuxiaProjectsIcon}
                  label="Projects"
                  ariaLabel="Projects"
                  title="Projects: search, pinned and all your Projects"
                  height={rowH}
                  state={projectsState}
                  expanded={openPanel === "projects"}
                  controls={props.panelIds.projects}
                  trailing={<PanelMark open={openPanel === "projects"} height={rowH} />}
                  onNavigate={(trigger) => props.onTogglePanel("projects", trigger)}
                  dataAttrs={{ "data-sidebar-projects": "" }}
                />
                {noProjects ? (
                  workspace.canCreateProject ? (
                    <SidebarRow icon={NewProjectIcon} label="Create your first Project" height={rowH} depth={1} onNavigate={go(workspace.onNewProject)} dataAttrs={{ "data-sidebar-create-first-project": "" }} />
                  ) : (
                    <p className="pl-[38px] pr-2.5 pb-1 luxia-type-caption" style={{ color: MUTED }}>Projects you're invited to appear here.</p>
                  )
                ) : null}
                <SidebarRow
                  icon={LuxiaChatIcon}
                  label="Chats"
                  ariaLabel="Chats"
                  title="Chats: pinned and all your chats"
                  height={rowH}
                  state={chatsState}
                  expanded={globalChatsOpen}
                  controls={props.panelIds.findchat}
                  trailing={<PanelMark open={globalChatsOpen} height={rowH} />}
                  onNavigate={(trigger) => props.onTogglePanel("findchat", trigger)}
                  dataAttrs={{ "data-sidebar-chats": "" }}
                  dataGuide="sidebar-chats"
                />
              </div>
              {recentActivity.length > 0 ? (
                <div className="mt-3" role="group" aria-labelledby={recentTitleId} data-sidebar-recent-activity="">
                  <SectionTitle id={recentTitleId} label="Recent activity" info="Quick access to your recently opened Projects and Chats." height={rowH} collapse={{ open: recentOpen, controls: recentId, onToggle: () => setRecentOpen(!recentOpen) }} />
                  <div id={recentId} hidden={!recentOpen} className="mt-0.5 space-y-0.5">
                    {recentActivity.map(activityRow)}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
        {overflowBelow ? <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-9" style={{ background: "linear-gradient(180deg, rgba(17,11,36,0), #110B24)" }} data-sidebar-scroll-cue="" /> : null}
      </div>

      {/* Library, Organization and account (fixed; the account sits below in LeftNav). */}
      <div className="flex-none space-y-0.5 px-2 pb-1 pt-1.5" style={{ boxShadow: `inset 0 1px 0 ${DIVIDER}` }}>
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
    </RowTouchContext.Provider>
  );
}
