import {
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { Activity, BarChart3, Building2, Check, ChevronDown, ChevronRight, Compass, ListChecks, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pin, PinOff, Plus, Shield, Trash2, Users, WandSparkles, X } from "lucide-react";
import { ENABLE_CHATS_BULK_DELETE } from "@/app/features/navigation/chatsBulkDelete"; // [chats bulk delete]
import { BulkSelectButton, BulkSelectionToolbar, SelectableRow, useBulkSelection, type BulkAction } from "@/app/features/navigation/BulkSelection";
import { isWorkspaceSidebar } from "@/app/features/core-ux/previewMode";
import { chatSearchFields, OPEN_WORKSPACE_SEARCH_EVENT, searchChats, searchWorkspace } from "@/app/features/search/workspaceSearch";
import { conversationActions, projectRowActions, RowActionsMenu, RowTouchContext, type RowActions } from "@/app/features/navigation/RowActionsMenu"; // [chats bulk delete]
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import luxiaWordmarkUrl from "@/assets/brand/Luxia-Star.svg";
import sidebarStarLogoUrl from "@/assets/brand/Star.svg";
import { LuxiaStarLogo } from "@/app/components/LuxiaStarLogo";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/app/components/ui/tooltip";
import { AccountMenu } from "@/app/features/navigation/AccountMenu";
import type { SidebarConversation, SidebarWorkspace, WorkspaceChatKind } from "@/app/features/navigation/UnifiedSidebar";
import { UnifiedSidebar, relativeTime } from "@/app/features/navigation/UnifiedSidebar";
import { LX } from "@/app/features/active-data-tables/luxiaTokens";
import type { ProjectNavSection } from "@/app/features/project-overview/types";
import { formatOrganizationRoleLabel, NO_PROJECT_ROLE_LABEL } from "@/app/features/permissions/currentUser";
import {
  getAccessLevelsPath,
  getAdminPipelinesPath,
  getToolsPath,
  getExplorePath,
  getConstellationSettingsPath,
  getConstellationsPath,
  getDashboardPath,
  getDataSourcesPath,
  getGalaxyPath,
  getOrganizationUsersPath,
  getProjectChatsPath,
  getProjectMembersPath,
  getProjectPipelinesPath,
  getPipelinePath,
  getProjectVidgetsPath,
  getProjectPath,
  getChatPath,
  getConstellationChatPath,
  getVidgetSettingsPath,
} from "@/app/features/project/projectPaths";
import { canViewProjectPipelines } from "@/app/features/pipelines/access";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaHomeIcon,
  LuxiaPipelineIcon,
  LuxiaProjectsIcon,
  LuxiaSettingsIcon,
  LuxiaToolsGalleryIcon,
  LuxiaUserPermissionsIcon,
  LuxiaVirtualAssistantIcon,
  type LuxiaIconProps,
} from "@/assets/icons";
import { canAccessProjectSettingsForUser } from "@/app/features/permissions/accessGuards";
import type { ProjectRole } from "@/app/features/permissions/types";
import { consumeOutsidePress } from "./consumeOutsidePress";

export const SIDEBAR_WIDTH_EXPANDED = 280;
export const SIDEBAR_WIDTH_COLLAPSED = 76;
export const SIDEBAR_SECONDARY_WIDTH = 280;
export const LEFT_NAV_COLLAPSED_STORAGE_KEY = "luxia-left-nav-collapsed";
export const LEFT_NAV_MOBILE_BREAKPOINT = 768;

/** Visible size of the main sidebar toggle (see SidebarCollapseToggle). */
const SIDEBAR_TOGGLE_SIZE = 32;
/** Secondary panel header: left clearance so the edge-mounted toggle never overlaps its title. */
const SECONDARY_HEADER_TOGGLE_CLEARANCE = 30;
const SIDEBAR_LOGO_WIDTH = 119.66;
const SIDEBAR_LOGO_HEIGHT = 46.64;
const SIDEBAR_BRAND_LEFT = 24;
/** The <aside> the sidebar toggle controls (aria-controls). */
export const SIDEBAR_ID = "luxia-main-sidebar";
const SIDEBAR_BRAND_TOP = 16;
const SIDEBAR_BRAND_BOTTOM = 12;
const SIDEBAR_STAR_WIDTH = 538.11;
const SIDEBAR_STAR_HEIGHT = 674.69;
const SIDEBAR_STAR_INTERSECTION_X = 174;
const SECONDARY_QUICK_LIMIT = 10;
const SECONDARY_SEARCH_RESULT_LIMIT = 12;
const PROJECT_SWITCHER_LIST_LIMIT = 50;

const SIDEBAR_PROFILE_NAME = "User name";

type NavIconComponent = (props: LuxiaIconProps) => ReactElement;
/** Organization panel icons (the same icons as the Settings dialog's Organization sections). */
const lucideNavIcon = (Icon: typeof Building2): NavIconComponent => function OrgPanelIcon({ size = 16, color }) {
  return <Icon size={size} color={color ?? "currentColor"} strokeWidth={1.9} aria-hidden />;
};
const OrgGeneralIcon = lucideNavIcon(Building2);
const OrgUsersIcon = lucideNavIcon(Users);
const OrgAccessIcon = lucideNavIcon(Shield);
const OrgUsageIcon = lucideNavIcon(BarChart3);
const OrgAnalyticsIcon = lucideNavIcon(Activity);
/** Preview (v3.1) Find a chat: Ask Luxia conversations. */
const AskLuxiaPanelIcon: NavIconComponent = ({ size = 16, color }) => <WandSparkles size={size} color={color ?? "currentColor"} strokeWidth={1.9} aria-hidden />;

function LuxiaOrgUsersIcon({
  size = 16,
  color = "currentColor",
  className,
  style,
  ...rest
}: LuxiaIconProps) {
  return (
    <span
      className={className}
      style={{ display: "inline-flex", color, lineHeight: 0, ...style }}
      {...rest}
    >
      <Users size={size} strokeWidth={1.75} color="currentColor" aria-hidden />
    </span>
  );
}

type FlyoutKind =
  | "constellations"
  | "chats"
  | "dashboard"
  | "vidgets"
  | "pipelines"
  | "projects"
  /** Preview (v3.1) only: Find a chat as a Secondary Sidebar panel. */
  | "findchat"
  /** Preview only: the Organization panel (settings, Users, Access Levels, Pipeline Admin). */
  | "organization";

export type LeftNavDashboardPreview = {
  id: string;
  label: string;
  updatedAtTimestamp: number;
};

export type LeftNavVidgetPreview = {
  id: string;
  label: string;
  updatedAtTimestamp: number;
};

export type LeftNavPipelinePreview = {
  id: string;
  label: string;
  /** Optional technical id — used for search matching only, not shown in the row. */
  dagId?: string;
  updatedAtTimestamp: number;
};

export type LeftNavChatPreview = {
  id: string;
  label: string;
  chatSource: "galaxy" | "constellation";
  constellationId?: string;
  lastOpenedTimestamp: number;
  pinned?: boolean;
  /** Preview (v3.1): the chat has unsent text in the existing draft store. */
  draft?: boolean;
};

export type LeftNavConstellationPreview = {
  id: string;
  label: string;
  type?: string;
  updatedAtTimestamp: number;
  pinned?: boolean;
};

export type LeftNavProjectPreview = {
  id: string;
  label: string;
  projectRole?: ProjectRole | null;
};

type DemoPrototypeUser = {
  id: string;
  name: string;
  orgRole: string;
  projectRole: ProjectRole | null;
  contextLabel: string;
};

export type LeftNavProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  isMobileDrawer?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  homeActive?: boolean;
  organizationUsersActive?: boolean;
  accessLevelsActive?: boolean;
  dataSourcesActive?: boolean;
  adminPipelinesActive?: boolean;
  toolsActive?: boolean;
  exploreActive?: boolean;
  /** Important unread updates; shows a subtle dot on Explore Luxia when above 0. */
  exploreUnreadCount?: number;
  /** When false, Pipeline Admin nav item is hidden (non–Org Admin). */
  canAdministerPipelines?: boolean;
  /**
   * When true, auto-closes the Pipelines secondary collector rail so
   * Main Nav + Detail are not squeezed on mid-width viewports.
   */
  collapsePipelinesCollector?: boolean;
  projectId?: string | null;
  projectLabel?: string | null;
  showProjectContext?: boolean;
  showGalaxy?: boolean;
  activeProjectSection?: ProjectNavSection | null;
  activeChatId?: string | null;
  activeConstellationId?: string | null;
  /** The open named Dashboard, highlighted in the Dashboards panel. */
  activeDashboardId?: string | null;
  activeVidgetId?: string | null;
  activePipelineId?: string | null;
  projectChats?: LeftNavChatPreview[];
  projectConstellations?: LeftNavConstellationPreview[];
  /** The Project's named Dashboards (not outputs). */
  projectDashboards?: LeftNavDashboardPreview[];
  projectVidgets?: LeftNavVidgetPreview[];
  projectPipelines?: LeftNavPipelinePreview[];
  switchableProjects?: LeftNavProjectPreview[];
  chatTotalCount?: number;
  constellationTotalCount?: number;
  dashboardTotalCount?: number;
  vidgetTotalCount?: number;
  pipelineTotalCount?: number;
  onHomeClick?: () => void;
  onOrganizationUsersClick?: () => void;
  onAccessLevelsClick?: () => void;
  onDataSourcesClick?: () => void;
  onAdminPipelinesClick?: () => void;
  /** Preview: Organization settings (the Settings dialog's Organization sections). */
  onOrganizationSettingsClick?: (section: "general" | "usage" | "analytics") => void;
  /** Organization Analytics is shown to Org Admins only (existing rule). */
  canViewOrganizationAnalytics?: boolean;
  onToolsClick?: () => void;
  onExploreClick?: () => void;
  onProjectSectionClick?: (section: ProjectNavSection, projectId?: string) => void;
  onSwitchProject?: (projectId: string) => void;
  onOpenChat?: (chatId: string) => void;
  /** Whether the current user may delete this Chat (the app's existing rule). Omit to hide row actions. */
  canDeleteChat?: (chatId: string) => boolean;
  /** Ask the app to confirm and delete this Chat (the app shows the confirmation dialog). */
  onRequestDeleteChat?: (chatId: string) => void;
  /**
   * [chats bulk delete] Ask the app to confirm and delete these Chats (one dialog). `done` receives the ids
   * that could NOT be deleted (empty = all deleted); it is not called when the user cancels.
   */
  onRequestDeleteChats?: (chatIds: string[], done: (failedIds: string[]) => void) => void;
  onOpenConstellation?: (projectId: string, constellationId: string) => void;
  onOpenDashboard?: (projectId: string, dashboardId: string) => void;
  onOpenVidget?: (projectId: string, vidgetId: string) => void;
  onOpenPipeline?: (projectId: string, pipelineId: string) => void;
  prototypeUser?: { id: string; name: string; email: string; orgRole: string };
  prototypeProjectRole?: ProjectRole | null;
  activeProjectLabel?: string | null;
  onPrototypeUserChange?: (userId: string) => void;
  prototypeUsers?: DemoPrototypeUser[];
  onSettingsClick?: () => void;
  /** Simplified Core UX: "Replay guided setup" in the account menu. */
  onReplaySetup?: () => void;
  onLogout?: () => void;
  /** Notifies shell when desktop secondary rail open state changes (for content width). */
  onSecondaryRailOpenChange?: (open: boolean) => void;
  /**
   * [workspace default layout] Each new `openToken` (> 0) opens the Chats panel once (desktop only) and
   * reveals the current Chat. When `inWorkspace` turns false, a panel opened this way and not touched
   * since is closed again. Manual toggles always win inside the workspace.
   */
  workspaceChatsPanel?: { openToken: number; inWorkspace: boolean };
  /** Simplified Core UX preview (variants c and e): Projects and conversations in the sidebar. */
  workspace?: SidebarWorkspace;
  /** Unified sidebar: the last Project worked in, shown in the switcher while no Project is current. */
  workspaceLastProject?: { id: string; label: string; showGalaxy: boolean; galaxyReady: boolean } | null;
};

/** Explore Luxia: a compass, drawn at the nav icon size and colour like the Luxia icons. */
function ExploreNavIcon({ size = 16, color }: LuxiaIconProps) {
  return <Compass size={size} color={color ?? "currentColor"} strokeWidth={1.9} aria-hidden />;
}

const NAV_TOP_ITEMS: {
  id: string;
  icon: NavIconComponent;
  label: string;
  available: boolean;
  unavailableHint?: string;
}[] = [
  { id: "home", icon: LuxiaHomeIcon, label: "Home", available: true },
  { id: "orgusers", icon: LuxiaOrgUsersIcon, label: "Users", available: true },
  { id: "accesslevels", icon: LuxiaUserPermissionsIcon, label: "Access Levels", available: true },
  {
    id: "datasources",
    icon: LuxiaDatasourceIcon,
    label: "Data Sources",
    available: true,
  },
  {
    id: "tools",
    icon: LuxiaToolsGalleryIcon,
    label: "Tools",
    available: true,
  },
  {
    id: "explore",
    icon: ExploreNavIcon,
    label: "Explore Luxia",
    available: true,
  },
  {
    id: "adminpipelines",
    icon: LuxiaPipelineIcon,
    label: "Pipeline Admin",
    available: true,
  },
];

/** Flip when a real Project Settings route/page exists in the prototype. */
const PROJECT_SETTINGS_DESTINATION_AVAILABLE = false;

function pickQuickFlyoutItems<T extends { id: string; pinned?: boolean }>(
  items: T[],
  activeId: string | null | undefined,
  limit: number,
  rank: (item: T) => number,
): T[] {
  if (items.length <= limit) {
    return [...items].sort((a, b) => {
      const pinA = a.pinned ? 1 : 0;
      const pinB = b.pinned ? 1 : 0;
      if (pinA !== pinB) return pinB - pinA;
      return rank(b) - rank(a);
    });
  }
  const active = activeId ? items.find((item) => item.id === activeId) : undefined;
  const rest = items
    .filter((item) => item.id !== active?.id)
    .sort((a, b) => {
      const pinA = a.pinned ? 1 : 0;
      const pinB = b.pinned ? 1 : 0;
      if (pinA !== pinB) return pinB - pinA;
      return rank(b) - rank(a);
    });
  if (active) return [active, ...rest.slice(0, limit - 1)];
  return rest.slice(0, limit);
}

/** Chats A–Z by displayed name: case-insensitive, natural numbers ("Chat 2" < "Chat 10"), stable. */
const CHAT_NAME_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
function sortChatsByName<T extends { id: string; label: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => CHAT_NAME_COLLATOR.compare(a.label.trim(), b.label.trim()) || a.id.localeCompare(b.id));
}

function filterFlyoutSearch<T extends { label: string }>(
  items: T[],
  query: string,
  limit: number,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return items.filter((item) => item.label.toLowerCase().includes(q)).slice(0, limit);
}

function NavItem({
  icon: Icon,
  label,
  active,
  count,
  collapsed,
  disabled,
  href,
  onClick,
  tooltip,
  indent,
  ariaExpanded,
  ariaControls,
  buttonRef,
  indicator = false,
}: {
  icon: NavIconComponent;
  label: string;
  active?: boolean;
  count?: number;
  collapsed?: boolean;
  disabled?: boolean;
  href?: string;
  onClick?: () => void;
  tooltip?: string;
  indent?: boolean;
  ariaExpanded?: boolean;
  ariaControls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  /** A small dot on the icon (e.g. unread updates); the tooltip / label says what it means. */
  indicator?: boolean;
}) {
  const isDisabled = Boolean(disabled);
  const tip = tooltip ?? label;
  const className = `w-full flex items-center rounded-[10px] transition-colors group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)] ${
    collapsed ? "justify-center h-[40px] px-0" : `gap-3 ${indent ? "pl-8 pr-3" : "px-3.5"} h-[40px] text-left`
  } ${isDisabled ? "cursor-not-allowed" : ""}`;
  const style = {
    background: active ? "rgba(255,255,255,0.12)" : "transparent",
    opacity: isDisabled && !active ? 0.48 : 1,
  } as const;
  const onMouseEnter = (e: ReactMouseEvent<HTMLElement>) => {
    if (!active && !isDisabled) e.currentTarget.style.background = "rgba(255,255,255,0.06)";
  };
  const onMouseLeave = (e: ReactMouseEvent<HTMLElement>) => {
    if (!active) e.currentTarget.style.background = "transparent";
  };

  const content = (
    <>
      <span className="relative flex-shrink-0" aria-hidden>
        <Icon size={16} color={active ? "white" : "rgba(255,255,255,0.55)"} />
        {indicator ? (
          <span
            className="absolute -right-1 -top-0.5 size-[7px] rounded-full"
            style={{ background: "var(--luxia-cyan-40, #96dbfb)", boxShadow: "0 0 0 2px var(--luxia-sidebar-bg, #1d1238)" }}
            data-nav-indicator=""
          />
        ) : null}
      </span>
      {!collapsed ? (
        <>
          <span
            className="flex-1 luxia-type-nav-sidebar truncate"
            style={{ color: active ? "white" : "rgba(255,255,255,0.7)" }}
            title={label}
          >
            {label}
          </span>
          {typeof count === "number" ? (
            <span
              className="luxia-type-caption tabular-nums"
              style={{ color: "rgba(255,255,255,0.4)" }}
              aria-label={`${count} total`}
            >
              {count}
            </span>
          ) : null}
        </>
      ) : null}
    </>
  );

  const item = isDisabled ? (
    <button type="button" disabled aria-label={tip} aria-disabled className={className} style={style}>
      {content}
    </button>
  ) : href ? (
    <a
      href={href}
      aria-label={tip}
      aria-current={active ? "page" : undefined}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      className={className}
      style={style}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {content}
    </a>
  ) : (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-label={tip}
      aria-current={active ? "page" : undefined}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      className={className}
      style={style}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {content}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {isDisabled ? <span className="block w-full">{item}</span> : item}
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>{tip}</TooltipContent>
      </Tooltip>
    );
  }

  return item;
}

function LuxiaLogo() {
  return (
    <img
      src={luxiaWordmarkUrl}
      alt="Luxia"
      width={SIDEBAR_LOGO_WIDTH}
      height={SIDEBAR_LOGO_HEIGHT}
      style={{ display: "block", objectFit: "contain", flexShrink: 0 }}
    />
  );
}

function CollapsedStarLogo() {
  return (
    <div aria-label="Luxia" role="img">
      <LuxiaStarLogo size={26} />
    </div>
  );
}

/** Unified sidebar surface: the dark navigation colour (middle stop of the old gradient), flat. */
const UNIFIED_SIDEBAR_SURFACE = "#110B24";

function SidebarStarDecoration() {
  const left = -(SIDEBAR_STAR_INTERSECTION_X - SIDEBAR_BRAND_LEFT);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      <img
        src={sidebarStarLogoUrl}
        alt=""
        width={SIDEBAR_STAR_WIDTH}
        height={SIDEBAR_STAR_HEIGHT}
        style={{
          position: "absolute",
          left,
          top: -80,
          opacity: 0.07,
          objectFit: "contain",
          maxWidth: "none",
        }}
      />
    </div>
  );
}

/**
 * Main sidebar toggle. Desktop: a dark rounded square (the sidebar's own surface, never a
 * white circle or a chevron, so it cannot read as "Back"), centred on the MAIN sidebar's right edge
 * at logo height. It is mounted in the main <aside>, so it follows that edge when the width changes
 * and never moves when a secondary panel opens. Mobile drawer: the same control closes the drawer.
 */
function SidebarCollapseToggle({
  collapsed,
  onToggle,
  variant = "desktop",
  className = "",
  style,
}: {
  collapsed: boolean;
  onToggle: () => void;
  variant?: "desktop" | "drawer";
  className?: string;
  style?: React.CSSProperties;
}) {
  const drawer = variant === "drawer";
  const label = drawer ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar";
  const Icon = !drawer && collapsed ? PanelLeftOpen : PanelLeftClose;
  if (drawer) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded
        aria-controls={SIDEBAR_ID}
        data-luxia-sidebar-toggle="drawer"
        className={`flex size-11 shrink-0 items-center justify-center rounded-[8px] text-[rgba(255,255,255,0.72)] transition-colors duration-150 hover:bg-[rgba(255,255,255,0.08)] hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.7)] motion-reduce:transition-none ${className}`.trim()}
        style={style}
      >
        <Icon size={18} strokeWidth={1.9} aria-hidden />
      </button>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!collapsed}
          aria-controls={SIDEBAR_ID}
          data-luxia-sidebar-toggle={collapsed ? "collapsed" : "expanded"}
          // Transparent hit area (40px; 44px on touch screens) centred on the edge by transform, so
          // the size can change without moving the centre. The visible 32px square is the inner span.
          className={`group absolute z-[6] flex size-10 items-center justify-center rounded-[12px] outline-none [@media(pointer:coarse)]:size-11 ${className}`.trim()}
          style={{ transform: "translate(50%, -50%)", ...style }}
        >
          <span
            aria-hidden
            // Rest: icon white/72%. Hover: white icon + 8% white overlay (layered over the sidebar
            // gradient). Focus: two-tone ring — dark 2px offset (visible on the white page) + light
            // 2px ring (visible on the dark sidebar), ≥3:1 on both surfaces.
            // The drop shadow is a class (not inline) so Tailwind's focus ring can combine with it.
            className="flex items-center justify-center rounded-[8px] text-[rgba(255,255,255,0.72)] shadow-[0_2px_8px_rgba(8,5,18,0.28)] transition-[color,background-color] duration-150 [--luxia-toggle-overlay:transparent] group-hover:text-white group-hover:[--luxia-toggle-overlay:rgba(255,255,255,0.08)] group-focus-visible:text-white group-focus-visible:ring-2 group-focus-visible:ring-[rgb(150,219,251)] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#110B24] motion-reduce:transition-none"
            style={{
              width: SIDEBAR_TOGGLE_SIZE,
              height: SIDEBAR_TOGGLE_SIZE,
              background: `linear-gradient(var(--luxia-toggle-overlay), var(--luxia-toggle-overlay)), ${LX.gradient.nav}`,
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            <Icon size={16} strokeWidth={1.75} />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}

function ProjectDisclosureSection({
  label,
  icon: Icon,
  count,
  href,
  active,
  childActive = false,
  expanded,
  onToggleExpand,
  onNavigate,
  panelId,
  anchorRef,
  disclosureRef,
}: {
  label: string;
  icon: NavIconComponent;
  count: number;
  href?: string;
  active: boolean;
  childActive?: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onNavigate: () => void;
  panelId: string;
  anchorRef?: Ref<HTMLDivElement>;
  disclosureRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <div ref={anchorRef} className="space-y-px">
      <div className="flex items-stretch gap-0.5">
        <a
          href={href}
          aria-current={active && !childActive ? "page" : undefined}
          aria-label={label}
          className="min-w-0 flex-1 flex items-center gap-3 rounded-[10px] px-3.5 h-[40px] no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
          style={{
            background: active || expanded ? "rgba(255,255,255,0.12)" : "transparent",
          }}
          onClick={(e) => {
            e.preventDefault();
            onNavigate();
          }}
          onMouseEnter={(e) => {
            if (!active && !expanded) e.currentTarget.style.background = "rgba(255,255,255,0.06)";
          }}
          onMouseLeave={(e) => {
            if (!active && !expanded) e.currentTarget.style.background = "transparent";
          }}
        >
          <Icon
            size={16}
            color={active || expanded ? "white" : "rgba(255,255,255,0.55)"}
            aria-hidden
          />
          <span
            className="flex-1 luxia-type-nav-sidebar truncate"
            style={{ color: active || expanded ? "white" : "rgba(255,255,255,0.7)" }}
          >
            {label}
          </span>
          {typeof count === "number" ? (
            <span className="luxia-type-caption tabular-nums" style={{ color: "rgba(255,255,255,0.4)" }}>
              {count}
            </span>
          ) : null}
        </a>
        <button
          ref={disclosureRef}
          type="button"
          className="flex h-[40px] w-9 flex-shrink-0 items-center justify-center rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
          style={{
            color: expanded ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.55)",
            background: expanded ? "rgba(255,255,255,0.08)" : "transparent",
          }}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={expanded ? `Close ${label} panel` : `Open ${label} panel`}
          onClick={onToggleExpand}
        >
          <ChevronDown
            size={16}
            strokeWidth={2}
            style={{
              transform: expanded ? "rotate(0deg)" : "rotate(-90deg)",
              transition: "transform 160ms ease",
            }}
          />
        </button>
      </div>
    </div>
  );
}

function FlyoutNavRow(props: {
  icon: NavIconComponent;
  label: string;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  /** Simplified Core UX: the row's ⋯ menu (RowActionsMenu), at the end of the row. */
  actions?: RowActions;
}) {
  if (!props.actions) return <FlyoutNavRowBase {...props} />;
  return (
    <div className="group/prow relative">
      <FlyoutNavRowBase {...props} reserveEnd />
      <RowActionsMenu actions={props.actions} visible={Boolean(props.active)} />
    </div>
  );
}

function FlyoutNavRowBase({
  icon: Icon,
  label,
  active,
  href,
  onClick,
  reserveEnd = false,
}: {
  icon: NavIconComponent;
  label: string;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  reserveEnd?: boolean;
}) {
  const activeBg = "rgba(255,255,255,0.07)";
  const idleHoverBg = "rgba(255,255,255,0.05)";
  const className =
    `w-full flex items-center gap-3 rounded-[10px] px-3.5 ${reserveEnd ? "pr-10" : ""} h-[40px] text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]`;
  const style = { background: active ? activeBg : "transparent" } as const;

  const content = (
    <>
      <span className="relative flex-shrink-0" aria-hidden>
        <Icon size={16} color={active ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.55)"} />
      </span>
      <span
        className="min-w-0 flex-1 truncate luxia-type-nav-sidebar"
        style={{ color: active ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.7)" }}
      >
        {label}
      </span>
    </>
  );

  const handlers = {
    onMouseEnter: (e: ReactMouseEvent<HTMLElement>) => {
      if (!active) e.currentTarget.style.background = idleHoverBg;
    },
    onMouseLeave: (e: ReactMouseEvent<HTMLElement>) => {
      e.currentTarget.style.background = active ? activeBg : "transparent";
    },
  };

  if (href) {
    return (
      <a
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={className}
        style={style}
        onClick={(e) => {
          e.preventDefault();
          onClick?.();
        }}
        {...handlers}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={className}
      style={style}
      onClick={onClick}
      {...handlers}
    >
      {content}
    </button>
  );
}

/**
 * Preview (v3.1) row for the original Secondary Sidebar: same panel, one quiet fill for the open item,
 * names wrap (the distinguishing end stays visible), an optional second line, ✓ for the current Project.
 */
function PanelRow({
  icon: Icon,
  label,
  meta,
  active,
  current,
  draft,
  href,
  onClick,
  lines = 2,
  metaTrail,
  actions,
  dataAttrs,
}: {
  icon: NavIconComponent;
  label: string;
  meta?: string;
  /** Right end of the second line (a time); never truncated. */
  metaTrail?: string;
  /** A ⋯ menu (Pin, Unpin, Delete). */
  actions?: { label: string; items: { key: string; label: string; onSelect: () => void; destructive?: boolean; opensDialog?: boolean }[] };
  active?: boolean;
  current?: boolean;
  draft?: boolean;
  href?: string;
  onClick?: () => void;
  lines?: 1 | 2 | 3;
  dataAttrs?: Record<string, string>;
}) {
  // When an item opens a dialog, the closing menu must not pull focus back to its trigger.
  const menuOpensDialog = useRef(false);
  // Touch (phone sheets): rows are at least 44 px tall.
  const touch = useContext(RowTouchContext);
  const strong = active || current;
  const clamp = lines === 1 ? "truncate" : lines === 2 ? "line-clamp-2 break-words" : "line-clamp-3 break-words";
  const content = (
    <>
      <span className="relative flex-shrink-0" aria-hidden>
        <Icon size={18} color={strong ? "white" : "rgba(255,255,255,0.6)"} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block ${clamp} luxia-type-nav-item ${strong ? "font-semibold" : ""}`} style={{ color: strong ? "white" : "rgba(255,255,255,0.8)" }}>{label}</span>
        {meta || metaTrail ? (
          <span className="flex min-w-0 items-baseline gap-2 luxia-type-caption" style={{ color: "rgba(255,255,255,0.5)" }}>
            <span className="min-w-0 flex-1 truncate">{meta}</span>
            {metaTrail ? <span className="flex-shrink-0 tabular-nums">{metaTrail}</span> : null}
          </span>
        ) : null}
      </span>
      {draft ? <span className="flex-shrink-0 luxia-type-caption font-semibold" style={{ color: "rgba(255,255,255,0.92)" }}>Draft</span> : null}
      {current ? (
        <span className="flex flex-shrink-0 items-center" style={{ color: "#96DBFB" }}>
          <span className="sr-only">Current</span>
          <Check size={16} strokeWidth={2} aria-hidden />
        </span>
      ) : null}
    </>
  );
  const className = `luxia-sidebar-row flex w-full ${touch ? "min-h-[44px]" : "min-h-[36px]"} items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb] ${actions ? "pr-10" : ""}`;
  const ariaLabel = [label, meta, metaTrail, draft ? "unsent draft" : undefined, current ? "current Project" : undefined].filter(Boolean).join(", ");
  const row = href ? (
    <a href={href} aria-label={ariaLabel} title={label} aria-current={active ? "page" : undefined} data-selected={active ? "" : undefined} className={className}
      onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return; event.preventDefault(); onClick?.(); }} {...dataAttrs}>
      {content}
    </a>
  ) : (
    <button type="button" aria-label={ariaLabel} title={label} aria-current={active ? "page" : undefined} data-selected={active ? "" : undefined} className={className} onClick={onClick} {...dataAttrs}>
      {content}
    </button>
  );
  if (!actions) return row;
  return (
    <div className="group/prow relative">
      {row}
      <RowActionsMenu actions={actions} visible={Boolean(active || current)} />
    </div>
  );
}

function PanelGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="px-2.5 pb-1 pt-3 text-[11px] font-bold uppercase leading-4 tracking-[0.08em]" style={{ color: "rgba(255,255,255,0.5)" }} data-panel-group="">{label}</p>
      <div className="space-y-px">{children}</div>
    </div>
  );
}

function ProjectSwitcherRow({
  label,
  roleLabel,
  active,
  href,
  onClick,
  wrap = false,
}: {
  label: string;
  roleLabel: string;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  /** Long names wrap to two lines (the distinguishing end stays visible) instead of truncating. */
  wrap?: boolean;
}) {
  const activeBg = "rgba(255,255,255,0.07)";
  const idleHoverBg = "rgba(255,255,255,0.05)";
  const className = wrap
    ? "w-full flex items-center gap-3 rounded-[10px] px-3.5 min-h-[40px] py-1.5 text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96dbfb]"
    : "w-full flex items-center gap-3 rounded-[10px] px-3.5 h-[40px] text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]";
  const style = { background: active ? activeBg : "transparent" } as const;
  const ariaLabel = active
    ? `${label}, current Project, ${roleLabel}`
    : `${label}, ${roleLabel}`;

  const content = (
    <>
      <span className="relative flex-shrink-0" aria-hidden>
        <LuxiaProjectsIcon
          size={16}
          color={active ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.55)"}
        />
      </span>
      <span className={`min-w-0 flex-1 ${wrap ? "" : "truncate"}`}>
        <span
          className={`block luxia-type-nav-sidebar ${wrap ? "line-clamp-2 break-words" : "truncate"}`}
          style={{ color: active ? "rgba(255,255,255,0.92)" : wrap ? "rgba(255,255,255,0.78)" : "rgba(255,255,255,0.7)" }}
          title={wrap ? label : undefined}
        >
          {label}
        </span>
      </span>
      {wrap && /^member$/i.test(roleLabel) ? null : (
        <span
          className="flex-shrink-0 luxia-type-caption truncate"
          style={{ color: wrap ? "rgba(255,255,255,0.64)" : "rgba(255,255,255,0.4)", maxWidth: wrap ? "38%" : "42%" }}
          title={roleLabel}
          aria-hidden
        >
          {roleLabel}
        </span>
      )}
      {active ? (
        <Check
          size={14}
          strokeWidth={2}
          className="flex-shrink-0"
          style={{ color: "rgba(150,219,251,0.85)" }}
          aria-hidden
        />
      ) : null}
    </>
  );

  const handlers = {
    onMouseEnter: (e: ReactMouseEvent<HTMLElement>) => {
      if (!active) e.currentTarget.style.background = idleHoverBg;
    },
    onMouseLeave: (e: ReactMouseEvent<HTMLElement>) => {
      e.currentTarget.style.background = active ? activeBg : "transparent";
    },
  };

  if (href) {
    return (
      <a
        href={href}
        aria-label={ariaLabel}
        aria-current={active ? "page" : undefined}
        data-switcher-row=""
        className={className}
        style={style}
        onClick={(e) => {
          e.preventDefault();
          onClick?.();
        }}
        {...handlers}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      className={className}
      style={style}
      onClick={onClick}
      {...handlers}
    >
      {content}
    </button>
  );
}

function SidebarSecondaryRail({
  id,
  title,
  mode,
  searchPlaceholder,
  noMatchLabel,
  query,
  onQueryChange,
  rows,
  isEmptyList,
  onClose,
  closeLabel,
  searchAction,
  toolbar,
  status,
  listKeyboard = false,
  emptyLabel,
  surface,
  count,
  subtitle,
  listFooter,
}: {
  /** Shown when there is nothing to list (instead of the generic text). */
  emptyLabel?: string;
  id: string;
  title: string;
  mode: "desktop" | "mobile";
  /** Omitted for a short fixed list (Organization): no search field. */
  searchPlaceholder?: string;
  noMatchLabel: string;
  query: string;
  onQueryChange: (value: string) => void;
  rows: ReactNode;
  isEmptyList: boolean;
  /** Closes only the secondary rail — does not affect primary expand/collapse. */
  onClose: () => void;
  closeLabel: string;
  /** [chats bulk delete] control beside the search input (e.g. "Select"). */
  searchAction?: ReactNode;
  /** [chats bulk delete] row under the search, outside the scrolling list (selection toolbar). */
  toolbar?: ReactNode;
  /** Announced result line under the search (e.g. "13 Projects match"). */
  status?: string | null;
  /** ↑/↓ move between the search field and the list rows. */
  listKeyboard?: boolean;
  /** Preview (v3.1): flat surface instead of the gradient, a count after the title and a scope line. */
  surface?: string;
  count?: number;
  subtitle?: string;
  /** Preview (v3.1): a link at the end of the list (also shown when nothing matches). */
  listFooter?: ReactNode;
}) {
  const searching = query.trim().length > 0;
  const onListKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!listKeyboard || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    const root = event.currentTarget;
    const items = [...root.querySelectorAll<HTMLElement>("[data-switcher-row], [data-find-chat-row]")];
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    event.preventDefault();
    const next = event.key === "ArrowDown" ? (index < 0 ? 0 : Math.min(items.length - 1, index + 1)) : index - 1;
    if (next < 0) root.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    else items[next].focus();
  };

  return (
    <div
      id={id}
      role="navigation"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={listKeyboard ? onListKey : undefined}
      className={
        mode === "desktop"
          ? "relative z-[1] flex h-full min-h-0 flex-shrink-0 flex-col overflow-hidden focus:outline-none"
          : "relative z-[2] flex h-full min-h-0 flex-1 flex-col overflow-hidden focus:outline-none"
      }
      style={
        mode === "desktop"
          ? {
            width: SIDEBAR_SECONDARY_WIDTH,
            background:
              "linear-gradient(0deg, rgba(255,255,255,0.035), rgba(255,255,255,0.035)), " +
              (surface ?? LX.gradient.nav),
            borderLeft: "1px solid rgba(255,255,255,0.08)",
          }
          : { background: surface ? `linear-gradient(0deg, rgba(255,255,255,0.035), rgba(255,255,255,0.035)), ${surface}` : LX.gradient.nav }
      }
    >
      <div
        className="flex-shrink-0 px-3.5 pb-2.5 pt-3"
        style={{
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          // Desktop: clear the main sidebar toggle that straddles this panel's left edge.
          ...(mode === "desktop" ? { paddingLeft: SECONDARY_HEADER_TOGGLE_CLEARANCE } : null),
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <p
            className="min-w-0 flex-1 truncate luxia-type-nav-sidebar"
            style={{ color: "rgba(255,255,255,0.92)" }}
          >
            {title}
            {typeof count === "number" ? <span className="ml-1.5 luxia-type-caption font-normal" style={{ color: "rgba(255,255,255,0.5)" }} data-panel-count="">· {count}</span> : null}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
            style={{ color: "rgba(255,255,255,0.62)" }}
            onMouseEnter={(event) => {
              event.currentTarget.style.color = "rgba(255,255,255,0.92)";
              event.currentTarget.style.background = "rgba(255,255,255,0.08)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = "rgba(255,255,255,0.62)";
              event.currentTarget.style.background = "transparent";
            }}
          >
            <X size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
        {subtitle ? <p className="-mt-0.5 truncate luxia-type-caption" style={{ color: "rgba(255,255,255,0.56)" }} data-panel-scope="">{subtitle}</p> : null}
        {searchPlaceholder ? (
        <div className="mt-2.5 flex min-w-0 items-center gap-1.5">
        <label className="block min-w-0 flex-1">
          <span className="sr-only">{searchPlaceholder}</span>
          <input
            type="search"
            value={query}
            placeholder={searchPlaceholder}
            onChange={(e) => onQueryChange(e.target.value)}
            className="h-9 w-full rounded-[8px] border px-3 luxia-type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
            style={{
              borderColor: "rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.08)",
              color: "rgba(255,255,255,0.92)",
            }}
          />
        </label>
        {searchAction}
        </div>
        ) : null}
        {toolbar}
        {status !== undefined ? (
          <p role="status" aria-live="polite" className="mt-2 min-h-[16px] px-0.5 luxia-type-caption" style={{ color: "rgba(255,255,255,0.64)" }} data-secondary-status="">
            {status ?? ""}
          </p>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2 luxia-scrollbar luxia-scrollbar-dark luxia-scrollbar-vertical">
        {isEmptyList ? (
          <p className="px-3.5 py-2 luxia-type-caption" style={{ color: "rgba(255,255,255,0.4)" }}>
            {searching ? noMatchLabel : emptyLabel ?? `No available ${title}`}
          </p>
        ) : (
          <RowTouchContext.Provider value={mode === "mobile" && isWorkspaceSidebar()}><div className="space-y-px">{rows}</div></RowTouchContext.Provider>
        )}
        {listFooter}
      </div>
    </div>
  );
}

export function LeftNav({
  collapsed,
  onToggleCollapsed,
  isMobileDrawer = false,
  mobileOpen = false,
  onMobileClose,
  homeActive,
  organizationUsersActive,
  accessLevelsActive,
  dataSourcesActive,
  adminPipelinesActive,
  toolsActive,
  exploreActive,
  exploreUnreadCount = 0,
  canAdministerPipelines = false,
  collapsePipelinesCollector = false,
  projectId,
  projectLabel,
  showProjectContext = true,
  showGalaxy = true,
  activeProjectSection,
  activeChatId,
  activeConstellationId,
  activeDashboardId,
  activeVidgetId,
  activePipelineId,
  projectChats = [],
  projectConstellations = [],
  projectDashboards = [],
  projectVidgets = [],
  projectPipelines = [],
  switchableProjects = [],
  chatTotalCount,
  constellationTotalCount,
  dashboardTotalCount,
  vidgetTotalCount,
  pipelineTotalCount,
  onHomeClick,
  onOrganizationUsersClick,
  onAccessLevelsClick,
  onDataSourcesClick,
  onAdminPipelinesClick,
  onOrganizationSettingsClick,
  canViewOrganizationAnalytics = false,
  onToolsClick,
  onExploreClick,
  onProjectSectionClick,
  onSwitchProject,
  onOpenChat,
  canDeleteChat,
  onRequestDeleteChat,
  onRequestDeleteChats,
  onOpenConstellation,
  onOpenDashboard,
  onOpenVidget,
  onOpenPipeline,
  prototypeUser,
  prototypeProjectRole,
  activeProjectLabel,
  onPrototypeUserChange,
  prototypeUsers,
  onSettingsClick,
  onReplaySetup,
  onLogout,
  onSecondaryRailOpenChange,
  workspaceChatsPanel,
  workspace,
  workspaceLastProject,
}: LeftNavProps) {
  const reactId = useId();
  const constellationsPanelId = `${reactId}-constellations-rail`;
  const chatsPanelId = `${reactId}-chats-rail`;
  const dashboardPanelId = `${reactId}-dashboard-rail`;
  const vidgetsPanelId = `${reactId}-vidgets-rail`;
  const pipelinesPanelId = `${reactId}-pipelines-rail`;
  const projectsPanelId = `${reactId}-projects-rail`;
  const findChatPanelId = `${reactId}-findchat-rail`;
  const organizationPanelId = `${reactId}-organization-rail`;
  const flyoutPanelIds: Record<FlyoutKind, string> = {
    organization: organizationPanelId,
    projects: projectsPanelId,
    findchat: findChatPanelId,
    constellations: constellationsPanelId,
    chats: chatsPanelId,
    dashboard: dashboardPanelId,
    vidgets: vidgetsPanelId,
    pipelines: pipelinesPanelId,
  };

  const asideRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const constellationsAnchorRef = useRef<HTMLDivElement>(null);
  const chatsAnchorRef = useRef<HTMLDivElement>(null);
  const constellationsDisclosureRef = useRef<HTMLButtonElement>(null);
  const chatsDisclosureRef = useRef<HTMLButtonElement>(null);
  const dashboardAnchorRef = useRef<HTMLDivElement>(null);
  const vidgetsAnchorRef = useRef<HTMLDivElement>(null);
  const pipelinesAnchorRef = useRef<HTMLDivElement>(null);
  const dashboardDisclosureRef = useRef<HTMLButtonElement>(null);
  const vidgetsDisclosureRef = useRef<HTMLButtonElement>(null);
  const pipelinesDisclosureRef = useRef<HTMLButtonElement>(null);
  const collapsedConstellationsRef = useRef<HTMLButtonElement>(null);
  const collapsedChatsRef = useRef<HTMLButtonElement>(null);
  const collapsedDashboardRef = useRef<HTMLButtonElement>(null);
  const collapsedVidgetsRef = useRef<HTMLButtonElement>(null);
  const collapsedPipelinesRef = useRef<HTMLButtonElement>(null);
  const projectSwitcherRef = useRef<HTMLButtonElement>(null);
  const collapsedProjectSwitcherRef = useRef<HTMLButtonElement>(null);
  const restoreFocusKindRef = useRef<FlyoutKind | null>(null);
  // v3.1 Find a chat: whether the panel it replaced was auto-opened, and a restore in progress.
  const prevAutoOpenedRef = useRef(false);
  const restoringPanelRef = useRef(false);
  // v3.1 §7: below 1200 px the preview's panels open over the page instead of beside the sidebar.
  const [narrowDesktop, setNarrowDesktop] = useState(() => typeof window !== "undefined" && window.innerWidth < 1200);
  useEffect(() => {
    if (!workspace || typeof window === "undefined") return;
    const query = window.matchMedia("(max-width: 1199.98px)");
    const update = () => setNarrowDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [workspace]);
  const panelOverlay = Boolean(workspace) && !isMobileDrawer && narrowDesktop;

  const [flyout, setFlyout] = useState<FlyoutKind | null>(null);
  /** Unified sidebar: the control that opened a browse panel (focus returns to it on close). */
  const unifiedTriggerRef = useRef<HTMLElement | null>(null);
  /** [workspace default layout] true while the Chats panel is open only because the workspace default opened it. */
  const autoOpenedChatsRef = useRef(false);
  // [chats bulk delete] selection mode in the Chats panel; ids survive search changes.
  const chatSelection = useBulkSelection();
  // The global Chats panel and the Projects panel use the same selection pattern.
  const findSelection = useBulkSelection();
  const projectSelection = useBulkSelection();
  const constellationSelection = useBulkSelection();
  const dashboardSelection = useBulkSelection();
  const chatSelecting = chatSelection.selecting;
  const selectedChatIds = chatSelection.selected;
  const exitChatSelection = chatSelection.exit;
  const [constellationQuery, setConstellationQuery] = useState("");
  const [chatQuery, setChatQuery] = useState("");
  const [dashboardQuery, setDashboardQuery] = useState("");
  const [vidgetQuery, setVidgetQuery] = useState("");
  const [pipelineQuery, setPipelineQuery] = useState("");
  const [projectQuery, setProjectQuery] = useState("");
  // The global Chats panel (every chat, with search) and the panel it replaced (restored on close). It opens either
  // for Search (⌘K, the Search row: search field focused) or for browsing Chats.
  const [findQuery, setFindQuery] = useState("");
  const [findOpenedBy, setFindOpenedBy] = useState<"search" | "chats">("chats");
  const prevFlyoutRef = useRef<FlyoutKind | null>(null);
  /** The search field takes focus when the panel opens (Search, ⌘K), also on touch. */
  const focusSearchRef = useRef(false);

  const navPadding = collapsed ? "px-2" : "px-3";
  const showProjectNav = Boolean(projectId && projectLabel && showProjectContext);
  const canSwitchProjects = switchableProjects.length > 1;
  const overviewHref = projectId ? getProjectPath(projectId) : undefined;
  const galaxyHref = projectId ? getGalaxyPath(projectId) : undefined;
  const dashboardHref = projectId ? getDashboardPath(projectId) : undefined;
  const constellationsHref = projectId ? getConstellationsPath(projectId) : undefined;
  const chatsHref = projectId ? getProjectChatsPath(projectId) : undefined;
  const vidgetsHref = projectId ? getProjectVidgetsPath(projectId) : undefined;
  const pipelinesHref = projectId ? getProjectPipelinesPath(projectId) : undefined;
  const membersHref = projectId ? getProjectMembersPath(projectId) : undefined;

  const profileName = prototypeUser?.name ?? SIDEBAR_PROFILE_NAME;
  const profileEmail = prototypeUser?.email ?? "";
  const profileOrgRoleLabel = formatOrganizationRoleLabel(prototypeUser?.orgRole);
  const profileAria = `User profile: ${profileName}. ${profileOrgRoleLabel}.`;

  const chatsCount = chatTotalCount ?? projectChats.length;
  const constellationsCount = constellationTotalCount ?? projectConstellations.length;
  const dashboardCount = dashboardTotalCount ?? projectDashboards.length;
  const vidgetsCount = vidgetTotalCount ?? projectVidgets.length;
  const pipelinesCount = pipelineTotalCount ?? projectPipelines.length;
  const railCollapsed = isMobileDrawer ? false : collapsed;
  const widthStyle = isMobileDrawer
    ? SIDEBAR_WIDTH_EXPANDED
    : (collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED);
  const showProjectSettings = PROJECT_SETTINGS_DESTINATION_AVAILABLE
    && canAccessProjectSettingsForUser(prototypeUser?.id, prototypeProjectRole);
  const showPipelines = canViewProjectPipelines();

  // Chats are listed A–Z (all of the Project's accessible Chats; the panel scrolls).
  const quickChats = useMemo(() => sortChatsByName(projectChats), [projectChats]);

  const quickConstellations = useMemo(
    () =>
      pickQuickFlyoutItems(
        projectConstellations,
        activeConstellationId,
        SECONDARY_QUICK_LIMIT,
        (item) => (item.pinned ? 1_000_000_000_000 : 0) + item.updatedAtTimestamp,
      ),
    [projectConstellations, activeConstellationId],
  );

  const quickDashboardOutputs = useMemo(
    () =>
      pickQuickFlyoutItems(
        projectDashboards,
        activeDashboardId,
        SECONDARY_QUICK_LIMIT,
        (item) => item.updatedAtTimestamp,
      ),
    [projectDashboards, activeDashboardId],
  );

  const quickVidgets = useMemo(
    () =>
      pickQuickFlyoutItems(
        projectVidgets,
        activeVidgetId,
        SECONDARY_QUICK_LIMIT,
        (item) => item.updatedAtTimestamp,
      ),
    [projectVidgets, activeVidgetId],
  );

  const quickPipelines = useMemo(
    () =>
      pickQuickFlyoutItems(
        projectPipelines,
        activePipelineId,
        SECONDARY_QUICK_LIMIT,
        (item) => item.updatedAtTimestamp,
      ),
    [projectPipelines, activePipelineId],
  );

  const constellationSearchRows = useMemo(
    () => filterFlyoutSearch(projectConstellations, constellationQuery, SECONDARY_SEARCH_RESULT_LIMIT),
    [projectConstellations, constellationQuery],
  );

  const chatSearchRows = useMemo(
    () => (chatQuery.trim() ? sortChatsByName(filterFlyoutSearch(projectChats, chatQuery, Number.MAX_SAFE_INTEGER)) : []),
    [projectChats, chatQuery],
  );

  const dashboardSearchRows = useMemo(
    () => filterFlyoutSearch(projectDashboards, dashboardQuery, SECONDARY_SEARCH_RESULT_LIMIT),
    [projectDashboards, dashboardQuery],
  );

  const vidgetSearchRows = useMemo(
    () => filterFlyoutSearch(projectVidgets, vidgetQuery, SECONDARY_SEARCH_RESULT_LIMIT),
    [projectVidgets, vidgetQuery],
  );

  const pipelineSearchRows = useMemo(() => {
    const q = pipelineQuery.trim().toLowerCase();
    if (!q) return [];
    return projectPipelines
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q)
          || (item.dagId?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, SECONDARY_SEARCH_RESULT_LIMIT);
  }, [projectPipelines, pipelineQuery]);

  const projectBrowseRows = useMemo(() => {
    const sorted = [...switchableProjects].sort((a, b) => {
      if (a.id === projectId) return -1;
      if (b.id === projectId) return 1;
      return a.label.localeCompare(b.label);
    });
    return sorted.slice(0, PROJECT_SWITCHER_LIST_LIMIT);
  }, [switchableProjects, projectId]);

  const projectSearchRows = useMemo(
    () => filterFlyoutSearch(switchableProjects, projectQuery, workspace ? Number.MAX_SAFE_INTEGER : SECONDARY_SEARCH_RESULT_LIMIT),
    [switchableProjects, projectQuery, workspace],
  );
  // Unified sidebar: Find a Project lists every Project (A–Z) after the ones recently opened, never a silent cap.
  const projectsAZ = useMemo(
    () => (workspace ? sortChatsByName(switchableProjects) : []),
    [switchableProjects, workspace],
  );
  const recentProjectIds = workspace?.recentProjectIds;

  const getFlyoutTrigger = useCallback(
    (kind: FlyoutKind): HTMLElement | null => {
      if (kind === "projects") {
        return railCollapsed
          ? collapsedProjectSwitcherRef.current
          : projectSwitcherRef.current;
      }
      if (railCollapsed) {
        if (kind === "dashboard") return collapsedDashboardRef.current;
        if (kind === "vidgets") return collapsedVidgetsRef.current;
        if (kind === "pipelines") return collapsedPipelinesRef.current;
        return kind === "constellations"
          ? collapsedConstellationsRef.current
          : collapsedChatsRef.current;
      }
      if (kind === "dashboard") {
        return dashboardDisclosureRef.current ?? dashboardAnchorRef.current;
      }
      if (kind === "vidgets") {
        return vidgetsDisclosureRef.current ?? vidgetsAnchorRef.current;
      }
      if (kind === "pipelines") {
        return pipelinesDisclosureRef.current ?? pipelinesAnchorRef.current;
      }
      return kind === "constellations"
        ? (constellationsDisclosureRef.current ?? constellationsAnchorRef.current)
        : (chatsDisclosureRef.current ?? chatsAnchorRef.current);
    },
    [railCollapsed],
  );

  const closeFlyout = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      if (options?.restoreFocus && flyout) {
        restoreFocusKindRef.current = flyout;
      } else {
        restoreFocusKindRef.current = null;
      }
      setFindQuery("");
      // Preview: closing Find a chat brings back the panel it replaced (e.g. the auto-opened Chats panel).
      if (workspace && flyout === "findchat" && options?.restoreFocus && prevFlyoutRef.current && prevFlyoutRef.current !== "findchat") {
        const previous = prevFlyoutRef.current;
        prevFlyoutRef.current = null;
        // The restored panel keeps its origin (an auto-opened Chats panel stays auto-opened) and does not take
        // focus: focus returns to the Find a chat trigger.
        autoOpenedChatsRef.current = prevAutoOpenedRef.current;
        restoringPanelRef.current = true;
        setFlyout(previous);
        return;
      }
      prevFlyoutRef.current = null;
      setFlyout(null);
      setConstellationQuery("");
      setChatQuery("");
      setDashboardQuery("");
      setVidgetQuery("");
      setPipelineQuery("");
      setProjectQuery("");
    },
    [flyout, workspace],
  );

  const clearSecondaryRail = useCallback(() => {
    restoreFocusKindRef.current = null;
    setFlyout(null);
    setConstellationQuery("");
    setChatQuery("");
    setDashboardQuery("");
    setVidgetQuery("");
    setPipelineQuery("");
    setProjectQuery("");
  }, []);

  const handlePrimaryCollapseToggle = useCallback(() => {
    onToggleCollapsed();
  }, [onToggleCollapsed]);

  const closeSecondaryRail = useCallback(() => {
    closeFlyout({ restoreFocus: true });
  }, [closeFlyout]);

  const toggleFlyout = useCallback((kind: FlyoutKind) => {
    if (kind === "findchat") prevAutoOpenedRef.current = autoOpenedChatsRef.current;
    autoOpenedChatsRef.current = false; // [workspace default layout] a manual choice from here on
    setFindQuery("");
    setFlyout((prev) => {
      if (kind === "findchat" && prev !== "findchat") prevFlyoutRef.current = prev;
      if (prev === kind) {
        restoreFocusKindRef.current = kind;
        setConstellationQuery("");
        setChatQuery("");
        setDashboardQuery("");
        setVidgetQuery("");
        setPipelineQuery("");
        setProjectQuery("");
        return null;
      }
      restoreFocusKindRef.current = null;
      setConstellationQuery("");
      setChatQuery("");
      setDashboardQuery("");
      setVidgetQuery("");
      setPipelineQuery("");
      setProjectQuery("");
      return kind;
    });
  }, []);

  const openProjectSwitcher = useCallback(() => {
    if (!canSwitchProjects) return;
    toggleFlyout("projects");
  }, [canSwitchProjects, toggleFlyout]);

  /** Full-page destinations close the rail; child entity picks keep it open on desktop. */
  const navigateAndCloseFlyout = useCallback((action: () => void) => {
    clearSecondaryRail();
    action();
  }, [clearSecondaryRail]);

  const selectProjectAndClose = useCallback(
    (nextProjectId: string) => {
      navigateAndCloseFlyout(() => {
        onSwitchProject?.(nextProjectId);
        onMobileClose?.();
      });
    },
    [navigateAndCloseFlyout, onSwitchProject, onMobileClose],
  );

  const navigateChildEntity = useCallback(
    (action: () => void) => {
      if (isMobileDrawer) {
        clearSecondaryRail();
        action();
        onMobileClose?.();
        return;
      }
      action();
    },
    [isMobileDrawer, onMobileClose, clearSecondaryRail],
  );

  useEffect(() => {
    onSecondaryRailOpenChange?.(!isMobileDrawer && flyout !== null);
  }, [flyout, isMobileDrawer, onSecondaryRailOpenChange]);

  // [chats bulk delete] closing the Chats panel ends selection mode.
  useEffect(() => { if (flyout !== "chats") exitChatSelection(); }, [flyout, exitChatSelection]);
  const exitFindSelection = findSelection.exit, exitProjectSelection = projectSelection.exit;
  const exitConstellationSelection = constellationSelection.exit, exitDashboardSelection = dashboardSelection.exit;
  useEffect(() => {
    if (flyout !== "findchat") exitFindSelection();
    if (flyout !== "projects") exitProjectSelection();
    if (flyout !== "constellations") exitConstellationSelection();
    if (flyout !== "dashboard") exitDashboardSelection();
  }, [flyout, exitFindSelection, exitProjectSelection, exitConstellationSelection, exitDashboardSelection]);

  // [workspace default layout] open the Chats panel once per workspace entry, reveal the current Chat.
  const workspaceOpenToken = workspaceChatsPanel?.openToken ?? 0;
  const workspaceActive = workspaceChatsPanel?.inWorkspace ?? false;
  useEffect(() => {
    if (!workspaceOpenToken || isMobileDrawer) return;
    autoOpenedChatsRef.current = true;
    restoreFocusKindRef.current = null;
    setChatQuery("");
    setFlyout("chats");
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(chatsPanelId)?.querySelector<HTMLElement>("[aria-current]")?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per entry token only
  }, [workspaceOpenToken]);
  useEffect(() => {
    if (workspaceActive || !autoOpenedChatsRef.current) return;
    autoOpenedChatsRef.current = false;
    setFlyout((prev) => (prev === "chats" ? null : prev));
  }, [workspaceActive]);

  useEffect(() => {
    if (collapsePipelinesCollector) {
      clearSecondaryRail();
    }
  }, [collapsePipelinesCollector, clearSecondaryRail]);

  useEffect(() => {
    // [workspace default layout] the Chats panel the workspace default opened (and the user has not
    // touched) stays open while the Project context resolves after a page load / route restore.
    if (autoOpenedChatsRef.current && workspaceChatsPanel?.inWorkspace && showProjectContext) {
      setChatQuery("");
      return;
    }
    clearSecondaryRail();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- same triggers as before
  }, [projectId, prototypeUser?.id, showProjectContext, clearSecondaryRail]);

  useEffect(() => {
    if (isMobileDrawer && !mobileOpen) {
      clearSecondaryRail();
    }
  }, [isMobileDrawer, mobileOpen, clearSecondaryRail]);

  useEffect(() => {
    if (flyout !== null) return;
    const kind = restoreFocusKindRef.current;
    if (!kind) return;
    restoreFocusKindRef.current = null;
    (getFlyoutTrigger(kind) ?? (unifiedTriggerRef.current?.isConnected ? unifiedTriggerRef.current : null))?.focus();
  }, [flyout, getFlyoutTrigger]);

  // The preview's panels sit beside the sidebar like the original and stay open while the user works (a press
  // on the page never closes them).
  const shellRef = useRef<HTMLDivElement>(null);

  // Unified sidebar: a panel the user opened takes focus at its search field (never the Chats panel the
  // workspace default opened: focus stays in the conversation). On touch a browsing panel takes focus itself, so
  // no keyboard pops up; Search always focuses its field.
  useEffect(() => {
    if (restoringPanelRef.current) {
      // The global Chats panel closed and its previous panel came back: focus returns to its trigger.
      restoringPanelRef.current = false;
      restoreFocusKindRef.current = null;
      const trigger = unifiedTriggerRef.current;
      const frame = window.requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
      return () => window.cancelAnimationFrame(frame);
    }
    if (!workspace || !flyout || (autoOpenedChatsRef.current && !focusSearchRef.current)) return;
    const searchFocus = focusSearchRef.current;
    focusSearchRef.current = false;
    const frame = window.requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>(`[id="${CSS.escape(flyoutPanelIds[flyout])}"]`);
      if (!searchFocus && (isMobileDrawer || window.matchMedia("(pointer: coarse)").matches)) { panel?.focus(); return; }
      panel?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when a panel opens
  }, [flyout]);

  useEffect(() => {
    if (!flyout) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // [chats bulk delete] Escape that belongs to a dialog, menu or popover (a delete confirmation, the
        // Open tabs menu, a dropdown) only closes that layer, never the Chats panel behind it.
        const origin = event.target instanceof Element ? event.target : null;
        const layer = origin?.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]');
        if (layer && !layer.hasAttribute("data-sidebar-overlay-panel")) return;
        event.preventDefault();
        // In selection mode, Escape first leaves selection (the panel stays open).
        if (chatSelecting) { exitChatSelection(); return; }
        if (findSelection.selecting) { findSelection.exit(); return; }
        if (projectSelection.selecting) { projectSelection.exit(); return; }
        if (constellationSelection.selecting) { constellationSelection.exit(); return; }
        if (dashboardSelection.selecting) { dashboardSelection.exit(); return; }
        closeFlyout({ restoreFocus: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flyout, closeFlyout, chatSelecting, exitChatSelection, findSelection, projectSelection, constellationSelection, dashboardSelection]);

  // v3.1: Find a chat is a temporary search; a press outside the sidebar closes it and is consumed (it never
  // activates what is underneath). The original resource panels stay open, as in the original sidebar.
  useEffect(() => {
    if (!workspace || !flyout || (flyout !== "findchat" && !panelOverlay) || isMobileDrawer) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || shellRef.current?.contains(target)) return;
      if (target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper], [data-sonner-toaster]')) return;
      consumeOutsidePress(event);
      closeFlyout({ restoreFocus: true });
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [workspace, flyout, isMobileDrawer, closeFlyout, panelOverlay]);

  // ⌘K / Ctrl+K always opens global chat search: the Chats panel over every chat, search field focused (also on
  // a phone or tablet with a hardware keyboard while the drawer is open).
  useEffect(() => {
    if (!workspace || (isMobileDrawer && !mobileOpen)) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "k") return;
      // Not while a dialog owns the keyboard, or when another control already handled the shortcut.
      if (event.defaultPrevented || (document.activeElement && document.activeElement.closest('[role="dialog"]:not([data-sidebar-overlay-panel]):not([data-unified-drawer]), [role="alertdialog"]'))) return;
      event.preventDefault();
      unifiedTriggerRef.current = document.querySelector<HTMLElement>("[data-sidebar-search] > button") ?? document.querySelector<HTMLElement>("button[data-sidebar-search]");
      setFindOpenedBy("search");
      if (flyout === "findchat") {
        window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[id="${CSS.escape(findChatPanelId)}"] input[type="search"]`)?.focus());
        return;
      }
      focusSearchRef.current = true;
      toggleFlyout("findchat");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [workspace, isMobileDrawer, mobileOpen, flyout, toggleFlyout, findChatPanelId]);

  // Home's "See all results": the Search panel opens with the same query.
  useEffect(() => {
    if (!workspace) return;
    const onOpen = (event: Event) => {
      const query = (event as CustomEvent<{ query?: string }>).detail?.query ?? "";
      if (isMobileDrawer && !mobileOpen) return;
      unifiedTriggerRef.current = document.querySelector<HTMLElement>("button[data-sidebar-search]");
      autoOpenedChatsRef.current = false;
      prevFlyoutRef.current = null;
      setFindOpenedBy("search");
      setFindQuery(query);
      if (flyout === "findchat") {
        window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[id="${CSS.escape(findChatPanelId)}"] input[type="search"]`)?.focus());
        return;
      }
      focusSearchRef.current = true;
      setFlyout("findchat");
    };
    window.addEventListener(OPEN_WORKSPACE_SEARCH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_WORKSPACE_SEARCH_EVENT, onOpen);
  }, [workspace, isMobileDrawer, mobileOpen, flyout, findChatPanelId]);

  // Unified sidebar phone drawer: a modal dialog. Focus moves to its first row and stays inside.
  useEffect(() => {
    if (!workspace || !isMobileDrawer || !mobileOpen) return;
    const drawer = drawerRef.current;
    if (!drawer) return;
    const focusables = () => [...drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter((element) => element.offsetParent !== null);
    const frame = window.requestAnimationFrame(() => drawer.querySelector<HTMLElement>("[data-unified-sidebar] button")?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    drawer.addEventListener("keydown", onKey);
    return () => { window.cancelAnimationFrame(frame); drawer.removeEventListener("keydown", onKey); };
  }, [workspace, isMobileDrawer, mobileOpen]);

  useEffect(() => {
    if (!isMobileDrawer || !mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (flyout) {
          closeFlyout({ restoreFocus: true });
          return;
        }
        onMobileClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileDrawer, mobileOpen, onMobileClose, flyout, closeFlyout]);

  function renderConstellationRow(item: LeftNavConstellationPreview) {
    return (
      <FlyoutNavRow
        key={item.id}
        icon={LuxiaConstellationIcon}
        label={item.label}
        active={activeConstellationId === item.id}
        actions={workspace?.canDeleteConstellations ? { label: `Actions for ${item.label}`, items: [{ key: "delete", label: "Delete Constellation…", destructive: true, opensDialog: true, onSelect: () => window.setTimeout(() => workspace.onDeleteConstellations([item.id], () => undefined), 0) }] } : undefined}
        href={projectId ? getConstellationSettingsPath(projectId, item.id) : undefined}
        onClick={() => {
          if (!projectId) return;
          navigateChildEntity(() => {
            onOpenConstellation?.(projectId, item.id);
          });
        }}
      />
    );
  }

  function renderChatRow(item: LeftNavChatPreview) {
    const row = (
      <FlyoutNavRow
        key={item.id}
        icon={item.chatSource === "galaxy" ? LuxiaGalaxyIcon : LuxiaChatIcon}
        label={item.label}
        active={activeChatId === item.id}
        href={
          item.chatSource === "constellation"
            && projectId
            && item.constellationId
            ? getConstellationChatPath(projectId, item.constellationId, item.id)
            : getChatPath(item.id)
        }
        onClick={() => {
          navigateChildEntity(() => {
            onOpenChat?.(item.id);
          });
        }}
      />
    );
    const deletable = Boolean(onRequestDeleteChat && canDeleteChat?.(item.id));
    if (!deletable) return row;
    return (
      <div key={item.id} className="group/chatrow relative" data-luxia-chat-row={item.id}>
        {row}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${item.label}`}
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[8px] opacity-0 outline-none transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)] group-hover/chatrow:opacity-100 group-focus-within/chatrow:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
              style={{ color: "rgba(255,255,255,0.7)", background: "rgba(20,14,40,0.65)" }}
              onClick={(event) => event.stopPropagation()}
              data-luxia-chat-row-actions=""
            >
              <MoreHorizontal size={15} aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="right" className="z-[80] min-w-[10rem]">
            <DropdownMenuItem
              variant="destructive"
              className="gap-2"
              onSelect={() => onRequestDeleteChat?.(item.id)}
              data-luxia-chat-row-delete=""
            >
              <Trash2 aria-hidden />
              {workspace ? "Delete chat…" : "Delete chat"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  function renderDashboardRow(item: LeftNavDashboardPreview) {
    return (
      <FlyoutNavRow
        key={item.id}
        icon={LuxiaDashboardIcon}
        label={item.label}
        active={activeDashboardId === item.id}
        actions={workspace ? dashboardActions(item) : undefined}
        href={projectId ? getDashboardPath(projectId, item.id) : undefined}
        onClick={() => {
          if (!projectId) return;
          navigateChildEntity(() => {
            onOpenDashboard?.(projectId, item.id);
          });
        }}
      />
    );
  }

  function renderVidgetRow(item: LeftNavVidgetPreview) {
    return (
      <FlyoutNavRow
        key={item.id}
        icon={LuxiaVirtualAssistantIcon}
        label={item.label}
        active={activeVidgetId === item.id}
        href={projectId ? getVidgetSettingsPath(projectId, item.id) : undefined}
        onClick={() => {
          if (!projectId) return;
          navigateChildEntity(() => {
            onOpenVidget?.(projectId, item.id);
          });
        }}
      />
    );
  }

  function renderPipelineRow(item: LeftNavPipelinePreview) {
    return (
      <FlyoutNavRow
        key={item.id}
        icon={LuxiaPipelineIcon}
        label={item.label}
        active={activePipelineId === item.id}
        href={projectId ? getPipelinePath(projectId, item.id) : undefined}
        onClick={() => {
          if (!projectId) return;
          navigateChildEntity(() => {
            onOpenPipeline?.(projectId, item.id);
          });
        }}
      />
    );
  }

  const constellationRows = constellationQuery.trim()
    ? constellationSearchRows.map(renderConstellationRow)
    : quickConstellations.map(renderConstellationRow);

  // [chats bulk delete] eligible = the app's own delete rule (never the Galaxy). Select all acts on the
  // current results (all Chats, or the search matches); the count includes selections the search hides.
  const bulkDeleteEnabled = ENABLE_CHATS_BULK_DELETE && Boolean(onRequestDeleteChats && canDeleteChat);
  const chatCanBeSelected = (chatId: string) => Boolean(canDeleteChat?.(chatId));
  const chatResults = chatQuery.trim() ? chatSearchRows : quickChats;
  const visibleSelectableIds = bulkDeleteEnabled ? chatResults.filter((c) => chatCanBeSelected(c.id)).map((c) => c.id) : [];
  const selectableIds = bulkDeleteEnabled ? new Set(projectChats.filter((c) => chatCanBeSelected(c.id)).map((c) => c.id)) : new Set<string>();
  const requestBulkChatDelete = (ids: string[]) => {
    if (!onRequestDeleteChats || ids.length === 0) return;
    onRequestDeleteChats(ids, (failed) => {
      if (failed.length === 0) exitChatSelection();
      else chatSelection.set(failed); // keep what could not be deleted
    });
  };
  function renderSelectableChatRow(item: LeftNavChatPreview) {
    const galaxy = item.chatSource === "galaxy";
    return (
      <SelectableRow
        key={item.id}
        id={item.id}
        label={item.label}
        icon={galaxy ? <LuxiaGalaxyIcon size={16} color="rgba(255,255,255,0.55)" /> : <LuxiaChatIcon size={16} color="rgba(255,255,255,0.55)" />}
        checked={selectedChatIds.has(item.id)}
        onToggle={() => chatSelection.toggle(item.id)}
        eligible={chatCanBeSelected(item.id)}
        ineligibleTitle={galaxy ? "The Galaxy can't be deleted" : "You can't delete this Chat"}
        current={activeChatId === item.id}
        prefix="chats"
        noun="chat"
      />
    );
  }
  // The Chats panel in Project scope: Galaxy first, the pins, then Today / Previous 7 days / Older by activity.
  const constellationLabelById = new Map(projectConstellations.map((item) => [item.id, item.label]));
  const chatHref = (item: LeftNavChatPreview) => (item.chatSource === "constellation" && projectId && item.constellationId
    ? getConstellationChatPath(projectId, item.constellationId, item.id)
    : getChatPath(item.id));
  // Bulk Pin / Unpin for a selection: each button appears only when it would change something.
  function pinBulkActions<T extends { pinned: boolean }>(selected: T[], apply: (items: T[], pinned: boolean) => void): BulkAction[] {
    const toPin = selected.filter((item) => !item.pinned);
    const toUnpin = selected.filter((item) => item.pinned);
    return [
      ...(toPin.length ? [{ key: "pin", label: "Pin", icon: Pin, onClick: () => apply(toPin, true), ariaLabel: `Pin ${toPin.length} selected` }] : []),
      ...(toUnpin.length ? [{ key: "unpin", label: "Unpin", icon: PinOff, onClick: () => apply(toUnpin, false), ariaLabel: `Unpin ${toUnpin.length} selected` }] : []),
    ];
  }
  // ⋯ menus: the shared rules (RowActionsMenu.tsx), also used by the Primary Sidebar's Recent Activity.
  const chatActions = (item: { id: string; kind: WorkspaceChatKind; title: string; pinned: boolean }) => (workspace ? conversationActions(workspace, item) : undefined);
  const projectActions = (item: { id: string; label: string }) => (workspace ? projectRowActions(workspace, item) : undefined);
  const unifiedChatRow = (item: LeftNavChatPreview) => (
    <PanelRow
      key={item.id}
      icon={item.chatSource === "galaxy" ? LuxiaGalaxyIcon : LuxiaChatIcon}
      label={item.chatSource === "galaxy" ? "Galaxy" : item.label}
      meta={item.chatSource === "galaxy" ? "All Project knowledge" : item.constellationId ? constellationLabelById.get(item.constellationId) : undefined}
      metaTrail={relativeTime(item.lastOpenedTimestamp) || undefined}
      active={activeChatId === item.id}
      draft={item.draft && activeChatId !== item.id}
      href={chatHref(item)}
      onClick={() => navigateChildEntity(() => onOpenChat?.(item.id))}
      actions={chatActions({ id: item.id, kind: item.chatSource === "galaxy" ? "galaxy" : "constellation", title: item.chatSource === "galaxy" ? "Galaxy" : item.label, pinned: Boolean(item.pinned) })}
      dataAttrs={{ "data-luxia-chat-row": item.id }}
    />
  );
  const unifiedChatRows = (() => {
    if (chatQuery.trim()) return chatSearchRows.map(unifiedChatRow);
    const now = Date.now();
    const galaxy = projectChats.filter((item) => item.chatSource === "galaxy");
    const rest = projectChats.filter((item) => item.chatSource !== "galaxy").slice().sort((a, b) => b.lastOpenedTimestamp - a.lastOpenedTimestamp);
    const pinned = rest.filter((item) => item.pinned);
    const unpinned = rest.filter((item) => !item.pinned);
    const today = unpinned.filter((item) => now - item.lastOpenedTimestamp < 86_400_000);
    const week = unpinned.filter((item) => now - item.lastOpenedTimestamp >= 86_400_000 && now - item.lastOpenedTimestamp < 7 * 86_400_000);
    const older = unpinned.filter((item) => now - item.lastOpenedTimestamp >= 7 * 86_400_000);
    return (
      <>
        {galaxy.length ? <div className="space-y-px">{galaxy.map(unifiedChatRow)}</div> : null}
        {pinned.length ? <PanelGroup label="Pinned">{pinned.map(unifiedChatRow)}</PanelGroup> : null}
        {today.length ? <PanelGroup label="Today">{today.map(unifiedChatRow)}</PanelGroup> : null}
        {week.length ? <PanelGroup label="Previous 7 days">{week.map(unifiedChatRow)}</PanelGroup> : null}
        {older.length ? <PanelGroup label="Older">{older.map(unifiedChatRow)}</PanelGroup> : null}
      </>
    );
  })();
  const chatRows = chatSelecting && bulkDeleteEnabled
    ? chatResults.map(renderSelectableChatRow)
    : workspace
      ? unifiedChatRows
      : chatQuery.trim()
        ? chatSearchRows.map(renderChatRow)
        : quickChats.map(renderChatRow);
  const chatSearchAction = bulkDeleteEnabled && !chatSelecting && selectableIds.size > 0 ? (
    <BulkSelectButton onClick={chatSelection.start} title="Select Chats to delete several at once" prefix="chats" />
  ) : null;
  const chatSelectionToolbar = bulkDeleteEnabled && chatSelecting ? (
    <BulkSelectionToolbar
      selection={chatSelection}
      eligibleIds={[...selectableIds]}
      visibleIds={visibleSelectableIds}
      searching={Boolean(chatQuery.trim())}
      noun={["Chat", "Chats"]}
      prefix="chats"
      onDelete={requestBulkChatDelete}
      actions={workspace ? pinBulkActions(
        projectChats.filter((item) => selectedChatIds.has(item.id)).map((item) => ({ id: item.id, kind: (item.chatSource === "galaxy" ? "galaxy" : "constellation") as WorkspaceChatKind, pinned: Boolean(item.pinned) })),
        (items, pinned) => workspace.onSetChatsPinned(items, pinned),
      ) : []}
    />
  ) : null;

  function dashboardActions(item: LeftNavDashboardPreview): RowActions | undefined {
    if (!workspace) return undefined;
    const may = workspace.dashboardPermissions(item.id);
    const items = [
      ...(may.rename ? [{ key: "rename", label: "Rename…", opensDialog: true, onSelect: () => window.setTimeout(() => workspace.onRenameDashboard(item.id), 0) }] : []),
      ...(may.delete ? [{ key: "delete", label: "Delete Dashboard…", destructive: true, opensDialog: true, onSelect: () => window.setTimeout(() => workspace.onDeleteDashboards([item.id], () => undefined), 0) }] : []),
    ];
    return items.length ? { label: `Actions for ${item.label}`, items } : undefined;
  }
  // Constellations and Dashboards panels: the same Select pattern (Delete only; eligibility = the existing rules).
  const constellationResults = constellationQuery.trim() ? constellationSearchRows : quickConstellations;
  const constellationEligible = workspace?.canDeleteConstellations ? projectConstellations.map((item) => item.id) : [];
  const constellationSearchAction = workspace && constellationEligible.length && !constellationSelection.selecting ? (
    <BulkSelectButton onClick={constellationSelection.start} title="Select Constellations to delete several at once" prefix="constellations" />
  ) : null;
  const constellationToolbar = workspace && constellationSelection.selecting ? (
    <BulkSelectionToolbar
      selection={constellationSelection}
      eligibleIds={constellationEligible}
      visibleIds={constellationResults.map((item) => item.id).filter((id) => constellationEligible.includes(id))}
      searching={Boolean(constellationQuery.trim())}
      noun={["Constellation", "Constellations"]}
      prefix="constellations"
      onDelete={(ids) => workspace.onDeleteConstellations(ids, (failed) => (failed.length ? constellationSelection.set(failed) : constellationSelection.exit()))}
    />
  ) : null;
  const dashboardResults = dashboardQuery.trim() ? dashboardSearchRows : quickDashboardOutputs;
  const dashboardEligible = workspace ? projectDashboards.filter((item) => workspace.dashboardPermissions(item.id).delete).map((item) => item.id) : [];
  const dashboardSearchAction = workspace && dashboardEligible.length && !dashboardSelection.selecting ? (
    <BulkSelectButton onClick={dashboardSelection.start} title="Select Dashboards to delete several at once" prefix="dashboards" />
  ) : null;
  const dashboardToolbar = workspace && dashboardSelection.selecting ? (
    <BulkSelectionToolbar
      selection={dashboardSelection}
      eligibleIds={dashboardEligible}
      visibleIds={dashboardResults.map((item) => item.id).filter((id) => dashboardEligible.includes(id))}
      searching={Boolean(dashboardQuery.trim())}
      noun={["Dashboard", "Dashboards"]}
      prefix="dashboards"
      onDelete={(ids) => workspace.onDeleteDashboards(ids, (failed) => (failed.length ? dashboardSelection.set(failed) : dashboardSelection.exit()))}
    />
  ) : null;
  const selectableRowsFor = (items: { id: string; label: string }[], selection: typeof constellationSelection, eligible: string[], prefix: string, noun: string, icon: ReactNode, active: string | null | undefined, why: string) =>
    items.map((item) => (
      <SelectableRow key={item.id} id={item.id} label={item.label} icon={icon} checked={selection.selected.has(item.id)} onToggle={() => selection.toggle(item.id)}
        eligible={eligible.includes(item.id)} ineligibleTitle={why} current={active === item.id} prefix={prefix} noun={noun} />
    ));

  const dashboardRows = dashboardQuery.trim()
    ? dashboardSearchRows.map(renderDashboardRow)
    : quickDashboardOutputs.map(renderDashboardRow);

  const vidgetRows = vidgetQuery.trim()
    ? vidgetSearchRows.map(renderVidgetRow)
    : quickVidgets.map(renderVidgetRow);

  const pipelineRows = pipelineQuery.trim()
    ? pipelineSearchRows.map(renderPipelineRow)
    : quickPipelines.map(renderPipelineRow);

  const constellationListEmpty = constellationQuery.trim()
    ? constellationSearchRows.length === 0
    : quickConstellations.length === 0;

  const chatListEmpty = chatQuery.trim()
    ? chatSearchRows.length === 0
    : quickChats.length === 0;

  const dashboardListEmpty = dashboardQuery.trim()
    ? dashboardSearchRows.length === 0
    : quickDashboardOutputs.length === 0;

  const vidgetListEmpty = vidgetQuery.trim()
    ? vidgetSearchRows.length === 0
    : quickVidgets.length === 0;

  const pipelineListEmpty = pipelineQuery.trim()
    ? pipelineSearchRows.length === 0
    : quickPipelines.length === 0;

  function renderProjectRow(item: LeftNavProjectPreview) {
    const roleLabel = item.projectRole ?? NO_PROJECT_ROLE_LABEL;
    return (
      <ProjectSwitcherRow
        key={item.id}
        label={item.label}
        roleLabel={roleLabel}
        active={projectId === item.id}
        href={getProjectPath(item.id)}
        onClick={() => selectProjectAndClose(item.id)}
        wrap={Boolean(workspace)}
      />
    );
  }

  // The Projects panel (the one Project collection and switcher): Pinned / Recently opened / All A–Z; a pick
  // opens that Project's Overview. The current Project carries its ✓ (and "current") once: on its first row.
  let currentProjectMarked = false;
  const unifiedProjectRow = (item: LeftNavProjectPreview) => {
    const isCurrent = projectId === item.id && !currentProjectMarked;
    if (isCurrent) currentProjectMarked = true;
    return (
      <PanelRow
        key={item.id}
        icon={LuxiaProjectsIcon}
        label={item.label}
        meta={item.projectRole ?? NO_PROJECT_ROLE_LABEL}
        current={isCurrent}
        lines={3}
        href={getProjectPath(item.id)}
        onClick={() => navigateAndCloseFlyout(() => { workspace?.onOpenProject(item.id); onMobileClose?.(); })}
        actions={projectActions(item)}
        dataAttrs={{ "data-switcher-row": "" }}
      />
    );
  };
  const panelHint = (text: string) => <p className="px-2.5 pb-1 luxia-type-caption" style={{ color: "rgba(255,255,255,0.45)" }} data-panel-pin-hint="">{text}</p>;
  const unifiedProjectRows = (() => {
    if (!workspace) return null;
    if (projectQuery.trim()) return projectSearchRows.map(unifiedProjectRow);
    const byIdMap = new Map(switchableProjects.map((item) => [item.id, item]));
    const pinnedIds = (workspace.pinnedProjectIds ?? []).filter((id) => byIdMap.has(id));
    // Each Project appears once while browsing: Pinned, then Recently opened (not pinned), then every other
    // Project A–Z. Search always covers every Project.
    const recentIds = [...new Set(workspace.recentProjectIds ?? [])].filter((id) => byIdMap.has(id) && !pinnedIds.includes(id)).slice(0, 3);
    const shown = new Set([...pinnedIds, ...recentIds]);
    const others = projectsAZ.filter((item) => !shown.has(item.id));
    return (
      <>
        <PanelGroup label="Pinned">
          {pinnedIds.length ? pinnedIds.map((id) => unifiedProjectRow(byIdMap.get(id)!)) : panelHint("Pin the Projects you use often to keep them at the top here.")}
        </PanelGroup>
        {recentIds.length ? <PanelGroup label="Recently opened">{recentIds.map((id) => unifiedProjectRow(byIdMap.get(id)!))}</PanelGroup> : null}
        {others.length ? <PanelGroup label={shown.size ? "All other Projects · A–Z" : "All Projects · A–Z"}>{others.map(unifiedProjectRow)}</PanelGroup> : null}
        {workspace.canCreateProject ? (
          <button type="button" onClick={() => navigateAndCloseFlyout(() => { workspace.onNewProject(); onMobileClose?.(); })}
            className="luxia-sidebar-row mt-1 flex h-[36px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left luxia-type-nav-item focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]"
            style={{ color: "rgba(255,255,255,0.8)" }} data-panel-new-project="">
            <Plus size={16} strokeWidth={2} aria-hidden style={{ color: "rgba(255,255,255,0.6)" }} />
            New Project
          </button>
        ) : null}
      </>
    );
  })();

  // Selection in the Projects panel: every Project can be pinned or unpinned; Delete acts only on the Projects
  // this user may delete (Project Owner), and the confirmation names them.
  const projectSearchIds = new Set((projectQuery.trim() ? projectSearchRows : switchableProjects).map((item) => item.id));
  const projectAllIds = switchableProjects.map((item) => item.id);
  const projectSelectedIds = projectAllIds.filter((id) => projectSelection.selected.has(id));
  const projectDeletable = (id: string) => Boolean(workspace?.projectPermissions(id).delete);
  const projectSelectableRow = (item: LeftNavProjectPreview) => (
    <SelectableRow
      key={item.id}
      id={item.id}
      label={item.label}
      meta={item.projectRole ?? NO_PROJECT_ROLE_LABEL}
      icon={<LuxiaProjectsIcon size={16} color="rgba(255,255,255,0.55)" />}
      checked={projectSelection.selected.has(item.id)}
      onToggle={() => projectSelection.toggle(item.id)}
      eligible
      current={projectId === item.id}
      prefix="projects"
      noun="Project"
    />
  );
  const projectSearchAction = workspace && !projectSelection.selecting && projectAllIds.length > 0 ? (
    <BulkSelectButton onClick={projectSelection.start} title="Select Projects to pin, unpin or delete several at once" prefix="projects" />
  ) : null;
  const projectSelectionToolbar = workspace && projectSelection.selecting ? (
    <BulkSelectionToolbar
      selection={projectSelection}
      eligibleIds={projectAllIds}
      visibleIds={projectAllIds.filter((id) => projectSearchIds.has(id))}
      searching={Boolean(projectQuery.trim())}
      noun={["Project", "Projects"]}
      prefix="projects"
      onDelete={(ids) => workspace.onDeleteProjects(ids, (failed) => (failed.length ? projectSelection.set(failed) : projectSelection.exit()))}
      deleteDisabled={!projectSelectedIds.some(projectDeletable)}
      actions={pinBulkActions(projectSelectedIds.map((id) => ({ id, pinned: Boolean(workspace.pinnedProjectIds?.includes(id)) })), (items, pinned) => workspace.onSetProjectsPinned(items.map((item) => item.id), pinned))}
    />
  ) : null;

  // The global Chats panel: every chat this user can open (Ask Luxia and every Project), Pinned first, then
  // newest first by time. Each row names its Project (or Ask Luxia) with the time at the right.
  const findConversations = workspace?.conversations ?? [];
  const findQ = findQuery.trim().toLowerCase();
  const conversationMatches = (query: string) => (item: SidebarConversation) => query.split(/\s+/).every((part) => chatSearchFields(item).join(" ").toLowerCase().includes(part));
  // The shared search engine (the same matching and ranking as Home Search and the Search panel).
  const findMatches = searchChats(findQuery, findConversations);
  // Search (the sidebar Search row, ⌘K and Home's "See all results"): chats, Projects and Constellations in one list.
  const searchMode = findOpenedBy === "search";
  const searchResults = workspace && searchMode ? searchWorkspace(findQuery, { chats: findConversations, projects: workspace.projects, constellations: workspace.constellations }) : null;
  const findOpenId = (item: { kind: string; id: string }) => (item.kind === "ask" ? item.id === workspace?.activeAskId : item.id === workspace?.activeChatId);
  const findRow = (item: SidebarConversation) => (
    <PanelRow
      key={item.key}
      icon={item.kind === "galaxy" ? LuxiaGalaxyIcon : item.kind === "ask" ? AskLuxiaPanelIcon : LuxiaChatIcon}
      label={item.title}
      meta={item.kind === "ask" ? "Ask Luxia" : item.kind === "galaxy" ? `${item.projectName} · Galaxy` : item.projectName}
      metaTrail={relativeTime(item.at) || undefined}
      active={findOpenId(item)}
      draft={item.draft && !findOpenId(item)}
      onClick={() => {
        prevFlyoutRef.current = null;
        clearSecondaryRail();
        if (item.kind === "ask") workspace?.onOpenAsk(item.id); else workspace?.onOpenChat(item.id);
        onMobileClose?.();
      }}
      actions={chatActions({ id: item.id, kind: item.kind, title: item.title, pinned: Boolean(item.pinned) })}
      dataAttrs={{ "data-find-chat-row": item.key }}
    />
  );
  const findRows = (() => {
    if (findQ) return findMatches.map(findRow);
    const now = Date.now();
    const pinnedKeys = new Set((workspace?.pinnedChats ?? []).map((item) => item.key));
    // Newest first inside every group (untimed conversations keep their order, after the timed ones).
    const byRecency = [...findMatches].filter((item) => !pinnedKeys.has(item.key)).map((item, index) => ({ item, index })).sort((x, y) => (y.item.at ?? -Infinity) - (x.item.at ?? -Infinity) || x.index - y.index).map(({ item }) => item);
    const today = byRecency.filter((item) => item.at && now - item.at < 86_400_000);
    const week = byRecency.filter((item) => item.at && now - item.at >= 86_400_000 && now - item.at < 7 * 86_400_000);
    const older = byRecency.filter((item) => !item.at || now - item.at >= 7 * 86_400_000);
    return (
      <>
        <PanelGroup label="Pinned">
          {(workspace?.pinnedChats ?? []).length ? (workspace?.pinnedChats ?? []).map(findRow) : panelHint("Pin the chats you return to often to keep them at the top here.")}
        </PanelGroup>
        {today.length ? <PanelGroup label="Today">{today.map(findRow)}</PanelGroup> : null}
        {week.length ? <PanelGroup label="Previous 7 days">{week.map(findRow)}</PanelGroup> : null}
        {older.length ? <PanelGroup label="Older">{older.map(findRow)}</PanelGroup> : null}
      </>
    );
  })();
  // Typing in Search lists chats, Projects and Constellations; an empty Search shows the chats (Pinned, then by time).
  const searchRows = searchResults && findQ ? (
    (
      <>
        {searchResults.chats.length ? <PanelGroup label="Chats">{searchResults.chats.map(findRow)}</PanelGroup> : null}
        {searchResults.projects.length ? (
          <PanelGroup label="Projects">
            {searchResults.projects.map((item) => (
              <PanelRow
                key={`project:${item.id}`}
                icon={LuxiaProjectsIcon}
                label={item.name}
                meta={item.role ?? NO_PROJECT_ROLE_LABEL}
                current={projectId === item.id}
                href={getProjectPath(item.id)}
                onClick={() => navigateAndCloseFlyout(() => { workspace?.onOpenProject(item.id); onMobileClose?.(); })}
                dataAttrs={{ "data-find-chat-row": `project:${item.id}`, "data-search-result": "project" }}
              />
            ))}
          </PanelGroup>
        ) : null}
        {searchResults.constellations.length ? (
          <PanelGroup label="Constellations">
            {searchResults.constellations.map((item) => (
              <PanelRow
                key={`constellation:${item.id}`}
                icon={LuxiaConstellationIcon}
                label={item.label}
                meta={item.projectName}
                current={activeConstellationId === item.id}
                onClick={() => navigateAndCloseFlyout(() => { workspace?.onOpenConstellation(item.projectId, item.id); onMobileClose?.(); })}
                dataAttrs={{ "data-find-chat-row": `constellation:${item.id}`, "data-search-result": "constellation" }}
              />
            ))}
          </PanelGroup>
        ) : null}
      </>
    )
  ) : null;
  // Selection in the global Chats panel: every chat this user may delete (Ask Luxia included; never the Galaxy).
  const findEligible = workspace ? findConversations.filter((item) => item.kind !== "galaxy" && workspace.canDeleteConversation({ id: item.id, kind: item.kind })) : [];
  const findEligibleKeys = findEligible.map((item) => item.key);
  const findVisibleKeys = findMatches.filter((item) => findEligibleKeys.includes(item.key)).map((item) => item.key);
  const findSelectableRow = (item: SidebarConversation) => (
    <SelectableRow
      key={item.key}
      id={item.key}
      label={item.title}
      meta={item.kind === "ask" ? "Ask Luxia" : item.kind === "galaxy" ? `${item.projectName} · Galaxy` : item.projectName}
      icon={item.kind === "galaxy" ? <LuxiaGalaxyIcon size={16} color="rgba(255,255,255,0.55)" /> : <LuxiaChatIcon size={16} color="rgba(255,255,255,0.55)" />}
      checked={findSelection.selected.has(item.key)}
      onToggle={() => findSelection.toggle(item.key)}
      eligible={findEligibleKeys.includes(item.key)}
      ineligibleTitle={item.kind === "galaxy" ? "The Galaxy can't be deleted" : "You can't delete this chat"}
      current={findOpenId(item)}
      prefix="allchats"
      noun="chat"
    />
  );
  const findSelectedItems = findConversations.filter((item) => findSelection.selected.has(item.key));
  const findSearchAction = workspace && !findSelection.selecting && findEligibleKeys.length > 0 ? (
    <BulkSelectButton onClick={findSelection.start} title="Select chats to pin, unpin or delete several at once" prefix="allchats" />
  ) : null;
  const findSelectionToolbar = workspace && findSelection.selecting ? (
    <BulkSelectionToolbar
      selection={findSelection}
      eligibleIds={findEligibleKeys}
      visibleIds={findVisibleKeys}
      searching={Boolean(findQ)}
      noun={["Chat", "Chats"]}
      prefix="allchats"
      onDelete={(keys) => workspace.onDeleteConversations(keys, (failed) => (failed.length ? findSelection.set(failed) : findSelection.exit()))}
      actions={pinBulkActions(findSelectedItems.map((item) => ({ id: item.id, kind: item.kind, pinned: Boolean(item.pinned) })), (items, pinned) => workspace.onSetChatsPinned(items, pinned))}
    />
  ) : null;
  // From this Project's chats to global search, keeping the query (one action).
  const searchAllChats = () => {
    autoOpenedChatsRef.current = false;
    prevFlyoutRef.current = null;
    focusSearchRef.current = true;
    setFindOpenedBy("search");
    setFindQuery(chatQuery);
    setFlyout("findchat");
  };
  const findStatus = findQ ? `${findMatches.length} ${findMatches.length === 1 ? "chat matches" : "chats match"}` : `${findConversations.length} ${findConversations.length === 1 ? "chat" : "chats"}`;
  // In this Project's scope, a search also offers the matches everywhere else (one action away).
  const chatQ = chatQuery.trim().toLowerCase();
  const elsewhereMatches = workspace && chatQ ? findConversations.filter((item) => item.projectId !== projectId && conversationMatches(chatQ)(item)).length : 0;
  const panelFooterLink = (label: string, onClick: () => void, dataAttr: string) => (
    <button type="button" onClick={onClick}
      className="luxia-sidebar-row mt-1 flex h-[36px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left luxia-type-nav-item focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]"
      style={{ color: "rgba(255,255,255,0.8)" }} {...{ [dataAttr]: "" }}>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <ChevronRight size={15} strokeWidth={2} aria-hidden style={{ color: "rgba(255,255,255,0.5)" }} />
    </button>
  );
  const projectChatsFooter = workspace && projectLabel ? (chatQ
    ? panelFooterLink(`Search all chats for “${chatQuery.trim()}” (${elsewhereMatches} more)`, searchAllChats, "data-chats-search-all")
    : panelFooterLink(`See all chats in ${projectLabel}`, () => { clearSecondaryRail(); onProjectSectionClick?.("chats"); onMobileClose?.(); }, "data-chats-page")) : undefined;
  const projectsPageFooter = workspace
    ? panelFooterLink("Open Projects page", () => { clearSecondaryRail(); workspace.onAllProjects(); onMobileClose?.(); }, "data-projects-page")
    : undefined;

  const originalProjectRows = projectQuery.trim()
    ? projectSearchRows.map(renderProjectRow)
    : projectBrowseRows.map(renderProjectRow);
  const projectRows = workspace
    ? (projectSelection.selecting ? (projectQuery.trim() ? projectSearchRows : projectsAZ).map(projectSelectableRow) : unifiedProjectRows)
    : originalProjectRows;
  const projectStatus = workspace
    ? (projectQuery.trim()
      ? `${projectSearchRows.length} ${projectSearchRows.length === 1 ? "Project matches" : "Projects match"}`
      : null)
    : undefined;

  const projectListEmpty = projectQuery.trim()
    ? projectSearchRows.length === 0
    : projectBrowseRows.length === 0;

  // Preview (v3.1): the original panels keep their identity on the preview's flat surface, with a count
  // after the title and a scope line; Dashboard reads "Dashboards" to match its sidebar row.
  const previewPanelProps = (kind: FlyoutKind): Partial<Parameters<typeof SidebarSecondaryRail>[0]> => {
    if (!workspace) return {};
    const common = {};
    if (kind === "projects") return { ...common, title: "Projects", count: switchableProjects.length, subtitle: "Projects you're a member of", listFooter: projectsPageFooter, searchAction: projectSearchAction, toolbar: projectSelectionToolbar };
    const scope = projectLabel ?? undefined;
    if (kind === "constellations") return {
      ...common, count: projectConstellations.length, subtitle: scope,
      searchAction: constellationSearchAction, toolbar: constellationToolbar,
      ...(constellationSelection.selecting ? { rows: selectableRowsFor(constellationResults, constellationSelection, constellationEligible, "constellations", "Constellation", <LuxiaConstellationIcon size={16} color="rgba(255,255,255,0.55)" />, activeConstellationId, "You can't delete this Constellation") } : {}),
    };
    if (kind === "chats") return { ...common, count: projectChats.filter((item) => item.chatSource !== "galaxy").length, subtitle: scope, searchPlaceholder: "Search chats", closeLabel: "Close Chats", listFooter: projectChatsFooter };
    if (kind === "dashboard") return {
      ...common, title: "Dashboards", closeLabel: "Close Dashboards navigation", count: projectDashboards.length, subtitle: scope,
      searchAction: dashboardSearchAction, toolbar: dashboardToolbar,
      ...(dashboardSelection.selecting ? { rows: selectableRowsFor(dashboardResults, dashboardSelection, dashboardEligible, "dashboards", "Dashboard", <LuxiaDashboardIcon size={16} color="rgba(255,255,255,0.55)" />, activeDashboardId, "Only the Dashboard's creator, a Project Owner or a Project Manager can delete it") } : {}),
    };
    if (kind === "vidgets") return { ...common, count: projectVidgets.length, subtitle: scope };
    if (kind === "pipelines") return { ...common, count: projectPipelines.length, subtitle: scope };
    return common;
  };
  const findChatPanel = (mode: "desktop" | "mobile") => (
    <SidebarSecondaryRail
      id={findChatPanelId}
      mode={mode}
      title={findOpenedBy === "search" ? "Search" : "Chats"}
      count={findOpenedBy === "search" ? undefined : findConversations.length}
      searchPlaceholder={searchMode ? "Search chats, Projects and Constellations" : "Search all chats"}
      noMatchLabel={searchMode ? "No results" : "No matching chats"}
      query={findQuery}
      onQueryChange={setFindQuery}
      rows={searchRows ?? (findSelection.selecting ? (findQ ? findMatches : [...(workspace?.pinnedChats ?? []), ...findConversations.filter((item) => !item.pinned)]).map(findSelectableRow) : findRows)}
      searchAction={searchMode ? undefined : findSearchAction}
      toolbar={searchMode ? undefined : findSelectionToolbar}
      isEmptyList={searchResults && findQ ? searchResults.total === 0 : findMatches.length === 0}
      onClose={closeSecondaryRail}
      closeLabel={findOpenedBy === "search" ? "Close Search" : "Close Chats"}
      status={searchResults && findQ ? `${searchResults.total} ${searchResults.total === 1 ? "result" : "results"}` : findStatus}
      listKeyboard
      subtitle={searchMode ? undefined : "All chats: Ask Luxia and every Project you can open"}
      emptyLabel="No chats yet. Start one with New chat."
      listFooter={workspace ? (
        <button type="button"
          onClick={() => { prevFlyoutRef.current = null; clearSecondaryRail(); workspace.onAllChats(); onMobileClose?.(); }}
          className="luxia-sidebar-row mt-1 flex h-[36px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left luxia-type-nav-item focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]"
          style={{ color: "rgba(255,255,255,0.8)" }} data-find-chat-all="">
          <span className="min-w-0 flex-1 truncate">See all chats</span>
          <ChevronRight size={15} strokeWidth={2} aria-hidden style={{ color: "rgba(255,255,255,0.5)" }} />
        </button>
      ) : null}
    />
  );
  // The Organization panel: the existing Organization destinations in one list (no nested menus). Visibility follows
  // the existing rules: Users, Access Levels and Organization settings for every member (read-only for Members),
  // Analytics and Pipeline Admin for Org Admins only.
  const organizationRows = (() => {
    const go = (action?: () => void) => () => { prevFlyoutRef.current = null; clearSecondaryRail(); action?.(); onMobileClose?.(); };
    const row = (key: string, icon: NavIconComponent, label: string, onClick: () => void, current = false) => (
      <PanelRow key={key} icon={icon} label={label} lines={1} active={current} onClick={onClick} dataAttrs={{ "data-organization-row": key }} />
    );
    return (
      <>
        {row("general", OrgGeneralIcon, "General settings", go(() => onOrganizationSettingsClick?.("general")))}
        {row("users", OrgUsersIcon, "Users", go(onOrganizationUsersClick), Boolean(organizationUsersActive))}
        {row("access-levels", OrgAccessIcon, "Access Levels", go(onAccessLevelsClick), Boolean(accessLevelsActive))}
        {row("usage", OrgUsageIcon, "Usage", go(() => onOrganizationSettingsClick?.("usage")))}
        {canViewOrganizationAnalytics ? row("analytics", OrgAnalyticsIcon, "Analytics", go(() => onOrganizationSettingsClick?.("analytics"))) : null}
        {canAdministerPipelines ? row("pipeline-admin", LuxiaPipelineIcon, "Pipeline Admin", go(onAdminPipelinesClick), Boolean(adminPipelinesActive)) : null}
      </>
    );
  })();
  const organizationPanel = (mode: "desktop" | "mobile") => (
    <SidebarSecondaryRail
      id={organizationPanelId}
      mode={mode}
      title="Organization"
      noMatchLabel=""
      query=""
      onQueryChange={() => undefined}
      rows={organizationRows}
      isEmptyList={false}
      onClose={closeSecondaryRail}
      closeLabel="Close Organization"
      listKeyboard
    />
  );

  // The open panel lists the item the user is on (it then carries the one filled row).
  const openPanelShowsCurrent = flyout === "chats" ? Boolean(activeChatId && projectChats.some((item) => item.id === activeChatId))
    : flyout === "constellations" ? Boolean(activeConstellationId)
      : flyout === "dashboard" ? Boolean(activeDashboardId)
        : flyout === "vidgets" ? Boolean(activeVidgetId)
          : flyout === "pipelines" ? Boolean(activePipelineId)
            : flyout === "findchat" ? Boolean(workspace && findMatches.some((item) => findOpenId(item)))
              : flyout === "organization" ? Boolean(organizationUsersActive || accessLevelsActive || adminPipelinesActive)
              : false;

  const mobileFlyoutActive = isMobileDrawer && Boolean(flyout);

  const desktopSecondaryRail =
    !isMobileDrawer && flyout === "projects" ? (
      <SidebarSecondaryRail
        id={projectsPanelId}
        mode="desktop"
        title="Projects"
        searchPlaceholder="Search Projects"
        noMatchLabel="No matching Projects"
        query={projectQuery}
        onQueryChange={setProjectQuery}
        rows={projectRows}
        isEmptyList={projectListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Projects navigation"
        {...previewPanelProps("projects")}
        status={projectStatus}
        listKeyboard={Boolean(workspace)}
        emptyLabel={workspace ? "No Projects yet. Projects you create or are invited to appear here." : undefined}
      />
    ) : !isMobileDrawer && workspace && flyout === "findchat" ? (
      findChatPanel("desktop")
    ) : !isMobileDrawer && workspace && flyout === "organization" ? (
      organizationPanel("desktop")
    ) : !isMobileDrawer && flyout === "constellations" ? (
      <SidebarSecondaryRail
        id={constellationsPanelId}
        mode="desktop"
        title="Constellations"
        searchPlaceholder="Search Constellations"
        noMatchLabel="No matching Constellations"
        query={constellationQuery}
        onQueryChange={setConstellationQuery}
        rows={constellationRows}
        isEmptyList={constellationListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Constellations navigation"
        {...previewPanelProps("constellations")}
      />
    ) : !isMobileDrawer && flyout === "chats" ? (
      <SidebarSecondaryRail
        id={chatsPanelId}
        mode="desktop"
        title="Chats"
        searchPlaceholder="Search Chats"
        noMatchLabel="No matching Chats"
        query={chatQuery}
        onQueryChange={setChatQuery}
        rows={chatRows}
        isEmptyList={chatListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Chats navigation"
        {...previewPanelProps("chats")}
        searchAction={chatSearchAction}
        toolbar={chatSelectionToolbar}
      />
    ) : !isMobileDrawer && flyout === "dashboard" ? (
      <SidebarSecondaryRail
        id={dashboardPanelId}
        mode="desktop"
        title="Dashboard"
        searchPlaceholder="Search Dashboards"
        noMatchLabel="No matching Dashboards"
        query={dashboardQuery}
        onQueryChange={setDashboardQuery}
        rows={dashboardRows}
        isEmptyList={dashboardListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Dashboard navigation"
        {...previewPanelProps("dashboard")}
      />
    ) : !isMobileDrawer && flyout === "vidgets" ? (
      <SidebarSecondaryRail
        id={vidgetsPanelId}
        mode="desktop"
        title="Vidgets"
        searchPlaceholder="Search Vidgets"
        noMatchLabel="No matching Vidgets"
        query={vidgetQuery}
        onQueryChange={setVidgetQuery}
        rows={vidgetRows}
        isEmptyList={vidgetListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Vidgets navigation"
        {...previewPanelProps("vidgets")}
      />
    ) : !isMobileDrawer && flyout === "pipelines" ? (
      <SidebarSecondaryRail
        id={pipelinesPanelId}
        mode="desktop"
        title="Pipelines"
        searchPlaceholder="Search Pipelines"
        noMatchLabel="No matching Pipelines"
        query={pipelineQuery}
        onQueryChange={setPipelineQuery}
        rows={pipelineRows}
        isEmptyList={pipelineListEmpty}
        onClose={closeSecondaryRail}
        closeLabel="Close Pipelines navigation"
        {...previewPanelProps("pipelines")}
      />
    ) : null;

  const aside = (
    <aside
      data-guide="navigation"
      ref={asideRef}
      id={SIDEBAR_ID}
      // Width animation in CSS so the OS reduced-motion setting applies live (motion-reduce).
      className="relative h-full min-h-0 flex-shrink-0 transition-[width] duration-200 ease-[ease] motion-reduce:transition-none"
      aria-label="Luxia sidebar"
      style={{
        width: widthStyle,
        overflow: "visible",
      }}
    >
      {workspace ? (
        // v3.1: "Skip to content" is the first Tab stop (before the collapse control).
        <a
          href="#main"
          onClick={(event) => {
            event.preventDefault();
            const heading = document.querySelector<HTMLElement>("main h1, h1");
            if (!heading) return;
            if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
            heading.focus();
          }}
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:block focus:rounded-[8px] focus:px-3 focus:py-2 focus:outline-none focus:ring-2 focus:ring-[#96dbfb] luxia-type-body-dense"
          style={{ color: "white", background: "#30214E" }}
          data-sidebar-skip-link=""
        >
          Skip to content
        </a>
      ) : null}
      {!isMobileDrawer ? (
        // Desktop: mounted on the MAIN <aside> (outside its clipped content), centred on its right
        // edge at logo height — it follows the edge and is unaffected by secondary panels.
        <SidebarCollapseToggle
          collapsed={railCollapsed}
          onToggle={handlePrimaryCollapseToggle}
          // right:0 + translate(50%,-50%) centres the button on the edge at the logo's centre line.
          style={{
            right: 0,
            top: SIDEBAR_BRAND_TOP + SIDEBAR_LOGO_HEIGHT / 2,
          }}
        />
      ) : null}
      <div
        className="relative flex h-full min-h-0 flex-col overflow-hidden"
        style={{ background: workspace ? UNIFIED_SIDEBAR_SURFACE : LX.gradient.nav, width: "100%" }}
      >
        {/* The unified (preview) sidebar is a plain surface: no gradient, no decorative star. */}
        {!railCollapsed && !workspace ? <SidebarStarDecoration /> : null}

        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {isMobileDrawer && mobileFlyoutActive && flyout === "projects" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={projectsPanelId}
                mode="mobile"
                title="Projects"
                searchPlaceholder="Search Projects"
                noMatchLabel="No matching Projects"
                query={projectQuery}
                onQueryChange={setProjectQuery}
                rows={projectRows}
                isEmptyList={projectListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Projects navigation"
                {...previewPanelProps("projects")}
                status={projectStatus}
                listKeyboard={Boolean(workspace)}
                emptyLabel={workspace ? "No Projects yet. Projects you create or are invited to appear here." : undefined}
              />
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && workspace && flyout === "findchat" ? (
            <div className="absolute inset-0 z-[4] flex flex-col overflow-hidden" style={{ background: LX.gradient.nav }}>
              {findChatPanel("mobile")}
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && workspace && flyout === "organization" ? (
            <div className="absolute inset-0 z-[4] flex flex-col overflow-hidden" style={{ background: LX.gradient.nav }}>
              {organizationPanel("mobile")}
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && flyout === "constellations" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={constellationsPanelId}
                mode="mobile"
                title="Constellations"
                searchPlaceholder="Search Constellations"
                noMatchLabel="No matching Constellations"
                query={constellationQuery}
                onQueryChange={setConstellationQuery}
                rows={constellationRows}
                isEmptyList={constellationListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Constellations navigation"
                {...previewPanelProps("constellations")}
              />
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && flyout === "chats" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={chatsPanelId}
                mode="mobile"
                title="Chats"
                searchPlaceholder="Search Chats"
                noMatchLabel="No matching Chats"
                query={chatQuery}
                onQueryChange={setChatQuery}
                rows={chatRows}
                isEmptyList={chatListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Chats navigation"
                {...previewPanelProps("chats")}
                searchAction={chatSearchAction}
                toolbar={chatSelectionToolbar}
              />
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && flyout === "dashboard" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={dashboardPanelId}
                mode="mobile"
                title="Dashboard"
                searchPlaceholder="Search Dashboards"
                noMatchLabel="No matching Dashboards"
                query={dashboardQuery}
                onQueryChange={setDashboardQuery}
                rows={dashboardRows}
                isEmptyList={dashboardListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Dashboard navigation"
                {...previewPanelProps("dashboard")}
              />
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && flyout === "vidgets" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={vidgetsPanelId}
                mode="mobile"
                title="Vidgets"
                searchPlaceholder="Search Vidgets"
                noMatchLabel="No matching Vidgets"
                query={vidgetQuery}
                onQueryChange={setVidgetQuery}
                rows={vidgetRows}
                isEmptyList={vidgetListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Vidgets navigation"
                {...previewPanelProps("vidgets")}
              />
            </div>
          ) : null}
          {isMobileDrawer && mobileFlyoutActive && flyout === "pipelines" ? (
            <div
              className="absolute inset-0 z-[4] flex flex-col overflow-hidden"
              style={{ background: LX.gradient.nav }}
            >
              <SidebarSecondaryRail
                id={pipelinesPanelId}
                mode="mobile"
                title="Pipelines"
                searchPlaceholder="Search Pipelines"
                noMatchLabel="No matching Pipelines"
                query={pipelineQuery}
                onQueryChange={setPipelineQuery}
                rows={pipelineRows}
                isEmptyList={pipelineListEmpty}
                onClose={closeSecondaryRail}
                closeLabel="Close Pipelines navigation"
                {...previewPanelProps("pipelines")}
              />
            </div>
          ) : null}

          <>
            <div
              className={`relative z-[2] flex-shrink-0 ${railCollapsed ? "flex justify-center" : ""}`}
              style={{
                paddingTop: SIDEBAR_BRAND_TOP,
                paddingLeft: railCollapsed ? 0 : SIDEBAR_BRAND_LEFT,
                paddingRight: railCollapsed ? 0 : SIDEBAR_BRAND_LEFT,
                paddingBottom: SIDEBAR_BRAND_BOTTOM,
              }}
            >
              {railCollapsed ? <CollapsedStarLogo /> : <LuxiaLogo />}
              {isMobileDrawer ? (
                // Mobile drawer only: close control at the right end of the wordmark row.
                <SidebarCollapseToggle
                  collapsed={false}
                  variant="drawer"
                  onToggle={() => onMobileClose?.()}
                  className="absolute"
                  style={{ right: 12, top: SIDEBAR_BRAND_TOP + SIDEBAR_LOGO_HEIGHT / 2 - 22 }}
                />
              ) : null}
            </div>

            <div
              ref={scrollRef}
              className={workspace
                // v3.1: fixed top and bottom zones; the sidebar's middle zone scrolls on its own.
                ? "relative z-[2] flex min-h-0 flex-1 flex-col overflow-hidden"
                : "relative z-[2] min-h-0 flex-1 overflow-x-hidden overflow-y-auto luxia-scrollbar luxia-scrollbar-dark luxia-scrollbar-vertical luxia-scrollbar-sidebar"}
            >
              {workspace ? (
                // Simplified Core UX (Refined R): one navigation model replaces the global list, the
                // Project block with its flyout triggers and the appended workspace tree.
                <UnifiedSidebar
                  workspace={workspace}
                  mode={isMobileDrawer ? "drawer" : railCollapsed ? "rail" : "full"}
                  project={showProjectNav && projectId ? {
                    id: projectId,
                    label: projectLabel ?? "",
                    section: activeProjectSection ?? null,
                    showGalaxy,
                    galaxyReady: constellationsCount > 0,
                    showPipelines,
                    onSection: (section) => { closeFlyout(); onProjectSectionClick?.(section); },
                  } : null}
                  active={{ home: homeActive, dataSources: dataSourcesActive, tools: toolsActive, explore: exploreActive, users: organizationUsersActive, accessLevels: accessLevelsActive, adminPipelines: adminPipelinesActive }}
                  exploreUnread={exploreUnreadCount}
                  openPanel={flyout}
                  chatsPanelOpenedBy={flyout === "findchat" ? findOpenedBy : null}
                  openPanelShowsCurrent={openPanelShowsCurrent}
                  panelIds={flyoutPanelIds}
                  onTogglePanel={(kind, trigger) => {
                    unifiedTriggerRef.current = trigger;
                    if (kind === "findchat") {
                      // Chats and Search share the global panel: Chats switches an open Search to browsing.
                      if (flyout === "findchat" && findOpenedBy === "search") { setFindOpenedBy("chats"); return; }
                      setFindOpenedBy("chats");
                    }
                    toggleFlyout(kind);
                  }}
                  onSearch={(trigger) => {
                    unifiedTriggerRef.current = trigger;
                    if (flyout === "findchat" && findOpenedBy === "search") { closeFlyout({ restoreFocus: true }); return; }
                    setFindOpenedBy("search");
                    focusSearchRef.current = true;
                    if (flyout === "findchat") {
                      window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[id="${CSS.escape(findChatPanelId)}"] input[type="search"]`)?.focus());
                      return;
                    }
                    toggleFlyout("findchat");
                  }}
                  onHome={() => { closeFlyout(); onHomeClick?.(); }}
                  onDataSources={() => { closeFlyout(); onDataSourcesClick?.(); }}
                  onTools={() => { closeFlyout(); onToolsClick?.(); }}
                  onExplore={() => { closeFlyout(); onExploreClick?.(); }}
                  onNavigated={() => { closeFlyout(); onMobileClose?.(); }}
                />
              ) : null}
              {!workspace ? (
              <nav className={`${navPadding} space-y-px`} aria-label="Global workspace">
                {NAV_TOP_ITEMS.filter(
                  (item) => item.id !== "adminpipelines" || canAdministerPipelines,
                ).map(({ id, icon, label, available, unavailableHint }) => (
                  <Fragment key={id}>
                    {id === "adminpipelines" ? (
                      <div
                        className={`my-2.5 ${railCollapsed ? "mx-2" : "mx-4"}`}
                        style={{ height: 1, background: "rgba(255,255,255,0.07)" }}
                        role="separator"
                        aria-hidden
                      />
                    ) : null}
                    <NavItem
                      icon={icon}
                      label={label}
                      collapsed={railCollapsed}
                      active={
                        id === "home"
                          ? homeActive
                          : id === "orgusers"
                            ? organizationUsersActive
                            : id === "accesslevels"
                              ? accessLevelsActive
                              : id === "datasources"
                                ? dataSourcesActive
                                : id === "tools"
                                  ? toolsActive
                                  : id === "explore"
                                    ? exploreActive
                                  : id === "adminpipelines"
                                    ? adminPipelinesActive
                                    : false
                      }
                      disabled={!available}
                      indicator={id === "explore" && exploreUnreadCount > 0}
                      tooltip={!available
                        ? unavailableHint ?? label
                        : id === "explore" && exploreUnreadCount > 0
                          ? `${label}, ${exploreUnreadCount} new ${exploreUnreadCount === 1 ? "update" : "updates"}`
                          : label}
                      href={
                        id === "home" && available
                          ? "/"
                          : id === "orgusers" && available
                            ? getOrganizationUsersPath()
                            : id === "accesslevels" && available
                              ? getAccessLevelsPath()
                              : id === "datasources" && available
                                ? getDataSourcesPath()
                                : id === "tools" && available
                                  ? getToolsPath()
                                  : id === "explore" && available
                                    ? getExplorePath()
                                  : id === "adminpipelines" && available
                                    ? getAdminPipelinesPath()
                                    : undefined
                      }
                      onClick={
                        id === "home"
                          ? () => {
                            closeFlyout();
                            onHomeClick?.();
                            onMobileClose?.();
                          }
                          : id === "orgusers"
                            ? () => {
                              closeFlyout();
                              onOrganizationUsersClick?.();
                              onMobileClose?.();
                            }
                            : id === "accesslevels"
                              ? () => {
                                closeFlyout();
                                onAccessLevelsClick?.();
                                onMobileClose?.();
                              }
                              : id === "datasources"
                                ? () => {
                                  closeFlyout();
                                  onDataSourcesClick?.();
                                  onMobileClose?.();
                                }
                                : id === "tools"
                                  ? () => {
                                    closeFlyout();
                                    onToolsClick?.();
                                    onMobileClose?.();
                                  }
                                  : id === "explore"
                                    ? () => {
                                      closeFlyout();
                                      onExploreClick?.();
                                      onMobileClose?.();
                                    }
                                  : id === "adminpipelines"
                                    ? () => {
                                      closeFlyout();
                                      onAdminPipelinesClick?.();
                                      onMobileClose?.();
                                    }
                                    : undefined
                      }
                    />
                  </Fragment>
                ))}
              </nav>
              ) : null}

              {showProjectNav && !workspace ? (
                <>
                  <div
                    className={`my-2.5 ${railCollapsed ? "mx-2" : "mx-4"}`}
                    style={{ height: 1, background: "rgba(255,255,255,0.07)" }}
                    role="separator"
                  />
                  <div className={navPadding}>
                    {!railCollapsed ? (
                      <div className="mb-1.5 px-3.5">
                        <p
                          className="luxia-type-overline-data"
                          style={{ color: "rgba(150,219,251,0.55)" }}
                        >
                          PROJECT
                        </p>
                        {canSwitchProjects ? (
                          <button
                            ref={projectSwitcherRef}
                            type="button"
                            className="mt-2 flex w-full min-w-0 items-center gap-1.5 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
                            style={{
                              color: "rgba(255,255,255,0.88)",
                              background: flyout === "projects"
                                ? "rgba(255,255,255,0.08)"
                                : "transparent",
                            }}
                            title={projectLabel ?? undefined}
                            aria-expanded={flyout === "projects"}
                            aria-controls={projectsPanelId}
                            aria-label={`Current Project: ${projectLabel}. Switch Project`}
                            onClick={openProjectSwitcher}
                            onMouseEnter={(e) => {
                              if (flyout !== "projects") {
                                e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                              }
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = flyout === "projects"
                                ? "rgba(255,255,255,0.08)"
                                : "transparent";
                            }}
                          >
                            <span className="min-w-0 flex-1 truncate luxia-type-nav-sidebar">
                              {projectLabel}
                            </span>
                            <ChevronDown
                              size={14}
                              strokeWidth={2}
                              className="flex-shrink-0"
                              style={{
                                color: "rgba(255,255,255,0.5)",
                                transform: flyout === "projects" ? "rotate(0deg)" : "rotate(-90deg)",
                                transition: "transform 160ms ease",
                              }}
                              aria-hidden
                            />
                          </button>
                        ) : (
                          <p
                            className="mt-2 truncate luxia-type-nav-sidebar"
                            style={{ color: "rgba(255,255,255,0.88)" }}
                            title={projectLabel ?? undefined}
                          >
                            {projectLabel}
                          </p>
                        )}
                      </div>
                    ) : null}

                    <nav className="space-y-px" aria-label="Current project">
                      <NavItem
                        icon={LuxiaProjectsIcon}
                        label="Overview"
                        tooltip={
                          railCollapsed && canSwitchProjects
                            ? "Switch Project"
                            : "Project overview"
                        }
                        active={
                          activeProjectSection === "overview"
                          || (railCollapsed && flyout === "projects")
                        }
                        collapsed={railCollapsed}
                        href={railCollapsed && canSwitchProjects ? undefined : overviewHref}
                        ariaExpanded={
                          railCollapsed && canSwitchProjects
                            ? flyout === "projects"
                            : undefined
                        }
                        ariaControls={
                          railCollapsed && canSwitchProjects
                            ? projectsPanelId
                            : undefined
                        }
                        buttonRef={
                          railCollapsed && canSwitchProjects
                            ? collapsedProjectSwitcherRef
                            : undefined
                        }
                        onClick={() => {
                          if (railCollapsed && canSwitchProjects) {
                            openProjectSwitcher();
                            return;
                          }
                          closeFlyout();
                          onProjectSectionClick?.("overview");
                          onMobileClose?.();
                        }}
                      />
                      {showGalaxy ? (
                        <NavItem
                          icon={LuxiaGalaxyIcon}
                          label="Galaxy"
                          tooltip="Galaxy"
                          active={activeProjectSection === "galaxy"}
                          collapsed={railCollapsed}
                          href={galaxyHref}
                          onClick={() => {
                            closeFlyout();
                            onProjectSectionClick?.("galaxy");
                            onMobileClose?.();
                          }}
                        />
                      ) : null}

                      {railCollapsed ? (
                        <>
                          <NavItem
                            icon={LuxiaConstellationIcon}
                            label="Constellations"
                            tooltip="Constellations"
                            active={activeProjectSection === "constellations" || flyout === "constellations"}
                            collapsed
                            count={constellationsCount}
                            ariaExpanded={flyout === "constellations"}
                            ariaControls={constellationsPanelId}
                            buttonRef={collapsedConstellationsRef}
                            onClick={() => toggleFlyout("constellations")}
                          />
                          <NavItem
                            icon={LuxiaChatIcon}
                            label="Chats"
                            tooltip="Chats"
                            active={activeProjectSection === "chats" || flyout === "chats"}
                            collapsed
                            count={chatsCount}
                            ariaExpanded={flyout === "chats"}
                            ariaControls={chatsPanelId}
                            buttonRef={collapsedChatsRef}
                            onClick={() => toggleFlyout("chats")}
                          />
                          <NavItem
                            icon={LuxiaDashboardIcon}
                            label="Dashboard"
                            tooltip="Dashboard"
                            active={
                              activeProjectSection === "dashboard"
                              || flyout === "dashboard"
                              || Boolean(activeDashboardId)
                            }
                            collapsed
                            count={dashboardCount}
                            ariaExpanded={flyout === "dashboard"}
                            ariaControls={dashboardPanelId}
                            buttonRef={collapsedDashboardRef}
                            onClick={() => toggleFlyout("dashboard")}
                          />
                          <NavItem
                            icon={LuxiaVirtualAssistantIcon}
                            label="Vidgets"
                            tooltip="Vidgets"
                            active={
                              activeProjectSection === "vidgets"
                              || activeProjectSection === "virtual-assistant"
                              || flyout === "vidgets"
                              || Boolean(activeVidgetId)
                            }
                            collapsed
                            count={vidgetsCount}
                            ariaExpanded={flyout === "vidgets"}
                            ariaControls={vidgetsPanelId}
                            buttonRef={collapsedVidgetsRef}
                            onClick={() => toggleFlyout("vidgets")}
                          />
                          {showPipelines ? (
                            <NavItem
                              icon={LuxiaPipelineIcon}
                              label="Pipelines"
                              tooltip="Pipelines"
                              active={
                                activeProjectSection === "pipelines"
                                || flyout === "pipelines"
                                || Boolean(activePipelineId)
                              }
                              collapsed
                              count={pipelinesCount}
                              ariaExpanded={flyout === "pipelines"}
                              ariaControls={pipelinesPanelId}
                              buttonRef={collapsedPipelinesRef}
                              onClick={() => toggleFlyout("pipelines")}
                            />
                          ) : null}
                        </>
                      ) : (
                        <>
                          <ProjectDisclosureSection
                            label="Constellations"
                            icon={LuxiaConstellationIcon}
                            count={constellationsCount}
                            href={constellationsHref}
                            active={
                              activeProjectSection === "constellations" || Boolean(activeConstellationId)
                            }
                            childActive={Boolean(activeConstellationId)}
                            expanded={flyout === "constellations"}
                            panelId={constellationsPanelId}
                            anchorRef={constellationsAnchorRef}
                            disclosureRef={constellationsDisclosureRef}
                            onToggleExpand={() => toggleFlyout("constellations")}
                            onNavigate={() => {
                              navigateAndCloseFlyout(() => {
                                onProjectSectionClick?.("constellations");
                                onMobileClose?.();
                              });
                            }}
                          />
                          <ProjectDisclosureSection
                            label="Chats"
                            icon={LuxiaChatIcon}
                            count={chatsCount}
                            href={chatsHref}
                            active={activeProjectSection === "chats"}
                            childActive={Boolean(activeChatId) && activeProjectSection === "chats"}
                            expanded={flyout === "chats"}
                            panelId={chatsPanelId}
                            anchorRef={chatsAnchorRef}
                            disclosureRef={chatsDisclosureRef}
                            onToggleExpand={() => toggleFlyout("chats")}
                            onNavigate={() => {
                              navigateAndCloseFlyout(() => {
                                onProjectSectionClick?.("chats");
                                onMobileClose?.();
                              });
                            }}
                          />
                          <ProjectDisclosureSection
                            label="Dashboard"
                            icon={LuxiaDashboardIcon}
                            count={dashboardCount}
                            href={dashboardHref}
                            active={
                              activeProjectSection === "dashboard"
                              || Boolean(activeDashboardId)
                            }
                            childActive={Boolean(activeDashboardId)}
                            expanded={flyout === "dashboard"}
                            panelId={dashboardPanelId}
                            anchorRef={dashboardAnchorRef}
                            disclosureRef={dashboardDisclosureRef}
                            onToggleExpand={() => toggleFlyout("dashboard")}
                            onNavigate={() => {
                              navigateAndCloseFlyout(() => {
                                onProjectSectionClick?.("dashboard");
                                onMobileClose?.();
                              });
                            }}
                          />
                          <ProjectDisclosureSection
                            label="Vidgets"
                            icon={LuxiaVirtualAssistantIcon}
                            count={vidgetsCount}
                            href={vidgetsHref}
                            active={
                              activeProjectSection === "vidgets"
                              || activeProjectSection === "virtual-assistant"
                              || Boolean(activeVidgetId)
                            }
                            childActive={Boolean(activeVidgetId)}
                            expanded={flyout === "vidgets"}
                            panelId={vidgetsPanelId}
                            anchorRef={vidgetsAnchorRef}
                            disclosureRef={vidgetsDisclosureRef}
                            onToggleExpand={() => toggleFlyout("vidgets")}
                            onNavigate={() => {
                              navigateAndCloseFlyout(() => {
                                onProjectSectionClick?.("vidgets");
                                onMobileClose?.();
                              });
                            }}
                          />
                          {showPipelines ? (
                            <ProjectDisclosureSection
                              label="Pipelines"
                              icon={LuxiaPipelineIcon}
                              count={pipelinesCount}
                              href={pipelinesHref}
                              active={
                                activeProjectSection === "pipelines"
                                || Boolean(activePipelineId)
                              }
                              childActive={Boolean(activePipelineId)}
                              expanded={flyout === "pipelines"}
                              panelId={pipelinesPanelId}
                              anchorRef={pipelinesAnchorRef}
                              disclosureRef={pipelinesDisclosureRef}
                              onToggleExpand={() => toggleFlyout("pipelines")}
                              onNavigate={() => {
                                navigateAndCloseFlyout(() => {
                                  onProjectSectionClick?.("pipelines");
                                  onMobileClose?.();
                                });
                              }}
                            />
                          ) : null}
                        </>
                      )}

                      <NavItem
                        icon={LuxiaUserPermissionsIcon}
                        label="Members & Roles"
                        tooltip="Members & Roles"
                        active={activeProjectSection === "members"}
                        collapsed={railCollapsed}
                        href={membersHref}
                        onClick={() => {
                          closeFlyout();
                          onProjectSectionClick?.("members");
                          onMobileClose?.();
                        }}
                      />
                      {showProjectSettings ? (
                        <NavItem
                          icon={LuxiaSettingsIcon}
                          label="Project Settings"
                          tooltip="Project Settings"
                          collapsed={railCollapsed}
                          onClick={() => {
                            closeFlyout();
                            onMobileClose?.();
                          }}
                        />
                      ) : null}
                    </nav>
                  </div>
                </>
              ) : null}

            </div>
          </>
        </div>

        <div
          className={`relative z-[2] flex flex-shrink-0 ${railCollapsed ? "px-2 py-2.5" : "px-3 py-2.5"}`}
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
        >
          <AccountMenu
            collapsed={railCollapsed}
            profileName={profileName}
            profileEmail={profileEmail}
            orgRoleLabel={profileOrgRoleLabel}
            profileAria={profileAria}
            prototypeUserId={prototypeUser?.id}
            prototypeUsers={prototypeUsers}
            onPrototypeUserChange={onPrototypeUserChange}
            onSettingsClick={onSettingsClick}
            onReplaySetup={onReplaySetup}
            onLogout={onLogout}
          />
        </div>
      </div>
    </aside>
  );

  const desktopShell = (
    <div className="relative flex h-dvh min-h-0 flex-shrink-0" ref={shellRef}>
      {aside}
      {/* v3.1 preview: from 1200 px the original Secondary Sidebar sits beside the sidebar (inline, as in
          Original mode); at 1024–1199 px it opens over the page (v3.1 §7), so the page keeps its width. */}
      {workspace && desktopSecondaryRail && panelOverlay ? (
        <div className="absolute left-full top-0 z-[30] h-full" style={{ boxShadow: "16px 0 40px rgba(8,5,18,0.28)" }} data-sidebar-overlay-panel="">
          {desktopSecondaryRail}
        </div>
      ) : desktopSecondaryRail}
    </div>
  );

  if (isMobileDrawer) {
    return (
      <>
        {mobileOpen ? (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-[40]"
            style={{ background: "rgba(8, 5, 18, 0.45)" }}
            onClick={onMobileClose}
          />
        ) : null}
        <div
          className="fixed inset-y-0 left-0 z-[50] h-dvh"
          ref={drawerRef}
          {...(workspace ? { role: "dialog", "aria-modal": mobileOpen ? true : undefined, "aria-label": "Navigation", "data-unified-drawer": "" } : {})}
          style={{
            transform: mobileOpen ? "translateX(0)" : "translateX(-105%)",
            transition: "transform 200ms ease",
            visibility: mobileOpen ? "visible" : "hidden",
          }}
        >
          {aside}
        </div>
      </>
    );
  }

  return desktopShell;
}
