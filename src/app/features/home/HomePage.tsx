import { useMemo, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/app/components/ui/button";
import {
  LuxiaPageFrame,
  type LuxiaPageFrameVariant,
} from "@/app/components/LuxiaPageFrame";
import { cn } from "@/app/components/ui/utils";
import { LUXIA_PAGE_LAYOUT } from "@/app/components/luxiaPageLayout";
import {
  homePrimaryPreferencesEqual,
  normalizeHomePrimaryPreference,
  resolveHomeHero,
} from "./homePrimaryPreference";
import { workItemEntityKey } from "./homeEntityKeys";
import { Bot } from "lucide-react";
import { ContinueWorkingBrowser } from "./ContinueWorkingBrowser";
import { LuxiaCharacter } from "./LuxiaCharacter";
import { ResourceCollectionBrowser } from "./ResourceCollectionBrowser";
import { DiscoverProjectChooser, type DiscoverProjectChoice } from "./DiscoverProjectChooser";
import { LuxiaVignette } from "./LuxiaVignette";
import {
  canManageVidgets,
  canReviewVidgetInbox,
  VIDGET_AVATARS,
  VIDGET_CHANNEL_LABELS,
  VIDGET_STATUS_LABELS,
} from "@/app/features/vidgets";
import { GlobalSearch, type HomeSearchResult } from "./GlobalSearch";
import { HomeHeader } from "./HomeHeader";
import {
  type HomeCollectionItem,
  ChatHomeTile,
  ChatsCollectionHomeTile,
  ConstellationHomeTile,
  ConstellationsCollectionHomeTile,
  DashboardHomeTile,
  DashboardsCollectionHomeTile,
  DataSourceHomeTile,
  DataSourcesCollectionHomeTile,
  formatHomeDataSourceContent,
  knowledgeKindOf,
  listHomeDataSourceContents,
  GalaxiesCollectionHomeTile,
  GalaxyHomeTile,
  CollectionHomeTile,
  EntityHomeTile,
  HOME_PROJECTS_VIEW_COPY,
  HOME_PROJECTS_VIEWS,
  HomeTileSectionHeader,
  HomeBuilderToolbar,
  HomeTileGrid,
  HomeTileConfigureDialog,
  HomeTileLibrary,
  homeTileSurfaceLabel,
  HomeUnavailableTile,
  ProjectHomeTile,
  ProjectListHomeTile,
  ProjectsEmptyTile,
  ToolHomeTile,
  ToolsCollectionHomeTile,
  VidgetHomeTile,
  VidgetsCollectionHomeTile,
  type HomeVidgetTileItem,
  getHomeProjectsView,
  getHomeTileDefinition,
  getHomeTileHeading,
  getHomeTileListDisplay,
  getHomeTileSection,
  getHomeTileSizeId,
  getHomeTileSurfaceStyle,
  selectHomeProjects,
  selectRecentChats,
  sortByName,
  uniqueById,
  formatHomeChatActivity,
  useHomeLayout,
  type EntityHomeTileProps,
  type HomeChatTileItem,
  type HomeConstellationTileItem,
  type HomeDashboardTileItem,
  type HomeDataSourceTileItem,
  type HomeGalaxyTileItem,
  type HomeCollectionAvailability,
  type HomeCollectionDensity,
  type HomeProjectsView,
  type HomeTile,
  type HomeTileDensity,
  type HomeTileTargetOption,
  type HomeTileSurfaceStyle,
  type HomeTileType,
} from "./homeBuilder";
import { HS } from "./homeSurfaces";
import { parseHomeRecentPreviewCount, readHomeRecentPreviewCount, resolveHomeRecentPreviewLimit } from "./homeRecentPreviewCount";
import { readCollectorViewMode } from "@/app/features/shared/collectorViewMode";
import { canCreateConstellation, canEditGalaxySettings } from "@/app/features/permissions/accessGuards";
import {
  canCreateOrganizationalDataSource,
  canCreateProject,
  getOrganizationUserById,
} from "@/app/features/permissions";
import { HomeStartPanel, type HomeContinueItem } from "./HomeStartPanel";
import { useToolsConceptDemo } from "@/app/features/tools-concept/demoMode"; // [tools concept]
import { conceptUserKey, useToolsConcept } from "@/app/features/tools-concept/conceptStore"; // [tools concept]
import { applyAgentToChat } from "@/app/features/tools-concept/conceptActions"; // [tools concept]
import { chatKeyForAsk } from "@/app/features/tools-concept/conceptChat"; // [tools concept]
import { startLuxiaAiConversation } from "@/app/features/luxia-ai/conversationStore"; // [tools concept]
import { accessibleAgentRefs, resolveAgent, type ResolvedAgent } from "@/app/features/tools-concept/conceptActions"; // [tools concept]
import { agentTileTarget, ensureConceptHomeSeed } from "@/app/features/tools-concept/conceptHome"; // [tools concept]
import { AgentHomeTile, AgentsCollectionHomeTile } from "@/app/features/tools-concept/ui/AgentHomeTiles"; // [tools concept]
import { AgentsManagerDialog } from "@/app/features/tools-concept/ui/AgentsManagerDialog"; // [tools concept]
import { useLuxiaAiConversations } from "@/app/features/luxia-ai/conversationStore";
import { LUXIA_AI_WORKSPACE_AVAILABLE } from "@/app/features/luxia-ai/availability";
import { readUserHomePreference, writeUserHomePreference } from "./homePreferenceScope";
import { sortContinueWorkItems } from "./browserUtils";
import { getHomeLayoutStorageKey, type HomeDefaultStage } from "./homeBuilder";
import type { HomeTileViewAll } from "./homeBuilder/homeTileVisuals";
import {
  DiscoverSectionControls,
  GetStartedHomeTile,
  TryExampleHomeTile,
  type HomeGuideExample,
  type HomeGuideStep,
} from "./homeBuilder/GuideHomeTiles";
import { formatDataSourceConnectorLabel } from "@/app/features/permissions/data";
import {
  getLibraryStatusLabel,
  getLibraryTypeCategory,
  getLibraryTypeLabel,
} from "@/app/features/permissions/dataSourceVisibility";
import type { DataSourceCatalogItem } from "@/app/features/permissions";
import { useExploreFeed } from "@/app/features/explore/useExploreFeed";
import { WhatsNewNotice } from "@/app/features/explore/WhatsNewNotice";
import { ENABLE_REFINED_HOME_PROJECT_TILES } from "./homeAskLuxiaFlags";
import { setExplorePreference, useExploreUserState } from "@/app/features/explore/exploreState";
import { HomeTileSurfaceProvider as SectionSurface } from "./homeBuilder/HomeTileSurface";
import type { ExploreUpdate } from "@/app/features/explore/types";
import { ProjectsBrowser, ProjectsPreview } from "@/app/features/project";
import { filterActiveProjects, rankProjectsByRecency } from "@/app/features/project/data";
import { getProjectDashboardOutputs } from "@/app/features/project-overview/data";
import { useProjectDashboards } from "@/app/features/project-overview/projectDashboardStore";
import { canViewProjectDashboard } from "@/app/features/project-overview/dashboardAccess";
import { ENABLE_HOME_RECOMMENDED_LAYOUTS, ENABLE_HOME_TOOL_AVAILABILITY, ENABLE_PROJECT_QUICK_ACCESS, ENABLE_REFINED_HOME_DASHBOARD_TILES, ENABLE_REFINED_HOME_TOOL_TILES, ENABLE_REFINED_HOME_VIDGET_TILES } from "./homeAskLuxiaFlags";
import {
  HOME_LAYOUT_PRESETS,
  getHomeLayoutPreset,
  pickFocusDashboard,
  pickFocusVidget,
  pickLeadProject,
  pickRecentChat,
  resolveHomeLayoutPreset,
  type HomeLayoutPresetId,
  type HomePresetContext,
} from "./homeBuilder/layoutPresets";
import { HomeLayoutGallery, type HomeLayoutGalleryEntry, type HomeLayoutPreviewContent } from "./homeBuilder/HomeLayoutGallery";
import type { ProjectQuickAccess } from "./homeBuilder/ProjectHomeTile";
import { formatDashboardUpdated, resolveDashboardOutputs } from "@/app/features/project-overview/ProjectDashboardsPage";
import type { ProjectDashboard } from "@/app/features/project-overview/types";
import {
  resolveHomeDashboardTarget,
  withResolvedDashboardTarget,
  type HomeDashboardResolution,
} from "./homeBuilder/dashboardTargets";
import { HOME_LAUNCHABLE_TOOLS, LUXIA_TOOLS } from "@/app/features/tools/data";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaProjectsIcon,
  LuxiaToolsGalleryIcon,
} from "@/assets/icons";
import type {
  HomePageProps,
  HomeProjectCard,
  HomeRecentWorkItem,
  ProjectDestination,
} from "./types";

const HOME_ASK_CONTEXT_KEY = "luxia-home-ask-context:v1";

const HOME_VISITED_KEY = "luxia-home-visited:v1";

/** First visit: no Home visit recorded and no saved Home layout (users from before the marker count as returning). */
function isFirstHomeVisit(userId: string): boolean {
  if (readUserHomePreference(HOME_VISITED_KEY, userId) !== null) return false;
  try {
    return localStorage.getItem(getHomeLayoutStorageKey(userId)) === null;
  } catch {
    return false;
  }
}

export function HomePage({
  homeLayoutUserId,
  projects,
  recentWork,
  pinnedProjectIds,
  pinnedEntityOrder,
  primaryPreference,
  dismissedContinueKeys,
  browseMode,
  onBrowseModeChange,
  onDismissFromContinue,
  onRestoreToContinue,
  onSetPrimaryHero,
  onShowAllOnHome,
  onPrimaryPreferenceChange,
  onToggleProjectPin,
  onArchiveProject,
  onRestoreProject,
  onEditProject,
  onDeleteProject,
  canEditProject,
  canArchiveProject,
  canDeleteProject,
  canRestoreProject,
  onToggleWorkPin,
  onContinueWork,
  onOpenProject,
  onOpenGalaxy,
  onOpenGalaxySettings,
  onOpenChat,
  onOpenConstellation,
  onNewChat,
  onNewChatInProject,
  projectChat,
  onOpenInWritingAssistant,
  onNewProject,
  homeVidgets = [],
  onOpenProjectVidgets,
  onOpenVidgetSettings,
  searchConstellations,
  onNavigateProjectDestination,
  homeTileDataSources = [],
  onOpenDataSource,
  onOpenDataSources,
  onOpenDashboard,
  onOpenProjectDashboards,
  onOpenTool,
  onOpenTools,
  projectChatCounts,
  onOpenExplore,
  canRunVerifaiReview = false,
  onOpenLuxiaAi,
  onStartAgentChat,
  onConfigureAgentConstellation,
}: HomePageProps) {
  const [homeVisit, setHomeVisit] = useState(() => ({ userId: homeLayoutUserId, first: isFirstHomeVisit(homeLayoutUserId) }));
  /** Discover: the Project choice shown when an action fits more than one Project. */
  const [discoverProjectChoice, setDiscoverProjectChoice] = useState<DiscoverProjectChoice | null>(null);
  let firstHomeVisit = homeVisit.first;
  if (homeVisit.userId !== homeLayoutUserId) {
    firstHomeVisit = isFirstHomeVisit(homeLayoutUserId);
    setHomeVisit({ userId: homeLayoutUserId, first: firstHomeVisit });
  }
  useEffect(() => {
    writeUserHomePreference(HOME_VISITED_KEY, homeLayoutUserId, true);
  }, [homeLayoutUserId]);
  const explore = useExploreFeed(homeLayoutUserId);
  /** Every named Dashboard (re-renders when one is created, renamed or deleted). */
  const allDashboards = useProjectDashboards();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  /** Tile whose item is being changed (Configure Tile), or null. */
  const [configureTile, setConfigureTile] = useState<HomeTile | null>(null);
  /** Project last chosen in the Hero, per user; null follows the most recent work. */
  const [startProjectId, setStartProjectId] = useState<string | null>(() => {
    const raw = readUserHomePreference(HOME_ASK_CONTEXT_KEY, homeLayoutUserId);
    try {
      const value: unknown = raw ? JSON.parse(raw) : null;
      return typeof value === "string" ? value : null;
    } catch {
      return null;
    }
  });
  const chooseStartProject = (projectId: string) => {
    setStartProjectId(projectId);
    writeUserHomePreference(HOME_ASK_CONTEXT_KEY, homeLayoutUserId, projectId);
  };

  const projectsWithPin = useMemo(
    () => projects.map((project) => ({
      ...project,
      isPinned: project.status !== "archived" && pinnedProjectIds.includes(project.id),
    })),
    [pinnedProjectIds, projects],
  );

  const activeProjects = useMemo(
    () => filterActiveProjects(projectsWithPin),
    [projectsWithPin],
  );

  const workWithPin = useMemo(
    () => recentWork.map((item) => ({
      ...item,
      isPinned: pinnedEntityOrder.includes(workItemEntityKey(item)) || Boolean(item.isPinned),
    })),
    [pinnedEntityOrder, recentWork],
  );

  const pinnedWorkIds = useMemo(
    () => new Set(workWithPin.filter((item) => item.isPinned).map((item) => item.id)),
    [workWithPin],
  );

  const effectivePrimaryPreference = useMemo(
    () => normalizeHomePrimaryPreference(
      primaryPreference,
      workWithPin,
      dismissedContinueKeys,
    ),
    [dismissedContinueKeys, primaryPreference, workWithPin],
  );

  useEffect(() => {
    if (!homePrimaryPreferencesEqual(effectivePrimaryPreference, primaryPreference)) {
      onPrimaryPreferenceChange(effectivePrimaryPreference);
    }
  }, [effectivePrimaryPreference, onPrimaryPreferenceChange, primaryPreference]);

  const allowedFocusProjectIds = useMemo(
    () => new Set(projects.map((project) => project.id)),
    [projects],
  );

  const heroResolution = useMemo(
    () => resolveHomeHero({
      recentWork: workWithPin,
      primaryPreference: effectivePrimaryPreference,
      pinnedWorkIds,
      pinnedOrder: pinnedEntityOrder,
      dismissed: dismissedContinueKeys,
      projects,
      allowedProjectIds: allowedFocusProjectIds,
    }),
    [
      allowedFocusProjectIds,
      dismissedContinueKeys,
      effectivePrimaryPreference,
      pinnedEntityOrder,
      pinnedWorkIds,
      projects,
      workWithPin,
    ],
  );

  const constellations = useMemo(() => {
    if (searchConstellations && searchConstellations.length > 0) {
      return searchConstellations;
    }
    return workWithPin
      .filter((item) => item.constellationId && item.constellationName)
      .map((item) => ({
        id: item.constellationId!,
        label: item.constellationName!,
        projectId: item.projectId,
        type:
          item.constellationSource === "pdf"
            ? ("pdf" as const)
            : item.constellationSource === "csv"
              ? ("csv" as const)
              : ("database" as const),
        description: item.constellationDescription,
        sourceCount: undefined as number | undefined,
      }));
  }, [searchConstellations, workWithPin]);

  function handleSearchSelect(result: HomeSearchResult) {
    if (result.kind === "project") {
      onOpenProject(result.entityId);
      return;
    }
    if (result.kind === "galaxy" || result.kind === "chat") {
      onOpenChat(result.entityId);
      return;
    }
    if (result.kind === "constellation" && result.constellationId) {
      if (onOpenConstellation) {
        onOpenConstellation(result.projectId, result.constellationId);
        return;
      }
      onOpenProject(result.projectId);
    }
  }

  function handleNavigate(destination: ProjectDestination, projectId: string) {
    if (onNavigateProjectDestination) {
      onNavigateProjectDestination(destination, projectId);
      return;
    }
    if (destination === "galaxy") onOpenGalaxy(projectId);
    else onOpenProject(projectId);
  }

  /** Get started's own setup facts decide which Luxia default a user without a saved layout sees. */
  const homeStage: HomeDefaultStage = homeTileDataSources.length > 0
    && activeProjects.length > 0
    && constellations.some((constellation) => activeProjects.some((project) => project.id === constellation.projectId))
    && workWithPin.some((item) => item.kind === "chat")
    ? "returning"
    : "guided";
  /**
   * The entities the Luxia Default shows as Individual tiles, by the same rules as the recommended
   * layouts (layoutPresets.ts): the Project the user leads, the Galaxy to ask, the most recent Chat,
   * the richest Dashboard and the Vidget they manage. Only data this user can access.
   */
  const defaultTargets = (() => {
    const ranked = rankProjectsByRecency(activeProjects).filter((project) => project.status !== "archived");
    const roleOf = (projectId: string) => activeProjects.find((project) => project.id === projectId)?.viewerProjectRole;
    // Each Individual tile sits beside its family's collection, so it never repeats the item the
    // collection leads with (its first, in the collection's own order).
    const lead = pickLeadProject(ranked.slice(1));
    const chat = pickRecentChat(selectRecentChats(workWithPin).slice(1));
    const activeIds = new Set(activeProjects.map((project) => project.id));
    const dashboard = onOpenDashboard
      ? pickFocusDashboard(allDashboards
        .filter((entry) => activeIds.has(entry.projectId))
        .slice()
        .sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp || a.name.localeCompare(b.name))
        .slice(1))
      : undefined;
    const vidgets = ENABLE_REFINED_HOME_VIDGET_TILES && onOpenProjectVidgets
      ? homeVidgets.filter((entry) => canManageVidgets(roleOf(entry.projectId)) || canReviewVidgetInbox(roleOf(entry.projectId)))
      : [];
    const vidgetLead = vidgets.slice().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.name.localeCompare(b.name))[0];
    const vidget = pickFocusVidget(vidgets, (entry) => canManageVidgets(roleOf(entry.projectId)), vidgetLead);
    const galaxyLead = rankProjectsByRecency(activeProjects)[0];
    const openedGalaxy = workWithPin
      .filter((item) => item.kind === "galaxySession" && item.lastOpenedAt)
      .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))[0];
    const galaxyCandidates = ranked.filter((project) => project.constellationCount > 0 && project.id !== galaxyLead?.id);
    const galaxyProject = (openedGalaxy && galaxyCandidates.find((project) => project.id === openedGalaxy.projectId))
      ?? galaxyCandidates[0];
    return {
      project: lead ? { scope: "project" as const, entityId: lead.id } : undefined,
      galaxy: galaxyProject ? { scope: "galaxy" as const, entityId: galaxyProject.id, projectId: galaxyProject.id } : undefined,
      chat: chat ? { scope: "chat" as const, entityId: chat.chatId, projectId: chat.projectId } : undefined,
      dashboard: dashboard ? { scope: "dashboard" as const, entityId: dashboard.id, projectId: dashboard.projectId } : undefined,
      vidget: vidget ? { scope: "vidget" as const, entityId: vidget.id, projectId: vidget.projectId } : undefined,
    };
  })();
  // [tools concept] The demo Home is the real Home Builder under a namespaced key, seeded once.
  const toolsConceptOn = useToolsConceptDemo();
  const homeLayoutKey = toolsConceptOn ? ensureConceptHomeSeed(homeLayoutUserId) : homeLayoutUserId;
  const homeBuilder = useHomeLayout(homeLayoutKey, homeStage, {
    hasProjects: activeProjects.length > 0,
    canRunVerifai: canRunVerifaiReview,
    // Dashboards in Projects this user can open (same rule as the Dashboards collection).
    hasDashboards: Boolean(onOpenDashboard) && allDashboards.some((dashboard) => activeProjects.some((project) => project.id === dashboard.projectId)),
    hasChats: workWithPin.some((item) => item.kind === "chat"),
    // Same rule as the Vidgets collection: Projects where this user manages or reviews Vidgets.
    hasVidgets: Boolean(onOpenProjectVidgets) && homeVidgets.some((vidget) => {
      const role = activeProjects.find((project) => project.id === vidget.projectId)?.viewerProjectRole;
      return canManageVidgets(role) || canReviewVidgetInbox(role);
    }),
    targets: defaultTargets,
  });
  /** This user's saved Luxia AI conversations (the standalone assistant; never Project content). */
  // [tools concept] Ask Luxia conversations of the demo live under the namespaced key (real history untouched).
  const luxiaAiKey = toolsConceptOn ? conceptUserKey(homeLayoutUserId) : homeLayoutUserId;
  const luxiaAi = useLuxiaAiConversations(luxiaAiKey);
  /** Updates section visibility = the existing per-user "Show updates on Home" preference. */
  const exploreUser = useExploreUserState(homeLayoutUserId);

  if (browseMode === "your-work") {
    return (
      <ContinueWorkingBrowser
        luxiaConversations={luxiaAi.conversations}
        onOpenLuxiaConversation={onOpenLuxiaAi ? (conversationId) => onOpenLuxiaAi(conversationId) : undefined}
        // The standalone Ask Luxia page is inactive: no "workspace" button here (conversations still open, on Home).
        onOpenLuxiaWorkspace={LUXIA_AI_WORKSPACE_AVAILABLE && onOpenLuxiaAi ? () => onOpenLuxiaAi(null) : undefined}
        items={workWithPin}
        dismissedKeys={dismissedContinueKeys}
        heroEntityKey={heroResolution.heroEntityKey}
        projects={projectsWithPin}
        onBack={() => onBrowseModeChange("overview")}
        onContinue={onContinueWork}
        onTogglePin={onToggleWorkPin}
        onRestore={onRestoreToContinue}
        onDismiss={onDismissFromContinue}
        onSetPrimary={onSetPrimaryHero}
        onShowAllOnHome={onShowAllOnHome}
        onNewChat={onNewChat}
        onOpenGalaxy={onOpenGalaxy}
        onNewProject={onNewProject}
      />
    );
  }

  if (browseMode === "projects" || browseMode === "pinned-projects") {
    return (
      <ProjectsBrowser
        initialTab={browseMode === "pinned-projects" ? "pinned" : "active"}
        projects={projectsWithPin}
        pinnedProjectOrder={pinnedProjectIds}
        onBack={() => onBrowseModeChange("overview")}
        onToggleProjectPin={onToggleProjectPin}
        onArchiveProject={onArchiveProject}
        onRestoreProject={onRestoreProject}
        onEditProject={onEditProject}
        onDeleteProject={onDeleteProject}
        canEditProject={canEditProject}
        canArchiveProject={canArchiveProject}
        canDeleteProject={canDeleteProject}
        canRestoreProject={canRestoreProject}
        onOpenProject={onOpenProject}
        onNavigateProjectDestination={handleNavigate}
        onNewProject={onNewProject}
      />
    );
  }

  const hero = heroResolution.hero;
  const heroWorkItem = workWithPin.find((item) => item.id === hero.workItemId);

  // Home Tiles: every tile resolves on each render from data the user can already access

  const projectById = new Map(activeProjects.map((project) => [project.id, project]));
  // [tools concept] Agents this user can use (personal + shared Constellation Agents), resolved live.
  const conceptState = useToolsConcept();
  const [agentsManagerOpen, setAgentsManagerOpen] = useState(false);
  const conceptAgents: ResolvedAgent[] = conceptState
    ? accessibleAgentRefs(conceptState, homeLayoutUserId).map((ref) => resolveAgent(conceptState, ref, homeLayoutUserId, (id) => projectById.get(id)?.name ?? "Project"))
    : [];
  /**
   * Start new chat with an Agent. A personal Agent without a context starts a fresh Ask Luxia
   * conversation here (its own history), with the Agent's Tools and instructions for that
   * conversation only; every other Agent opens its Constellation or Galaxy (App).
   */
  const startAgentChat = (agent: ResolvedAgent) => {
    if (agent.kind === "personal" && !agent.contextRef) {
      const conversationId = startLuxiaAiConversation(luxiaAiKey, agent.name);
      applyAgentToChat(chatKeyForAsk(conversationId), agent, homeLayoutUserId);
      document.querySelector("[data-home-start-panel]")?.scrollIntoView({ block: "start", behavior: "smooth" });
      window.requestAnimationFrame(() => document.getElementById("home-ask-input")?.focus());
      return;
    }
    onStartAgentChat?.(agent);
  };
  const manageAgent = (agent: ResolvedAgent) => {
    if (agent.ref.kind === "constellation") onConfigureAgentConstellation?.(agent.ref.projectId, agent.ref.constellationId);
    else setAgentsManagerOpen(true);
  };

  /**
   * Project Quick access counts (ENABLE_PROJECT_QUICK_ACCESS), from the same authorized data as the
   * Project pages, only for Projects this user is a member of (Organization Admin grants nothing):
   * - Constellations: the Project's Constellation count (Project card data).
   * - Chats: chats this user can open (App: same access rule as the Project sidebar / Chats page);
   *   null (no number) when that data isn't provided.
   * - Dashboards: the Project's Dashboards (same store as the Dashboards page), for any Project role.
   * - Vidgets: the Project's Vidgets, only for roles that manage or review them — Home's existing
   *   Vidget rule. Known difference: the Project sidebar lists Vidgets for every member.
   * A destination left undefined is hidden (no permission), never shown as 0.
   */
  // Tools on Home: only tools opened directly (workspace kind, Home eligible). A tool the user can see
  // but not run yet keeps its place with the reason (visibility is not execution access).
  const homeTools = ENABLE_HOME_TOOL_AVAILABILITY ? HOME_LAUNCHABLE_TOOLS : LUXIA_TOOLS;
  const toolUnavailableReason = (toolId: string): string | undefined => {
    if (!ENABLE_HOME_TOOL_AVAILABILITY) return undefined;
    if (toolId === "verifai" && !canRunVerifaiReview) return "Needs a Project with a Constellation";
    return undefined;
  };

  function projectQuickAccess(project: HomeProjectCard): ProjectQuickAccess | undefined {
    if (!ENABLE_PROJECT_QUICK_ACCESS || !project.viewerProjectRole) return undefined;
    const role = project.viewerProjectRole;
    return {
      constellations: project.constellationCount,
      chats: projectChatCounts ? projectChatCounts[project.id] ?? 0 : null,
      dashboards: canViewProjectDashboard(role) ? allDashboards.filter((dashboard) => dashboard.projectId === project.id).length : undefined,
      vidgets: onOpenProjectVidgets && (canManageVidgets(role) || canReviewVidgetInbox(role))
        ? homeVidgets.filter((vidget) => vidget.projectId === project.id).length
        : undefined,
    };
  }
  const chatItems = workWithPin.filter((item) => item.kind === "chat");

  /** Full-width Projects collection: every surface frames the Project cards as a section panel in that style. */
  function fullWidthSectionFrame(surface: HomeTileSurfaceStyle) {
    return (collection: ReactNode) => (
      <div className="luxia-home-tile-panel" data-home-tile-surface={surface} data-home-tile-section-panel="">
        {collection}
      </div>
    );
  }

  function densityOf(tile: HomeTile): HomeTileDensity {
    const size = getHomeTileSizeId(tile);
    // Two-thirds is never mapped to Small: tiles without their own Two-thirds layout use Large.
    return size === "large" || size === "two-thirds" ? "large" : size === "medium" ? "medium" : "small";
  }

  /** Tiles with a designed Two-thirds (8 × 4) layout: Recent chats, Projects and Dashboards collections. */
  function isTwoThirds(tile: HomeTile): boolean {
    return getHomeTileSizeId(tile) === "two-thirds";
  }

  function collectionDensityOf(tile: HomeTile): HomeCollectionDensity {
    return getHomeTileSizeId(tile) === "wide" ? "wide" : densityOf(tile);
  }

  function plural(count: number, singular: string, pluralForm = `${singular}s`) {
    return `${count} ${count === 1 ? singular : pluralForm}`;
  }

  const projectsIcon = (size: number) => <LuxiaProjectsIcon size={size} color="currentColor" />;

  function projectsEmptyState(view: HomeProjectsView) {
    if (view === "pinned") {
      return {
        title: "No pinned Projects yet",
        body: "Pin a Project from its card or the Projects library and it appears here.",
        action: { label: "Browse Projects", onClick: () => onBrowseModeChange("projects") },
      };
    }
    return {
      title: "No Projects yet",
      body: canCreateProject()
        ? "Create a Project to bring your data, Constellations and team together."
        : "Projects you're a member of appear here. A Project Owner or Manager can add you.",
      action: canCreateProject() ? { label: ENABLE_REFINED_HOME_PROJECT_TILES ? "Create a Project" : "New Project", onClick: onNewProject } : undefined,
    };
  }

  /**
   * Projects collection. Full width keeps the existing Home section
   * (ProjectsPreview), with this tile's own Show and Grid / List choices once
   * the user sets them here (until then, the shared saved choice applies, as
   * before). Smaller sizes use the compact Project list.
   */
  function renderProjectsCollection(tile: HomeTile) {
    const view = getHomeProjectsView(tile);
    const copy = HOME_PROJECTS_VIEW_COPY[view];
    const projects = selectHomeProjects(activeProjects, pinnedProjectIds, view);
    if (getHomeTileSizeId(tile) === "wide-tall") {
      if (projects.length === 0) {
        // The section would render nothing; keep the tile visible, with its heading and what to do next.
        return (
          <section aria-label={copy.title}>
            <HomeTileSectionHeader section={getHomeTileHeading(tile)} />
            <div className="flex min-h-[136px] flex-col [&>*]:flex-1">
              <CollectionHomeTile
                density="wide"
                label={copy.title}
                icon={projectsIcon}
                items={[]}
                summary=""
                empty={projectsEmptyState(view)}
              />
            </div>
          </section>
        );
      }
      return (
        <ProjectsPreview
          sections={view === "pinned" ? "pinned" : "recent"}
          recentSection={view === "pinned"
            ? undefined
            : {
              title: copy.title,
              order: view === "name" ? "name" : "updated",
              icon: view === "name" ? <LuxiaProjectsIcon size={22} color="currentColor" aria-hidden /> : undefined,
            }}
          recentPreviewCount={parseHomeRecentPreviewCount(tile.config.limit) ?? undefined}
          onRecentPreviewCountChange={(count) => homeBuilder.updateTileConfig(tile, { limit: String(count) })}
          recentViewMode={getHomeTileListDisplay(tile) ?? undefined}
          onRecentViewModeChange={(mode) => homeBuilder.updateTileConfig(tile, { display: mode })}
          headingIdSuffix={`-${tile.id}`}
          pinnedSparseHint
          projects={activeProjects}
          pinnedProjectOrder={pinnedProjectIds}
          onViewAll={() => onBrowseModeChange("projects")}
          // A header action only (never a card taking a preview slot), and only for users who can create.
          onNewProject={canCreateProject() ? onNewProject : undefined}
          onToggleProjectPin={onToggleProjectPin}
          onArchiveProject={onArchiveProject}
          onRestoreProject={onRestoreProject}
          onEditProject={onEditProject}
          onDeleteProject={onDeleteProject}
          canEditProject={canEditProject}
          canArchiveProject={canArchiveProject}
          canDeleteProject={canDeleteProject}
          canRestoreProject={canRestoreProject}
          onOpenProject={onOpenProject}
          onNavigateProjectDestination={handleNavigate}
          collectionFrame={fullWidthSectionFrame(getHomeTileSurfaceStyle(tile))}
        />
      );
    }
    // Full width 12 × 4 (refined Project tiles only) has its own composition; never mapped to Small.
    const density = getHomeTileSizeId(tile) === "wide" ? "wide" : densityOf(tile);
    if (projects.length === 0 && ENABLE_REFINED_HOME_PROJECT_TILES) {
      return (
        <ProjectsEmptyTile
          density={isTwoThirds(tile) ? "two-thirds" : density}
          label={copy.title}
          view={view}
          empty={projectsEmptyState(view)}
        />
      );
    }
    if (projects.length === 0) {
      return (
        <CollectionHomeTile
          density={density}
          label={copy.title}
          icon={projectsIcon}
          items={[]}
          summary=""
          empty={projectsEmptyState(view)}
        />
      );
    }
    return (
      <ProjectListHomeTile
        view={view}
        projects={projects}
        total={projects.length}
        density={density}
        twoThirds={isTwoThirds(tile)}
        onOpenProject={onOpenProject}
        onViewAll={() => onBrowseModeChange(view === "pinned" ? "pinned-projects" : "projects")}
        onNavigate={handleNavigate}
        quickAccessFor={ENABLE_PROJECT_QUICK_ACCESS ? projectQuickAccess : undefined}
      />
    );
  }

  /** A Chat's real record as Chat tiles show it (no message preview: Home's Chat records carry none). */
  function chatTileItem(item: HomeRecentWorkItem): HomeChatTileItem {
    const project = projectById.get(item.projectId);
    return {
      id: item.id,
      title: item.title,
      projectName: project?.name,
      // Same destination and access as the single Chat tile's Open Project: only Projects this
      // user can see (projectById holds the accessible Projects).
      openProject: project
        ? { ariaLabel: `Open Project Overview: ${project.name}`, onClick: () => onOpenProject(project.id) }
        : undefined,
      constellationName: item.constellationName,
      // Same destination and access as the Constellation tiles: only Constellations in Projects
      // this user can access, and only when Open Constellation navigation is available.
      openConstellation: onOpenConstellation && item.constellationId && item.constellationName && project
        && usableConstellations.some((constellation) => constellation.id === item.constellationId)
        ? {
          ariaLabel: `Open Constellation: ${item.constellationName}`,
          onClick: () => onOpenConstellation(item.projectId, item.constellationId!),
        }
        : undefined,
      constellationType: item.constellationSource ? SOURCE_LABEL[item.constellationSource] : undefined,
      description: item.constellationDescription?.trim() || undefined,
      activity: formatHomeChatActivity(item.lastOpenedAt, item.updatedAt),
      pinned: Boolean(item.isPinned),
      openLabel: `Continue Chat ${item.title}`,
      onOpen: () => onContinueWork(item),
    };
  }

  /**
   * A Galaxy as Galaxy tiles show it: its Project's real data, the Constellations
   * the user can access, and — only when their recent work has it — when they last
   * opened this Galaxy. Project activity is never presented as Galaxy activity.
   */
  function galaxyTileItem(project: HomeProjectCard): HomeGalaxyTileItem {
    const session = workWithPin.find((item) => item.kind === "galaxySession" && item.projectId === project.id && item.chatId === project.galaxyId);
    return {
      id: project.id,
      title: `${project.name} Galaxy`,
      projectName: project.name,
      constellationCount: project.constellationCount,
      sourceCount: project.sourceCount ?? 0,
      projectUpdatedAt: project.updatedAt,
      constellations: [...new Map(
        constellations
          .filter((entry) => entry.projectId === project.id)
          .map((entry) => [entry.id, { id: entry.id, label: entry.label, typeLabel: SOURCE_LABEL[entry.type] }]),
      ).values()],
      lastOpened: session?.lastOpenedAt ? formatHomeChatActivity(session.lastOpenedAt, undefined) : undefined,
      openLabel: `Open Galaxy for ${project.name}`,
      onOpen: () => onOpenGalaxy(project.id),
      // Every member may open the Galaxy settings: Owner and Manager edit them, Analyst and Member read them.
      settings: onOpenGalaxySettings && project.viewerProjectRole
        ? { mode: canEditGalaxySettings(project.viewerProjectRole) ? "edit" : "view", onOpen: () => onOpenGalaxySettings(project.id) }
        : undefined,
    };
  }

  /** A Constellation as Constellation tiles show it (only real fields). */
  function constellationTileItem(constellation: (typeof constellations)[number]): HomeConstellationTileItem {
    const open = onOpenConstellation;
    return {
      id: constellation.id,
      title: constellation.label,
      kind: knowledgeKindOf(constellation.type),
      typeLabel: SOURCE_LABEL[constellation.type] ?? constellation.type,
      projectId: constellation.projectId,
      projectName: projectById.get(constellation.projectId)?.name,
      openLabel: `Open Constellation ${constellation.label}`,
      onOpen: () => open?.(constellation.projectId, constellation.id),
    };
  }

  /**
   * A Data Source as Data Source tiles show it, classified and worded as the
   * Data Sources library does: category, connector or file type, status, the
   * user's access, and only Constellations the user can access.
   */
  function dataSourceTileItem(source: (typeof homeTileDataSources)[number]): HomeDataSourceTileItem {
    // Home receives these as plain strings; they are the catalog's own values.
    const typed = {
      type: source.typeLabel,
      status: source.status ?? "active",
      connector: source.connector,
    } as Pick<DataSourceCatalogItem, "type" | "status" | "connector">;
    const category = getLibraryTypeCategory(typed);
    return {
      id: source.id,
      name: source.name,
      kind: knowledgeKindOf(source.connector === "googlesheet" ? "googlesheet" : source.typeLabel),
      category,
      // Files keep their real type (PDF or File); databases and CSV use the library's type label.
      typeDetail: category === "file" ? source.typeLabel : getLibraryTypeLabel(typed),
      isPrivate: source.ownership === "private",
      myAccess: source.myAccess,
      statusLabel: getLibraryStatusLabel(typed),
      usedBy: source.visibleConstellationCount,
      contentDetail: formatHomeDataSourceContent(source.contentSummary),
      contents: listHomeDataSourceContents(source.contentSummary),
      openLabel: `Open Data Source ${source.name}`,
      onOpen: () => onOpenDataSource?.(source.id),
    };
  }

  /** A named Dashboard as Dashboard tiles show it: its outputs in Dashboard order (names and types only). */
  function dashboardTileItem(dashboard: ProjectDashboard, project: HomeProjectCard): HomeDashboardTileItem {
    return {
      id: dashboard.id,
      title: dashboard.name,
      projectId: project.id,
      projectName: project.name,
      outputs: resolveDashboardOutputs(dashboard, getProjectDashboardOutputs(project.id)).map((output) => ({
        id: output.id,
        name: output.name,
        type: output.outputType,
        updatedAt: output.updatedAt,
        source: output.conversationSource,
      })),
      updatedAt: formatDashboardUpdated(dashboard.updatedAtTimestamp),
      openLabel: `Open Dashboard ${dashboard.name} in ${project.name}`,
      onOpen: () => onOpenDashboard?.(project.id, dashboard.id),
      onOpenProject: () => onOpenProject(project.id),
    };
  }

  /** What a Specific Dashboard tile's saved target points at now (see dashboardTargets.ts). */
  function resolveDashboardTile(tile: HomeTile): HomeDashboardResolution<ProjectDashboard> {
    return resolveHomeDashboardTarget(tile.target, accessibleDashboards, accessibleProjectIds, allDashboardIds);
  }

  /**
   * The Constellations collection's own action (it has no cross-Project page): that Project's
   * Constellations when every item is in one Project, otherwise the Projects list. Galaxies,
   * Dashboards and Vidgets open their own "View all" pages instead.
   */
  function viewAllIn(projectIds: readonly string[], what: string, openInProject?: (projectId: string) => void): HomeTileViewAll {
    const ids = [...new Set(projectIds)];
    if (ids.length === 1 && openInProject) {
      const name = projectById.get(ids[0])?.name ?? "the Project";
      return { label: `View all ${what}`, shortLabel: "View all", ariaLabel: `View all ${what} in ${name}`, onClick: () => openInProject(ids[0]) };
    }
    const What = `${what.charAt(0).toUpperCase()}${what.slice(1)}`;
    return { label: "Browse Projects", shortLabel: "Projects", ariaLabel: `${What} are kept in their Projects: browse Projects`, onClick: () => onBrowseModeChange("projects") };
  }

  /** Chats, Galaxies, Constellations, Data Sources and Dashboards collections. */
  function renderCollectionTile(tile: HomeTile) {
    const density = collectionDensityOf(tile);
    switch (tile.type) {
      case "chats-collection": {
        const chats = recentChats.map(chatTileItem);
        return (
          <ChatsCollectionHomeTile
            density={isTwoThirds(tile) ? "two-thirds" : density}
            label="Recent chats"
            chats={chats}
            summary={`${plural(chats.length, "Chat")} · most recently opened first`}
            count={plural(chats.length, "Chat")}
            empty={discoverProjects.knowledge.length > 0 ? {
              title: "No recent Chats",
              body: "Chats you open appear here, most recent first.",
              action: { label: "New Chat", onClick: onNewChat },
            } : {
              // A Chat needs a Project with a Constellation: say so (as Get started does) instead of
              // offering a New Chat that has no Project to start in.
              title: "No Chats yet",
              body: "Available once you have a Project with a Constellation.",
              // With no Project yet, the Projects list would be empty: offer to create one where allowed.
              action: activeProjects.length > 0
                ? { label: "Open Projects", onClick: () => onBrowseModeChange("projects") }
                : mayCreateProject ? { label: "Create a Project", onClick: onNewProject } : undefined,
            }}
            viewAll={{ label: "View all conversations", shortLabel: "View all", ariaLabel: "View all conversations: Ask Luxia, Project Chats and Galaxy conversations", onClick: () => onBrowseModeChange("your-work") }}
            onNewChat={discoverProjects.knowledge.length > 0 ? onNewChat : undefined}
          />
        );
      }
      case "galaxies-collection": {
        const galaxies = galaxyProjects.map(galaxyTileItem);
        const count = plural(galaxies.length, "Galaxy", "Galaxies");
        return (
          <GalaxiesCollectionHomeTile
            density={density}
            label="Galaxies"
            galaxies={galaxies}
            summary={`${count} · latest Project activity first`}
            count={count}
            empty={{ title: "No Galaxies yet", body: "Each Project you're a member of has a Galaxy." }}
            viewAll={{ label: "View all galaxies", shortLabel: "View all", ariaLabel: "View all Galaxies across your Projects", onClick: () => onBrowseModeChange("galaxies") }}
          />
        );
      }
      case "constellations-collection": {
        const items = onOpenConstellation ? usableConstellations.map(constellationTileItem) : [];
        return (
          <ConstellationsCollectionHomeTile
            density={density}
            label="Constellations"
            items={items}
            empty={{ title: "No Constellations to use yet", body: "Constellations you can use appear here." }}
            viewAll={viewAllIn(
              items.map((item) => item.projectId),
              "Constellations",
              onNavigateProjectDestination ? (projectId) => onNavigateProjectDestination("constellations", projectId) : undefined,
            )}
          />
        );
      }
      case "data-sources-collection": {
        const items = onOpenDataSource ? dataSources.map(dataSourceTileItem) : [];
        return (
          <DataSourcesCollectionHomeTile
            density={density}
            label="Data sources"
            items={items}
            onOpenAll={onOpenDataSources}
            empty={{
              title: "No Data Sources yet",
              body: "Data Sources you have access to appear here.",
              action: onOpenDataSources ? { label: "Open Data Sources", onClick: onOpenDataSources } : undefined,
            }}
          />
        );
      }
      case "dashboards-collection": {
        const items = onOpenDashboard
          ? accessibleDashboards.map((dashboard) => dashboardTileItem(dashboard, projectById.get(dashboard.projectId)!))
          : [];
        return (
          <DashboardsCollectionHomeTile
            density={density}
            twoThirds={isTwoThirds(tile)}
            label="Dashboards"
            items={items}
            total={items.length}
            empty={ENABLE_REFINED_HOME_DASHBOARD_TILES
              ? activeProjects.length === 0
                ? { title: "No Dashboards yet", body: "Dashboards live in Projects. You'll see them here once you're a member of a Project." }
                : {
                  title: "No Dashboards yet",
                  body: "Dashboards collect a Project's saved outputs. Those created in your Projects appear here.",
                  action: { label: "Browse Projects", onClick: () => onBrowseModeChange("projects") },
                }
              : { title: "No Dashboards yet", body: "Dashboards created in your Projects appear here." }}
            viewAll={{ label: "View all dashboards", shortLabel: "View all", ariaLabel: "View all Dashboards across your Projects", onClick: () => onBrowseModeChange("dashboards") }}
          />
        );
      }
      default:
        return null;
    }
  }

  /** [tools concept] Agent tiles; outside the demo they show as unavailable (never created there). */
  function renderAgentTile(tile: HomeTile) {
    const definition = getHomeTileDefinition(tile.type);
    if (!conceptState) return <HomeUnavailableTile typeLabel={definition.label} />;
    if (tile.type === "agents-collection") {
      const size = getHomeTileSizeId(tile);
      return (
        <AgentsCollectionHomeTile
          agents={conceptAgents}
          density={size === "wide" ? "wide" : size === "large" || size === "two-thirds" ? "large" : "medium"}
          onStart={startAgentChat}
          onViewAll={() => setAgentsManagerOpen(true)}
        />
      );
    }
    const agent = conceptAgents.find((entry) => entry.key === tile.target?.entityId);
    if (!agent) return <HomeUnavailableTile typeLabel={definition.label} />;
    return <AgentHomeTile agent={agent} density={densityOf(tile)} onStart={() => startAgentChat(agent)} onManage={() => manageAgent(agent)} />;
  }

  function renderHomeTile(tile: HomeTile) {
    const size = getHomeTileSizeId(tile);
    switch (tile.type) {
      case "agent":
      case "agents-collection":
        return renderAgentTile(tile);
      case "projects-collection":
        return renderProjectsCollection(tile);
      case "chats-collection":
      case "galaxies-collection":
      case "constellations-collection":
      case "data-sources-collection":
      case "dashboards-collection":
        return renderCollectionTile(tile);
      case "tools-collection": {
        const tools = onOpenTool ? homeTools : [];
        if (!ENABLE_REFINED_HOME_TOOL_TILES) {
          // Flag off: a Tools collection saved while it was on shows as a plain list (nothing discarded).
          return (
            <CollectionHomeTile
              density={densityOf(tile)}
              label="Tools"
              icon={(iconSize) => <LuxiaToolsGalleryIcon size={iconSize} color="currentColor" />}
              items={tools.map((tool) => ({ id: tool.id, title: tool.name, meta: tool.description, openLabel: `Open ${tool.name}`, onOpen: () => onOpenTool?.(tool.id) }))}
              summary={plural(tools.length, "Tool")}
              smallSummary={plural(tools.length, "Tool")}
              empty={{ title: "No tools available", body: "Luxia tools you can use appear here." }}
            />
          );
        }
        return (
          <ToolsCollectionHomeTile
            density={size === "wide" ? "wide" : densityOf(tile)}
            twoThirds={isTwoThirds(tile)}
            tools={tools}
            onOpen={(toolId) => onOpenTool?.(toolId)}
            label="Tools"
            unavailable={toolUnavailableReason}
            viewAll={onOpenTools ? { label: "View all tools", shortLabel: "View all", ariaLabel: "View all tools on the Tools page", onClick: onOpenTools } : undefined}
          />
        );
      }
      case "vidgets-collection": {
        const density = size === "wide" ? "wide" : densityOf(tile);
        if (ENABLE_REFINED_HOME_VIDGET_TILES) {
          return (
            <VidgetsCollectionHomeTile
              density={density}
              twoThirds={isTwoThirds(tile)}
              label="Vidgets"
              items={vidgetTileItems()}
              viewAll={{ label: "View all vidgets", shortLabel: "View all", ariaLabel: "View all Vidgets across your Projects", onClick: () => onBrowseModeChange("vidgets") }}
              empty={{
                title: "No Vidgets yet",
                body: activeProjects.length === 0
                  ? "Vidgets belong to Projects. They appear here once you manage or review Vidgets in a Project."
                  : "Customer-facing assistants from the Projects where you manage or review Vidgets appear here.",
              }}
            />
          );
        }
        const items = vidgetItems();
        return (
          <CollectionHomeTile
            density={density}
            label="Vidgets"
            icon={(iconSize) => <Bot size={iconSize} strokeWidth={2} />}
            items={items}
            summary={`${items.length} ${items.length === 1 ? "Vidget" : "Vidgets"} · recently updated first`}
            smallSummary={`${items.length} ${items.length === 1 ? "Vidget" : "Vidgets"}`}
            viewAll={{ label: "View all vidgets", ariaLabel: "View all Vidgets across your Projects", onClick: () => onBrowseModeChange("vidgets") }}
            empty={{
              title: "No Vidgets yet",
              body: "Customer-facing assistants from the Projects you manage appear here.",
            }}
          />
        );
      }
      case "get-started":
      case "try-example":
      case "whats-new":
      case "your-focus":
        // System sections since layout version 3 (renderSystemSections); never tiles.
        return null;
      default:
        return renderItemTile(tile);
    }
  }

  const SOURCE_LABEL: Record<string, string> = { database: "Database", csv: "CSV", pdf: "PDF" };

  /** Real data and actions for Galaxy, Chat, Constellation, Data Source and Dashboard tiles. */
  function entityTileProps(tile: HomeTile): Omit<EntityHomeTileProps, "density"> | null {
    const target = tile.target;
    if (!target) return null;
    switch (tile.type) {
      case "galaxy": {
        const project = projectById.get(target.entityId);
        if (!project) return null;
        const counts = `${project.constellationCount} ${project.constellationCount === 1 ? "Constellation" : "Constellations"}`;
        return {
          icon: (size) => <LuxiaGalaxyIcon size={size} color="currentColor" />,
          typeLabel: "Galaxy",
          title: `${project.name} Galaxy`,
          summary: counts,
          description: project.description,
          chips: [counts, `${project.sourceCount ?? 0} ${(project.sourceCount ?? 0) === 1 ? "Source" : "Sources"}`],
          primary: { label: "Open Galaxy", ariaLabel: `Open Galaxy for ${project.name}`, onClick: () => onOpenGalaxy(project.id) },
          secondary: { label: "Open Project", ariaLabel: `Open Project ${project.name}`, onClick: () => onOpenProject(project.id) },
        };
      }
      case "chat": {
        const item = chatItems.find((entry) => entry.chatId === target.entityId);
        if (!item) return null;
        const projectName = projectById.get(item.projectId)?.name;
        const source = item.constellationSource ? SOURCE_LABEL[item.constellationSource] : undefined;
        return {
          icon: (size) => <LuxiaChatIcon size={size} color="currentColor" />,
          typeLabel: "Chat",
          title: item.title,
          summary: [item.constellationName, projectName].filter(Boolean).join(" · "),
          context: [projectName, item.constellationName].filter(Boolean).join(" · "),
          description: item.constellationDescription?.trim() || undefined,
          chips: source ? [source] : undefined,
          meta: item.updatedAt ? `Updated ${item.updatedAt}` : undefined,
          primary: { label: "Continue Chat", ariaLabel: `Continue Chat ${item.title}`, onClick: () => onContinueWork(item) },
          secondary: projectName
            ? { label: "Open Project", ariaLabel: `Open Project ${projectName}`, onClick: () => onOpenProject(item.projectId) }
            : undefined,
        };
      }
      case "constellation": {
        const constellation = constellations.find((entry) => entry.id === target.entityId);
        if (!constellation || !onOpenConstellation) return null;
        const projectName = projectById.get(constellation.projectId)?.name;
        const recentChats = chatItems.filter((item) => item.constellationId === constellation.id);
        const latestChat = recentChats[0];
        return {
          icon: (size) => <LuxiaConstellationIcon size={size} color="currentColor" />,
          typeLabel: "Constellation",
          title: constellation.label,
          summary: [projectName, SOURCE_LABEL[constellation.type]].filter(Boolean).join(" · "),
          context: projectName,
          description: recentChats.find((item) => item.constellationDescription?.trim())?.constellationDescription?.trim(),
          chips: [SOURCE_LABEL[constellation.type] ?? constellation.type],
          meta: recentChats.length > 0
            ? `${recentChats.length} recent ${recentChats.length === 1 ? "Chat" : "Chats"}`
            : undefined,
          primary: {
            label: "Open Constellation",
            ariaLabel: `Open Constellation ${constellation.label}`,
            onClick: () => onOpenConstellation(constellation.projectId, constellation.id),
          },
          secondary: latestChat
            ? { label: "Continue Chat", ariaLabel: `Continue Chat ${latestChat.title}`, onClick: () => onContinueWork(latestChat) }
            : undefined,
        };
      }
      case "data-source": {
        const source = homeTileDataSources.find((entry) => entry.id === target.entityId);
        if (!source || !onOpenDataSource) return null;
        const ownership = source.ownership === "private" ? "Private" : source.ownership === "organizational" ? "Organizational" : undefined;
        const connector = formatDataSourceConnectorLabel(source.connector) ?? undefined;
        const status = source.status ? source.status.charAt(0).toUpperCase() + source.status.slice(1) : undefined;
        return {
          icon: (size) => <LuxiaDatasourceIcon size={size} color="currentColor" />,
          typeLabel: "Data Source",
          status: source.status && source.status !== "active" ? status : undefined,
          title: source.name,
          summary: [source.typeLabel, ownership].filter(Boolean).join(" · "),
          facts: [
            { label: "Type", value: source.typeLabel },
            ...(connector && connector !== source.typeLabel ? [{ label: "Connector", value: connector }] : []),
            ...(ownership ? [{ label: "Access", value: ownership }] : []),
            ...(status ? [{ label: "Status", value: status }] : []),
          ],
          primary: { label: "Open Data Source", ariaLabel: `Open Data Source ${source.name}`, onClick: () => onOpenDataSource(source.id) },
        };
      }
      case "dashboard": {
        // Specific Dashboard tiles render DashboardHomeTile; this only names the tile (labels, Undo).
        const resolution = resolveDashboardTile(tile);
        if (resolution.status !== "ok" || !onOpenDashboard) return null;
        const project = projectById.get(resolution.dashboard.projectId);
        if (!project) return null;
        return {
          icon: (size) => <LuxiaDashboardIcon size={size} color="currentColor" />,
          typeLabel: "Dashboard",
          title: `${resolution.dashboard.name} · ${project.name}`,
          primary: {
            label: "Open Dashboard",
            ariaLabel: `Open Dashboard ${resolution.dashboard.name} in ${project.name}`,
            onClick: () => onOpenDashboard(project.id, resolution.dashboard.id),
          },
        };
      }
      default:
        return null;
    }
  }

  function renderItemTile(tile: HomeTile) {
    const definition = getHomeTileDefinition(tile.type);
    const density = densityOf(tile);
    if (tile.type === "project" && tile.target) {
      const project = projectById.get(tile.target.entityId);
      if (!project) return <HomeUnavailableTile typeLabel={definition.label} />;
      return (
        <ProjectHomeTile
          project={project}
          density={density}
          twoThirds={isTwoThirds(tile)}
          onOpenProject={onOpenProject}
          onNavigate={handleNavigate}
          onTogglePin={onToggleProjectPin}
          // Only Constellations the user already reached through their work; one row each.
          constellations={[...new Map(
            constellations
              .filter((entry) => entry.projectId === project.id)
              .map((entry) => [entry.id, { id: entry.id, label: entry.label, typeLabel: SOURCE_LABEL[entry.type] }]),
          ).values()]}
          onOpenConstellation={onOpenConstellation}
          quickAccess={project.status === "archived" ? undefined : projectQuickAccess(project)}
        />
      );
    }
    if (tile.type === "vidget" && tile.target) {
      const vidget = ENABLE_REFINED_HOME_VIDGET_TILES ? visibleVidgets().find((entry) => entry.id === tile.target?.entityId) : undefined;
      if (!vidget) return <HomeUnavailableTile typeLabel={definition.label} />;
      return <VidgetHomeTile item={vidgetTileItem(vidget)} density={density} twoThirds={isTwoThirds(tile)} />;
    }
    if (tile.type === "tool" && tile.target) {
      const tool = homeTools.find((entry) => entry.id === tile.target?.entityId);
      if (!tool || !onOpenTool) return <HomeUnavailableTile typeLabel={definition.label} />;
      return (
        <ToolHomeTile
          tool={tool}
          density={density}
          onOpen={() => onOpenTool(tool.id)}
          unavailableReason={toolUnavailableReason(tool.id)}
        />
      );
    }
    if (tile.type === "galaxy" && tile.target) {
      const project = projectById.get(tile.target.entityId);
      if (!project) return <HomeUnavailableTile typeLabel={definition.label} />;
      return (
        <GalaxyHomeTile
          density={density === "small" ? "small" : "medium"}
          galaxy={galaxyTileItem(project)}
          openProject={{ ariaLabel: `Open Project ${project.name}`, onClick: () => onOpenProject(project.id) }}
        />
      );
    }
    if (tile.type === "chat" && tile.target) {
      const item = chatItems.find((entry) => entry.chatId === tile.target?.entityId);
      if (!item) return <HomeUnavailableTile typeLabel={definition.label} />;
      const projectName = projectById.get(item.projectId)?.name;
      return (
        <ChatHomeTile
          density={density === "small" ? "small" : "medium"}
          chat={chatTileItem(item)}
          openProject={projectName
            ? { ariaLabel: `Open Project Overview: ${projectName}`, onClick: () => onOpenProject(item.projectId) }
            : undefined}
        />
      );
    }
    if (tile.type === "constellation" && tile.target) {
      const constellation = constellations.find((entry) => entry.id === tile.target?.entityId);
      if (!constellation || !onOpenConstellation || !projectById.has(constellation.projectId)) {
        return <HomeUnavailableTile typeLabel={definition.label} />;
      }
      const recent = chatItems.filter((item) => item.constellationId === constellation.id);
      const latestChat = recent[0];
      return (
        <ConstellationHomeTile
          density={density === "small" ? "small" : "medium"}
          item={constellationTileItem(constellation)}
          description={constellation.description?.trim()
            || recent.find((item) => item.constellationDescription?.trim())?.constellationDescription?.trim()}
          recentChatCount={recent.length}
          sourceCount={constellation.sourceCount}
          continueChat={latestChat
            ? { label: "Continue Chat", ariaLabel: `Continue Chat ${latestChat.title}`, onClick: () => onContinueWork(latestChat) }
            : undefined}
          recentChats={recent.map((chat) => ({
            id: chat.id,
            title: chat.title,
            when: formatHomeChatActivity(chat.lastOpenedAt, chat.updatedAt)?.short,
            openLabel: `Continue Chat ${chat.title}`,
            onOpen: () => onContinueWork(chat),
          }))}
        />
      );
    }
    if (tile.type === "data-source" && tile.target) {
      const source = homeTileDataSources.find((entry) => entry.id === tile.target?.entityId);
      if (!source || !onOpenDataSource) return <HomeUnavailableTile typeLabel={definition.label} />;
      return <DataSourceHomeTile density={density === "small" ? "small" : "medium"} item={dataSourceTileItem(source)} />;
    }
    if (tile.type === "dashboard" && tile.target) {
      const resolution = resolveDashboardTile(tile);
      const project = resolution.status === "ok" ? projectById.get(resolution.dashboard.projectId) : undefined;
      if (resolution.status !== "ok" || !project || !onOpenDashboard) {
        const legacyProject = resolution.status === "unavailable" && resolution.reason === "legacy-unmapped" && resolution.projectId
          ? projectById.get(resolution.projectId)
          : undefined;
        return (
          <HomeUnavailableTile
            typeLabel={definition.label}
            message={legacyProject
              ? `Was ${legacyProject.name}'s Dashboard. Choose a named one.`
              : "This Dashboard is no longer available."}
            actions={onOpenDashboard ? [
              { label: "Choose Dashboard", ariaLabel: "Choose a Dashboard for this tile", onClick: () => setConfigureTile(tile) },
              { label: "Remove", ariaLabel: "Remove this tile from Home", onClick: () => homeBuilder.removeTile(tile, definition.label) },
            ] : undefined}
          />
        );
      }
      return (
        <DashboardHomeTile
          density={density}
          twoThirds={isTwoThirds(tile)}
          item={dashboardTileItem(resolution.dashboard, project)}
          openProject={{ ariaLabel: `Open Project ${project.name}`, onClick: () => onOpenProject(project.id) }}
        />
      );
    }
    const props = entityTileProps(tile);
    if (!props) return <HomeUnavailableTile typeLabel={definition.label} />;
    return <EntityHomeTile density={density} {...props} />;
  }

  function getTileLabel(tile: HomeTile): string {
    const definition = getHomeTileDefinition(tile.type);
    if (tile.type === "projects-collection") return HOME_PROJECTS_VIEW_COPY[getHomeProjectsView(tile)].title;
    if (definition.model === "collection") return getHomeTileHeading(tile).title;
    if (!tile.target) return definition.label;
    if (tile.type === "agent") {
      const name = conceptAgents.find((entry) => entry.key === tile.target?.entityId)?.name;
      return name ? `${definition.label} · ${name}` : definition.label;
    }
    const title = tile.type === "project"
      ? projectById.get(tile.target.entityId)?.name
      : tile.type === "tool"
        ? LUXIA_TOOLS.find((entry) => entry.id === tile.target?.entityId)?.name
        : tile.type === "vidget"
          ? homeVidgets.find((entry) => entry.id === tile.target?.entityId)?.name
          : entityTileProps(tile)?.title;
    return title ? `${definition.label} · ${title}` : definition.label;
  }

  // Collection data: every list comes from data already filtered to what this user may access

  const recentChats = selectRecentChats(workWithPin);
  const galaxyProjects = rankProjectsByRecency(activeProjects);
  // Constellations of active Projects only; one row per Constellation, grouped by Project name.
  const usableConstellations = sortByName(
    uniqueById(constellations).filter((constellation) => projectById.has(constellation.projectId)),
    (constellation) => `${projectById.get(constellation.projectId)?.name ?? ""} ${constellation.label}`,
  );
  const dataSources = sortByName(homeTileDataSources, (source) => source.name);
  // Named Dashboards in Projects this user can access, most recently updated first.
  const accessibleProjectIds = new Set(activeProjects.map((project) => project.id));
  const allDashboardIds = new Set(allDashboards.map((dashboard) => dashboard.id));
  const accessibleDashboards = onOpenDashboard
    ? allDashboards
      .filter((dashboard) => accessibleProjectIds.has(dashboard.projectId))
      .slice()
      .sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp || a.name.localeCompare(b.name))
    : [];

  /** Vidgets in Projects where this user manages or reviews them. */
  function visibleVidgets() {
    if (!onOpenProjectVidgets) return [];
    return homeVidgets.filter((vidget) => {
      const project = projectById.get(vidget.projectId);
      return project && (canManageVidgets(project.viewerProjectRole) || canReviewVidgetInbox(project.viewerProjectRole));
    });
  }

  /**
   * A Vidget as the refined Vidget tiles show it — only real data. The source follows the Vidget model:
   * a Galaxy Vidget scoped to the Constellations it was given, or one Constellation. The action
   * follows the role: those who manage Vidgets (Owner, Manager) open its detail page to edit; reviewers
   * open the same page read-only (the page applies the role). Organization Admin grants nothing here.
   */
  function vidgetTileItem(vidget: (typeof homeVidgets)[number]): HomeVidgetTileItem {
    const project = projectById.get(vidget.projectId);
    const projectName = project?.name ?? "Project";
    const scoped = vidget.galaxyConstellationIds?.length ?? 0;
    const constellationName = vidget.constellationId ? constellations.find((entry) => entry.id === vidget.constellationId)?.label : undefined;
    const source = vidget.sourceType === "galaxy"
      ? scoped > 0 ? `Galaxy · ${plural(scoped, "Constellation")}` : "Galaxy"
      : constellationName ? `Constellation · ${constellationName}` : "Constellation";
    return {
      id: vidget.id,
      name: vidget.name,
      projectId: vidget.projectId,
      projectName,
      channel: VIDGET_CHANNEL_LABELS[vidget.channel],
      status: VIDGET_STATUS_LABELS[vidget.status],
      source,
      sourceKind: vidget.sourceType === "galaxy" ? "Galaxy" : "Constellation",
      // Vidget records store an ISO time; show the same relative short form as the other Home tiles.
      updatedAt: (Number.isFinite(Date.parse(vidget.updatedAt))
        ? formatHomeChatActivity(Date.parse(vidget.updatedAt), undefined)?.short
        : formatHomeChatActivity(undefined, vidget.updatedAt)?.short) ?? "",
      // One action for everyone: the detail page itself is editable or read-only by role.
      actionLabel: "Open Vidget",
      openLabel: `Open Vidget ${vidget.name} in ${projectName}`,
      onOpen: () => openVidget(vidget),
      onOpenProject: project ? () => onOpenProject(project.id) : undefined,
    };
  }

  /** One Vidget: its detail page (General tab); editing follows the user's Project role there. */
  function openVidget(vidget: (typeof homeVidgets)[number]) {
    if (onOpenVidgetSettings) onOpenVidgetSettings(vidget.projectId, vidget.id);
    else onOpenProjectVidgets?.(vidget.projectId);
  }

  function vidgetTileItems(): HomeVidgetTileItem[] {
    if (!onOpenProjectVidgets) return [];
    return visibleVidgets().slice().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.name.localeCompare(b.name)).map(vidgetTileItem);
  }

  function vidgetItems(): HomeCollectionItem[] {
    if (!onOpenProjectVidgets) return [];
    return visibleVidgets()
      .slice()
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.name.localeCompare(b.name))
      .map((vidget) => {
        const avatar = VIDGET_AVATARS.find((entry) => entry.id === vidget.avatarId);
        const projectName = projectById.get(vidget.projectId)?.name;
        return {
          id: vidget.id,
          title: vidget.name,
          meta: [VIDGET_CHANNEL_LABELS[vidget.channel], projectName].filter(Boolean).join(" · "),
          badge: VIDGET_STATUS_LABELS[vidget.status],
          aside: formatHomeChatActivity(undefined, vidget.updatedAt)?.short,
          leading: <LuxiaCharacter role="assistant" size={28} color={avatar?.color} />,
          openLabel: `Open Vidget ${vidget.name} in ${projectName ?? "Project"}`,
          onOpen: () => openVidget(vidget),
        };
      });
  }

  const collectionAvailability: Partial<Record<HomeTileType, HomeCollectionAvailability>> = {
    "projects-collection": {
      available: true,
      count: activeProjects.length,
      viewCounts: Object.fromEntries(
        HOME_PROJECTS_VIEWS.map((view) => [view, selectHomeProjects(activeProjects, pinnedProjectIds, view).length]),
      ),
    },
    "chats-collection": { available: true, count: recentChats.length },
    "galaxies-collection": { available: true, count: galaxyProjects.length },
    "constellations-collection": { available: Boolean(onOpenConstellation), count: usableConstellations.length },
    "data-sources-collection": { available: Boolean(onOpenDataSource), count: dataSources.length },
    "dashboards-collection": { available: Boolean(onOpenDashboard), count: accessibleDashboards.length },
    "whats-new": { available: Boolean(onOpenExplore), count: explore.updates.length },
    "vidgets-collection": { available: Boolean(onOpenProjectVidgets), count: vidgetItems().length },
    "tools-collection": { available: Boolean(onOpenTool) && ENABLE_REFINED_HOME_TOOL_TILES, count: homeTools.length },
    ...(conceptState ? { "agents-collection": { available: true, count: conceptAgents.length } } : {}),
  };

  const targetOptions: Partial<Record<HomeTileType, HomeTileTargetOption[]>> = {
    ...(conceptState ? {
      agent: conceptAgents.map((agent) => ({ target: agentTileTarget(agent.ref), label: agent.name, detail: agent.kind === "personal" ? "Your saved configuration" : agent.sourceLabel })),
    } : {}),
    project: activeProjects.map((project) => ({
      target: { scope: "project", entityId: project.id },
      label: project.name,
      detail: `${project.constellationCount} Constellations · ${project.memberCount} members`,
    })),
    galaxy: activeProjects.map((project) => ({
      target: { scope: "galaxy", entityId: project.id, projectId: project.id },
      label: `${project.name} Galaxy`,
      detail: project.name,
    })),
    // One option per named Dashboard; the Project in the detail tells same-named Dashboards apart (and is searchable).
    dashboard: sortByName(
      accessibleDashboards,
      (dashboard) => `${projectById.get(dashboard.projectId)?.name ?? ""} ${dashboard.name}`,
    ).map((dashboard) => {
      const projectName = projectById.get(dashboard.projectId)?.name ?? "";
      const outputCount = resolveDashboardOutputs(dashboard, getProjectDashboardOutputs(dashboard.projectId)).length;
      return {
        target: { scope: "dashboard" as const, entityId: dashboard.id, projectId: dashboard.projectId },
        label: dashboard.name,
        detail: `${projectName} · ${outputCount === 0 ? "No outputs yet" : `${outputCount} ${outputCount === 1 ? "output" : "outputs"}`}`,
      };
    }),
    chat: chatItems.map((item) => ({
      target: { scope: "chat", entityId: item.chatId, projectId: item.projectId },
      label: item.title,
      detail: [projectById.get(item.projectId)?.name, item.constellationName].filter(Boolean).join(" · "),
    })),
    constellation: onOpenConstellation
      ? constellations.map((constellation) => ({
        target: { scope: "constellation", entityId: constellation.id, projectId: constellation.projectId },
        label: constellation.label,
        detail: projectById.get(constellation.projectId)?.name,
      }))
      : [],
    "data-source": onOpenDataSource
      ? homeTileDataSources.map((source) => ({
        target: { scope: "data-source", entityId: source.id },
        label: source.name,
        detail: source.typeLabel,
      }))
      : [],
    vidget: ENABLE_REFINED_HOME_VIDGET_TILES && onOpenProjectVidgets
      ? vidgetTileItems().map((item) => ({
        target: { scope: "vidget" as const, entityId: item.id, projectId: item.projectId },
        label: item.name,
        detail: `${item.projectName} · ${item.channel}`,
      }))
      : [],
    tool: onOpenTool
      ? homeTools.map((tool) => ({
        target: { scope: "tool", entityId: tool.id },
        label: tool.name,
        detail: tool.description,
      }))
      : [],
  };

  // Fixed Start panel and Guide tiles: actions adapt to the user's real access and data.

  const recentProject = heroWorkItem && projectById.has(heroWorkItem.projectId)
    ? projectById.get(heroWorkItem.projectId)
    : galaxyProjects[0];
  const startProject = (startProjectId ? projectById.get(startProjectId) : undefined) ?? recentProject ?? null;
  const startChatInProject = (projectId: string, question?: string) =>
    (onNewChatInProject ? onNewChatInProject(projectId, question) : onNewChat());
  const openConstellations = onNavigateProjectDestination
    ? (projectId: string) => onNavigateProjectDestination("constellations", projectId)
    : undefined;
  const writingAssistant = LUXIA_TOOLS.find((tool) => tool.id === "writing-assistant");
  const openWritingAssistant = writingAssistant && onOpenTool ? () => onOpenTool(writingAssistant.id) : undefined;
  const mayCreateProject = canCreateProject();
  const mayAddDataSource = canCreateOrganizationalDataSource(homeLayoutUserId);
  const projectWithKnowledge = startProject && startProject.constellationCount > 0
    ? startProject
    : galaxyProjects.find((project) => project.constellationCount > 0);

  const guideSteps: HomeGuideStep[] = [
    {
      id: "data",
      title: mayAddDataSource ? "Connect your data" : "See the data you can use",
      detail: mayAddDataSource
        ? "Add a database, CSV or files as a Data Source."
        : "Data Sources shared with you appear here. Admins connect new ones.",
      done: dataSources.length > 0,
      action: onOpenDataSources ? { label: "Open Data Sources", onClick: onOpenDataSources } : undefined,
      note: mayAddDataSource ? undefined : { kind: "admin", text: "Data is shared with you by an admin." },
    },
    {
      id: "project",
      title: "Open or create a Project",
      detail: "A Project is a shared space for your team's knowledge and Chats.",
      done: activeProjects.length > 0,
      action: startProject
        ? { label: "Open Project", ariaLabel: `Open Project ${startProject.name}`, onClick: () => onOpenProject(startProject.id) }
        : mayCreateProject
          ? { label: "New Project", onClick: onNewProject }
          : undefined,
      note: startProject || mayCreateProject ? undefined : { kind: "admin", text: "An admin invites you to a Project." },
    },
    {
      id: "constellation",
      title: "Choose a Constellation",
      detail: "A Constellation is the knowledge a Chat answers from.",
      done: usableConstellations.length > 0,
      action: startProject && openConstellations
        ? {
          label: "View Constellations",
          ariaLabel: `View Constellations in ${startProject.name}`,
          onClick: () => openConstellations(startProject.id),
        }
        : undefined,
      note: !startProject
        ? { kind: "waiting", text: "Available once you have a Project." }
        : usableConstellations.length === 0 && !mayAddDataSource
          ? { kind: "admin", text: "A Constellation needs data an admin shares with you." }
          : undefined,
    },
    {
      id: "chat",
      title: "Start a Chat",
      detail: "Ask a question and check the sources in the answer.",
      done: chatItems.length > 0,
      action: projectWithKnowledge
        ? { label: "Start Chat", onClick: () => startChatInProject(projectWithKnowledge.id) }
        : undefined,
      note: { kind: "waiting", text: startProject ? "Available once a Project has a Constellation." : "Available once you have a Project." },
    },
  ];

  /**
   * Discover never picks a Project for the user. Each Project-scoped card lists the Projects that
   * qualify under the existing access rules: with one, it opens directly; with several, the user
   * chooses in DiscoverProjectChooser; with none, the card is hidden or says what it needs.
   */
  const discoverProjects = {
    // Chats (one Constellation, or the Galaxy) need a Project with at least one Constellation.
    knowledge: galaxyProjects.filter((project) => project.constellationCount > 0),
    // Dashboards: any Project role can view them.
    dashboards: onNavigateProjectDestination ? galaxyProjects : [],
    // Creating Constellations: Project Owner / Manager (Org Admin does not bypass).
    builder: onNavigateProjectDestination ? galaxyProjects.filter((project) => canCreateConstellation(project.viewerProjectRole)) : [],
    // Vidgets: Owners / Managers manage them, Analysts review their conversations.
    vidgets: onOpenProjectVidgets
      ? galaxyProjects.filter((project) => canManageVidgets(project.viewerProjectRole) || canReviewVidgetInbox(project.viewerProjectRole))
      : [],
  };
  const withProject = (
    projects: HomeProjectCard[],
    choice: { title: string; description: string },
    open: (projectId: string) => void,
  ): (() => void) | undefined => {
    if (projects.length === 0) return undefined;
    if (projects.length === 1) return () => open(projects[0].id);
    return () => setDiscoverProjectChoice({ ...choice, projects, onChoose: open });
  };
  const opensIn = (projects: HomeProjectCard[], what: string) =>
    projects.length === 1 ? `${what} in ${projects[0].name}` : `Choose a Project, then ${what.charAt(0).toLowerCase()}${what.slice(1)}`;
  const managesAllVidgets = discoverProjects.vidgets.length > 0 && discoverProjects.vidgets.every((project) => canManageVidgets(project.viewerProjectRole));
  const managesSomeVidgets = discoverProjects.vidgets.some((project) => canManageVidgets(project.viewerProjectRole));
  const verifai = LUXIA_TOOLS.find((tool) => tool.id === "verifai");

  /**
   * Discover: capabilities that work today, each opening the real feature. The first four are the core
   * everyday benefits (ask, write, verify, save); the rest are more advanced (the whole Project, data,
   * building knowledge, customer assistants). Cards appear only where the user has a real path, so the
   * sequence closes up without gaps; a visible but unavailable capability says what it needs instead.
   * Capabilities the user can open come first; unavailable ones follow, in the same order, so Discover
   * never opens on a locked card.
   */
  const discoverCapabilities: HomeGuideExample[] = [
    // A Chat with one Constellation: answers from one focused area of the Project's knowledge.
    {
      id: "documents",
      title: "Chat with a Constellation",
      chipLabel: "Chat with a Constellation",
      outcome: "Focused answers from one area of your Project's knowledge.",
      actionLabel: "Start a Project chat",
      opens: opensIn(discoverProjects.knowledge, "Opens a new Chat"),
      art: "ask",
      onTry: withProject(discoverProjects.knowledge, { title: "Start a Project chat", description: "Choose the Project to ask. Projects with a Constellation you can use are listed." }, (id) => startChatInProject(id)),
      unavailable: discoverProjects.knowledge.length > 0 ? undefined : "Needs a Project with a Constellation",
    },
    {
      id: "writing",
      title: "Write with AI",
      chipLabel: "Write with AI",
      // The Writing Assistant's own highlights: rewrite, summarize, translate.
      outcome: "Draft, rewrite, summarize or translate your text.",
      actionLabel: "Open Writing Assistant",
      opens: "Opens Writing Assistant",
      art: "write",
      onTry: openWritingAssistant,
      unavailable: openWritingAssistant ? undefined : "Not available here",
    },
    // VerifAI: visible to everyone, runnable only with a Project role and a usable Constellation.
    ...(verifai && onOpenTool
      ? [{
        id: "verify",
        title: "Verify documents",
        chipLabel: "Verify documents",
        outcome: "Check a document against a checklist and review the findings.",
        actionLabel: "Open VerifAI",
        opens: "Opens VerifAI",
        art: "verify" as const,
        onTry: canRunVerifaiReview ? () => onOpenTool(verifai.id) : undefined,
        unavailable: canRunVerifaiReview ? undefined : "Needs a Project with a Constellation",
      }]
      : []),
    // Saved outputs (from Chats and the Writing Assistant) are added to a Project's Dashboards.
    ...(discoverProjects.dashboards.length > 0
      ? [{
        id: "dashboards",
        title: "Save your insights",
        chipLabel: "Save your insights",
        outcome: "Save answers from your Project's Chats and find them again on its Dashboards.",
        actionLabel: "Open Dashboards",
        opens: opensIn(discoverProjects.dashboards, "Opens Dashboards"),
        art: "dashboards" as const,
        onTry: withProject(discoverProjects.dashboards, { title: "Open Dashboards", description: "Dashboards belong to a Project. Choose one of your Projects." }, (id) => handleNavigate("dashboards", id)),
      }]
      : []),
    // Galaxy: one chat for the whole Project; for each question it chooses the Constellation to answer
    // from (routing). No multi-Constellation synthesis is claimed.
    ...(discoverProjects.knowledge.length > 0 && onNavigateProjectDestination
      ? [{
        id: "galaxy",
        title: "Ask your whole Project",
        chipLabel: "Ask your whole Project",
        outcome: "One conversation across your Project's Constellations; Luxia picks the best-matching one for each question.",
        actionLabel: "Open Galaxy",
        opens: opensIn(discoverProjects.knowledge, "Opens its Galaxy"),
        art: "galaxy" as const,
        onTry: withProject(discoverProjects.knowledge, { title: "Open a Galaxy", description: "Each Project has one Galaxy. Choose the Project you want to ask." }, (id) => handleNavigate("galaxy", id)),
      }]
      : []),
    {
      id: "spreadsheet",
      title: "Browse your data",
      chipLabel: "Browse your data",
      outcome: "See the Data Sources you can use, and what each one contains.",
      actionLabel: "Browse Data Sources",
      opens: "Opens Data Sources",
      art: "data",
      onTry: onOpenDataSources,
      unavailable: onOpenDataSources ? undefined : "Not available here",
    },
    // Creating Constellations: Project Owner / Manager only.
    ...(discoverProjects.builder.length > 0
      ? [{
        id: "knowledge",
        title: "Create a Constellation",
        chipLabel: "Create a Constellation",
        outcome: "Combine data and instructions into focused knowledge your Project's Chats can use.",
        actionLabel: "Open Constellations",
        opens: opensIn(discoverProjects.builder, "Opens Constellations"),
        art: "knowledge" as const,
        onTry: withProject(discoverProjects.builder, { title: "Open Constellations", description: "Projects where you are an Owner or Manager are listed: you can create Constellations there." }, (id) => handleNavigate("constellations", id)),
      }]
      : []),
    ...(discoverProjects.vidgets.length > 0 && onOpenProjectVidgets
      ? [{
        id: "vidgets",
        title: "Customer assistants",
        chipLabel: "Customer assistants",
        // Owners and Managers create and configure Vidgets; Analysts review their conversations (Inbox).
        // Role-aware across the qualifying Projects: manage everywhere, review only, or both.
        outcome: managesAllVidgets
          ? "Create and manage AI assistants for your customers."
          : managesSomeVidgets
            ? "Manage your customer assistants, or review their conversations."
            : "Review your customers' conversations with your AI assistants.",
        actionLabel: managesAllVidgets ? "Manage Vidgets" : managesSomeVidgets ? "Open Vidgets" : "Review Vidgets",
        opens: opensIn(discoverProjects.vidgets, "Opens Vidgets"),
        art: "vidget" as const,
        onTry: withProject(discoverProjects.vidgets, { title: "Open Vidgets", description: "Projects where you manage or review Vidgets are listed." }, (id) => onOpenProjectVidgets(id)),
      }]
      : []),
  ];
  const isDiscoverCapabilityOpen = (example: HomeGuideExample) => Boolean(example.onTry) && !example.unavailable;
  const guideExamples: HomeGuideExample[] = [
    ...discoverCapabilities.filter(isDiscoverCapabilityOpen),
    ...discoverCapabilities.filter((example) => !isDiscoverCapabilityOpen(example)),
  ];

  /** Home notices: only updates about something this user can use from Home, never Home announcing itself. */
  function isRelevantUpdate(update: ExploreUpdate): boolean {
    if (update.area === "Home") return false;
    if (update.area === "Data Sources") return Boolean(onOpenDataSources);
    return true;
  }

  function updateAction(update: ExploreUpdate): (() => void) | undefined {
    if (update.action?.kind !== "route") return undefined;
    if (update.action.route === "data-sources") return onOpenDataSources;
    if (update.action.route === "writing-assistant") return openWritingAssistant;
    return undefined;
  }

  /**
   * Recent Luxia AI conversations beside Ask Luxia: this user's five most recent, newest first.
   * Project Chats and Galaxies are not listed here; they keep their Project history and All conversations.
   */
  const continueItems: HomeContinueItem[] = luxiaAi.conversations
    .slice(0, 5)
    .map((conversation) => {
      const when = formatHomeChatActivity(conversation.updatedAt, undefined)?.short;
      return {
        id: `luxia-ai:${conversation.id}`,
        kind: "luxia-ai",
        conversationId: conversation.id,
        title: conversation.title,
        detail: ["Ask Luxia", when].filter(Boolean).join(" · "),
        when,
        onOpen: () => onOpenLuxiaAi?.(conversation.id),
      };
    });

  /** Last chosen Project, then the Projects of recent work, for the Recent group of the context menu. */
  const recentAskProjectIds = Array.from(new Set(
    [startProject?.id, ...sortContinueWorkItems(workWithPin, "opened").map((item) => item.projectId)]
      .filter((id): id is string => Boolean(id && projectById.has(id))),
  ));

  const { layout: homeLayout, editing } = homeBuilder;
  /** System sections (layout version 3): Get started follows onboarding unless shown / hidden by the user. */
  const homeSections = homeBuilder.sections;
  const setupUnfinished = guideSteps.some((step) => !step.done);
  const showGetStarted = homeSections.getStarted === "shown" || (homeSections.getStarted === "auto" && setupUnfinished);
  const showDiscover = homeSections.discover === "shown";
  /** Header progress chip: only while setup is unfinished and the Get started section is on Home. */
  const getStartedTile = setupUnfinished && showGetStarted ? { id: "section-get-started" } : undefined;
  const hasWhatsNewTile = false;

  /**
   * Discover is a system section, never part of the tile grid: it sits either above the whole grid or
   * after it. It leads only for someone with nothing of their own yet (no Projects or Chats, and a Home
   * they haven't personalized). Once there is personal content, or the user has added or changed
   * tiles, their workspace comes first and Discover follows the complete grid.
   */
  const hasPersonalContent = activeProjects.length > 0 || recentChats.length > 0;
  const discoverAfterTiles = hasPersonalContent || !homeBuilder.isDefaultLayout;

  /**
   * System sections (not customizable tiles): Get started and Discover, in their existing designs at
   * Full width, with their own fixed appearance. Hide sets the section's visibility (Undo offered);
   * Customize Home › Layout › Home sections shows them again. `placement` renders the sections that
   * belong above the tiles ("before") or below them ("after").
   */
  function renderSystemSections(placement: "before" | "after" = "before") {
    const sectionTile = (type: "get-started" | "try-example"): HomeTile => ({
      id: `section-${type}`, type, x: 0, y: 0, w: 12, h: 4, config: {},
    });
    const section = (type: "get-started" | "try-example", surface: HomeTileSurfaceStyle, content: ReactNode, actions?: ReactNode) => {
      const tile = sectionTile(type);
      const headingId = `home-section-heading-${type}`;
      return (
        <SectionSurface value={surface}>
          <section aria-labelledby={headingId} className="mb-8 min-w-0" data-home-section={type === "get-started" ? "get-started" : "discover"}>
            <HomeTileSectionHeader section={getHomeTileHeading(tile)} id={headingId} actions={actions} />
            {content}
          </section>
        </SectionSurface>
      );
    };
    return (
      <>
        {placement === "before" && showGetStarted
          ? section("get-started", "soft", (
            <GetStartedHomeTile
              density={densityOf(sectionTile("get-started"))}
              steps={guideSteps}
              onHide={() => homeBuilder.setSectionVisibility("getStarted", "hidden", "Get started")}
            />
          ))
          : null}
        {showDiscover && (placement === "after") === discoverAfterTiles
          ? section("try-example", "featured", (
            <TryExampleHomeTile
              density={densityOf(sectionTile("try-example"))}
              examples={guideExamples}
              onHide={() => homeBuilder.setSectionVisibility("discover", "hidden", "Discover")}
              // One compact row for every user: a slow carousel when there are more cards than fit.
              layout="marquee"
            />
          ), <DiscoverSectionControls onHide={() => homeBuilder.setSectionVisibility("discover", "hidden", "Discover")} />)
          : null}
        {placement === "before" ? <DiscoverProjectChooser choice={discoverProjectChoice} onClose={() => setDiscoverProjectChoice(null)} /> : null}
      </>
    );
  }
  /**
   * Old Project-Dashboard tiles shown with the Dashboard they map to, so Add Tile
   * and Configure treat that Dashboard as already on Home. Display only; the
   * stored layout keeps its saved target until the user changes it.
   */
  const withResolvedTargets = (tile: HomeTile) =>
    tile.type === "dashboard" ? withResolvedDashboardTarget(tile, resolveDashboardTile(tile)) : tile;
  const pickerLayout = homeLayout.tiles.some((tile) => tile.type === "dashboard")
    ? { ...homeLayout, tiles: homeLayout.tiles.map(withResolvedTargets) }
    : homeLayout;
  const layoutIsEmpty = homeLayout.tiles.length === 0;

  /**
   * Recommended layouts, resolved for this user from data already filtered to their access:
   * semantic choices (most recent Chat, the Project they lead, the richest Dashboard, the Vidget
   * they manage), never a fixed id.
   */
  function recommendedLayoutEntries(): HomeLayoutGalleryEntry[] {
    const rankedProjects = rankProjectsByRecency(activeProjects).filter((project) => project.status !== "archived");
    // One documented rule per family (layoutPresets.ts), from signals the data already has.
    const lead = pickLeadProject(rankedProjects);
    const chat = pickRecentChat(recentChats);
    const dashboard = pickFocusDashboard(accessibleDashboards);
    const vidgets = ENABLE_REFINED_HOME_VIDGET_TILES ? visibleVidgets() : [];
    const managesVidget = (entry: (typeof vidgets)[number]) => canManageVidgets(projectById.get(entry.projectId)?.viewerProjectRole);
    const vidget = pickFocusVidget(vidgets, managesVidget);
    const otherVidget = vidget ? pickFocusVidget(vidgets, managesVidget, vidget) : undefined;
    // The Galaxy the user last opened, else the most recently updated Project with Constellations.
    const openedGalaxy = workWithPin
      .filter((item) => item.kind === "galaxySession" && item.lastOpenedAt)
      .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))[0];
    const galaxyProject = (openedGalaxy && rankedProjects.find((project) => project.id === openedGalaxy.projectId && project.constellationCount > 0))
      ?? rankedProjects.find((project) => project.constellationCount > 0);
    const ctx: HomePresetContext = {
      hasProjects: rankedProjects.length > 0,
      projectCount: rankedProjects.length,
      pinnedOthers: rankedProjects.filter((project) => project.isPinned && project.id !== lead?.id).length,
      chatCount: recentChats.length,
      dashboardCount: accessibleDashboards.length,
      vidgetCount: vidgets.length,
      hasTools: Boolean(onOpenTool) && ENABLE_REFINED_HOME_TOOL_TILES && homeTools.length > 0,
      homeToolIds: homeTools.map((tool) => tool.id),
      sections: homeBuilder.sections,
      discoverAfterTiles,
      canRunVerifai: canRunVerifaiReview,
      recentChat: chat ? { scope: "chat", entityId: chat.chatId, projectId: chat.projectId } : undefined,
      leadProject: lead ? { scope: "project", entityId: lead.id } : undefined,
      richDashboard: dashboard ? { scope: "dashboard", entityId: dashboard.id, projectId: dashboard.projectId } : undefined,
      focusVidget: vidget ? { scope: "vidget", entityId: vidget.id, projectId: vidget.projectId } : undefined,
      vidgetProject: vidget && projectById.has(vidget.projectId) ? { scope: "project", entityId: vidget.projectId } : undefined,
      otherVidget: otherVidget ? { scope: "vidget", entityId: otherVidget.id, projectId: otherVidget.projectId } : undefined,
      focusGalaxy: galaxyProject ? { scope: "galaxy", entityId: galaxyProject.id, projectId: galaxyProject.id } : undefined,
      constellationCount: onOpenConstellation ? usableConstellations.length : 0,
      pinnedProjectIds: rankedProjects.filter((project) => project.isPinned).map((project) => project.id),
    };
    return HOME_LAYOUT_PRESETS.map((preset) => {
      // The official Default is exactly what Reset to Luxia default gives this user.
      const layout = preset.official ? homeBuilder.defaultLayout : resolveHomeLayoutPreset(preset, ctx);
      const getStarted = layout.sections?.getStarted ?? "auto";
      return {
        preset,
        layout,
        unavailable: preset.unavailableReason?.(ctx) ?? null,
        // Previews follow the Home's section order (Discover after the tiles for returning users).
        discoverAfterTiles,
        getStartedShown: getStarted === "shown" || (getStarted === "auto" && setupUnfinished),
      };
    });
  }
  const galleryEntries = ENABLE_HOME_RECOMMENDED_LAYOUTS && (galleryOpen || editing) ? recommendedLayoutEntries() : [];
  const presetLabel = (id: HomeLayoutPresetId | null) => (id ? getHomeLayoutPreset(id)?.name ?? null : null);
  /**
   * What a tile shows in the layout preview, from data this user can access: an Individual tile's
   * entity name, or the first items of a collection in the collection's own order.
   */
  function presetTileContent(tile: HomeTile): HomeLayoutPreviewContent | undefined {
    const id = tile.target?.entityId;
    switch (tile.type) {
      case "project": return id ? { title: projectById.get(id)?.name } : undefined;
      case "dashboard": return id ? { title: accessibleDashboards.find((entry) => entry.id === id)?.name } : undefined;
      case "vidget": return id ? { title: homeVidgets.find((entry) => entry.id === id)?.name } : undefined;
      case "galaxy": return id ? { title: projectById.get(id)?.name } : undefined;
      case "galaxies-collection": return { items: galaxyProjects.map((project) => project.name) };
      case "chat": return id ? { title: recentChats.find((entry) => entry.chatId === id)?.title } : undefined;
      case "tool": return id ? { title: homeTools.find((entry) => entry.id === id)?.name } : undefined;
      case "chats-collection": return { items: recentChats.map((entry) => entry.title) };
      case "dashboards-collection": return { items: accessibleDashboards.map((entry) => entry.name) };
      case "tools-collection": return { items: homeTools.map((entry) => entry.name) };
      case "vidgets-collection": return { items: visibleVidgets().map((entry) => entry.name) };
      case "projects-collection": {
        const view = tile.config.view;
        const ranked = rankProjectsByRecency(activeProjects).filter((project) => project.status !== "archived");
        const listed = view === "pinned"
          ? pinnedProjectIds.map((pinnedId) => projectById.get(pinnedId)).filter((project) => project !== undefined)
          : view === "name" ? sortByName(ranked, (project) => project.name) : ranked;
        const names = listed.map((project) => project.name);
        if (getHomeTileSizeId(tile) !== "wide-tall") return { items: names };
        // Full-tall renders the Projects section: Pinned always as cards; the other views follow the
        // tile's Grid / List and Show choices, else the shared saved ones (as ProjectsPreview does).
        const display = view === "pinned" ? "grid" : getHomeTileListDisplay(tile) ?? readCollectorViewMode("home-projects");
        const limit = resolveHomeRecentPreviewLimit(parseHomeRecentPreviewCount(tile.config.limit) ?? readHomeRecentPreviewCount());
        return { items: limit === null ? names : names.slice(0, limit), display };
      }
      default: return undefined;
    }
  }
  /**
   * Which recommended layout the Home is (Current) or was changed from (Customized), shared by the
   * Layout menu and the chooser. A Home that matches the Luxia Default is Current for it; a Home with
   * no applied layout started from the Luxia Default, unless it is the user's saved layout.
   */
  const layoutCurrentId: HomeLayoutPresetId | null = homeBuilder.isDefaultLayout ? "essential" : homeBuilder.currentPresetId;
  const layoutCustomizedId: HomeLayoutPresetId | null = layoutCurrentId
    ? null
    : homeBuilder.customizedFromPresetId ?? (homeBuilder.isMyDefaultLayout ? null : "essential");
  /** The Home's layout and its state, for the Layout menu ("AI Productivity · Current"). */
  function currentLayoutStatus(): { name: string; status: string | null } {
    const current = presetLabel(layoutCurrentId);
    if (current) return { name: current, status: "Current" };
    const customized = presetLabel(layoutCustomizedId);
    if (customized) return { name: customized, status: "Customized" };
    return { name: "Your saved layout", status: null };
  }


  // Each collection's "View all": the same accessible data as its tile, across the user's Projects.
  if (browseMode === "galaxies" || browseMode === "dashboards" || browseMode === "vidgets") {
    const back = () => onBrowseModeChange("overview");
    const updatedLabel = (timestamp: number) => (timestamp ? formatHomeChatActivity(timestamp, undefined)?.short : undefined);
    if (browseMode === "galaxies") {
      return (
        <ResourceCollectionBrowser
          title="All Galaxies"
          archiveId="galaxies"
          description="The Galaxy of each Project you belong to: one conversation across that Project's Constellations."
          noun={{ one: "Galaxy", many: "Galaxies" }}
          onBack={back}
          onOpenProject={onOpenProject}
          empty={{ title: "No Galaxies yet", description: "Each Project has a Galaxy. You'll see them here once you're a member of a Project." }}
          items={galaxyProjects.map((project) => ({
            id: project.id,
            name: `${project.name} Galaxy`,
            projectId: project.id,
            projectName: project.name,
            meta: project.constellationCount > 0 ? plural(project.constellationCount, "Constellation") : "No Constellations yet",
            updatedAt: project.updatedAtTimestamp ?? 0,
            updatedLabel: project.updatedAt ? `Updated ${project.updatedAt}` : undefined,
            leading: <LuxiaGalaxyIcon size={20} color="currentColor" />,
            actionLabel: "Open Galaxy",
            onOpen: () => onOpenGalaxy(project.id),
          }))}
        />
      );
    }
    if (browseMode === "dashboards") {
      return (
        <ResourceCollectionBrowser
          title="All Dashboards"
          archiveId="dashboards"
          description="Dashboards from every Project you belong to, with their saved outputs."
          noun={{ one: "Dashboard", many: "Dashboards" }}
          onBack={back}
          onOpenProject={onOpenProject}
          empty={{ title: "No Dashboards yet", description: "Dashboards collect a Project's saved outputs. Those created in your Projects appear here." }}
          items={accessibleDashboards.map((dashboard) => ({
            id: dashboard.id,
            name: dashboard.name,
            projectId: dashboard.projectId,
            projectName: projectById.get(dashboard.projectId)?.name ?? "Project",
            meta: plural(dashboard.outputIds.length, "saved output"),
            updatedAt: dashboard.updatedAtTimestamp,
            updatedLabel: updatedLabel(dashboard.updatedAtTimestamp),
            leading: <LuxiaDashboardIcon size={20} color="currentColor" />,
            actionLabel: "Open dashboard",
            onOpen: () => onOpenDashboard?.(dashboard.projectId, dashboard.id),
          }))}
        />
      );
    }
    return (
      <ResourceCollectionBrowser
        title="All Vidgets"
        archiveId="vidgets"
        description="Customer-facing assistants in the Projects where you manage or review them."
        noun={{ one: "Vidget", many: "Vidgets" }}
        onBack={back}
        onOpenProject={onOpenProject}
        empty={{ title: "No Vidgets yet", description: "Vidgets appear here once you manage or review them in a Project." }}
        items={visibleVidgets().map((vidget) => {
          const updated = Date.parse(vidget.updatedAt);
          return {
            id: vidget.id,
            name: vidget.name,
            projectId: vidget.projectId,
            projectName: projectById.get(vidget.projectId)?.name ?? "Project",
            meta: `${VIDGET_CHANNEL_LABELS[vidget.channel]} · ${VIDGET_STATUS_LABELS[vidget.status]}`,
            updatedAt: Number.isFinite(updated) ? updated : 0,
            updatedLabel: Number.isFinite(updated) ? updatedLabel(updated) : undefined,
            leading: <LuxiaCharacter role="assistant" size={28} color={VIDGET_AVATARS.find((entry) => entry.id === vidget.avatarId)?.color} />,
            actionLabel: "Open Vidget",
            onOpen: () => openVidget(vidget),
          };
        })}
      />
    );
  }
  return (
    <>
      <HomeHeader
        userName={getOrganizationUserById(homeLayoutUserId)?.name}
        onNewProject={mayCreateProject ? onNewProject : undefined}
        onCustomize={() => {
          if (editing) document.querySelector<HTMLElement>("[data-home-builder-toolbar]")?.scrollIntoView({ block: "nearest" });
          else homeBuilder.startEditing();
        }}
        customizing={editing}
        // [tools concept] Search moves into the header row in the demo; normal Home keeps it below the hero.
        search={toolsConceptOn ? ({ autoFocus }) => (
          <GlobalSearch variant="header" autoFocus={autoFocus} projects={activeProjects} recentWork={workWithPin} constellations={constellations} onSelect={handleSearchSelect} />
        ) : undefined}
        // Customize Home: the toolbar takes the header's place (where Customize Home was chosen).
        customizeBar={(placement) => (
          <HomeBuilderToolbar
            editing={editing}
            onAddTile={() => setLibraryOpen(true)}
            onDone={homeBuilder.stopEditing}
            onResetToDefault={homeBuilder.resetToDefault}
            onSaveAsMyDefault={homeBuilder.saveAsMyDefault}
            onRestoreMyDefault={homeBuilder.restoreMyDefault}
            myDefaultSavedAt={homeBuilder.myDefault?.savedAt ?? null}
            isDefaultLayout={homeBuilder.isDefaultLayout}
            isMyDefaultLayout={homeBuilder.isMyDefaultLayout}
            sections={{
              updates: { shown: !exploreUser.hideHomeNotices, onChange: (shown) => setExplorePreference(homeLayoutUserId, "hideHomeNotices", !shown) },
              getStarted: { shown: showGetStarted, onChange: (shown) => homeBuilder.setSectionVisibility("getStarted", shown ? "shown" : "hidden", "Get started") },
              discover: { shown: showDiscover, onChange: (shown) => homeBuilder.setSectionVisibility("discover", shown ? "shown" : "hidden", "Discover") },
            }}
            recommendedLayouts={ENABLE_HOME_RECOMMENDED_LAYOUTS ? {
              onOpen: () => setGalleryOpen(true),
              onApplyDefault: () => homeBuilder.applyPreset("essential", homeBuilder.defaultLayout),
              defaultActive: homeBuilder.isDefaultLayout,
              current: currentLayoutStatus(),
              onReturnToPrevious: homeBuilder.hasLayoutBeforePresets ? homeBuilder.restoreBeforePresets : undefined,
            } : undefined}
            footprint={placement.footprint}
            topGap={placement.topGap}
          />
        )}
        firstVisit={firstHomeVisit}
        getStarted={getStartedTile && !editing
          ? {
            done: guideSteps.filter((step) => step.done).length,
            total: guideSteps.length,
            onClick: () => {
              const target = document.querySelector<HTMLElement>('[data-home-section="get-started"]');
              if (!target) return;
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
              const heading = target.querySelector<HTMLElement>("h2, h3");
              if (heading) {
                heading.tabIndex = -1;
                heading.focus({ preventScroll: true });
              }
            },
          }
          : undefined}
      />

      <HomeStartPanel
        conceptUserId={toolsConceptOn ? homeLayoutUserId : undefined}
        projects={galaxyProjects}
        selectedProjectId={startProject?.id ?? null}
        onSelectProject={chooseStartProject}
        assistant={{
          sessionKey: luxiaAiKey,
          abilities: { canCreateProject: mayCreateProject, canAddDataSources: mayAddDataSource, hasProjects: galaxyProjects.length > 0 },
          actions: {
            projects: () => onBrowseModeChange("projects"),
            "new-project": mayCreateProject ? onNewProject : undefined,
            "data-sources": onOpenDataSources,
            "writing-assistant": openWritingAssistant,
            "chat-history": () => onBrowseModeChange("your-work"),
            "customize-home": homeBuilder.startEditing,
            explore: onOpenExplore ? () => onOpenExplore("whats-new") : undefined,
            // Execution access, as on the Tool tiles and the "+" menu: no Open VerifAI without it.
            verifai: onOpenTool && (!ENABLE_HOME_TOOL_AVAILABILITY || canRunVerifaiReview) ? () => onOpenTool("verifai") : undefined,
            tools: onOpenTool ? () => onOpenTool("tools") : undefined,
            "luxia-ai-workspace": LUXIA_AI_WORKSPACE_AVAILABLE && onOpenLuxiaAi ? () => onOpenLuxiaAi(null) : undefined,
          },
        }}
        onOpenLuxiaAiWorkspace={LUXIA_AI_WORKSPACE_AVAILABLE ? onOpenLuxiaAi : undefined}
        canRunVerifai={canRunVerifaiReview}
        onOpenInWritingAssistant={onOpenInWritingAssistant}
        recentProjectIds={recentAskProjectIds}
        onAsk={startChatInProject}
        projectChat={projectChat}
        onOpenConstellations={openConstellations}
        continueItems={continueItems}
        onViewAllWork={() => onBrowseModeChange("your-work")}
        canCreateProject={mayCreateProject}
        onNewProject={onNewProject}
      />

      {toolsConceptOn ? null : (
        <GlobalSearch
          projects={activeProjects}
          recentWork={workWithPin}
          constellations={constellations}
          onSelect={handleSearchSelect}
        />
      )}

      {/* Outside the tile grid; hidden while customizing or when a What's New tile already shows the updates. */}
      {!editing && onOpenExplore && !hasWhatsNewTile ? (
        <WhatsNewNotice
          userId={homeLayoutUserId}
          onOpenUpdate={(updateId) => onOpenExplore("whats-new", updateId)}
          isRelevant={isRelevantUpdate}
          actionFor={updateAction}
          illustration={(update) => (update.area === "Data Sources" ? <LuxiaVignette kind="data" className="h-[60px] w-[80px]" /> : null)}
        />
      ) : null}

      {renderSystemSections("before")}

      {layoutIsEmpty ? (
        <div
          className="flex flex-col items-center gap-3 rounded-[var(--luxia-radius-16)] border border-dashed px-6 py-10 text-center"
          style={{ borderColor: "var(--luxia-opacity-brand-primary-24)", background: "var(--luxia-surface)" }}
        >
          <p className="luxia-type-title-card" style={{ color: HS.sectionHeading }}>
            Your Home has no tiles
          </p>
          <p className="max-w-md luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
            Add Home Tiles for the Projects, Chats and tools you use most, or start again from a saved layout.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="compact"
              onClick={() => {
                homeBuilder.startEditing();
                setLibraryOpen(true);
              }}
            >
              Add Tile
            </Button>
            {homeBuilder.myDefault ? (
              <Button type="button" variant="secondary" size="compact" onClick={homeBuilder.restoreMyDefault}>
                Restore saved layout
              </Button>
            ) : null}
            <Button type="button" variant="secondary" size="compact" onClick={homeBuilder.resetToDefault}>
              Reset to Luxia default
            </Button>
          </div>
        </div>
      ) : (
        <HomeTileGrid
          layout={homeLayout}
          renderTile={renderHomeTile}
          editing={editing}
          getTileLabel={getTileLabel}
          onRemoveTile={(tile) => homeBuilder.removeTile(tile, getTileLabel(tile))}
          onLayoutChange={homeBuilder.updateLayout}
          getTileSection={getHomeTileSection}
          onConfigureTile={(tile) => setConfigureTile(withResolvedTargets(tile))}
          onSetTileSurface={(tile, surface) => homeBuilder.configureTile(tile, { surface }, {
            before: getTileLabel(tile),
            after: getTileLabel(tile),
            surface: homeTileSurfaceLabel(surface),
          })}
        />
      )}

      {discoverAfterTiles ? <div className="mt-12">{renderSystemSections("after")}</div> : null}

      <HomeTileConfigureDialog
        key={configureTile?.id ?? "none"}
        tile={configureTile}
        tileLabel={configureTile ? getTileLabel(configureTile) : ""}
        layout={pickerLayout}
        targetOptions={targetOptions}
        onClose={() => setConfigureTile(null)}
        onSave={(tile, changes) => {
          homeBuilder.configureTile(tile, changes, {
            before: getTileLabel(tile),
            after: getTileLabel(changes.target ? { ...tile, target: changes.target } : tile),
            surface: changes.surface ? homeTileSurfaceLabel(changes.surface) : undefined,
            setting: changes.config ? HOME_PROJECTS_VIEW_COPY[changes.config.view].title.toLowerCase() : undefined,
          });
        }}
      />

      {ENABLE_HOME_RECOMMENDED_LAYOUTS ? (
        <HomeLayoutGallery
          open={galleryOpen}
          onOpenChange={setGalleryOpen}
          entries={galleryEntries}
          currentPresetId={layoutCurrentId}
          customizedFromPresetId={layoutCustomizedId}
          content={presetTileContent}
          onApply={(presetId) => {
            const entry = galleryEntries.find((candidate) => candidate.preset.id === presetId);
            if (!entry || entry.unavailable) return;
            homeBuilder.applyPreset(presetId, entry.layout);
            setGalleryOpen(false);
          }}
        />
      ) : null}

      <HomeTileLibrary
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        layout={pickerLayout}
        targetOptions={targetOptions}
        collections={collectionAvailability}
        onAdd={(type, target, config) => {
          homeBuilder.addTile(type, target, config);
        }}
        extraCategories={conceptState ? [{
          id: "agents",
          label: "Chat shortcuts",
          one: "Chat shortcut",
          many: "Chat shortcuts",
          collection: "agents-collection",
          item: "agent",
          allHint: "Your saved configurations and the Constellations you can use.",
        }] : undefined}
      />
      {conceptState ? (
        <AgentsManagerDialog
          open={agentsManagerOpen}
          onOpenChange={setAgentsManagerOpen}
          userId={homeLayoutUserId}
          agents={conceptAgents}
          projects={activeProjects.map((project) => ({ id: project.id, name: project.name }))}
          isOnHome={(agent) => homeBuilder.layout.tiles.some((tile) => tile.type === "agent" && tile.target?.entityId === agent.key)}
          onAddToHome={(agent) => homeBuilder.addTile("agent", agentTileTarget(agent.ref))}
          onStart={(agent) => { setAgentsManagerOpen(false); startAgentChat(agent); }}
          onConfigureConstellation={(agent) => { if (agent.ref.kind === "constellation") { setAgentsManagerOpen(false); onConfigureAgentConstellation?.(agent.ref.projectId, agent.ref.constellationId); } }}
        />
      ) : null}
    </>
  );
}

export function HomePageShell({
  children,
  scrollRequest = 0,
  /** @deprecated Prefer `variant`. Kept for existing Project Overview call sites. */
  contentMax,
  variant = "standard",
  /**
   * When false, only provide the scroll surface (no LuxiaPageFrame).
   * Use for pages that already render their own LuxiaPageFrame.
   */
  framed = true,
  className = "",
  /**
   * Desktop split workspaces (e.g. Vidget Inbox) fill remaining height and
   * must not be an extra vertical scroller. Below `lg` the shell still
   * page-scrolls so stacked/narrow layouts keep normal document flow.
   */
  containLayout = false,
}: {
  children: ReactNode;
  scrollRequest?: number;
  contentMax?: string;
  variant?: LuxiaPageFrameVariant;
  framed?: boolean;
  className?: string;
  containLayout?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRequest <= 0) return;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [scrollRequest]);

  return (
    <div
      ref={scrollRef}
      // The page's main content (the app shell has no <main>); one per Home view.
      role="main"
      className={cn(
        /* relative: contain abspos descendants (e.g. .sr-only) inside the
           page scrollport so they cannot inflate document height. */
        "luxia-home-shell relative min-h-0 min-w-0 flex-1",
        /* Keep focused content clear of what sits over the page: the fixed "Open navigation" button on
           phones, and the sticky Customize bar (WCAG 2.4.11). */
        "max-md:scroll-pt-16 md:scroll-pt-24",
        "luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical",
        containLayout
          ? "max-lg:overflow-x-hidden max-lg:overflow-y-auto max-lg:[scrollbar-gutter:stable] lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-hidden"
          : "overflow-x-hidden overflow-y-auto",
        className,
      )}
      style={{
        background: HS.pageBg,
        ...(containLayout ? undefined : { scrollbarGutter: "stable" }),
      }}
    >
      {framed ? (
        <LuxiaPageFrame
          variant={variant}
          withGutter
          style={
            contentMax
              ? {
                  maxWidth: contentMax,
                  paddingBlockStart: LUXIA_PAGE_LAYOUT.padTop,
                }
              : undefined
          }
        >
          {children}
        </LuxiaPageFrame>
      ) : (
        children
      )}
    </div>
  );
}
