import { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback, type ReactNode } from "react";
import { OPEN_WORKSPACE_SEARCH_EVENT } from "@/app/features/search/workspaceSearch";
import { DESTRUCTIVE_CONFIRM } from "@/app/features/shared/destructiveConfirmCopy";
import { createPortal } from "react-dom";
import {
  LoginPage,
  MfaInAppNudge,
  InAppMfaSetupHost,
  bootstrapPrototypeSignedIn,
  clearPrototypeSignedIn,
  consumePendingMfaNudge,
  findPrototypeAccount,
  readAuthLocationEntry,
  snoozeMfaNudge,
  writePrototypeSignedIn,
} from "@/app/features/login";
import {
  runWithUnsavedNavigationGuard,
  type UnsavedNavigationGuard,
} from "@/app/features/shared/unsavedNavigationGuard";
import type { DataTableRecord } from "@/app/features/active-data-tables/types";
import type { ExtraContextFile } from "@/app/features/extra-context-files/types";
import {
  type KnowledgeBaseEntry,
} from "@/app/features/knowledge-base";
import type { MetricRecord } from "@/app/features/metrics/types";
import type { PDFFileRecord } from "@/app/features/pdf-files/types";
import type { CrawlerState } from "@/app/features/crawler/types";
import type { RelationshipRecord } from "@/app/features/relationship/types";
import {
  GalaxyActivityPanel,
  GalaxyCollapsedRail,
  GalaxyEmptyState,
  GALAXY_COLLAPSED_WIDTH,
  GALAXY_DEFAULT_INSTRUCTION,
  GALAXY_PANEL_OUTER_GAP,
  buildGalaxyRouteCatalog,
  createIdleGalaxySession,
  type GalaxyMatchedConstellation,
  type GalaxyRoutingMeta,
  type GalaxyRoutingPhase,
  type GalaxySessionState,
} from "@/app/features/galaxy";
import {
  HomePage,
  HomePageShell,
  NewProjectModal,
  HOME_PROJECTS,
  HOME_RECENT_WORK,
  HERO_DESCRIPTION_PLACEHOLDER,
  getChatEntityKey,
  getGalaxyEntityKey,
  getProjectPath,
  getGalaxyPath,
  getGalaxySettingsPath,
  getDashboardPath,
  getProjectOutputsPath,
  getChatPath,
  getConstellationChatPath,
  getConstellationsPath,
  getProjectChatsPath,
  getProjectActivityPath,
  getConstellationCreatePath,
  getConstellationSettingsPath,
  getConstellationSettingsCapabilityPath,
  getProjectMembersPath,
  getProjectVidgetsPath,
  getProjectPipelinesPath,
  getPipelinePath,
  getPipelineRunPath,
  getVidgetSettingsPath,
  getVidgetInboxPath,
  getAccessLevelsPath,
  getAccessLevelPath,
  getOrganizationUsersPath,
  getOrganizationUserPath,
  getDataSourcesPath,
  getDataSourceSettingsPath,
  getAdminPipelinesPath,
  getWritingAssistantPath,
  getToolsPath,
  getSharedReviewPath,
  isHomePath,
  resolveLuxiaPathname,
  homePrimaryPreferencesEqual,
  normalizeHomePrimaryPreference,
  parseEntityKey,
  readDismissedContinueKeys,
  readHomePrimaryPreference,
  readPinnedEntityOrder,
  readPinnedProjectIds,
  togglePinnedEntityKey,
  togglePinnedProjectId,
  workItemEntityKey,
  writeDismissedContinueKeys,
  writeHomePrimaryPreference,
  writePinnedEntityOrder,
  writePinnedProjectIds,
  useUserHomePreference,
} from "@/app/features/home";
import type { HomeBrowseMode, HomeProjectCard, HomeRecentWorkItem } from "@/app/features/home";
import { getProjectNameById, ProjectManageDialogs, deriveProjectEntityCounts, filterActiveProjects } from "@/app/features/project";
import type { ProjectManageMode, ProjectConstellationSourceEntry, ProjectDestination } from "@/app/features/project";
import {
  ConstellationSettingsPage,
  ConstellationCapabilityManagePage,
  ConstellationCreatePage,
  CONSTELLATION_SETTINGS_RECORDS,
  buildSettingsForConstellation,
  buildConnectedSourceFromCreationDraft,
  buildCapabilityBundleFromCreationDraft,
  getReviewReadiness,
  cloneConstellationSettingsRecord,
  getConstellationSettingsRecord,
  createSeedCapabilityBundle,
  cloneCapabilityBundle,
  normalizeCapabilityBundle,
  summarizeCapabilityBundle,
  buildLocalConstellationDuplicate,
  commitDuplicateResponseConfidence,
  type ConstellationSettingsRecord,
  type ConstellationSettingsDraft,
  type ConstellationSettingsSectionId,
  type ConnectedDataSource,
  type ConstellationCapabilityBundle,
  type ConstellationCreationDraft,
  type ConstellationCreateNavigationGuard,
  constellationSettingsSectionToTab,
  parseConstellationSettingsTabFromSearch,
} from "@/app/features/constellation-settings";
import {
  GalaxySettingsPage,
  GALAXY_CONFIGURE_DENIED_MESSAGE,
  GALAXY_MANUAL_ROUTE_REQUIRED_MESSAGE,
  buildGalaxyConstellationRoutingItems,
  buildGalaxySettingsRecord,
  cloneGalaxySettingsRecord,
  galaxySettingsSectionToTab,
  parseGalaxySettingsTabFromSearch,
  type GalaxySettingsDraft,
  type GalaxySettingsRecord,
  type GalaxySettingsSectionId,
} from "@/app/features/galaxy-settings";
import {
  DataSourcesPage,
  NewDataSourceFlow,
  CreateConstellationFromDataSourceDialog,
  ConnectDataSourceToConstellationDialog,
  listProjectsWhereUserCanCreateConstellation,
  listConstellationsUserCanConfigure,
  replaceConstellationDocumentAttachments,
} from "@/app/features/data-sources";
import { readDataSourceDocuments } from "@/app/features/data-sources/documents";
import { commitDataSourceTagBucket, type DataSourceTagBucket } from "@/app/features/document-tags";
import {
  LuxiaSettingsDialog,
  organizationSettingsSectionToAccountSection,
  parseOrganizationSettingsTabFromSearch,
  parsePersonalSettingsTabFromSearch,
  personalSettingsSectionToAccountSection,
  type AccountSettingsSectionId,
} from "@/app/features/settings";
import { Toaster, toast } from "sonner";
import { CoreUxPreviewBanner } from "./features/core-ux/CoreUxPreviewBanner";
import { CORE_UX_DEMO_USER_PREFIX, isCoreUxPreview, isExpertLayout, isWorkspaceSidebar, useCoreUxPreview, useWorkspaceSidebar } from "./features/core-ux/previewMode";
import type { SidebarActivity, SidebarConversation, SidebarWorkspace } from "./features/navigation/UnifiedSidebar";

function readStoredIdList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}
import { UnifiedContextControl } from "./features/core-ux/UnifiedContextControl";
import { publishSetupEnv, replaySetup, useSetupStatus } from "./features/core-ux/onboarding/onboardingStore";
import { GuidedStepLayer } from "./features/core-ux/onboarding/GuidedSetup";
import {
  CAPSULE_CAPABILITY_PATH,
  capabilityIdFromPath,
  isCapsuleCapabilityAllowed,
  CANONICAL_CONSTELLATIONS,
  getCanonicalConstellationById,
  getConstellationSourceCount,
  type CapsuleCapabilityId,
} from "@/app/features/constellation";
import {
  AccessLevelsPage,
  AccessLevelEditorPage,
  OrganizationUsersPage,
  OrganizationUserDetailPage,
  InviteOrganizationUserDialog,
  ProjectMembersPage,
  DataSourceSettingsPage,
  canUserAccessDataSource,
  getLibraryMyAccessLabel,
  ACCESS_LEVELS,
  PROJECT_MEMBERSHIPS,
  ORGANIZATION_USERS,
  DATA_SOURCE_CATALOG,
  CURRENT_USER_ID,
  getOrganizationUserById,
  setOrganizationUsersRuntime,
  buildEmptyAccessLevel,
  cloneAccessLevel,
  getDataSourceById,
  getDataSourceOwnerDisplay,
  getProjectRequiredDataSourceIds,
  buildSourceAccessSummaryRow,
  buildDataSourceAccessSummary,
  hasConstellationConnectAccess,
  ACCESS_LEVEL_DENIED_MESSAGE,
  ACCESS_LEVEL_CREATE_DENIED_MESSAGE,
  CONSTELLATION_CONFIGURE_DENIED_MESSAGE,
  CONSTELLATION_KNOWLEDGE_DENIED_MESSAGE,
  PROJECT_ACTION_DENIED_MESSAGE,
  PROJECT_CREATE_DENIED_MESSAGE,
  canAdministerAccessLevels,
  canArchiveConstellation,
  canArchiveProject,
  canAccessProject,
  canAdministerProjectConfiguration,
  isOrganizationAdmin,
  canEditConstellationKnowledge,
  canEditGalaxySettings,
  canCreateConstellation,
  canCreateOrganizationalDataSource,
  canCreateProject,
  canDeleteConstellation,
  canDeleteProject,
  canViewOrganizationAnalytics,
  countProjectMembers,
  evaluateConstellationUseAccess,
  getAccessibleConstellationIds,
  getActiveProjectMembership,
  isWorkingChatAccessible,
  setPrototypeCurrentUserId,
  formatDemoIdentityContextLabel,
  resolveUserDataSourceAccess,
} from "@/app/features/permissions";
import type {
  AccessLevelRecord,
  DataSourceCatalogItem,
  DataSourceSettingsFocusSection,
  InviteOrganizationUserPayload,
  OrganizationUser,
  PrototypeMfaMethod,
} from "@/app/features/permissions";
import {
  ProjectOverviewPage,
  ProjectDashboardsPage,
  listProjectDashboards,
  useProjectDashboards,
  getProjectDashboard,
  renameProjectDashboard,
  deleteProjectDashboard,
  canRenameDashboard,
  canDeleteDashboard,
  ChatsLibrary,
  ConstellationsLibrary,
  ActivityLibrary,
  CONSTELLATION_SOURCE_COUNTS,
  getProjectActivity,
  getProjectDashboardOutputs,
  canCreateDashboard,
  canViewProjectDashboard,
  buildActivityNavigationContext,
  openProjectActivity,
  type ProjectNavSection,
  type ProjectOverviewBrowseMode,
  type ProjectOverviewChat,
  type ProjectOverviewConstellation,
  type ProjectActivityItem,
} from "@/app/features/project-overview";
import { PROJECT_DASHBOARD_OUTPUTS } from "@/app/features/project-overview/data";
import {
  ProjectAssistantHost,
  type ProjectAssistantMessage,
} from "@/app/features/project-assistant";
import {
  SEED_VIDGETS,
  cloneVidget,
  duplicateVidget,
  buildEmptyVidget,
  getVidgetsForProject,
  getVidgetForProject,
  resolveVidgetSourceDisplay,
  canManageVidgets,
  canReviewVidgetInbox,
  VIDGET_MANAGE_DENIED_MESSAGE,
  VIDGET_INBOX_DENIED_MESSAGE,
  resolveVidgetCreateSource,
  withLockedVidgetSource,
  validateVidgetScopeForProject,
  VidgetsPage,
  VidgetSettingsPage,
  CreateVidgetDialog,
  parseVidgetSettingsTabFromSearch,
  vidgetSettingsSectionToTab,
  type VidgetCreateSourcePreset,
  type VidgetSettingsSectionId,
  type CreateVidgetSubmitPayload,
} from "@/app/features/vidgets";
import {
  PipelinesPage,
  PipelineDetailPage,
  PipelineRunDetailPage,
  PipelineRouteMissingState,
  applyPrototypeTaskRetry,
  canRetryFailedTask,
  canTriggerPipeline,
  canUpdatePipelineVariables,
  canViewProjectPipelines,
  createPrototypeRunningRun,
  getPipelineById,
  getPipelinesForProject,
  getVisiblePipelineCountForProject,
  getRunById,
  getRunsForPipeline,
  getTasksForRun,
  getVariablesForPipeline,
  SEED_PIPELINE_RUNS,
  SEED_PIPELINE_TASKS,
  SEED_PIPELINE_VARIABLES,
  SEED_PROJECT_PIPELINES,
  PIPELINE_RETRY_DENIED_MESSAGE,
  PIPELINE_TRIGGER_DENIED_MESSAGE,
  PIPELINE_VARIABLES_DENIED_MESSAGE,
} from "@/app/features/pipelines";
import type {
  PipelineRunRecord,
  PipelineTaskRecord,
  PipelineVariableRecord,
  ProjectPipelineRecord,
} from "@/app/features/pipelines";
import { AdminPipelinesPage } from "@/app/features/admin-pipelines";
import {
  getAdminPipelinesSnapshot,
  mergeAdminIntoCustomerPipelines,
  mergeAdminIntoCustomerVariables,
  isAdminOriginatedPipeline,
  customerPipelineIdFromMapping,
  subscribeAdminPipelines,
} from "@/app/features/admin-pipelines";
import {
  WritingAssistantPage,
  queueWritingAssistantHandoff,
} from "@/app/features/writing-assistant";
import { ToolsPage } from "@/app/features/tools";
import { connectedTabsClass, ENABLE_CONNECTED_WORKSPACE_TABS } from "@/app/features/chat/connectedWorkspaceTabs"; // [connected-tabs experiment]
import { ConnectedWorkspaceColumn } from "@/app/features/chat/ConnectedWorkspaceColumn"; // [connected-tabs experiment]
import { ENABLE_WORKSPACE_DEFAULT_LAYOUT, SHOW_FIND_CHATS_HEADER_ACTION, WORKSPACE_CHATS_PANEL_MIN_VIEWPORT } from "@/app/features/chat/workspaceLayoutDefaults"; // [workspace default layout]
import { deleteLuxiaAiConversation, deleteLuxiaAiConversations, getLuxiaAiConversation, LUXIA_AI_WORKSPACE_AVAILABLE, LuxiaAiWorkspacePage, renameLuxiaAiConversation, setHomeLuxiaAiConversation, useLuxiaAiConversations } from "@/app/features/luxia-ai";
import { ExplorePage } from "@/app/features/explore/ExplorePage";
import { useExploreFeed } from "@/app/features/explore/useExploreFeed";
import type { ExploreAction, ExploreContentSectionId, ExploreReturnTo, ExploreSectionId } from "@/app/features/explore/types";
import { getExplorePath, parseExplorePath, type ExplorePathSection } from "@/app/features/project/projectPaths";
import {
  SharedReviewPage,
  VidgetInboxPage,
  serializeVidgetInboxQuery,
  parseVidgetInboxQueryFromSearch,
  vidgetInboxQueryFromPartial,
  type VidgetInboxQuery,
  type VidgetInboxRefinePayload,
} from "@/app/features/vidget-inbox";
import { parseSharedReviewShareIdFromPath } from "@/app/features/project/projectPaths";
import { parseLuxiaRelativeTimestamp } from "@/app/features/project-overview/projectOverviewPreview";
import { LUXIA_PAGE_INTRO } from "@/app/components/LuxiaPageHeader";
import {
  makeResponseConfidenceDemoMessages,
} from "@/app/features/constellation-settings/responseConfidence";
import { LX } from "@/app/features/active-data-tables/tokens";
import { Button } from "@/app/components/ui/button";
import { cn } from "@/app/components/ui/utils";
import {
  LUXIA_DIALOG_CLOSE_ON_DARK_CLASS,
  STRUCTURED_MODAL_DARK_CHROME_STYLE,
} from "@/app/features/shared/structuredModalChrome";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/app/components/ui/alert-dialog";
import { Label } from "@/app/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/app/components/ui/radio-group";
import { SearchableSelect } from "@/app/components/ui/searchable-select";
import {
  X,
} from "lucide-react";
import {
  LeftNav,
  SIDEBAR_WIDTH_EXPANDED,
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_SECONDARY_WIDTH,
  LEFT_NAV_COLLAPSED_STORAGE_KEY,
  LEFT_NAV_MOBILE_BREAKPOINT,
  SIDEBAR_ID,
} from "@/app/features/navigation/LeftNav";

import {
  getConstellationSourceLabel,
  ConstellationSourceBadge,
  type Chat,
  type ChatScope,
  type Constellation,
  type Message,
  type NewChatPayload,
  type Project,
} from "@/app/app-sections/appSectionShared";
import { PageHeader } from "@/app/app-sections/ChatHeaderSection";
import { DeleteChatDialog } from "@/app/app-sections/ChatDialogs";
import { LuxiaAiRenameDialog } from "@/app/features/luxia-ai/LuxiaAiDeleteDialog";
import { KnowledgeChangeNotice, type KnowledgeNotice } from "@/app/features/chat-context/KnowledgeChangeNotice";
import type { HomeProjectChatController } from "@/app/features/home/HomeProjectChat";
import { NEW_CHAT_TITLE, titleFromQuestion, uniqueTitle, validateChatTitle } from "@/app/features/chat/chatTitles";
import {
  luxiaHistory,
  luxiaHistoryDeltaFromSettled,
  markLuxiaHistorySettled,
  readLuxiaHistoryMeta,
} from "@/app/features/navigation/navigationHistory";
import { ChatFinderOverlay } from "@/app/features/chat-finder/ChatFinderOverlay";
import type { FinderChat } from "@/app/features/chat-finder/chatQuery";
import { LUXIA_PAGE_HEADER_ACTION } from "@/app/components/LuxiaPageHeader";
import { PanelLeftOpen, PanelRightOpen, Search as SearchIcon } from "lucide-react";
import { PromptComposer, type ComposerTool } from "@/app/app-sections/ChatComposerSection";
import {
  VERIFAI_COMMAND,
  VerifaiChatActionsContext,
  VerifaiComposerIndicator,
  VerifyReviewModal,
  canRunVerifaiReview,
  useVerifaiFollowUp,
  answerReviewFollowUp,
  getVerifaiFollowUp,
  getVerifaiReview,
  setVerifaiFollowUp,
  startVerifaiReview,
  type VerifaiChatActions,
  type VerifaiLaunchContext,
  type VerifaiStartInput,
} from "@/app/features/verifai";
import { VerifaiToolPage, type VerifaiToolConstellation, type VerifaiToolProject } from "@/app/features/verifai/tool/VerifaiToolPage";
import { getLuxiaAiPath, getVerifaiHistoryPath, getVerifaiReviewPath, getVerifaiToolPath, type VerifaiToolView } from "@/app/features/project/projectPaths";
import { ShieldCheck } from "lucide-react";
import { resolveNewChatKnowledge } from "@/app/features/chat/newChatKnowledge";
import { ComposerContextRow, type KnowledgeContextOption, type ProjectContextOption } from "@/app/features/chat-context/ComposerContextRow";
import { FIRST_TIME_DEMO_USER_ID, rememberPrototypeUserId, restorePrototypeUserId } from "@/app/features/permissions/currentUser";
import {
  AICard,
  ChatTabBar,
  DateSeparator,
  EmptyState,
  UserBubble,
} from "@/app/app-sections/ChatContentSection";
import { ConstellationSidebar } from "@/app/app-sections/ConstellationSidebarSection";
import { presentSeed } from "@/app/features/demo/presentationDataset";

function getProjectConstellations(
  projectId: string,
  catalog: Constellation[] = CONSTELLATIONS,
) {
  return catalog.filter((c) => c.projectId === projectId);
}

function applyConstellationNameOverrides(
  constellations: Constellation[],
  settingsById: Record<string, ConstellationSettingsRecord>,
): Constellation[] {
  return constellations.map((item) => {
    const settings = settingsById[item.id];
    if (!settings?.name) return item;
    return {
      ...item,
      label: settings.name,
      description: settings.description || item.description,
    };
  });
}

function homeProjectsAsSelectOptions(
  projects: readonly HomeProjectCard[],
): Project[] {
  return projects.map((project) => ({
    id: project.id,
    label: project.name,
  }));
}

function syncProjectNameInSettingsById(
  prev: Record<string, ConstellationSettingsRecord>,
  projectId: string,
  projectName: string,
): Record<string, ConstellationSettingsRecord> {
  let changed = false;
  const next = { ...prev };
  for (const [id, record] of Object.entries(next)) {
    if (record.projectId === projectId && record.projectName !== projectName) {
      next[id] = { ...record, projectName };
      changed = true;
    }
  }
  return changed ? next : prev;
}

function withLiveProjectNameOnSettingsRecord(
  record: ConstellationSettingsRecord,
  projects: readonly HomeProjectCard[],
): ConstellationSettingsRecord {
  const projectName = getProjectNameById(record.projectId, projects);
  return record.projectName === projectName ? record : { ...record, projectName };
}

function resolveChatConstellation(
  chat: Chat | undefined,
  catalog: Constellation[] = CONSTELLATIONS,
): Constellation | undefined {
  if (chat?.chatType === "constellation" && chat.constellationId) {
    const exact = catalog.find((c) => c.id === chat.constellationId);
    if (exact) {
      if (chat.projectId && exact.projectId !== chat.projectId) {
        console.warn(
          `[Luxia] Constellation "${chat.constellationId}" belongs to "${exact.projectId}", not chat project "${chat.projectId}".`,
        );
        return undefined;
      }
      return exact;
    }
    console.warn(
      `[Luxia] Constellation "${chat.constellationId}" not found for chat "${chat.id}". Preserving unavailable state.`,
    );
    return undefined;
  }
  return undefined;
}

const CONSTELLATIONS: Constellation[] = CANONICAL_CONSTELLATIONS.map((item) => ({
  id: item.id,
  label: item.name,
  type: item.type,
  projectId: item.projectId,
  description: item.description,
}));

/** Home inline Project Chat pointer (see `homeSessions`). */
type HomeProjectSession = {
  chatId: string | null;
  knowledge: { kind: "constellation" | "galaxy"; id: string } | null;
  /** Unsent question before a chat exists (afterwards the chat's own draft is used). */
  draft: string;
  /** "New conversation": the next message starts a NEW chat in this scope (also for Galaxy). */
  fresh?: boolean;
};

const INITIAL_CHATS: Chat[] = presentSeed([
  { id: "chat-01", label: "Chat name 01", chatType: "constellation", projectId: "project-01", constellationId: "con1", pinned: true },
  { id: "chat-02", label: "Chat name 02", chatType: "constellation", projectId: "project-01", constellationId: "con2" },
  { id: "chat-03", label: "Chat name 03", chatType: "constellation", projectId: "project-01", constellationId: "con3" },
  { id: "chat-04", label: "Chat name 04", chatType: "constellation", projectId: "project-01", constellationId: "con4", pinned: true },
  { id: "chat-05", label: "Chat name 05", chatType: "constellation", projectId: "project-01", constellationId: "con5" },
  { id: "chat-06", label: "Chat name 06", chatType: "constellation", projectId: "project-02", constellationId: "con6" },
  { id: "chat-07", label: "Chat name 07", chatType: "constellation", projectId: "project-02", constellationId: "con7" },
  { id: "chat-08", label: "Chat name 08", chatType: "constellation", projectId: "project-02", constellationId: "con8" },
  { id: "chat-09", label: "Chat name 09", chatType: "constellation", projectId: "project-03", constellationId: "con9" },
  { id: "chat-10", label: "Chat name 10", chatType: "constellation", projectId: "project-03", constellationId: "con10" },
  { id: "chat-11", label: "Chat name 11", chatType: "constellation", projectId: "project-04", constellationId: "con11" },
  { id: "chat-12", label: "Chat name 12", chatType: "constellation", projectId: "project-04", constellationId: "con14" },
  { id: "chat-13", label: "Chat name 13", chatType: "constellation", projectId: "project-05", constellationId: "con15" },
  { id: "chat-14", label: "Chat name 14", chatType: "constellation", projectId: "project-06", constellationId: "con17" },
  { id: "chat-15", label: "Chat name 15", chatType: "constellation", projectId: "project-06", constellationId: "con18" },
  { id: "chat-16", label: "Chat name 16", chatType: "constellation", projectId: "project-06", constellationId: "con19" },
  { id: "chat-17", label: "Chat name 17", chatType: "constellation", projectId: "project-06", constellationId: "con20" },
  { id: "chat-18", label: "Chat name 18", chatType: "constellation", projectId: "project-06", constellationId: "con21" },
  { id: "chat-19", label: "Chat name 19", chatType: "constellation", projectId: "project-06", constellationId: "con22" },
  { id: "chat-20", label: "Chat name 20", chatType: "constellation", projectId: "project-06", constellationId: "con23" },
  { id: "chat-21", label: "Chat name 21", chatType: "constellation", projectId: "project-06", constellationId: "con24" },
  { id: "chat-22", label: "Chat name 22", chatType: "constellation", projectId: "project-06", constellationId: "con25" },
  { id: "chat-23", label: "Chat name 23", chatType: "constellation", projectId: "project-06", constellationId: "con26" },
  { id: "galaxy-01", label: "Galaxy name 01", chatType: "galaxy", projectId: "project-01" },
  { id: "galaxy-02", label: "Galaxy name 02", chatType: "galaxy", projectId: "project-02", pinned: true },
  { id: "galaxy-03", label: "Galaxy name 03", chatType: "galaxy", projectId: "project-03" },
  { id: "galaxy-04", label: "Galaxy name 04", chatType: "galaxy", projectId: "project-04" },
  { id: "galaxy-05", label: "Galaxy name 05", chatType: "galaxy", projectId: "project-05" },
  { id: "galaxy-06", label: "Galaxy name 06", chatType: "galaxy", projectId: "project-06" },
]);

function makePrototypeMessages(chatId: string, chatLabel: string): Message[] {
  return makeResponseConfidenceDemoMessages(chatId, chatLabel);
}

const INITIAL_MESSAGES: Record<string, Message[]> = Object.fromEntries(
  INITIAL_CHATS
    .filter((chat) => chat.chatType === "constellation")
    .map((chat) => [chat.id, makePrototypeMessages(chat.id, chat.label)]),
);

const DEFAULT_ACTIVE_CHAT_ID = "chat-01";
const PROJECT_NAME_FALLBACK = "Project name 01";

function findGalaxyChatForProject(
  projectId: string,
  chatList: readonly Chat[],
  projects: readonly HomeProjectCard[] = HOME_PROJECTS,
): Chat | undefined {
  const galaxyId = projects.find((entry) => entry.id === projectId)?.galaxyId
    ?? chatList.find((chat) => chat.chatType === "galaxy" && chat.projectId === projectId)?.id
    ?? INITIAL_CHATS.find((chat) => chat.chatType === "galaxy" && chat.projectId === projectId)?.id;
  if (!galaxyId) return undefined;
  return chatList.find((chat) => chat.id === galaxyId && chat.chatType === "galaxy")
    ?? INITIAL_CHATS.find((chat) => chat.id === galaxyId && chat.chatType === "galaxy");
}

function findChatById(chatId: string, chatList: readonly Chat[]): Chat | undefined {
  return chatList.find((chat) => chat.id === chatId)
    ?? INITIAL_CHATS.find((chat) => chat.id === chatId);
}

type LuxiaAppView =
  | "home"
  | "chat"
  | "project"
  | "constellation-create"
  | "constellation-settings"
  | "galaxy-settings"
  | "project-members"
  | "project-vidgets"
  | "project-pipelines"
  | "pipeline-detail"
  | "pipeline-run-detail"
  | "vidget-inbox"
  | "vidget-settings"
  | "organization-users"
  | "organization-user"
  | "access-levels"
  | "access-level"
  | "data-sources"
  | "data-source-settings"
  | "admin-pipelines"
  | "writing-assistant"
  | "tools"
  | "verifai-tool"
  | "luxia-ai"
  | "explore"
  | "shared-review";

/**
 * Home's browse views (normal Home, Chats & Galaxies history, Projects) are separate history
 * entries at "/": the view lives in `history.state.browse`, so Back/Forward and refresh restore it.
 */
function readHomeBrowseFromState(state: unknown): HomeBrowseMode {
  const browse = state && typeof state === "object" ? (state as { browse?: unknown }).browse : undefined;
  return browse === "your-work" || browse === "projects" || browse === "pinned-projects" || browse === "galaxies" || browse === "dashboards" || browse === "vidgets"
    ? browse
    : "overview";
}
function homeHistoryState(browse: HomeBrowseMode) {
  return browse === "overview" ? { luxiaView: "home" } : { luxiaView: "home", browse };
}

function readInitialShellFromLocation(): {
  appView: LuxiaAppView;
  activeProjectId: string | null;
  activeChat: string;
  projectBrowseMode: ProjectOverviewBrowseMode;
  settingsConstellationId: string | null;
  settingsCapabilityPath: string | null;
  settingsSection: ConstellationSettingsSectionId;
  accessLevelId: string | null;
  organizationUserId: string | null;
  dataSourceSettingsId: string | null;
  sharedReviewShareId: string | null;
  exploreSection: ExplorePathSection | null;
  exploreSlug: string | null;
  /** Refresh / direct URL to restore with `applyPath` once signed in (null = Home). */
  restorePath?: string | null;
} {
  const defaults = {
    appView: "home" as LuxiaAppView,
    activeProjectId: null as string | null,
    activeChat: DEFAULT_ACTIVE_CHAT_ID,
    projectBrowseMode: "overview" as ProjectOverviewBrowseMode,
    settingsConstellationId: null as string | null,
    settingsCapabilityPath: null as string | null,
    settingsSection: "general" as ConstellationSettingsSectionId,
    accessLevelId: null as string | null,
    organizationUserId: null as string | null,
    dataSourceSettingsId: null as string | null,
    sharedReviewShareId: null as string | null,
    exploreSection: null as ExplorePathSection | null,
    exploreSlug: null as string | null,
  };

  if (typeof window === "undefined") {
    return defaults;
  }

  // External shared review must survive refresh so recipients can open the link.
  const sharedReviewShareId = parseSharedReviewShareIdFromPath(window.location.pathname);
  if (sharedReviewShareId) {
    luxiaHistory.replace(
      { luxiaView: "shared-review", shareId: sharedReviewShareId },
      "",
      getSharedReviewPath(sharedReviewShareId),
    );
    return {
      ...defaults,
      appView: "shared-review",
      sharedReviewShareId,
    };
  }

  // Explore Luxia pages survive a refresh (approved exception), keeping any query string.
  // Only for plain URLs: auth-entry query params (invite, reset…) keep their own handling below.
  const explore = parseExplorePath(window.location.pathname);
  if (explore && readAuthLocationEntry().kind === "signin") {
    return { ...defaults, appView: "explore", exploreSection: explore.section, exploreSlug: explore.slug };
  }

  // Refresh / direct URL: the URL is kept and restored once the user is
  // signed in (`applyPath` + its access guards run then, against the signed-in user). The entry
  // is only re-stamped in place with history metadata — no new entry, nothing invented.
  // Auth-entry query params (invite / account / session / reset / workspace) keep their own
  // handling: they live on "/" and must survive until LoginPage / bootstrapPrototypeSignedIn
  // consume them; clearAuthSearchParams removes them afterwards.
  const authEntry = readAuthLocationEntry();
  if (authEntry.kind === "signin") {
    const { pathname, search } = window.location;
    const keep = window.history.state && typeof window.history.state === "object" ? window.history.state : {};
    // "/home" aliases normalise to "/" as before; every other path stays as requested.
    const url = isHomePath(pathname) ? `/${search}` : `${pathname}${search}${window.location.hash}`;
    // A refresh keeps the SAME entry (tab, index and key travel with it); only an unstamped
    // entry (direct URL, new tab, external arrival) or a normalised URL is rewritten.
    const sameUrl = url === `${pathname}${search}${window.location.hash}`;
    if (!(sameUrl && readLuxiaHistoryMeta(window.history.state))) luxiaHistory.replace(keep, "", url);
    return isHomePath(pathname) ? defaults : { ...defaults, restorePath: `${pathname}${search}` };
  }
  const search = window.location.search;
  luxiaHistory.replace({ luxiaView: "home" }, "", `/${search}`);
  return defaults;
}

const INITIAL_SHELL = readInitialShellFromLocation();

const INSPECTOR_NARROW_BREAKPOINT = 1280;
const INSPECTOR_WIDTH_DEFAULT = 288;
const INSPECTOR_WIDTH_MIN = 260;
const INSPECTOR_WIDTH_HARD_MAX = 360;
const CHAT_MIN_USABLE_WIDTH = 480;

const GALAXY_WIDTH_DEFAULT = 360;
const GALAXY_WIDTH_MIN = 340;
const GALAXY_WIDTH_PREFERRED_LARGE = 380;
const GALAXY_WIDTH_HARD_MAX = 420;
const GALAXY_WIDTH_LARGE_BREAKPOINT = 1440;
const GALAXY_OUTER_CHROME = GALAXY_PANEL_OUTER_GAP * 2;
const GALAXY_NARROW_BREAKPOINT = 1280;

function readLeftNavCollapsedPreference(): boolean {
  try {
    const stored = localStorage.getItem(LEFT_NAV_COLLAPSED_STORAGE_KEY);
    // No choice stored yet: on tablet widths (below 1024px; phones use the drawer) start with the
    // collapsed rail, so the page keeps its width. A stored choice is always respected.
    // Refined R (preview c, d, e · N6): the rail is the default below 1280px, so 1024 keeps two columns.
    const railBelow = isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout()) ? 1280 : 1024;
    if (stored === null) return typeof window !== "undefined" && window.innerWidth < railBelow;
    return stored === "true";
  } catch {
    return false;
  }
}

function clampInspectorWidth(width: number, viewportWidth: number, leftNavWidth: number) {
  const maxByChat = Math.max(
    INSPECTOR_WIDTH_MIN,
    viewportWidth - leftNavWidth - CHAT_MIN_USABLE_WIDTH,
  );
  const maxByViewportShare = Math.floor(viewportWidth * 0.26);
  const maxWidth = Math.min(INSPECTOR_WIDTH_HARD_MAX, maxByViewportShare, maxByChat);
  return Math.max(INSPECTOR_WIDTH_MIN, Math.min(maxWidth, width));
}

function preferredGalaxyWidth(viewportWidth: number) {
  return viewportWidth >= GALAXY_WIDTH_LARGE_BREAKPOINT
    ? GALAXY_WIDTH_PREFERRED_LARGE
    : GALAXY_WIDTH_DEFAULT;
}

function clampGalaxyWidth(width: number, viewportWidth: number, leftNavWidth: number) {
  const maxByChat = Math.max(
    GALAXY_WIDTH_MIN,
    viewportWidth - leftNavWidth - CHAT_MIN_USABLE_WIDTH - GALAXY_OUTER_CHROME,
  );
  const maxByViewportShare = Math.floor(viewportWidth * 0.31);
  const maxWidth = Math.min(GALAXY_WIDTH_HARD_MAX, maxByViewportShare, maxByChat);
  return Math.max(GALAXY_WIDTH_MIN, Math.min(maxWidth, width));
}

function ChatTypeOption({
  id,
  value,
  title,
  description,
  selected,
}: {
  id: string;
  value: ChatScope;
  title: string;
  description: string;
  selected: boolean;
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-[12px] border px-3.5 py-3 transition-[border-color,background-color,box-shadow] outline-none"
      style={{
        borderColor: selected ? LX.secondary : LX.border,
        background: selected ? LX.state.secondary08 : LX.surface,
        boxShadow: selected ? `0 0 0 3px ${LX.state.secondary04}` : "none",
      }}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" aria-label={title} />
      <span className="min-w-0">
        <span className="block luxia-type-body-dense-strong leading-5" style={{ color: LX.primary }}>{title}</span>
        <span className="block luxia-type-caption leading-4 mt-0.5" style={{ color: LX.textMuted }}>{description}</span>
      </span>
    </label>
  );
}

function NewChatModal({
  onCreate,
  onClose,
  lockedProjectId,
  question,
  constellations,
  projects,
}: {
  onCreate: (payload: NewChatPayload) => void;
  onClose: () => void;
  lockedProjectId?: string | null;
  question?: string;
  constellations: Constellation[];
  projects: Project[];
}) {
  const [chatType, setChatType] = useState<ChatScope>("constellation");
  const [projectId, setProjectId] = useState(lockedProjectId ?? projects[0]?.id ?? "");
  const [constellationId, setConstellationId] = useState("");

  useEffect(() => {
    if (lockedProjectId) setProjectId(lockedProjectId);
  }, [lockedProjectId]);

  useEffect(() => {
    if (projects.some((project) => project.id === projectId)) return;
    setProjectId(lockedProjectId ?? projects[0]?.id ?? "");
  }, [lockedProjectId, projectId, projects]);

  const projectConstellations = useMemo(
    () => constellations.filter((c) => c.projectId === projectId),
    [constellations, projectId],
  );

  const projectOptions = useMemo(
    () => projects.map((project) => ({
      value: project.id,
      label: project.label,
      content: (
        <span className="truncate" style={{ color: "var(--luxia-text-project-title)" }}>
          {project.label}
        </span>
      ),
    })),
    [projects],
  );

  const constellationOptions = useMemo(
    () => projectConstellations.map((constellation) => ({
      value: constellation.id,
      label: constellation.label,
      content: (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{constellation.label}</span>
          <ConstellationSourceBadge type={constellation.type} />
        </span>
      ),
    })),
    [projectConstellations],
  );

  useEffect(() => {
    if (chatType !== "constellation") return;
    setConstellationId((current) => {
      if (current && projectConstellations.some((c) => c.id === current)) return current;
      return projectConstellations[0]?.id ?? "";
    });
  }, [chatType, projectConstellations]);

  const canCreate = chatType === "galaxy"
    ? Boolean(projectId)
    : Boolean(projectId && constellationId);

  function handleCreate() {
    if (!canCreate) return;
    onCreate({
      chatType,
      projectId,
      constellationId: chatType === "constellation" ? constellationId : undefined,
    });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (document.querySelector("[data-searchable-select-open='true']")) return;
      onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "rgba(16,5,32,0.35)", backdropFilter: "blur(4px)" }} />
      <div
        className="relative flex w-full max-w-[500px] flex-col rounded-[20px] overflow-hidden"
        style={{ maxHeight: "min(88vh, 760px)", background: "white", boxShadow: LX.shadow.dialog }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-chat-title"
        data-guide-dialog="create-chat"
      >
        <div
          className="flex flex-shrink-0 items-start justify-between px-7 pt-5 pb-4"
          style={STRUCTURED_MODAL_DARK_CHROME_STYLE}
        >
          <div>
            <h2 id="new-chat-title" className="luxia-type-title-modal mb-1 text-[var(--luxia-text-inverse)]">
              Create Chat
            </h2>
            <p className="luxia-type-body-dense text-[var(--luxia-purple-10)]">
              {lockedProjectId && isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout())
                ? "Choose a chat type to start a new conversation."
                : "Choose a chat type and project to start a new conversation."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full outline-none transition-opacity",
              LUXIA_DIALOG_CLOSE_ON_DARK_CLASS,
            )}
            aria-label="Close create chat dialog"
          >
            <X size={13} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical px-7 pb-5 space-y-5">
          {question ? (
            <section data-new-chat-question="" className="pt-5">
              <p className="mb-2 luxia-type-overline-form" style={{ color: LX.textMuted }}>
                Your question
              </p>
              <p
                className="whitespace-pre-wrap break-words rounded-[12px] px-3.5 py-2.5 luxia-type-body-dense"
                style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: LX.primary }}
              >
                {question}
              </p>
              <p className="mt-2 luxia-type-metadata" style={{ color: LX.textMuted }}>
                It will be ready to send in the new Chat.
              </p>
            </section>
          ) : null}
          <section>
            <Label className="mb-2 block luxia-type-overline-form" style={{ color: LX.textMuted }}>
              Chat Type
            </Label>
            <RadioGroup
              value={chatType}
              onValueChange={(value) => setChatType(value as ChatScope)}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              <ChatTypeOption
                id="chat-type-galaxy"
                value="galaxy"
                title="Galaxy"
                description={isCoreUxPreview() ? "All knowledge you can access in this Project" : "Whole project knowledge"}
                selected={chatType === "galaxy"}
              />
              <ChatTypeOption
                id="chat-type-constellation"
                value="constellation"
                title="Constellation"
                description="Specific knowledge source"
                selected={chatType === "constellation"}
              />
            </RadioGroup>
          </section>

          <section>
            <Label htmlFor="create-chat-project" className="mb-2 block luxia-type-label-form" style={{ color: LX.primary }}>
              Project
            </Label>
              {lockedProjectId && isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout()) ? (
                <p id="create-chat-project" className="luxia-type-body-dense-strong" style={{ color: LX.primary }} data-create-chat-project-fixed="">
                  {projectOptions.find((option) => option.value === projectId)?.label ?? ""}
                </p>
              ) : (
              <SearchableSelect
                id="create-chat-project"
                value={projectId}
                onValueChange={setProjectId}
                options={projectOptions}
                placeholder="Search or select a project"
                emptyText="No projects found"
                noResultsText="No projects found"
                disabled={Boolean(lockedProjectId)}
              />
              )}
              {lockedProjectId ? (
                <p className="mt-2 luxia-type-metadata" style={{ color: LX.textMuted }}>
                  This Chat is scoped to the current Project.
                </p>
              ) : null}
            {chatType === "galaxy" ? (
              <p className="mt-2 luxia-type-metadata" style={{ color: LX.textMuted }}>
                Galaxy automatically uses the available constellations inside the selected project.
              </p>
            ) : null}
          </section>

          {chatType === "constellation" ? (
            <section>
              <Label htmlFor="create-chat-constellation" className="mb-2 block luxia-type-label-form" style={{ color: LX.primary }}>
                Constellation
              </Label>
              <SearchableSelect
                id="create-chat-constellation"
                value={constellationId}
                onValueChange={setConstellationId}
                options={constellationOptions}
                placeholder={projectConstellations.length === 0
                  ? "No constellations available"
                  : "Search or select a constellation"}
                emptyText="No constellations available"
                noResultsText="No constellations found"
                disabled={projectConstellations.length === 0}
              />
              {projectConstellations.length === 0 ? (
                <p className="mt-2 luxia-type-metadata" style={{ color: LX.textMuted }}>
                  This project has no constellations yet.
                </p>
              ) : null}
            </section>
          ) : null}
        </div>

        <div className="flex-shrink-0 flex items-center justify-end gap-2.5 px-7 py-4" style={{ borderTop: `1px solid ${LX.border}` }}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="primary" disabled={!canCreate} onClick={handleCreate}>
            Create Chat
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [chats, setChats] = useState<Chat[]>(INITIAL_CHATS);
  /**
   * Saved Chats only. Drafts (prepared by a Constellation switch, no message yet) are left out of
   * EVERY list, count, search, metric and history built from this; the first message promotes a
   * draft (same id). Use `chats` only to resolve a Chat by id (e.g. the open draft).
   */
  const persistedChats = useMemo(() => chats.filter((c) => !c.draft), [chats]);
  const [activeChat, setActiveChat] = useState(INITIAL_SHELL.activeChat);
  const [chatMessages, setChatMessages] = useState<Record<string, Message[]>>(INITIAL_MESSAGES);
  /** Unsent composer text, one per Chat — never shared across Chats or Projects. */
  const [draftsByChatId, setDraftsByChatId] = useState<Record<string, string>>({});
  const [language, setLanguage] = useState("EN");
  const [assistantMode, setAssistantMode] = useState("Luxia");
  /** VerifAI: the Chat the Verify Review modal was opened from (null = closed). */
  const [verifaiLaunch, setVerifaiLaunch] = useState<VerifaiLaunchContext | null>(null);
  /** Bumped to move focus to the composer (e.g. after "Ask Luxia" on a finding). */
  const [composerFocusNonce, setComposerFocusNonce] = useState(0);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  /**
   * Pending new Chat: the Project (when known) and the unsent question only.
   * No Chat record exists until knowledge is chosen and passes the access guards.
   */
  const [pendingNewChat, setPendingNewChat] = useState<{ projectId: string | null; draft: string } | null>(null);
  /** Transient in-conversation notice after a knowledge change (UI only; never a message). */
  const [knowledgeNotice, setKnowledgeNotice] = useState<KnowledgeNotice | null>(null);
  /**
   * Home inline Project Chat: per Project, WHICH real chat Home shows (or the chosen knowledge
   * and an unsent question before the first message creates it). Chats, messages and drafts
   * themselves stay in the shared chat state above.
   */
  const [homeSessions, setHomeSessions] = useState<Record<string, HomeProjectSession>>({});
  const [homeNotice, setHomeNotice] = useState<{ projectId: string; notice: KnowledgeNotice } | null>(null);
  /** Chats still called "New chat": their first question becomes the title (never after a rename). */
  // A ref (not state): a chat can be created and sent to in the same event (Home first message).
  const autoTitleChatIdsRef = useRef<Set<string>>(new Set());
  /** Real activity in this session (opened or a message sent), used for Home recency. */
  const [chatActivityAt, setChatActivityAt] = useState<Record<string, number>>({});
  /**
   * Chats created in this browser session by the current demo identity. NOT ownership data:
   * chats have no owner field yet; this only gates the NEW Home rename entry point.
   */
  const createdThisSessionRef = useRef<Record<string, Set<string>>>({});
  const newChatLockedProjectId = pendingNewChat?.projectId ?? null;
  const newChatQuestion = pendingNewChat?.draft ?? "";
  /** Overlay Chat Finder (Find chats) open state; focus returns to the opener on close. */
  const [chatFinderOpen, setChatFinderOpen] = useState(false);
  const chatFinderOpenerRef = useRef<HTMLElement | null>(null);
  /** When each Chat was last opened in this session (Finder "Recent" order). */
  const lastOpenedAtRef = useRef<Record<string, number>>({});
  /** Chat awaiting delete confirmation (sidebar Chats actions). */
  const [pendingDeleteChatId, setPendingDeleteChatId] = useState<string | null>(null);
  /** [chats bulk delete] ids awaiting the one confirmation, and the sidebar's completion callback. */
  const [pendingBulkChatDelete, setPendingBulkChatDelete] = useState<{ ids: string[]; done: (failedIds: string[]) => void } | null>(null);
  /** Closed tabs: hidden from the open capsules but kept (messages, knowledge) and reopenable. */
  const [closedChatIds, setClosedChatIds] = useState<ReadonlySet<string>>(() => new Set());
  /**
   * Refined R (preview c, d, e): Chat Tabs show the chats the user actually opened (this session), not
   * every chat in the Project. Pinned chats keep their tab; the Galaxy has a tab only once opened. Closing a tab
   * still goes through `closedChatIds`; opening the chat again brings the tab back.
   */
  const [openedChatIds, setOpenedChatIds] = useState<ReadonlySet<string>>(
    () => new Set(INITIAL_SHELL.appView === "chat" && INITIAL_SHELL.activeChat ? [INITIAL_SHELL.activeChat] : []),
  );
  const tabsFollowOpened = isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout());
  const refinedChatUx = tabsFollowOpened;
  const keepsTab = (chat: { id: string; pinned?: boolean; chatType?: string }) =>
    !tabsFollowOpened || openedChatIds.has(chat.id) || Boolean(chat.pinned);
  /** Deleted Chats, including seeded ones, never reappear during this session. */
  const [deletedChatIds, setDeletedChatIds] = useState<ReadonlySet<string>>(() => new Set());
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [projectManageMode, setProjectManageMode] = useState<ProjectManageMode | null>(null);
  const [projectManageId, setProjectManageId] = useState<string | null>(null);
  const [appView, setAppView] = useState<LuxiaAppView>(INITIAL_SHELL.appView);
  /** Explore Luxia section from the URL (null: the first visible section). */
  const [exploreSection, setExploreSection] = useState<ExplorePathSection | null>(INITIAL_SHELL.exploreSection);
  /** VerifAI Tool: workspace (new review, or the review shown) or Review History. */
  const [verifaiToolView, setVerifaiToolView] = useState<VerifaiToolView>("workspace");
  const [verifaiToolReviewId, setVerifaiToolReviewId] = useState<string | null>(null);
  /** Luxia AI workspace: the open conversation (null = a new one). */
  const [luxiaAiConversationId, setLuxiaAiConversationId] = useState<string | null>(null);
  /** One entry's full page (its slug) in the current section, or null. */
  const [exploreSlug, setExploreSlug] = useState<string | null>(INITIAL_SHELL.exploreSlug);
  /** Where an entry page was opened from, for its Back link (null: its own section). */
  const [exploreReturnTo, setExploreReturnTo] = useState<ExploreReturnTo | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(INITIAL_SHELL.activeProjectId);
  const [projectBrowseMode, setProjectBrowseMode] = useState<ProjectOverviewBrowseMode>(
    INITIAL_SHELL.projectBrowseMode,
  );
  const [settingsConstellationId, setSettingsConstellationId] = useState<string | null>(
    INITIAL_SHELL.settingsConstellationId,
  );
  const [settingsCapabilityPath, setSettingsCapabilityPath] = useState<string | null>(
    INITIAL_SHELL.settingsCapabilityPath,
  );
  const [settingsSection, setSettingsSection] = useState<ConstellationSettingsSectionId>(
    INITIAL_SHELL.settingsSection,
  );
  const [galaxySettingsSection, setGalaxySettingsSection] = useState<GalaxySettingsSectionId>("general");
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const [accountSettingsSection, setAccountSettingsSection] = useState<AccountSettingsSectionId>("profile");
  const [galaxySettingsFocusHeadingToken, setGalaxySettingsFocusHeadingToken] = useState(0);
  const [galaxySettingsById, setGalaxySettingsById] = useState<
    Record<string, GalaxySettingsRecord>
  >({});
  const [settingsFocusHeadingToken, setSettingsFocusHeadingToken] = useState(0);
  const [accessLevelId, setAccessLevelId] = useState<string | null>(
    INITIAL_SHELL.accessLevelId,
  );
  const [organizationUserId, setOrganizationUserId] = useState<string | null>(
    INITIAL_SHELL.organizationUserId,
  );
  const [organizationUsersState, setOrganizationUsersState] = useState<OrganizationUser[]>(
    () => ORGANIZATION_USERS.map((user) => ({ ...user })),
  );
  const [inviteOrganizationUserOpen, setInviteOrganizationUserOpen] = useState(false);
  const [dataSourceSettingsId, setDataSourceSettingsId] = useState<string | null>(
    INITIAL_SHELL.dataSourceSettingsId,
  );
  const [dataSourceSettingsFocus, setDataSourceSettingsFocus] = useState<
    DataSourceSettingsFocusSection | null
  >(null);
  const [constellationSettingsById, setConstellationSettingsById] = useState<
    Record<string, ConstellationSettingsRecord>
  >(() => {
    const map: Record<string, ConstellationSettingsRecord> = {};
    for (const record of CONSTELLATION_SETTINGS_RECORDS) {
      map[record.id] = cloneConstellationSettingsRecord(record);
    }
    return map;
  });
  const [accessLevelsState, setAccessLevelsState] = useState(() =>
    ACCESS_LEVELS.map((level) => cloneAccessLevel(level)),
  );
  const [dataSourcesState, setDataSourcesState] = useState(() =>
    DATA_SOURCE_CATALOG.map((source) => ({ ...source })),
  );
  const [dataSourceCreationOpen, setDataSourceCreationOpen] = useState(false);
  const [constellationCreateExistingSourceId, setConstellationCreateExistingSourceId] =
    useState<string | null>(null);
  const [dataSourceHandoff, setDataSourceHandoff] = useState<{
    sourceId: string;
    kind: "create" | "connect";
  } | null>(null);
  const [projectMembershipsState, setProjectMembershipsState] = useState(() =>
    PROJECT_MEMBERSHIPS.map((membership) => ({ ...membership })),
  );
  const [vidgetsState, setVidgetsState] = useState(() => SEED_VIDGETS.map(cloneVidget));
  const [vidgetId, setVidgetId] = useState<string | null>(null);
  const [pipelineId, setPipelineId] = useState<string | null>(null);
  const [pipelineRunId, setPipelineRunId] = useState<string | null>(null);
  const [pipelineRunFocusTaskKey, setPipelineRunFocusTaskKey] = useState<
    string | null
  >(null);
  const [pipelinesState, setPipelinesState] = useState<ProjectPipelineRecord[]>(() => {
    const seeded = SEED_PROJECT_PIPELINES.map((item) => ({
      ...item,
      enabledActions: { ...item.enabledActions },
    }));
    const admin = getAdminPipelinesSnapshot();
    return mergeAdminIntoCustomerPipelines(seeded, admin.mappings);
  });
  const [pipelineRunsState, setPipelineRunsState] = useState<PipelineRunRecord[]>(() =>
    SEED_PIPELINE_RUNS.map((item) => ({ ...item })),
  );
  const [pipelineTasksState, setPipelineTasksState] = useState<PipelineTaskRecord[]>(() =>
    SEED_PIPELINE_TASKS.map((item) => ({
      ...item,
      upstreamKeys: [...item.upstreamKeys],
    })),
  );
  const [pipelineVariablesState, setPipelineVariablesState] = useState<
    PipelineVariableRecord[]
  >(() => {
    const seeded = SEED_PIPELINE_VARIABLES.map((item) => ({
      ...item,
      allowedValues: item.allowedValues ? [...item.allowedValues] : undefined,
    }));
    const admin = getAdminPipelinesSnapshot();
    return mergeAdminIntoCustomerVariables(
      seeded,
      admin.mappings,
      admin.variables,
    );
  });
  const [vidgetInboxSessionId, setVidgetInboxSessionId] = useState<string | null>(null);
  const [vidgetInboxSearch, setVidgetInboxSearch] = useState("");
  const [sharedReviewShareId, setSharedReviewShareId] = useState<string | null>(
    INITIAL_SHELL.sharedReviewShareId,
  );
  const [dashboardFocusOutputId, setDashboardFocusOutputId] = useState<string | null>(null);
  /** The open named Dashboard (Project › Dashboards › name), or null for the list. */
  const [activeDashboardId, setActiveDashboardId] = useState<string | null>(null);
  /** Re-render when Dashboards are created, renamed or deleted (sidebar, Home Tiles). */
  const projectDashboardsSnapshot = useProjectDashboards();
  const [dashboardViewResetKey, setDashboardViewResetKey] = useState(0);
  const [vidgetSettingsSection, setVidgetSettingsSection] = useState<VidgetSettingsSectionId>("general");
  const [vidgetSettingsFocusPreview, setVidgetSettingsFocusPreview] = useState(false);
  const [createVidgetOpen, setCreateVidgetOpen] = useState(false);
  const [createVidgetPreset, setCreateVidgetPreset] = useState<VidgetCreateSourcePreset>({
    kind: "choose",
  });
  const [createVidgetProjectId, setCreateVidgetProjectId] = useState<string | null>(null);
  const [projectAssistantOpen, setProjectAssistantOpen] = useState(false);
  const [projectAssistantSessions, setProjectAssistantSessions] = useState<
    Record<string, ProjectAssistantMessage[]>
  >({});
  const [prototypeUserId, setPrototypeUserId] = useState(() => restorePrototypeUserId((userId) =>
    ORGANIZATION_USERS.some((user) => user.id === userId && (user.status === "active" || user.id === FIRST_TIME_DEMO_USER_ID))));
  const [prototypeSignedIn, setPrototypeSignedIn] = useState(bootstrapPrototypeSignedIn);
  const [mfaNudgeEmail, setMfaNudgeEmail] = useState<string | null>(null);
  const [mfaNudgeOpen, setMfaNudgeOpen] = useState(false);
  const [inAppMfaSetupEmail, setInAppMfaSetupEmail] = useState<string | null>(null);
  const [constellationAccessBlock, setConstellationAccessBlock] = useState<{
    projectId: string;
    constellationId: string;
    reason: string;
  } | null>(null);
  const [galaxyAccessBlock, setGalaxyAccessBlock] = useState<{
    projectId: string;
    reason: string;
  } | null>(null);
  const [capabilityBundlesById, setCapabilityBundlesById] = useState<
    Record<string, ConstellationCapabilityBundle>
  >(() => {
    const map: Record<string, ConstellationCapabilityBundle> = {};
    for (const item of CANONICAL_CONSTELLATIONS) {
      const record = CONSTELLATION_SETTINGS_RECORDS.find((entry) => entry.id === item.id);
      map[item.id] = createSeedCapabilityBundle(item.id, item.type, record?.instructions);
    }
    return map;
  });
  const [runtimeConstellations, setRuntimeConstellations] = useState<Constellation[]>([]);
  // Simplified Core UX: Constellations deleted in this session (seeded ones fall back to their seed record, so the
  // settings removal alone never took them out of the lists). Original mode keeps its behaviour.
  const [deletedConstellationIds, setDeletedConstellationIds] = useState<ReadonlySet<string>>(() => new Set());
  const allConstellations = useMemo(
    () => applyConstellationNameOverrides(
      [...CONSTELLATIONS, ...runtimeConstellations].filter((item) => !deletedConstellationIds.has(item.id)),
      constellationSettingsById,
    ),
    [runtimeConstellations, constellationSettingsById, deletedConstellationIds],
  );
  // File-in-use by document: every Constellation PDF file that carries a
  // Data Source document reference counts as an attachment of that document.
  useEffect(() => {
    const byId = new Map(allConstellations.map((item) => [item.id, item]));
    replaceConstellationDocumentAttachments(
      Object.entries(capabilityBundlesById).flatMap(([constellationId, bundle]) => {
        const constellation = byId.get(constellationId);
        if (!constellation) return [];
        return bundle.pdfFiles
          .filter((file) => file.dataSourceId && file.localDocumentId && !file.markedForRemoval)
          .map((file) => ({
            dataSourceId: file.dataSourceId!,
            localDocumentId: file.localDocumentId!,
            dependency: {
              constellationId,
              constellationName: constellation.label,
              projectId: constellation.projectId,
              projectName: getProjectNameById(constellation.projectId),
            },
          }));
      }),
    );
  }, [capabilityBundlesById, allConstellations]);
  const [homeBrowseMode, setHomeBrowseMode] = useState<HomeBrowseMode>(() => (
    typeof window !== "undefined" && isHomePath(window.location.pathname)
      ? readHomeBrowseFromState(window.history.state)
      : "overview"
  ));
  const [homeScrollRequest, setHomeScrollRequest] = useState(0);
  const [homeProjects, setHomeProjects] = useState<HomeProjectCard[]>(HOME_PROJECTS);
  const dataSourceConstellationHandoff = useMemo(() => {
    const projects = listProjectsWhereUserCanCreateConstellation({
      projects: homeProjects,
      memberships: projectMembershipsState,
      userId: prototypeUserId,
    });
    const constellations = listConstellationsUserCanConfigure({
      constellations: allConstellations.map((item) => {
        const record = constellationSettingsById[item.id]
          ?? getConstellationSettingsRecord(item.id);
        return {
          id: item.id,
          name: item.label,
          projectId: item.projectId,
          dataSourceIds: record?.connectedSources.map((source) => source.id)
            ?? getCanonicalConstellationById(item.id)?.dataSourceIds
            ?? [],
        };
      }),
      projects: homeProjects,
      memberships: projectMembershipsState,
      userId: prototypeUserId,
    });
    return { projects, constellations };
  }, [
    homeProjects,
    projectMembershipsState,
    prototypeUserId,
    allConstellations,
    constellationSettingsById,
  ]);
  // Home personalization is per user (see homePreferenceScope). Work pins stay
  // shared for now: they mirror Chat pins (`chats[].pinned`) used outside Home.
  const [pinnedProjectIds, setPinnedProjectIds] = useUserHomePreference(prototypeUserId, readPinnedProjectIds);
  const [pinnedEntityOrder, setPinnedEntityOrder] = useState(readPinnedEntityOrder);
  const [primaryPreference, setPrimaryPreference] = useUserHomePreference(prototypeUserId, readHomePrimaryPreference);
  const [dismissedContinueKeys, setDismissedContinueKeys] = useUserHomePreference(prototypeUserId, readDismissedContinueKeys);
  const [galaxySessions, setGalaxySessions] = useState<Record<string, GalaxySessionState>>(() => ({
    "galaxy-01": createIdleGalaxySession(getProjectNameById("project-01")),
    "galaxy-02": createIdleGalaxySession(getProjectNameById("project-02")),
    "galaxy-03": createIdleGalaxySession(getProjectNameById("project-03")),
    "galaxy-04": createIdleGalaxySession(getProjectNameById("project-04")),
    "galaxy-05": createIdleGalaxySession(getProjectNameById("project-05")),
    "galaxy-06": createIdleGalaxySession(getProjectNameById("project-06")),
  }));
  const [sidebarWidth, setSidebarWidth] = useState(INSPECTOR_WIDTH_DEFAULT);
  const [galaxyPanelWidth, setGalaxyPanelWidth] = useState(() =>
    typeof window !== "undefined" ? preferredGalaxyWidth(window.innerWidth) : GALAXY_WIDTH_DEFAULT,
  );
  const [galaxyPanelCollapsed, setGalaxyPanelCollapsed] = useState(false);
  const [galaxyPanelContentOpaque, setGalaxyPanelContentOpaque] = useState(true);
  const [galaxyExpandedDespiteNarrow, setGalaxyExpandedDespiteNarrow] = useState(false);
  const galaxyManualCollapseRef = useRef(false);
  const galaxyExpandSignalSeenRef = useRef(0);
  const [sidebarCollapsedPreference, setSidebarCollapsedPreference] = useState(false);
  const [leftNavCollapsedPreference, setLeftNavCollapsedPreference] = useState(readLeftNavCollapsedPreference);
  const [leftNavSecondaryOpen, setLeftNavSecondaryOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Guided setup resumed from the account menu in the phone drawer: the drawer closes so the guide
  // continues on the page.
  const setupStatus = useSetupStatus();
  const setupGuideActiveRef = useRef(false);
  setupGuideActiveRef.current = setupStatus === "active";
  useEffect(() => {
    if (setupStatus === "active") setMobileNavOpen(false);
  }, [setupStatus]);
  // When the mobile drawer closes, focus returns to the "Open navigation" control.
  const mobileNavWasOpenRef = useRef(false);
  useEffect(() => {
    if (mobileNavOpen) { mobileNavWasOpenRef.current = true; return; }
    if (!mobileNavWasOpenRef.current) return;
    mobileNavWasOpenRef.current = false;
    const frame = window.requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-luxia-nav-opener]")?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [mobileNavOpen]);
  const [inspectorExpandedDespiteNarrow, setInspectorExpandedDespiteNarrow] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1920
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef(200);
  const chatsRef = useRef(chats);
  chatsRef.current = chats;
  /** Last active Chat per Project — restored when switching Project from the composer. */
  const lastActiveChatByProjectRef = useRef<Record<string, string>>({});
  /** Last Constellation chosen per Project (for "+" defaults); never an arbitrary pick. */
  const rememberedConstellationRef = useRef<Record<string, string>>({});
  const deletedChatIdsRef = useRef(deletedChatIds);
  deletedChatIdsRef.current = deletedChatIds;
  /** Latest focusChat, for listeners registered once (browser Back/Forward). */
  const focusChatRef = useRef<(chat: Pick<Chat, "id" | "chatType" | "projectId" | "constellationId">, options?: { syncUrl?: boolean; replaceUrl?: boolean }) => void>(() => undefined);
  /** Latest Chat access check (membership and Constellation use), for listeners registered once. */
  const chatAccessRef = useRef<(chat: Pick<Chat, "chatType" | "projectId" | "constellationId">) => boolean>(() => true);
  /** Leaves an unavailable Chat for its Project's Chats page or Home, with a neutral message (set by the router). */
  const leaveUnavailableChatRef = useRef<(projectId: string | null | undefined) => void>(() => undefined);
  const homeProjectsRef = useRef(homeProjects);
  homeProjectsRef.current = homeProjects;
  const appViewRef = useRef(appView);
  appViewRef.current = appView;
  const activeProjectIdRef = useRef(activeProjectId);
  activeProjectIdRef.current = activeProjectId;
  const projectMembershipsStateRef = useRef(projectMembershipsState);
  projectMembershipsStateRef.current = projectMembershipsState;
  const prototypeUserIdRef = useRef(prototypeUserId);
  prototypeUserIdRef.current = prototypeUserId;
  const constellationCreateGuardRef = useRef<ConstellationCreateNavigationGuard | null>(null);
  /** `applyPath` from the routing effect, for the one-time refresh / deep-link restore. */
  const applyPathRef = useRef<((pathname: string, search?: string) => void) | null>(null);
  const pendingRestorePathRef = useRef<string | null>(INITIAL_SHELL.restorePath ?? null);
  /** True until a refresh / deep link has been restored (avoids a one-frame flash of Home). */
  const [routeRestoring, setRouteRestoring] = useState(Boolean(INITIAL_SHELL.restorePath));
  /** A fallback notice raised while restoring waits until the shell (and its Toaster) is mounted. */
  const restoringNowRef = useRef(false);
  const deferredRouteNoticeRef = useRef<string | null>(null);
  const notifyRouteUnavailable = (message: string) => {
    if (restoringNowRef.current) deferredRouteNoticeRef.current = message;
    else toast.message(message);
  };
  /** Unsaved-change guard in progress: the next popstate restores ("restore") or leaves ("leave"). */
  const guardHistoryModeRef = useRef<"restore" | "leave" | null>(null);
  const capabilityManageGuardRef = useRef<UnsavedNavigationGuard | null>(null);
  /** Set by Back/Forward: the sidebar's Project order is not changed by history navigation. */
  const historyNavigationRef = useRef(false);
  /** Chat Capsule with unsaved Constellation edits (refined chat variants). */
  const capsuleGuardRef = useRef<UnsavedNavigationGuard | null>(null);
  const chatPageUrlRef = useRef<string | null>(null);
  /**
   * Refined chat variants: focus is never left on <body> after navigation or closing a tab. When the
   * focused element disappears, focus moves to the active chat tab (chat pages) or the page heading.
   */
  const focusRecoveryKey = `${appView}|${activeProjectId ?? ""}|${activeChat}|${closedChatIds.size}|${projectBrowseMode}`;
  useEffect(() => {
    if (!refinedChatUx || typeof document === "undefined") return;
    const timer = window.setTimeout(() => {
      const heading = document.querySelector("h1")?.textContent?.trim();
      document.title = heading ? `${heading} · Luxia` : "Luxia";
    }, 120);
    return () => window.clearTimeout(timer);
  }, [focusRecoveryKey, refinedChatUx]);
  const focusRecoveryKeyRef = useRef(focusRecoveryKey);
  useEffect(() => {
    if (!refinedChatUx || typeof document === "undefined") return;
    if (focusRecoveryKeyRef.current === focusRecoveryKey) return;
    focusRecoveryKeyRef.current = focusRecoveryKey;
    const timer = window.setTimeout(() => {
      const current = document.activeElement;
      if (current && current !== document.body && document.contains(current)) return;
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return;
      const target = (appView === "chat" ? document.querySelector<HTMLElement>("[data-chat-tab][data-active] button") : null)
        ?? document.querySelector<HTMLElement>("main h1, [data-luxia-page-root] h1, h1");
      if (!target) return;
      if (target.tagName === "H1") {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.setAttribute("data-focus-landing", "");
      }
      target.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusRecoveryKey, refinedChatUx]);
  useEffect(() => {
    chatPageUrlRef.current = appView === "chat" && typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : null;
  });
  /** Data Source Settings → Tag & Extract review with unsaved Markdown edits. */
  const documentReviewGuardRef = useRef<UnsavedNavigationGuard | null>(null);
  const dataSourceSettingsIdRef = useRef(dataSourceSettingsId);
  dataSourceSettingsIdRef.current = dataSourceSettingsId;
  const settingsCapabilityPathRef = useRef(settingsCapabilityPath);
  settingsCapabilityPathRef.current = settingsCapabilityPath;
  const settingsConstellationIdRef = useRef(settingsConstellationId);
  settingsConstellationIdRef.current = settingsConstellationId;
  const accessLevelCreateDraftRef = useRef<AccessLevelRecord | null>(null);

  const isMobileNav = viewportWidth < LEFT_NAV_MOBILE_BREAKPOINT;
  const isInspectorNarrow = viewportWidth <= INSPECTOR_NARROW_BREAKPOINT;

  // [workspace default layout] inside the Chat/Galaxy workspace the navigation starts collapsed; the
  // user's toggles there are kept for this visit only (the global preference is not written).
  const inChatWorkspace = appView === "chat";
  const [workspaceNavCollapsed, setWorkspaceNavCollapsed] = useState<boolean | null>(null);
  const [workspaceChatsToken, setWorkspaceChatsToken] = useState(0);
  const wasInChatWorkspaceRef = useRef(false);
  useLayoutEffect(() => {
    // v3.1 (preview e) keeps the original behaviour: entering the Chat workspace collapses the navigation
    // to the rail and opens the original Chats panel (the user can close it; their choice holds this visit).
    if (!ENABLE_WORKSPACE_DEFAULT_LAYOUT) return;
    if (inChatWorkspace && !wasInChatWorkspaceRef.current) {
      setWorkspaceNavCollapsed(true);
      if (window.innerWidth >= WORKSPACE_CHATS_PANEL_MIN_VIEWPORT) setWorkspaceChatsToken((token) => token + 1);
    } else if (!inChatWorkspace && wasInChatWorkspaceRef.current) {
      setWorkspaceNavCollapsed(null);
    }
    wasInChatWorkspaceRef.current = inChatWorkspace;
  }, [inChatWorkspace]);
  const workspaceNavOverride = ENABLE_WORKSPACE_DEFAULT_LAYOUT && inChatWorkspace ? workspaceNavCollapsed : null;

  const leftNavCollapsed = isMobileNav ? true : workspaceNavOverride ?? leftNavCollapsedPreference;

  const sidebarCollapsed = isInspectorNarrow
    ? !inspectorExpandedDespiteNarrow
    : sidebarCollapsedPreference;

  const leftNavWidth = isMobileNav
    ? 0
    : (leftNavCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED)
      // v3.1 preview: below 1200 px a panel opens over the page (no width taken).
      + (leftNavSecondaryOpen && (!isWorkspaceSidebar() || viewportWidth >= 1200) ? SIDEBAR_SECONDARY_WIDTH : 0);
  const clampedInspectorWidth = clampInspectorWidth(sidebarWidth, viewportWidth, leftNavWidth);
  const clampedGalaxyWidth = clampGalaxyWidth(galaxyPanelWidth, viewportWidth, leftNavWidth);
  const isGalaxyNarrow = viewportWidth <= GALAXY_NARROW_BREAKPOINT;
  const renderedGalaxyCollapsed = isGalaxyNarrow
    ? !galaxyExpandedDespiteNarrow
    : galaxyPanelCollapsed;
  /**
   * Refined R (preview c, d, e · M8): on phones the knowledge panel (Capsule, or the Galaxy panel) is
   * not a column beside the chat. A "Show knowledge" button opens the same panel as a full-screen sheet,
   * and the panel's own collapse control (or Escape) closes it.
   */
  const phoneInspector = isMobileNav && isCoreUxPreview() && (isWorkspaceSidebar() || isExpertLayout());
  const [phoneActionsSlot, setPhoneActionsSlot] = useState<HTMLElement | null>(null);
  function phoneInspectorSheet(panel: ReactNode, galaxy: boolean): ReactNode {
    if (!phoneInspector) return panel;
    const collapsed = galaxy ? renderedGalaxyCollapsed : sidebarCollapsed;
    const opener = collapsed ? (
        <button
          type="button"
          className={phoneActionsSlot
            ? "inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border px-3 outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            : "fixed right-3 top-3 z-[45] flex h-11 items-center justify-center gap-1.5 rounded-[12px] px-3 text-white outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.7)] focus-visible:ring-offset-2"}
          style={phoneActionsSlot
            ? { background: "var(--luxia-surface, #fff)", borderColor: "var(--luxia-border-default)", color: "var(--luxia-brand-primary)" }
            : { background: LX.gradient.nav, border: "1px solid rgba(255, 255, 255, 0.10)", boxShadow: "0 4px 14px rgba(8, 5, 18, 0.22)" }}
          aria-label={galaxy ? "Show Galaxy details" : "Show knowledge"}
          title={galaxy ? "Show Galaxy details" : "Show knowledge"}
          data-phone-inspector-opener=""
          onClick={() => (galaxy ? expandGalaxyIntelligencePanel({ force: true }) : handleInspectorCollapseToggle())}
        >
          <PanelRightOpen size={18} strokeWidth={1.9} aria-hidden />
          <span className="luxia-type-body-dense-strong">{galaxy ? "Galaxy" : "Knowledge"}</span>
        </button>
    ) : null;
    // The same element tree open or closed, so closing the sheet never discards an unsaved Capsule edit.
    return (
      <>
      {opener && phoneActionsSlot ? createPortal(opener, phoneActionsSlot) : opener}
      <div
        className="fixed inset-0 z-[46] flex"
        hidden={collapsed}
        role={collapsed ? undefined : "dialog"}
        aria-modal={collapsed ? undefined : true}
        aria-label={collapsed ? undefined : galaxy ? "Galaxy details" : "Knowledge"}
        data-phone-inspector-sheet={collapsed ? undefined : galaxy ? "galaxy" : "knowledge"}
        style={{ paddingTop: "env(safe-area-inset-top)", background: "var(--luxia-background)" }}
        onKeyDown={(event) => {
          if (event.key === "Tab") {
            // Keep keyboard focus inside the sheet while it is open.
            const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
            )).filter((element) => element.offsetParent !== null);
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first || !last) return;
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            return;
          }
          if (event.key !== "Escape") return;
          event.stopPropagation();
          if (galaxy) collapseGalaxyIntelligencePanel(); else handleInspectorCollapseToggle();
        }}
      >
        {panel}
      </div>
      </>
    );
  }
  // Phone sheet focus: into the sheet when it opens, back to its opener when it closes.
  const phoneSheetWasOpenRef = useRef(false);
  useEffect(() => {
    if (!phoneInspector) { phoneSheetWasOpenRef.current = false; return; }
    const frame = window.requestAnimationFrame(() => {
      const sheet = document.querySelector<HTMLElement>("[data-phone-inspector-sheet]");
      if (sheet && !phoneSheetWasOpenRef.current) {
        if (!sheet.contains(document.activeElement)) sheet.querySelector<HTMLElement>("button, [href], input, [tabindex]:not([tabindex='-1'])")?.focus();
      } else if (!sheet && phoneSheetWasOpenRef.current) {
        document.querySelector<HTMLElement>("[data-phone-inspector-opener]")?.focus();
      }
      phoneSheetWasOpenRef.current = Boolean(sheet);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [phoneInspector, renderedGalaxyCollapsed, sidebarCollapsed, activeChat]);
  // Escape closes the sheet wherever focus is (not only inside it).
  useEffect(() => {
    if (!phoneInspector) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const sheet = document.querySelector<HTMLElement>("[data-phone-inspector-sheet]");
      if (!sheet || sheet.contains(document.activeElement)) return; // handled by the sheet itself
      if (sheet.getAttribute("data-phone-inspector-sheet") === "galaxy") collapseGalaxyIntelligencePanel();
      else handleInspectorCollapseToggle();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
  const renderedGalaxyOuterWidth = renderedGalaxyCollapsed
    ? GALAXY_COLLAPSED_WIDTH + GALAXY_OUTER_CHROME
    : clampedGalaxyWidth + GALAXY_OUTER_CHROME;

  // Save only the user's own toggles: the first value can be the width-based default (no choice yet),
  // which must not become a stored choice.
  const leftNavPreferenceInitialRef = useRef(true);
  const leftNavAutoChangeRef = useRef(false);
  // Refined variants (D21): until the user chooses, the rail follows the window across 1280 px.
  // v3.1: a first-time user with no Project keeps the expanded sidebar (its labels teach the places).
  // Decided once per user (session): creating the first Project must not collapse the sidebar mid-session.
  const sidebarFirstTimeRef = useRef<{ user: string; value: boolean } | null>(null);
  if (sidebarFirstTimeRef.current?.user !== prototypeUserId) {
    sidebarFirstTimeRef.current = {
      user: prototypeUserId,
      value: isWorkspaceSidebar() && !homeProjects.some((project) => project.status !== "archived" && canAccessProject(project.id, projectMembershipsState, prototypeUserId)),
    };
  }
  const sidebarFirstTime = sidebarFirstTimeRef.current.value;
  useEffect(() => {
    if (!refinedChatUx) return;
    let stored: string | null = null;
    try { stored = localStorage.getItem(LEFT_NAV_COLLAPSED_STORAGE_KEY); } catch { /* prototype only */ }
    if (stored !== null) return;
    const wantRail = viewportWidth < 1280 && !sidebarFirstTime;
    if (wantRail !== leftNavCollapsedPreference) {
      leftNavAutoChangeRef.current = true;
      setLeftNavCollapsedPreference(wantRail);
    }
  }, [viewportWidth, sidebarFirstTime]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (leftNavPreferenceInitialRef.current) {
      leftNavPreferenceInitialRef.current = false;
      return;
    }
    if (leftNavAutoChangeRef.current) {
      leftNavAutoChangeRef.current = false;
      return;
    }
    try {
      localStorage.setItem(LEFT_NAV_COLLAPSED_STORAGE_KEY, String(leftNavCollapsedPreference));
    } catch {
    }
  }, [leftNavCollapsedPreference]);

  useEffect(() => {
    setOrganizationUsersRuntime(organizationUsersState);
  }, [organizationUsersState]);

  useEffect(() => {
    function syncAdminPipelinesIntoCustomer() {
      const admin = getAdminPipelinesSnapshot();
      const liveAdminPipelineIds = new Set(
        admin.mappings.map((mapping) => customerPipelineIdFromMapping(mapping.id)),
      );
      setPipelinesState((prev) =>
        mergeAdminIntoCustomerPipelines(prev, admin.mappings),
      );
      setPipelineVariablesState((prev) =>
        mergeAdminIntoCustomerVariables(prev, admin.mappings, admin.variables),
      );
      // Remove runs/tasks only for admin-originated pipelines that no longer exist.
      setPipelineRunsState((runs) =>
        runs.filter(
          (run) =>
            !isAdminOriginatedPipeline(run.pipelineId)
            || liveAdminPipelineIds.has(run.pipelineId),
        ),
      );
      setPipelineTasksState((tasks) =>
        tasks.filter(
          (task) =>
            !isAdminOriginatedPipeline(task.pipelineId)
            || liveAdminPipelineIds.has(task.pipelineId),
        ),
      );
    }
    syncAdminPipelinesIntoCustomer();
    return subscribeAdminPipelines(syncAdminPipelinesIntoCustomer);
  }, []);

  useEffect(() => {
    function clearSettingsRouteState() {
      setSettingsConstellationId(null);
      setSettingsCapabilityPath(null);
      setSettingsSection("general");
      setGalaxySettingsSection("general");
      setVidgetId(null);
      setVidgetInboxSessionId(null);
      setVidgetInboxSearch("");
      setVidgetSettingsSection("general");
      setAccessLevelId(null);
      setOrganizationUserId(null);
      setDataSourceSettingsId(null);
      setDataSourceSettingsFocus(null);
    }

    function goHome(replace: boolean) {
      if (typeof window !== "undefined") {
        const onRoot = window.location.pathname === "/" || window.location.pathname === "";
        if (!onRoot || readHomeBrowseFromState(window.history.state) !== "overview") {
          if (replace) {
            luxiaHistory.replace({ luxiaView: "home" }, "", "/");
          } else {
            luxiaHistory.push({ luxiaView: "home" }, "", "/");
          }
        }
      }
      setAppView("home");
      setHomeBrowseMode("overview");
      setActiveProjectId(null);
      setProjectBrowseMode("overview");
      clearSettingsRouteState();
    }

    /**
     * Nearest accessible page when a requested chat cannot be restored (deleted, session-only
     * after a refresh, or not matching its URL): that Project's Chats page if the user can access
     * the Project, otherwise Home. Replace only — no extra Back step — and a neutral message.
     */
    function fallbackFromUnavailableChat(projectId: string | null | undefined) {
      if (projectId && canAccessProject(projectId, projectMembershipsStateRef.current, prototypeUserIdRef.current)) {
        clearSettingsRouteState();
        luxiaHistory.replace({ luxiaView: "project", projectId, browse: "chats" }, "", getProjectChatsPath(projectId));
        setActiveProjectId(projectId);
        setProjectBrowseMode("chats");
        setAppView("project");
      } else {
        goHome(true);
      }
      notifyRouteUnavailable("This chat isn't available.");
    }
    leaveUnavailableChatRef.current = fallbackFromUnavailableChat;

    function applyPath(pathname: string, search = typeof window !== "undefined" ? window.location.search : "") {
      // v3.1 (preview only): /projects and /conversations open the existing Projects page and All
      // conversations view. Original mode routing is unchanged.
      const previewBrowse = isWorkspaceSidebar() ? (/^\/projects\/?$/.test(pathname) ? "projects" : /^\/conversations\/?$/.test(pathname) ? "your-work" : null) : null;
      if (previewBrowse) {
        setSharedReviewShareId(null);
        setAppView("home");
        setHomeBrowseMode(previewBrowse);
        setActiveProjectId(null);
        setProjectBrowseMode("overview");
        clearSettingsRouteState();
        return;
      }
      const resolved = resolveLuxiaPathname(pathname);

      // Any Project-scoped route the user cannot access (or that does not exist) never renders:
      // Home, with a neutral message that does not reveal whether the Project exists.
      const routeProjectId = "projectId" in resolved ? (resolved as { projectId?: string }).projectId : undefined;
      if (
        routeProjectId
        && !canAccessProject(routeProjectId, projectMembershipsStateRef.current, prototypeUserIdRef.current)
      ) {
        goHome(true);
        notifyRouteUnavailable(resolved.kind === "chat" ? "This chat isn't available." : "That page isn't available.");
        return;
      }

      if (resolved.kind === "home") {
        if (resolved.normalizeToRoot && typeof window !== "undefined") {
          luxiaHistory.replace({ luxiaView: "home" }, "", "/");
        }
        setSharedReviewShareId(null);
        setAppView("home");
        setHomeBrowseMode(readHomeBrowseFromState(typeof window !== "undefined" ? window.history.state : null));
        setActiveProjectId(null);
        setProjectBrowseMode("overview");
        clearSettingsRouteState();
        return;
      }

      if (resolved.kind === "shared-review") {
        clearSettingsRouteState();
        setSharedReviewShareId(resolved.shareId);
        setAppView("shared-review");
        return;
      }

      if (resolved.kind === "project") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("overview");
        setAppView("project");
        return;
      }

      if (resolved.kind === "dashboard") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setActiveDashboardId(resolved.dashboardId);
        setProjectBrowseMode("dashboards");
        setAppView("project");
        return;
      }

      if (resolved.kind === "project-outputs") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("outputs");
        setAppView("project");
        return;
      }

      if (resolved.kind === "constellation-create") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("constellations");
        setAppView("constellation-create");
        return;
      }

      if (resolved.kind === "constellations") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("constellations");
        setAppView("project");
        return;
      }

      if (resolved.kind === "project-chats") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("chats");
        setAppView("project");
        return;
      }

      if (resolved.kind === "project-activity") {
        clearSettingsRouteState();
        setActiveProjectId(resolved.projectId);
        setProjectBrowseMode("activity");
        setAppView("project");
        return;
      }

      if (resolved.kind === "constellation-settings") {
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(resolved.constellationId);
        setSettingsCapabilityPath(resolved.capabilityPath ?? null);
        setSettingsSection(
          resolved.capabilityPath
            ? "configuration"
            : parseConstellationSettingsTabFromSearch(search),
        );
        setGalaxySettingsSection("general");
        setAccessLevelId(null);
        setDataSourceSettingsId(null);
        setAppView("constellation-settings");
        return;
      }

      if (resolved.kind === "galaxy-settings") {
        // The signed-in (demo) user's own membership, like every other Project route.
        if (!canAccessProject(
          resolved.projectId,
          projectMembershipsStateRef.current,
          prototypeUserIdRef.current,
        )) {
          goHome(true);
          return;
        }
        // A Project whose Galaxy record isn't seeded yet (direct link or refresh) gets it here.
        if (!findGalaxyChatForProject(resolved.projectId, chatsRef.current, homeProjectsRef.current)) {
          ensureProjectGalaxyChat(resolved.projectId);
        }
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setGalaxySettingsSection(parseGalaxySettingsTabFromSearch(search));
        setAccessLevelId(null);
        setDataSourceSettingsId(null);
        setAppView("galaxy-settings");
        return;
      }

      if (resolved.kind === "project-members") {
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setAppView("project-members");
        return;
      }

      if (resolved.kind === "project-vidgets") {
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setVidgetSettingsSection("general");
        setVidgetInboxSessionId(null);
        setVidgetInboxSearch("");
        setAppView("project-vidgets");
        return;
      }

      if (resolved.kind === "project-pipelines") {
        if (!canViewProjectPipelines()) {
          setActiveProjectId(resolved.projectId);
          setProjectBrowseMode("overview");
          setAppView("project");
          if (typeof window !== "undefined") {
            const next = getProjectPath(resolved.projectId);
            if (window.location.pathname !== next) {
              luxiaHistory.replace(
                { luxiaView: "project", projectId: resolved.projectId },
                "",
                next,
              );
            }
          }
          return;
        }
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setPipelineId(null);
        setPipelineRunId(null);
        setAppView("project-pipelines");
        return;
      }

      if (resolved.kind === "pipeline-detail") {
        if (!canViewProjectPipelines()) {
          setActiveProjectId(resolved.projectId);
          setProjectBrowseMode("overview");
          setAppView("project");
          if (typeof window !== "undefined") {
            const next = getProjectPath(resolved.projectId);
            if (window.location.pathname !== next) {
              luxiaHistory.replace(
                { luxiaView: "project", projectId: resolved.projectId },
                "",
                next,
              );
            }
          }
          return;
        }
        // Keep the deep-link URL; missing pipeline renders generic not-found.
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setPipelineId(resolved.pipelineId);
        setPipelineRunId(null);
        setPipelineRunFocusTaskKey(null);
        setAppView("pipeline-detail");
        return;
      }

      if (resolved.kind === "pipeline-run") {
        if (!canViewProjectPipelines()) {
          setActiveProjectId(resolved.projectId);
          setProjectBrowseMode("overview");
          setAppView("project");
          if (typeof window !== "undefined") {
            const next = getProjectPath(resolved.projectId);
            if (window.location.pathname !== next) {
              luxiaHistory.replace(
                { luxiaView: "project", projectId: resolved.projectId },
                "",
                next,
              );
            }
          }
          return;
        }
        // Keep the deep-link URL. Missing parent pipeline → generic Pipeline
        // not-found; missing run → Run not-found (both decided at render).
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setPipelineId(resolved.pipelineId);
        setPipelineRunId(resolved.runId);
        setPipelineRunFocusTaskKey(null);
        setAppView("pipeline-run-detail");
        return;
      }

      if (resolved.kind === "vidget-inbox") {
        const parsed = parseVidgetInboxQueryFromSearch(search);
        const sessionId = parsed.sessionId || resolved.sessionId || "";
        const query = { ...parsed, sessionId };
        const nextSearch = serializeVidgetInboxQuery(query);
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(null);
        setVidgetSettingsSection("general");
        setVidgetInboxSessionId(sessionId || null);
        setVidgetInboxSearch(nextSearch ? `?${nextSearch}` : "");
        setAppView("vidget-inbox");
        if (typeof window !== "undefined" && resolved.sessionId) {
          const canonical = getVidgetInboxPath(resolved.projectId, { search: nextSearch });
          const current = `${window.location.pathname}${window.location.search}`;
          if (current !== canonical) {
            luxiaHistory.replace(
              {
                luxiaView: "vidget-inbox",
                projectId: resolved.projectId,
                sessionId: sessionId || null,
              },
              "",
              canonical,
            );
          }
        }
        return;
      }

      if (resolved.kind === "vidget-settings") {
        setActiveProjectId(resolved.projectId);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setVidgetId(resolved.vidgetId);
        setVidgetSettingsSection(parseVidgetSettingsTabFromSearch(search));
        setAppView("vidget-settings");
        return;
      }

      if (resolved.kind === "organization-users") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("organization-users");
        return;
      }

      if (resolved.kind === "organization-user") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(resolved.userId);
        setDataSourceSettingsId(null);
        setAppView("organization-user");
        return;
      }

      if (resolved.kind === "access-levels") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("access-levels");
        return;
      }

      if (resolved.kind === "data-sources") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("data-sources");
        return;
      }

      if (resolved.kind === "admin-pipelines") {
        if (!canAdministerAccessLevels(prototypeUserIdRef.current)) {
          toast.error("Only Organization Admins can access Pipeline Admin.");
          goHome(true);
          return;
        }
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("admin-pipelines");
        return;
      }

      if (resolved.kind === "writing-assistant") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("writing-assistant");
        if (typeof window !== "undefined") {
          const next = getWritingAssistantPath();
          if (window.location.pathname !== next) {
            luxiaHistory.replace({ luxiaView: "writing-assistant" }, "", next);
          }
        }
        return;
      }

      if (resolved.kind === "tools") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("tools");
        return;
      }

      if (resolved.kind === "verifai-tool") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        // Access to the review itself is checked by the page against the signed-in user.
        setVerifaiToolView(resolved.view);
        setVerifaiToolReviewId(resolved.reviewId);
        setAppView("verifai-tool");
        return;
      }

      if (resolved.kind === "luxia-ai" && !LUXIA_AI_WORKSPACE_AVAILABLE) {
        // Standalone page inactive: an old link lands on Home (that conversation open, if it exists).
        openLuxiaAiOnHome(resolved.conversationId, { replace: true });
        return;
      }

      if (resolved.kind === "luxia-ai") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        // The conversation is looked up in the signed-in user's own history by the page.
        setLuxiaAiConversationId(resolved.conversationId);
        setAppView("luxia-ai");
        return;
      }

      if (resolved.kind === "explore") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setExploreSection(resolved.section);
        setExploreSlug(resolved.slug);
        const from = (window.history.state as { exploreFrom?: ExploreReturnTo } | null)?.exploreFrom;
        setExploreReturnTo(resolved.slug ? from ?? null : null);
        setAppView("explore");
        return;
      }

      if (resolved.kind === "personal-settings") {
        setAccountSettingsSection(
          personalSettingsSectionToAccountSection(parsePersonalSettingsTabFromSearch(search)),
        );
        setAccountSettingsOpen(true);
        setMobileNavOpen(false);
        setProjectAssistantOpen(false);
        return;
      }

      if (resolved.kind === "organization-settings") {
        const requested = parseOrganizationSettingsTabFromSearch(search);
        setAccountSettingsSection(
          requested === "analytics" && !canViewOrganizationAnalytics(prototypeUserIdRef.current)
            ? "general"
            : organizationSettingsSectionToAccountSection(requested),
        );
        setAccountSettingsOpen(true);
        setMobileNavOpen(false);
        setProjectAssistantOpen(false);
        return;
      }

      if (resolved.kind === "access-level") {
        if (
          resolved.accessLevelId === "new"
          && !canAdministerAccessLevels()
        ) {
          toast.error(ACCESS_LEVEL_CREATE_DENIED_MESSAGE);
          setActiveProjectId(null);
          setSettingsConstellationId(null);
          setSettingsCapabilityPath(null);
          setAccessLevelId(null);
          setOrganizationUserId(null);
          setDataSourceSettingsId(null);
          setAppView("access-levels");
          if (typeof window !== "undefined") {
            const listPath = getAccessLevelsPath();
            if (window.location.pathname !== listPath) {
              luxiaHistory.replace({ luxiaView: "access-levels" }, "", listPath);
            }
          }
          return;
        }
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(resolved.accessLevelId);
        setOrganizationUserId(null);
        setDataSourceSettingsId(null);
        setAppView("access-level");
        return;
      }

      if (resolved.kind === "data-source-settings") {
        setActiveProjectId(null);
        setSettingsConstellationId(null);
        setSettingsCapabilityPath(null);
        setAccessLevelId(null);
        setDataSourceSettingsId(resolved.dataSourceId);
        setAppView("data-source-settings");
        return;
      }

      if (resolved.kind === "galaxy") {
        clearSettingsRouteState();
        // A Project whose Galaxy record isn't seeded (e.g. after a refresh on a Galaxy first opened from
        // Home) gets it here, under the same Project access check as every Project route.
        const galaxyChat = findGalaxyChatForProject(
          resolved.projectId,
          chatsRef.current,
          homeProjectsRef.current,
        ) ?? (canAccessProject(resolved.projectId, projectMembershipsStateRef.current, prototypeUserIdRef.current)
          ? ensureProjectGalaxyChat(resolved.projectId) ?? undefined
          : undefined);
        if (!galaxyChat) {
          setActiveProjectId(resolved.projectId);
          setProjectBrowseMode("overview");
          setAppView("project");
          if (typeof window !== "undefined") {
            const overviewPath = getProjectPath(resolved.projectId);
            if (window.location.pathname !== overviewPath) {
              luxiaHistory.replace(
                { luxiaView: "project", projectId: resolved.projectId },
                "",
                overviewPath,
              );
            }
          }
          return;
        }
        focusChatRef.current(galaxyChat, { syncUrl: false });
        return;
      }

      if (resolved.kind === "chat") {
        clearSettingsRouteState();
        const chat = findChatById(resolved.chatId, chatsRef.current);
        // Deleted, session-only (gone after a refresh) or not matching its URL: never recreated.
        if (!chat || deletedChatIdsRef.current.has(chat.id)) {
          fallbackFromUnavailableChat(resolved.projectId);
          return;
        }
        if (
          resolved.projectId
          && chat.projectId
          && resolved.projectId !== chat.projectId
        ) {
          fallbackFromUnavailableChat(resolved.projectId);
          return;
        }
        if (
          resolved.constellationId
          && chat.chatType === "constellation"
          && chat.constellationId
          && resolved.constellationId !== chat.constellationId
        ) {
          fallbackFromUnavailableChat(resolved.projectId);
          return;
        }
        // A Project chat follows the Project's own rules: the Project must still exist and the user must be an
        // active member. Otherwise Home, with the same neutral message (it does not reveal whether the chat exists).
        if (
          chat.projectId
          && (
            !homeProjectsRef.current.some((project) => project.id === chat.projectId)
            || !canAccessProject(chat.projectId, projectMembershipsStateRef.current, prototypeUserIdRef.current)
          )
        ) {
          goHome(true);
          notifyRouteUnavailable("This chat isn't available.");
          return;
        }
        if (!chatAccessRef.current(chat)) {
          fallbackFromUnavailableChat(chat.projectId);
          return;
        }
        focusChatRef.current(chat, { syncUrl: false });
        return;
      }

      // Unknown route: Home (replace, no extra Back step) with a neutral message.
      goHome(true);
      if (typeof window !== "undefined" && !isHomePath(pathname)) notifyRouteUnavailable("That page isn't available.");
    }

    /**
     * A popstate tried to leave a page with unsaved changes. The browser has ALREADY moved, so:
     *  - Cancel: return to the guarded page's own history entry with `history.go(-delta)` —
     *    no new entry, edits kept, Forward history intact.
     *  - Leave (Discard): move to the intended entry with `history.go(delta)`; that popstate
     *    is applied normally, so URL, page, Project, sidebar and breadcrumbs come from the
     *    real entry.
     * Without trusted history metadata (delta unknown) the old re-push is used as a fallback,
     * but leaving then REPLACES the entry with the destination URL so URL and page agree.
     */
    function holdForUnsavedChanges(
      guard: { requestLeaveConfirmation: (onConfirmed: () => void) => void },
      fallbackRestore: () => void,
      pathname: string,
      search: string,
    ) {
      const delta = luxiaHistoryDeltaFromSettled();
      if (delta !== null) {
        guardHistoryModeRef.current = "restore";
        window.history.go(-delta);
        guard.requestLeaveConfirmation(() => {
          guardHistoryModeRef.current = "leave";
          window.history.go(delta);
        });
        return;
      }
      fallbackRestore();
      guard.requestLeaveConfirmation(() => {
        luxiaHistory.replace(null, "", `${pathname}${search}`);
        applyPath(pathname, search);
      });
    }

    function onPopState() {
      historyNavigationRef.current = true;
      window.setTimeout(() => { historyNavigationRef.current = false; }, 400);
      const pathname = window.location.pathname;
      const search = window.location.search;
      const resolved = resolveLuxiaPathname(pathname);

      // Guard bookkeeping: a "restore" popstate just returned to the guarded page (its view never
      // changed); a "leave" popstate is the confirmed exit and skips the guards once.
      const guardMode = guardHistoryModeRef.current;
      guardHistoryModeRef.current = null;
      if (guardMode === "restore") {
        markLuxiaHistorySettled();
        return;
      }
      const skipGuards = guardMode === "leave";

      if (!skipGuards && appViewRef.current === "constellation-create") {
        const guard = constellationCreateGuardRef.current;
        if (guard?.isDirty() && resolved.kind !== "constellation-create") {
          holdForUnsavedChanges(guard, () => {
            const projectId = activeProjectIdRef.current;
            if (projectId) {
              luxiaHistory.push(
                { luxiaView: "constellation-create", projectId },
                "",
                getConstellationCreatePath(projectId),
              );
            }
          }, pathname, search);
          return;
        }
      }

      const manageCapabilityPath = settingsCapabilityPathRef.current;
      if (
        !skipGuards
        && appViewRef.current === "constellation-settings"
        && manageCapabilityPath
      ) {
        const guard = capabilityManageGuardRef.current;
        const stillOnSameCapability =
          resolved.kind === "constellation-settings"
          && resolved.capabilityPath === manageCapabilityPath
          && resolved.constellationId === settingsConstellationIdRef.current
          && resolved.projectId === activeProjectIdRef.current;
        if (guard?.isDirty() && !stillOnSameCapability) {
          holdForUnsavedChanges(guard, () => {
            const projectId = activeProjectIdRef.current;
            const constellationId = settingsConstellationIdRef.current;
            if (projectId && constellationId) {
              luxiaHistory.push(
                {
                  luxiaView: "constellation-settings",
                  projectId,
                  constellationId,
                  capabilityPath: manageCapabilityPath,
                  section: "configuration",
                },
                "",
                getConstellationSettingsCapabilityPath(
                  projectId,
                  constellationId,
                  manageCapabilityPath,
                ),
              );
            }
          }, pathname, search);
          return;
        }
      }

      if (!skipGuards && appViewRef.current === "chat" && chatPageUrlRef.current) {
        const guard = capsuleGuardRef.current;
        const returnUrl = chatPageUrlRef.current;
        if (guard?.isDirty() && `${pathname}${search}` !== returnUrl) {
          holdForUnsavedChanges(guard, () => {
            luxiaHistory.push(null, "", returnUrl);
          }, pathname, search);
          return;
        }
      }

      // Tag & Extract Review with unsaved edits. Moving between Review and the
      // Documents list on the same page is handled by the Documents panel.
      const reviewSourceId = dataSourceSettingsIdRef.current;
      if (!skipGuards && appViewRef.current === "data-source-settings" && reviewSourceId) {
        const guard = documentReviewGuardRef.current;
        const stillOnSameSource =
          resolved.kind === "data-source-settings" && resolved.dataSourceId === reviewSourceId;
        if (guard?.isDirty() && !stillOnSameSource) {
          // Native path returns to the Review entry itself (the Documents panel sees its own
          // Review state and does nothing); fallback keeps the restore marker for the panel.
          holdForUnsavedChanges(guard, () => {
            luxiaHistory.push(
              // The marker tells the Documents panel this entry is a restore, not a Review exit.
              { luxiaView: "data-source-settings", dataSourceId: reviewSourceId, luxiaReviewRestore: true },
              "",
              getDataSourceSettingsPath(reviewSourceId),
            );
          }, pathname, search);
          return;
        }
      }

      applyPath(pathname, search);
      // The app now shows the entry the browser is on (redirects inside applyPath re-mark it).
      markLuxiaHistorySettled();
    }
    applyPathRef.current = applyPath;
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Refresh / direct URL: once signed in, restore the requested page with
  // the SAME `applyPath` + access guards as Back/Forward (deleted, session-only or inaccessible
  // targets fall back safely). Runs once; a signed-out deep link is restored right after sign-in.
  useEffect(() => {
    if (!prototypeSignedIn) return;
    const target = pendingRestorePathRef.current;
    if (!target) return;
    pendingRestorePathRef.current = null;
    const url = new URL(target, window.location.origin);
    // Only if the user is still on that URL (an auth flow may have moved them meanwhile).
    if (window.location.pathname === url.pathname) {
      restoringNowRef.current = true;
      try {
        applyPathRef.current?.(url.pathname, url.search);
      } finally {
        restoringNowRef.current = false;
      }
    }
    markLuxiaHistorySettled();
    setRouteRestoring(false);
  }, [prototypeSignedIn]);

  useEffect(() => {
    if (routeRestoring || !deferredRouteNoticeRef.current) return;
    const message = deferredRouteNoticeRef.current;
    deferredRouteNoticeRef.current = null;
    // Next frame: the Toaster mounts in the same commit that ends the restore gate.
    window.requestAnimationFrame(() => toast.message(message));
  }, [routeRestoring]);

  useEffect(() => {
    if (!isMobileNav) setMobileNavOpen(false);
  }, [isMobileNav]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!isInspectorNarrow) setInspectorExpandedDespiteNarrow(false);
  }, [isInspectorNarrow]);

  useEffect(() => {
    if (!isGalaxyNarrow) setGalaxyExpandedDespiteNarrow(false);
  }, [isGalaxyNarrow]);

  useEffect(() => {
    setSidebarWidth((prev) => clampInspectorWidth(prev, viewportWidth, leftNavWidth));
    setGalaxyPanelWidth((prev) => clampGalaxyWidth(prev, viewportWidth, leftNavWidth));
  }, [viewportWidth, leftNavWidth]);

  const activeData = chats.find((c) => c.id === activeChat);
  const resolvedConstellation = resolveChatConstellation(activeData, allConstellations);
  /** Render-only stand-in when a Chat's constellationId is missing — never used for Settings routing. */
  const activeConstellation: Constellation = resolvedConstellation ?? {
    id: activeData?.constellationId ?? "constellation-unavailable",
    label: "Constellation unavailable",
    type: "database",
    projectId: activeData?.projectId ?? "",
    description: "",
  };
  const messages = chatMessages[activeChat] ?? [];

  const contextProjectId = appView === "home"
    || appView === "organization-users"
    || appView === "organization-user"
    || appView === "access-levels"
    || appView === "access-level"
    || appView === "data-sources"
    || appView === "data-source-settings"
    || appView === "admin-pipelines"
    || appView === "writing-assistant"
    || appView === "tools"
    || appView === "verifai-tool"
    || appView === "luxia-ai"
    || appView === "explore"
    ? null
    : appView === "project" || appView === "constellation-create" || appView === "constellation-settings" || appView === "galaxy-settings" || appView === "project-members" || appView === "project-vidgets" || appView === "project-pipelines" || appView === "pipeline-detail" || appView === "pipeline-run-detail" || appView === "vidget-inbox" || appView === "vidget-settings"
      ? activeProjectId
      : (activeData?.projectId ?? activeProjectId);

  const contextProjectLabel = useMemo(() => {
    if (!contextProjectId) return null;
    return getProjectNameById(contextProjectId, homeProjects, PROJECT_NAME_FALLBACK);
  }, [contextProjectId, homeProjects]);

  const activeProjectSection: ProjectNavSection | null = useMemo(() => {
    if (appView === "project") {
      if (projectBrowseMode === "chats") return "chats";
      if (projectBrowseMode === "constellations") return "constellations";
      if (projectBrowseMode === "dashboards") return "dashboard";
      // All outputs is a tab of the Project's one Dashboard page.
      if (projectBrowseMode === "outputs") return "dashboard";
      if (projectBrowseMode === "virtual-assistants") return "virtual-assistant";
      return "overview";
    }
    if (appView === "constellation-settings") return "constellations";
    if (appView === "galaxy-settings") return "galaxy";
    if (appView === "constellation-create") return "constellations";
    if (appView === "project-members") return "members";
    if (appView === "project-vidgets" || appView === "vidget-inbox" || appView === "vidget-settings") return "vidgets";
    if (appView === "project-pipelines" || appView === "pipeline-detail" || appView === "pipeline-run-detail") return "pipelines";
    if (appView === "chat") {
      if (activeData?.chatType === "galaxy") return "galaxy";
      return "chats";
    }
    return null;
  }, [appView, projectBrowseMode, activeData?.chatType]);

  const galaxyNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const chat of INITIAL_CHATS) {
      if (chat.chatType === "galaxy") map[chat.id] = chat.label;
    }
    for (const chat of chats) {
      if (chat.chatType === "galaxy") map[chat.id] = chat.label;
    }
    return map;
  }, [chats]);

  const constellationNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of CANONICAL_CONSTELLATIONS) {
      map[item.id] = item.name;
    }
    for (const item of allConstellations) {
      map[item.id] = item.label;
    }
    return map;
  }, [allConstellations]);

  const galaxyInstructionById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const chat of [...INITIAL_CHATS, ...chats]) {
      if (chat.chatType !== "galaxy") continue;
      map[chat.id] = galaxySettingsById[chat.id]?.instruction ?? GALAXY_DEFAULT_INSTRUCTION;
    }
    return map;
  }, [chats, galaxySettingsById]);

  const overviewChats: ProjectOverviewChat[] = useMemo(() => {
    // Seeded Chats use their LIVE version (e.g. after a rename); then Chats created this session.
    const source = [
      ...INITIAL_CHATS.map((seed) => chats.find((c) => c.id === seed.id) ?? seed),
      ...persistedChats.filter((c) => !INITIAL_CHATS.some((i) => i.id === c.id)),
    ].filter((c) => !deletedChatIds.has(c.id));
    const byProject = new Map<string, number>();
    return source.map((chat) => {
      const constellation = allConstellations.find((c) => c.id === chat.constellationId);
      const isGalaxy = chat.chatType === "galaxy";
      const projectOrder = byProject.get(chat.projectId) ?? 0;
      byProject.set(chat.projectId, projectOrder + 1);
      const hoursAgo = isGalaxy ? 1 + projectOrder * 5 : 2 + projectOrder * 8;
      return {
        id: chat.id,
        label: chat.label,
        projectId: chat.projectId,
        chatSource: isGalaxy ? ("galaxy" as const) : ("constellation" as const),
        constellationId: chat.constellationId,
        constellationName: constellation?.label,
        constellationSource: constellation
          ? constellation.type === "pdf"
            ? ("pdf" as const)
            : constellation.type === "csv"
              ? ("csv" as const)
              : ("database" as const)
          : undefined,
        lastOpenedAt:
          hoursAgo <= 2
            ? "1 hour ago"
            : hoursAgo <= 24
              ? "Yesterday"
              : `${Math.max(2, Math.round(hoursAgo / 24))} days ago`,
        lastOpenedTimestamp: Date.now() - hoursAgo * 3_600_000,
        // Simplified Core UX only: Original mode keeps main's Overview (no "Not started" state).
        started: isCoreUxPreview() ? INITIAL_CHATS.some((seed) => seed.id === chat.id) || (chatMessages[chat.id]?.length ?? 0) > 0 : undefined,
      };
    });
  }, [chats, persistedChats, allConstellations, deletedChatIds, chatMessages]);

  const overviewConstellations: ProjectOverviewConstellation[] = useMemo(
    () => allConstellations
      .filter((item) => {
        const settings = constellationSettingsById[item.id]
          ?? getConstellationSettingsRecord(item.id);
        const status = settings?.status
          ?? getCanonicalConstellationById(item.id)?.status
          ?? "active";
        return status !== "archived";
      })
      .map((item) => {
        const settings = constellationSettingsById[item.id]
          ?? getConstellationSettingsRecord(item.id);
        const canonical = getCanonicalConstellationById(item.id);
        const derivedSourceCount = settings
          ? settings.connectedSources.length
          : (getConstellationSourceCount(item.id)
            || CONSTELLATION_SOURCE_COUNTS[item.id]
            || 0);
        const updatedAtLabel = settings?.updatedAt ?? canonical?.updatedAt ?? "";
        const updatedAtTimestamp =
          parseLuxiaRelativeTimestamp(updatedAtLabel) ?? 0;
        return {
          id: item.id,
          label: item.label,
          type: item.type === "pdf" ? "pdf" : item.type === "csv" ? "csv" : "database",
          projectId: item.projectId,
          sourceCount: derivedSourceCount,
          description: item.description,
          updatedAtTimestamp,
        };
      }),
    [allConstellations, constellationSettingsById],
  );

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  function handleSidebarResizeStart(e: React.MouseEvent) {
    e.preventDefault();
    const startX = e.clientX;
    const startW = clampedInspectorWidth;
    function onMove(ev: MouseEvent) {
      const next = startW + startX - ev.clientX;
      setSidebarWidth(clampInspectorWidth(next, window.innerWidth, leftNavWidth));
    }
    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function handleGalaxyResizeStart(e: React.MouseEvent) {
    e.preventDefault();
    if (renderedGalaxyCollapsed) return;
    const startX = e.clientX;
    const startW = clampedGalaxyWidth;
    function onMove(ev: MouseEvent) {
      const next = startW + startX - ev.clientX;
      setGalaxyPanelWidth(clampGalaxyWidth(next, window.innerWidth, leftNavWidth));
    }
    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function expandGalaxyIntelligencePanel(options?: { force?: boolean }) {
    const force = options?.force === true;
    // Phones (refined): the panel is a sheet, so it opens only when the user asks for it.
    if (!force && phoneInspector) return;
    if (force) galaxyManualCollapseRef.current = false;
    if (!force && galaxyManualCollapseRef.current) return;

    const wasCollapsed = isGalaxyNarrow
      ? !galaxyExpandedDespiteNarrow
      : galaxyPanelCollapsed;

    setGalaxyPanelCollapsed(false);
    if (isGalaxyNarrow) setGalaxyExpandedDespiteNarrow(true);

    if (wasCollapsed) {
      setGalaxyPanelContentOpaque(false);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setGalaxyPanelContentOpaque(true));
      });
    } else {
      setGalaxyPanelContentOpaque(true);
    }
  }

  function collapseGalaxyIntelligencePanel() {
    galaxyManualCollapseRef.current = true;
    setGalaxyPanelContentOpaque(false);
    if (isGalaxyNarrow) setGalaxyExpandedDespiteNarrow(false);
    setGalaxyPanelCollapsed(true);
    window.setTimeout(() => setGalaxyPanelContentOpaque(true), 180);
  }

  function handleLeftNavToggle() {
    if (isMobileNav) {
      setMobileNavOpen((prev) => !prev);
      return;
    }
    if (workspaceNavOverride !== null) { // [workspace default layout] this visit only
      setWorkspaceNavCollapsed(!workspaceNavOverride);
      return;
    }
    setLeftNavCollapsedPreference((prev) => !prev);
  }

  function handleInspectorCollapseToggle() {
    if (isInspectorNarrow) {
      setInspectorExpandedDespiteNarrow((prev) => !prev);
      return;
    }
    setSidebarCollapsedPreference((prev) => !prev);
  }

  function handleNewChat() {
    setPendingNewChat({ projectId: null, draft: "" });
    setAppView("chat");
    setShowNewChatModal(true);
  }

  /**
   * "+" in the capsule row: a new Chat in the CURRENT Project. Knowledge resolves to the
   * remembered Constellation, else the Project's only accessible one; with several options
   * (or none) the existing Create Chat dialog asks, locked to this Project. Never arbitrary.
   */
  function handleNewChatInProject() {
    const projectId = activeData?.projectId ?? activeProjectId;
    if (!projectId) {
      handleNewChat();
      return;
    }
    const eligible = workingAccessibleOverviewConstellations.filter((item) => item.projectId === projectId);
    const knowledge = resolveNewChatKnowledge(eligible, rememberedConstellationRef.current[projectId]);
    if (knowledge.kind === "use") {
      whenUnsavedNavigationAllows(() => handleNewChatCreate({ chatType: "constellation", projectId, constellationId: knowledge.constellation.id }));
      return;
    }
    setPendingNewChat({ projectId, draft: "" });
    setAppView("chat");
    setShowNewChatModal(true);
  }

  /**
   * Composer "Project:" selector. Uses the app's own Project state: validates access, then
   * shows that Project's last active accessible Chat (else an open one). With no Chat yet it
   * follows the safe new-chat rule. Never moves a Chat between Projects.
   */
  function handleComposerSelectProject(projectId: string) {
    if (projectId === activeData?.projectId) return;
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      toast.error(PROJECT_ACTION_DENIED_MESSAGE);
      return;
    }
    const inProject = workingAccessibleChats.filter((c) => c.projectId === projectId);
    const remembered = lastActiveChatByProjectRef.current[projectId];
    const target = (remembered ? inProject.find((c) => c.id === remembered) : undefined)
      ?? inProject.find((c) => !closedChatIds.has(c.id) && c.chatType === "constellation")
      ?? inProject.find((c) => !closedChatIds.has(c.id))
      ?? inProject[0];
    if (target) {
      activateChat(target.id);
      return;
    }
    const eligible = workingAccessibleOverviewConstellations.filter((item) => item.projectId === projectId);
    const knowledge = resolveNewChatKnowledge(eligible, rememberedConstellationRef.current[projectId]);
    if (knowledge.kind === "use") {
      handleNewChatCreate({ chatType: "constellation", projectId, constellationId: knowledge.constellation.id });
      return;
    }
    if (knowledge.reason === "several-options") {
      setPendingNewChat({ projectId, draft: "" });
      setActiveProjectId(projectId);
      setShowNewChatModal(true);
      return;
    }
    const projectName = getProjectNameById(projectId, homeProjects) || "This Project";
    toast.message(`${projectName} has no knowledge you can use yet.`);
    handleOpenProjectOverview(projectId, "overview");
  }

  /**
   * Composer "Answers from:" selector. Constellation → empty Chat: changed in place;
   * Chat with messages: a draft conversation in the same Project. Galaxy → the Project's Galaxy
   * Chat. From Galaxy to a Constellation → a draft conversation in the same Project. Drafts are
   * saved only by their first message. The unsent text moves (never copied).
   */
  function handleComposerSelectKnowledge(option: KnowledgeContextOption) {
    const active = activeData;
    if (!active || !active.projectId) return;
    const draft = draftsByChatId[active.id] ?? "";
    const moveDraftTo = (targetId: string) => {
      if (!draft) return;
      setDraftsByChatId((p) => {
        // Move only into an empty composer; otherwise the text stays where it is (never lost,
        // never merged into another conversation's unsent text).
        if ((p[targetId] ?? "").trim()) return p;
        const next = { ...p };
        delete next[active.id];
        next[targetId] = draft;
        return next;
      });
    };
    if (option.kind === "galaxy") {
      if (active.chatType === "galaxy" || option.id === active.id) return;
      if (activateChat(option.id)) {
        moveDraftTo(option.id);
        setKnowledgeNotice({ chatId: option.id, kind: "to-galaxy", label: "Galaxy" });
      }
      return;
    }
    if (active.chatType === "constellation") {
      handleConstellationChange(option.id);
      return;
    }
    if (!assertConstellationUseAccess(active.projectId, option.id)) return;
    rememberedConstellationRef.current[active.projectId] = option.id;
    // Galaxy → Constellation: a DRAFT (saved only when its first message is sent).
    const created = startDraftChat(active.projectId, option.id, active.id);
    if (!created) return;
    moveDraftTo(created.id);
    focusChat(created);
    setKnowledgeNotice({ chatId: created.id, kind: "from-galaxy", label: option.label, pending: true });
  }

  /**
   * Simplified Core UX context picker. Same Project: the existing knowledge rule. Another Project:
   * opens that Project's chat with the chosen knowledge (an existing one, else a new saved chat, as
   * the Project switch does). The current chat and its unsent text stay in their own Project.
   */
  function handleComposerSelectContext(projectId: string, option: KnowledgeContextOption) {
    if (projectId === activeData?.projectId) {
      handleComposerSelectKnowledge(option);
      return;
    }
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      toast.error(PROJECT_ACTION_DENIED_MESSAGE);
      return;
    }
    if (option.kind === "galaxy") {
      activateChat(option.id);
      return;
    }
    if (!assertConstellationUseAccess(projectId, option.id)) return;
    rememberedConstellationRef.current[projectId] = option.id;
    const matching = workingAccessibleChats.filter((c) =>
      c.projectId === projectId && c.chatType === "constellation" && c.constellationId === option.id);
    const remembered = lastActiveChatByProjectRef.current[projectId];
    const target = (remembered ? matching.find((c) => c.id === remembered) : undefined)
      ?? matching.find((c) => !closedChatIds.has(c.id))
      ?? matching[0];
    if (target) {
      activateChat(target.id);
      return;
    }
    handleNewChatCreate({ chatType: "constellation", projectId, constellationId: option.id }, "");
  }

  function openChatFinder() {
    chatFinderOpenerRef.current = (typeof document !== "undefined" ? document.activeElement : null) as HTMLElement | null;
    setChatFinderOpen(true);
  }

  function closeChatFinder() {
    setChatFinderOpen(false);
    const opener = chatFinderOpenerRef.current;
    window.setTimeout(() => {
      if (opener && document.contains(opener)) opener.focus();
      else document.querySelector<HTMLElement>("[data-luxia-find-chats]")?.focus();
    }, 0);
  }

  /**
   * Home → Project Chat. Validates Project access, then resolves knowledge with the
   * shared safe rule (remembered → only option → ask). The typed question becomes the target
   * Chat's UNSENT draft (never sent, never written over another Chat's draft). An existing empty
   * Chat with the same knowledge is reused instead of creating a duplicate. With several options
   * the existing Create Chat dialog asks (draft kept); with none, Home stays as it is.
   */
  function handleNewChatFromProject(projectId: string, question?: string) {
    const draft = typeof question === "string" ? question.trim() : "";
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      toast.error(PROJECT_ACTION_DENIED_MESSAGE);
      return;
    }
    const eligible = workingAccessibleOverviewConstellations.filter((item) => item.projectId === projectId);
    const knowledge = resolveNewChatKnowledge(eligible, rememberedConstellationRef.current[projectId]);
    if (knowledge.kind === "use") {
      const constellationId = knowledge.constellation.id;
      const reusable = workingAccessibleChats.find((chat) =>
        chat.projectId === projectId
        && chat.chatType === "constellation"
        && chat.constellationId === constellationId
        && (chatMessages[chat.id]?.length ?? 0) === 0
        && !(draftsByChatId[chat.id] ?? "").trim());
      if (reusable) {
        whenUnsavedNavigationAllows(() => {
          if (!activateChat(reusable.id)) return;
          rememberedConstellationRef.current[projectId] = constellationId;
          if (draft) setChatDraft(reusable.id, draft);
        });
        return;
      }
      whenUnsavedNavigationAllows(() => handleNewChatCreate({ chatType: "constellation", projectId, constellationId }, draft));
      return;
    }
    if (knowledge.reason === "several-options") {
      setPendingNewChat({ projectId, draft });
      setActiveProjectId(projectId);
      setShowNewChatModal(true);
      return;
    }
    const projectName = getProjectNameById(projectId, homeProjects) || "This Project";
    toast.message(isExpertLayout() ? `Add documents or data to ${projectName} first` : `${projectName} has no Constellation you can chat with yet.`, {
      id: `add-knowledge-first-${projectId}`,
      description: draft ? "Your question is still here on Home." : isExpertLayout() ? "Then you can ask questions about them." : undefined,
    });
  }

  function handleNavigateHome() {
    navigateHomeView("overview");
  }

  /**
   * Opens Home in one of its views. Each view is its own history entry at "/" (push), so Back
   * returns to the view the user actually came from; nothing is written when already there.
   */
  /** v3.1 (preview): the Projects page and All conversations have their own URLs (the existing pages). */
  function homeBrowseUrl(browse: HomeBrowseMode) {
    if (!isWorkspaceSidebar()) return "/";
    if (browse === "projects") return "/projects";
    if (browse === "your-work") return "/conversations";
    return "/";
  }
  function navigateHomeView(browse: HomeBrowseMode) {
    setAppView("home");
    setHomeBrowseMode(browse);
    setActiveProjectId(null);
    setProjectBrowseMode("overview");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setSettingsSection("general");
    setAccessLevelId(null);
    setDataSourceSettingsId(null);
    setShowNewChatModal(false);
    setPendingNewChat(null);
    setShowNewProjectModal(false);
    setHomeScrollRequest((value) => value + 1);
    if (typeof window !== "undefined") {
      const url = homeBrowseUrl(browse);
      if (window.location.pathname === "/home" || window.location.pathname === "/home/") {
        luxiaHistory.replace(homeHistoryState(browse), "", url);
      } else if (url !== "/" ? window.location.pathname !== url : !isHomePath(window.location.pathname)) {
        luxiaHistory.push(homeHistoryState(browse), "", url);
      } else if (readHomeBrowseFromState(window.history.state) !== browse) {
        luxiaHistory.push(homeHistoryState(browse), "", url);
      }
    }
  }

  /** Sidebar / chrome navigation while create or capability-manage drafts are dirty. */
  function whenUnsavedNavigationAllows(proceed: () => void, options?: { capsule?: boolean }) {
    runWithUnsavedNavigationGuard(constellationCreateGuardRef.current, () => {
      runWithUnsavedNavigationGuard(capabilityManageGuardRef.current, () => {
        runWithUnsavedNavigationGuard(documentReviewGuardRef.current, () => {
          runWithUnsavedNavigationGuard(options?.capsule === false ? null : capsuleGuardRef.current, proceed);
        });
      });
    });
  }

  function syncConstellationSettingsPath(
    projectId: string,
    constellationId: string,
    options?: {
      capabilityPath?: string | null;
      section?: ConstellationSettingsSectionId;
      /** Include `?tab=` even for General (tab switches / explicit destinations). */
      explicitTab?: boolean;
      replace?: boolean;
    },
  ) {
    if (typeof window === "undefined") return;
    const capabilityPath = options?.capabilityPath;
    const next = capabilityPath
      ? getConstellationSettingsCapabilityPath(projectId, constellationId, capabilityPath)
      : getConstellationSettingsPath(projectId, constellationId, {
          tab: constellationSettingsSectionToTab(options?.section ?? "general"),
          includeTabQuery: Boolean(options?.explicitTab),
        });
    const current = `${window.location.pathname}${window.location.search}`;
    if (current === next) return;
    const state = {
      luxiaView: "constellation-settings" as const,
      projectId,
      constellationId,
      capabilityPath: capabilityPath ?? undefined,
      section: options?.section ?? "general",
    };
    if (options?.replace) {
      luxiaHistory.replace(state, "", next);
    } else {
      luxiaHistory.push(state, "", next);
    }
  }

  function handleOpenConstellationSettings(
    projectId: string,
    constellationId: string,
    section: ConstellationSettingsSectionId = "general",
    options?: { explicitTab?: boolean; focusHeading?: boolean },
  ) {
    setActiveProjectId(projectId);
    setSettingsConstellationId(constellationId);
    setSettingsCapabilityPath(null);
    setSettingsSection(section);
    setAppView("constellation-settings");
    syncConstellationSettingsPath(projectId, constellationId, {
      section,
      explicitTab: options?.explicitTab ?? section !== "general",
    });
    if (options?.focusHeading) {
      setSettingsFocusHeadingToken((value) => value + 1);
    }
  }

  function handleOpenConstellationCapability(
    projectId: string,
    constellationId: string,
    capabilityId: CapsuleCapabilityId,
  ) {
    const capabilityPath = CAPSULE_CAPABILITY_PATH[capabilityId];
    setActiveProjectId(projectId);
    setSettingsConstellationId(constellationId);
    setSettingsCapabilityPath(capabilityPath);
    setSettingsSection("configuration");
    setAppView("constellation-settings");
    syncConstellationSettingsPath(projectId, constellationId, { capabilityPath });
  }

  function handleConstellationSettingsSectionChange(
    projectId: string,
    constellationId: string,
    section: ConstellationSettingsSectionId,
  ) {
    if (section === settingsSection && !settingsCapabilityPath) return;
    setSettingsSection(section);
    setSettingsCapabilityPath(null);
    syncConstellationSettingsPath(projectId, constellationId, {
      section,
      explicitTab: true,
    });
  }

  function handleOpenConstellationsList(projectId: string) {
    setActiveProjectId(projectId);
    setProjectBrowseMode("constellations");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAppView("project");
    if (typeof window !== "undefined") {
      const next = getConstellationsPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "project", projectId, browse: "constellations" },
          "",
          next,
        );
      }
    }
  }

  function handleOpenChatsList(projectId: string) {
    setActiveProjectId(projectId);
    setProjectBrowseMode("chats");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAppView("project");
    if (typeof window !== "undefined") {
      const next = getProjectChatsPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "project", projectId, browse: "chats" },
          "",
          next,
        );
      }
    }
  }

  function handleOpenActivityList(projectId: string) {
    setActiveProjectId(projectId);
    setProjectBrowseMode("activity");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAppView("project");
    if (typeof window !== "undefined") {
      const next = getProjectActivityPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "project", projectId, browse: "activity" },
          "",
          next,
        );
      }
    }
  }

  function handleOpenProjectMembers(projectId: string) {
    setActiveProjectId(projectId);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setVidgetId(null);
    setAppView("project-members");
    if (typeof window !== "undefined") {
      const next = getProjectMembersPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "project-members", projectId }, "", next);
      }
    }
  }

  function handleOpenProjectVidgets(projectId: string) {
    setActiveProjectId(projectId);
    setVidgetId(null);
    setVidgetSettingsSection("general");
    setVidgetInboxSessionId(null);
    setVidgetInboxSearch("");
    setAppView("project-vidgets");
    if (typeof window !== "undefined") {
      const next = getProjectVidgetsPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "project-vidgets", projectId }, "", next);
      }
    }
  }

  function handleOpenProjectPipelines(projectId: string) {
    if (!canViewProjectPipelines()) {
      handleOpenProjectOverview(projectId, "overview");
      return;
    }
    setActiveProjectId(projectId);
    setVidgetId(null);
    setPipelineId(null);
    setPipelineRunId(null);
    setAppView("project-pipelines");
    if (typeof window !== "undefined") {
      const next = getProjectPipelinesPath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "project-pipelines", projectId }, "", next);
      }
    }
  }

  function handleOpenPipelineDetail(projectId: string, nextPipelineId: string) {
    if (!canViewProjectPipelines()) {
      handleOpenProjectOverview(projectId, "overview");
      return;
    }
    // Always enter the detail route; missing pipeline renders generic not-found.
    setActiveProjectId(projectId);
    setVidgetId(null);
    setPipelineId(nextPipelineId);
    setPipelineRunId(null);
    setPipelineRunFocusTaskKey(null);
    setAppView("pipeline-detail");
    if (typeof window !== "undefined") {
      const next = getPipelinePath(projectId, nextPipelineId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "pipeline-detail", projectId, pipelineId: nextPipelineId },
          "",
          next,
        );
      }
    }
  }

  function handleOpenPipelineRun(
    projectId: string,
    nextPipelineId: string,
    nextRunId: string,
    taskKey?: string,
  ) {
    if (!canViewProjectPipelines()) {
      handleOpenProjectOverview(projectId, "overview");
      return;
    }
    const pipeline = getPipelineById(projectId, nextPipelineId, pipelinesState);
    const run = pipeline
      ? getRunById(projectId, nextPipelineId, nextRunId, pipelineRunsState)
      : null;
    if (pipeline && !run) {
      // Parent exists but run does not — return to Pipeline Detail.
      handleOpenPipelineDetail(projectId, nextPipelineId);
      return;
    }
    // Missing parent pipeline keeps the run URL and shows generic Pipeline not-found.
    setActiveProjectId(projectId);
    setVidgetId(null);
    setPipelineId(nextPipelineId);
    setPipelineRunId(nextRunId);
    setPipelineRunFocusTaskKey(taskKey ?? null);
    setAppView("pipeline-run-detail");
    if (typeof window !== "undefined") {
      const next = getPipelineRunPath(projectId, nextPipelineId, nextRunId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          {
            luxiaView: "pipeline-run-detail",
            projectId,
            pipelineId: nextPipelineId,
            runId: nextRunId,
          },
          "",
          next,
        );
      }
    }
  }

  function handlePrototypeRunPipeline(
    projectId: string,
    nextPipelineId: string,
  ): string | null {
    const pipeline = getPipelineById(projectId, nextPipelineId, pipelinesState);
    if (!pipeline) return null;
    const role = projectRoleFor(projectId);
    const orgAdmin = isOrganizationAdmin(prototypeUserId);
    if (!canTriggerPipeline(pipeline, role, orgAdmin)) {
      toast.error(PIPELINE_TRIGGER_DENIED_MESSAGE);
      return null;
    }
    const { run, tasks } = createPrototypeRunningRun({ projectId, pipeline });
    setPipelineRunsState((prev) => [run, ...prev]);
    setPipelineTasksState((prev) => [...tasks, ...prev]);
    setPipelinesState((prev) =>
      prev.map((item) =>
        item.id === pipeline.id && item.projectId === projectId
          ? { ...item, status: "running", lastRunAt: run.startedAt }
          : item,
      ),
    );
    toast.success("Pipeline run started", {
      action: {
        label: "View run",
        onClick: () => {
          handleOpenPipelineRun(projectId, nextPipelineId, run.id);
        },
      },
    });
    return run.id;
  }

  function handlePrototypeSavePipelineVariables(
    projectId: string,
    nextPipelineId: string,
    nextVariables: PipelineVariableRecord[],
  ) {
    const pipeline = getPipelineById(projectId, nextPipelineId, pipelinesState);
    if (!pipeline) return;
    const role = projectRoleFor(projectId);
    const orgAdmin = isOrganizationAdmin(prototypeUserId);
    if (!canUpdatePipelineVariables(pipeline, role, orgAdmin)) {
      toast.error(PIPELINE_VARIABLES_DENIED_MESSAGE);
      return;
    }
    setPipelineVariablesState((prev) => {
      const ids = new Set(nextVariables.map((item) => item.id));
      return [
        ...prev.filter((item) => !ids.has(item.id)),
        ...nextVariables.map((item) => ({
          ...item,
          allowedValues: item.allowedValues ? [...item.allowedValues] : undefined,
        })),
      ];
    });
    toast.success("Changes saved.");
  }

  function handlePrototypeRetryPipelineTask(
    projectId: string,
    nextPipelineId: string,
    nextRunId: string,
    taskId: string,
  ): boolean {
    const pipeline = getPipelineById(projectId, nextPipelineId, pipelinesState);
    if (!pipeline) return false;
    const task = pipelineTasksState.find(
      (item) =>
        item.id === taskId
        && item.runId === nextRunId
        && item.pipelineId === nextPipelineId
        && item.projectId === projectId,
    );
    if (!task) return false;
    const role = projectRoleFor(projectId);
    const orgAdmin = isOrganizationAdmin(prototypeUserId);
    if (!canRetryFailedTask(pipeline, task.status, role, orgAdmin)) {
      toast.error(PIPELINE_RETRY_DENIED_MESSAGE);
      return false;
    }
    setPipelineTasksState((prev) => applyPrototypeTaskRetry(prev, taskId));
    setPipelineRunsState((prev) =>
      prev.map((item) =>
        item.id === nextRunId
          ? {
              ...item,
              status: "running",
              durationSeconds: null,
              failedTaskCount: undefined,
            }
          : item,
      ),
    );
    setPipelinesState((prev) =>
      prev.map((item) =>
        item.id === nextPipelineId && item.projectId === projectId
          ? { ...item, status: "running", lastRunAt: new Date().toISOString() }
          : item,
      ),
    );
    toast.success("Retry requested");
    return true;
  }

  function handleOpenSharedReview(shareId: string) {
    const id = shareId.trim();
    if (!id) return;
    setSharedReviewShareId(id);
    setAppView("shared-review");
    if (typeof window !== "undefined") {
      const next = getSharedReviewPath(id);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "shared-review", shareId: id }, "", next);
      }
    }
  }

  function handleOpenVidgetInbox(
    projectId: string,
    options?: {
      sessionId?: string | null;
      query?: Partial<VidgetInboxQuery>;
      search?: string;
      history?: "push" | "replace";
    },
  ) {
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      handleNavigateHome();
      return;
    }
    if (!canReviewVidgetInbox(projectRoleFor(projectId))) {
      toast.error(VIDGET_INBOX_DENIED_MESSAGE);
      handleOpenProjectVidgets(projectId);
      return;
    }
    const parsed = options?.search
      ? parseVidgetInboxQueryFromSearch(options.search)
      : vidgetInboxQueryFromPartial(options?.query);
    const query = options && Object.prototype.hasOwnProperty.call(options, "sessionId")
      ? { ...parsed, sessionId: options.sessionId?.trim() || "" }
      : parsed;
    const search = serializeVidgetInboxQuery(query);
    const sessionId = query.sessionId || null;
    setActiveProjectId(projectId);
    setVidgetId(null);
    setVidgetInboxSessionId(sessionId);
    setVidgetInboxSearch(search ? `?${search}` : "");
    setAppView("vidget-inbox");
    if (typeof window !== "undefined") {
      const next = getVidgetInboxPath(projectId, { search });
      const current = `${window.location.pathname}${window.location.search}`;
      if (current === next) return;
      const state = { luxiaView: "vidget-inbox", projectId, sessionId };
      if (options?.history === "replace") {
        luxiaHistory.replace(state, "", next);
      } else {
        luxiaHistory.push(state, "", next);
      }
    }
  }

  function handleOpenVidgetSettings(
    projectId: string,
    nextVidgetId: string,
    section?: VidgetSettingsSectionId,
    focusPreview = false,
  ) {
    const resolvedSection = focusPreview ? "interface" : (section ?? "general");
    setActiveProjectId(projectId);
    setVidgetId(nextVidgetId);
    setVidgetSettingsSection(resolvedSection);
    setVidgetSettingsFocusPreview(focusPreview);
    setAppView("vidget-settings");
    if (typeof window !== "undefined") {
      const next = getVidgetSettingsPath(projectId, nextVidgetId, {
        tab: vidgetSettingsSectionToTab(resolvedSection),
      });
      const current = `${window.location.pathname}${window.location.search}`;
      if (current !== next) {
        luxiaHistory.push(
          { luxiaView: "vidget-settings", projectId, vidgetId: nextVidgetId, section: resolvedSection },
          "",
          next,
        );
      }
    }
  }

  function handleOpenCreateVidget(projectId: string, preset: VidgetCreateSourcePreset) {
    if (!canManageVidgets(projectRoleFor(projectId))) {
      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
      return;
    }
    setCreateVidgetProjectId(projectId);
    setCreateVidgetPreset(preset);
    setCreateVidgetOpen(true);
  }

  function handleCreateVidgetSubmit(payload: CreateVidgetSubmitPayload): boolean {
    const projectId = createVidgetProjectId;
    if (!projectId) return false;
    if (!canManageVidgets(projectRoleFor(projectId))) {
      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
      return false;
    }

    const project = homeProjects.find((entry) => entry.id === projectId);
    const projectGalaxyId = project?.galaxyId
      ?? findGalaxyChatForProject(projectId, chats, homeProjects)?.id
      ?? null;

    const projectConstellations = allConstellations.map((item) => ({
      id: item.id,
      projectId: item.projectId,
    }));

    const resolved = resolveVidgetCreateSource(payload, {
      projectId,
      projectGalaxyId,
      projectConstellations,
    });
    if (!resolved.ok) {
      toast.error(resolved.message);
      return false;
    }

    try {
      const record = buildEmptyVidget({
        projectId,
        name: payload.name,
        channel: payload.channel,
        sourceType: resolved.source.sourceType,
        galaxyId: resolved.source.galaxyId,
        constellationId: resolved.source.constellationId,
        galaxyConstellationIds: resolved.source.galaxyConstellationIds,
        routingMode: payload.routingMode,
      });
      setVidgetsState((prev) => [record, ...prev]);
      setCreateVidgetOpen(false);
      toast.success("Vidget created");
      handleOpenVidgetSettings(projectId, record.id);
      return true;
    } catch {
      toast.error("Could not create Vidget with the selected source.");
      return false;
    }
  }

  function handleOpenAccessLevels() {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("access-levels");
    if (typeof window !== "undefined") {
      const next = getAccessLevelsPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "access-levels" }, "", next);
      }
    }
  }

  function handleOpenOrganizationUsers() {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("organization-users");
    if (typeof window !== "undefined") {
      const next = getOrganizationUsersPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "organization-users" }, "", next);
      }
    }
  }

  function handleOpenOrganizationUser(userId: string) {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(userId);
    setDataSourceSettingsId(null);
    setAppView("organization-user");
    if (typeof window !== "undefined") {
      const next = getOrganizationUserPath(userId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "organization-user", userId },
          "",
          next,
        );
      }
    }
  }

  function handleInviteOrganizationUser(payload: InviteOrganizationUserPayload) {
    if (!canAdministerAccessLevels(prototypeUserId)) {
      toast.error("You do not have permission to invite organization users.");
      return;
    }
    const id = `user-${Date.now()}`;
    const invitedAt = new Date().toISOString();
    const newUser: OrganizationUser = {
      id,
      name: payload.name,
      email: payload.email,
      orgRole: payload.orgRole,
      status: "pending",
      jobTitle: "",
      mobile: "",
      mfaEnabled: false,
      mfaMethod: null,
    };
    setOrganizationUsersState((prev) => [...prev, newUser]);
    if (payload.projectAssignments.length > 0) {
      setProjectMembershipsState((prev) => [
        ...prev,
        ...payload.projectAssignments.map((assignment, index) => ({
          id: `pm-invite-${Date.now()}-${index}`,
          projectId: assignment.projectId,
          userId: id,
          projectRole: assignment.projectRole,
          status: "pending" as const,
          joinedOrInvitedAt: invitedAt,
        })),
      ]);
    }
    if (payload.accessLevelIds.length > 0) {
      setAccessLevelsState((prev) =>
        prev.map((level) => {
          if (!payload.accessLevelIds.includes(level.id)) return level;
          if (level.memberUserIds.includes(id)) return level;
          return {
            ...level,
            memberUserIds: [...level.memberUserIds, id],
            updatedAt: invitedAt,
          };
        }),
      );
    }
    toast.success("Invitation sent.");
    handleOpenOrganizationUser(id);
  }

  function removeOrganizationUserCompletely(userId: string) {
    setOrganizationUsersState((prev) => prev.filter((user) => user.id !== userId));
    setProjectMembershipsState((prev) =>
      prev.filter((membership) => membership.userId !== userId),
    );
    setAccessLevelsState((prev) =>
      prev.map((level) => ({
        ...level,
        memberUserIds: level.memberUserIds.filter((id) => id !== userId),
      })),
    );
    if (prototypeUserId === userId) {
      const fallback =
        organizationUsersState.find(
          (user) => user.id !== userId && user.status === "active",
        )?.id
        ?? CURRENT_USER_ID;
      setPrototypeUserId(fallback);
    }
    if (organizationUserId === userId) {
      handleOpenOrganizationUsers();
    }
  }

  function handleOpenDataSources() {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setDataSourceSettingsFocus(null);
    setAppView("data-sources");
    if (typeof window !== "undefined") {
      const next = getDataSourcesPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "data-sources" }, "", next);
      }
    }
  }

  function handleOpenAdminPipelines() {
    if (!canAdministerAccessLevels(prototypeUserId)) {
      toast.error("Only Organization Admins can access Pipeline Admin.");
      return;
    }
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("admin-pipelines");
    if (typeof window !== "undefined") {
      const next = getAdminPipelinesPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "admin-pipelines" }, "", next);
      }
    }
  }

  function handleOpenWritingAssistant() {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("writing-assistant");
    if (typeof window !== "undefined") {
      const next = getWritingAssistantPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "writing-assistant" }, "", next);
      }
    }
  }

  function handleOpenChatInWritingAssistant(content: string) {
    const projectId =
      chats.find((chat) => chat.id === activeChat)?.projectId
      ?? activeProjectId
      ?? null;
    if (!queueWritingAssistantHandoff(content, { projectId })) return;
    handleOpenWritingAssistant();
  }

  /** Explore Luxia; never opened automatically. */
  function handleOpenExplore(
    section: ExplorePathSection | null = null,
    options: { slug?: string | null; from?: ExploreReturnTo } = {},
  ) {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    const slug = options.slug ?? null;
    setExploreSection(section);
    setExploreSlug(slug);
    setExploreReturnTo(slug ? options.from ?? null : null);
    setAppView("explore");
    setHomeScrollRequest((value) => value + 1);
    if (typeof window !== "undefined") {
      const next = getExplorePath(section, slug);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "explore", exploreFrom: slug ? options.from ?? null : null }, "", next);
      }
    }
  }

  /** Explore links go only to real, existing destinations (each keeps its own access checks). */
  function handleExploreAction(action: ExploreAction) {
    if (action.kind === "url") {
      window.open(action.href, "_blank", "noopener,noreferrer");
      return;
    }
    switch (action.route) {
      case "writing-assistant": handleOpenWritingAssistant(); break;
      case "data-sources": handleOpenDataSources(); break;
      case "tools": handleOpenTools(); break;
      case "home": handleNavigateHome(); break;
      case "projects":
        navigateHomeView("projects");
        break;
    }
  }

  function handleOpenTools() {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("tools");
    if (typeof window !== "undefined") {
      const next = getToolsPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "tools" }, "", next);
      }
    }
  }

  /** VerifAI Tool: the workspace (new review, or one review — same id as in Chat) or Review History. */
  function handleOpenVerifaiTool(reviewId: string | null = null, view: VerifaiToolView = "workspace") {
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setVerifaiToolView(view);
    setVerifaiToolReviewId(view === "history" ? null : reviewId);
    setAppView("verifai-tool");
    if (typeof window !== "undefined") {
      const next = view === "history" ? getVerifaiHistoryPath() : reviewId ? getVerifaiReviewPath(reviewId) : getVerifaiToolPath();
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "verifai-tool" }, "", next);
      }
    }
  }

  /** Opens a Tool from any Tools surface (Tools page, Home tiles, Luxia AI); "tools" opens the Tools page. */
  function handleOpenTool(toolId: string) {
    if (toolId === "writing-assistant") handleOpenWritingAssistant();
    else if (toolId === "verifai") handleOpenVerifaiTool();
    else if (toolId === "tools") handleOpenTools();
  }

  /**
   * Ask Luxia on Home: resumes a saved conversation in the Home chat (when it exists in this user's
   * history) and shows Home. `replace` swaps the current URL (an old `/luxia-ai` link) for `/`.
   */
  function openLuxiaAiOnHome(conversationId: string | null, options: { replace?: boolean } = {}) {
    if (conversationId && getLuxiaAiConversation(prototypeUserId, conversationId)) {
      setHomeLuxiaAiConversation(prototypeUserId, conversationId);
    }
    if (!options.replace) {
      navigateHomeView("overview");
      return;
    }
    setSharedReviewShareId(null);
    setAppView("home");
    setHomeBrowseMode("overview");
    setActiveProjectId(null);
    setProjectBrowseMode("overview");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setSettingsSection("general");
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    if (typeof window !== "undefined") luxiaHistory.replace({ luxiaView: "home" }, "", "/");
  }

  /**
   * Luxia AI workspace: a global page (no Project), on one saved conversation or a new one. While the
   * standalone page is inactive (`LUXIA_AI_WORKSPACE_AVAILABLE`), every caller lands on Home instead.
   */
  function handleOpenLuxiaAi(conversationId: string | null = null, options: { replace?: boolean } = {}) {
    if (!LUXIA_AI_WORKSPACE_AVAILABLE) {
      openLuxiaAiOnHome(conversationId, options);
      return;
    }
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setLuxiaAiConversationId(conversationId);
    setAppView("luxia-ai");
    if (typeof window !== "undefined") {
      const next = getLuxiaAiPath(conversationId);
      if (window.location.pathname !== next) {
        if (options.replace) luxiaHistory.replace({ luxiaView: "luxia-ai" }, "", next);
        else luxiaHistory.push({ luxiaView: "luxia-ai" }, "", next);
      }
    }
  }

  function handleOpenAccountSettings(section: AccountSettingsSectionId = accountSettingsSection) {
    const next =
      section === "analytics" && !canViewOrganizationAnalytics(prototypeUserId)
        ? "general"
        : section;
    setProjectAssistantOpen(false);
    setAccountSettingsSection(next);
    setAccountSettingsOpen(true);
    setMobileNavOpen(false);
  }

  function handleAccountSettingsSectionChange(section: AccountSettingsSectionId) {
    if (section === "analytics" && !canViewOrganizationAnalytics(prototypeUserId)) return;
    setAccountSettingsSection(section);
  }

  function handleCloseAccountSettings() {
    setAccountSettingsOpen(false);
  }

  function handleUpdateProfile(
    userId: string,
    draft: { name: string; jobTitle: string; mobile: string },
  ) {
    const nextName = draft.name.trim();
    if (!nextName) return;
    setOrganizationUsersState((prev) =>
      prev.map((user) =>
        user.id === userId
          ? {
              ...user,
              name: nextName,
              jobTitle: draft.jobTitle.trim(),
              mobile: draft.mobile.trim(),
            }
          : user,
      ),
    );
  }

  function handleUpdateProfileMfa(
    userId: string,
    next: { mfaEnabled: boolean; mfaMethod: PrototypeMfaMethod | null },
  ) {
    setOrganizationUsersState((prev) =>
      prev.map((user) =>
        user.id === userId
          ? {
              ...user,
              mfaEnabled: next.mfaEnabled,
              mfaMethod: next.mfaEnabled ? next.mfaMethod : null,
            }
          : user,
      ),
    );
  }

  function handleSettingsOpenDataSources() {
    setAccountSettingsOpen(false);
    handleOpenDataSources();
  }

  function handleSettingsOpenUsers() {
    setAccountSettingsOpen(false);
    handleOpenOrganizationUsers();
  }

  function handleSettingsOpenAccessLevels() {
    setAccountSettingsOpen(false);
    handleOpenAccessLevels();
  }

  function handleOpenAccessLevel(id: string) {
    if (id === "new" && !canAdministerAccessLevels(prototypeUserId)) {
      toast.error(ACCESS_LEVEL_CREATE_DENIED_MESSAGE);
      return;
    }
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(id);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setAppView("access-level");
    if (typeof window !== "undefined") {
      const next = getAccessLevelPath(id);
      if (window.location.pathname !== next) {
        luxiaHistory.push({ luxiaView: "access-level", accessLevelId: id }, "", next);
      }
    }
  }

  function handleCreateAccessLevel() {
    if (!canAdministerAccessLevels(prototypeUserId)) {
      toast.error(ACCESS_LEVEL_CREATE_DENIED_MESSAGE);
      return;
    }
    accessLevelCreateDraftRef.current = null;
    handleOpenAccessLevel("new");
  }

  function handleOpenDataSourceSettings(
    dataSourceId: string,
    options?: {
      focus?: DataSourceSettingsFocusSection;
      /**
       * Trusted just-created catalog row from the local create flow.
       * Merged into the access catalog only when React state has not committed yet.
       * Existing-library opens must omit this — they still use live dataSourcesState.
       */
      createdSource?: DataSourceCatalogItem;
    },
  ) {
    // Avoid stale-state deny after create: setDataSourcesState has not re-rendered yet.
    const created = options?.createdSource;
    const catalogForAccess =
      created && created.id === dataSourceId
        ? (
          dataSourcesState.some((item) => item.id === dataSourceId)
            ? dataSourcesState
            : [...dataSourcesState, created]
        )
        : dataSourcesState;

    const allowed = canUserAccessDataSource(
      dataSourceId,
      accessLevelsState,
      catalogForAccess,
      prototypeUserId,
    );
    if (!allowed) {
      toast.error("You do not have access to this Data Source.");
      handleOpenDataSources();
      return;
    }
    setActiveProjectId(null);
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setDataSourceSettingsId(dataSourceId);
    setDataSourceSettingsFocus(options?.focus ?? null);
    setAppView("data-source-settings");
    if (typeof window !== "undefined") {
      const next = getDataSourceSettingsPath(dataSourceId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "data-source-settings", dataSourceId },
          "",
          next,
        );
      }
    }
  }

  function resolveConstellationSettingsRecordForView(
    constellationId: string,
  ): ConstellationSettingsRecord | undefined {
    const existing = constellationSettingsById[constellationId];
    if (existing) {
      return withLiveProjectNameOnSettingsRecord(existing, homeProjects);
    }

    const seeded = getConstellationSettingsRecord(constellationId);
    if (seeded) return cloneConstellationSettingsRecord(seeded);

    const constellation = allConstellations.find((item) => item.id === constellationId);
    if (!constellation) return undefined;

    return buildSettingsForConstellation({
      id: constellation.id,
      projectId: constellation.projectId,
      projectName: getProjectNameById(constellation.projectId, homeProjects),
      name: constellation.label,
      description: constellation.description ?? HERO_DESCRIPTION_PLACEHOLDER,
      type: constellation.type,
    });
  }

  function upsertConstellationSettingsRecord(
    constellationId: string,
    updater: (record: ConstellationSettingsRecord) => ConstellationSettingsRecord,
  ) {
    setConstellationSettingsById((prev) => {
      let current = prev[constellationId];
      if (!current) {
        const seeded = getConstellationSettingsRecord(constellationId);
        if (seeded) {
          current = cloneConstellationSettingsRecord(seeded);
        } else {
          const constellation = allConstellations.find((item) => item.id === constellationId);
          if (!constellation) return prev;
          current = buildSettingsForConstellation({
            id: constellation.id,
            projectId: constellation.projectId,
            projectName: getProjectNameById(constellation.projectId, homeProjects),
            name: constellation.label,
            description: constellation.description ?? HERO_DESCRIPTION_PLACEHOLDER,
            type: constellation.type,
          });
        }
      }
      return {
        ...prev,
        [constellationId]: updater(cloneConstellationSettingsRecord(current)),
      };
    });
  }

  function handleSaveConstellationSettings(
    constellationId: string,
    draft: ConstellationSettingsDraft,
  ) {
    const current = resolveConstellationSettingsRecordForView(constellationId);
    if (!current) return;
    if (!guardConstellationConfigure(current.projectId)) return;
    upsertConstellationSettingsRecord(constellationId, (existing) => ({
      ...existing,
      name: draft.name,
      description: draft.description,
      updatedAt: "Just now",
    }));
    setRuntimeConstellations((prev) => prev.map((item) => (
      item.id === constellationId
        ? { ...item, label: draft.name, description: draft.description }
        : item
    )));
  }

  function resolveConstellationSourceEntry(
    constellation: Constellation,
    settingsById: Record<string, ConstellationSettingsRecord> = constellationSettingsById,
  ): ProjectConstellationSourceEntry {
    const settings = settingsById[constellation.id]
      ?? getConstellationSettingsRecord(constellation.id);
    const canonical = getCanonicalConstellationById(constellation.id);
    const status = settings?.status ?? canonical?.status ?? "active";
    const dataSourceIds = settings
      ? settings.connectedSources.map((source) => source.id)
      : (canonical?.dataSourceIds ?? []);
    return {
      constellationId: constellation.id,
      projectId: constellation.projectId,
      status,
      dataSourceIds,
    };
  }

  function buildProjectSourceEntries(
    projectId: string,
    options?: {
      settingsById?: Record<string, ConstellationSettingsRecord>;
      constellations?: Constellation[];
      omitConstellationIds?: ReadonlySet<string>;
    },
  ): ProjectConstellationSourceEntry[] {
    const settingsById = options?.settingsById ?? constellationSettingsById;
    const constellations = options?.constellations ?? allConstellations;
    const omit = options?.omitConstellationIds;
    return constellations
      .filter((item) => item.projectId === projectId && !omit?.has(item.id))
      .map((item) => resolveConstellationSourceEntry(item, settingsById));
  }

  function resolveConnectedSourceIds(constellationId: string): string[] {
    const record = resolveConstellationSettingsRecordForView(constellationId);
    return record?.connectedSources.map((source) => source.id) ?? [];
  }

  function assertConstellationUseAccess(
    projectId: string,
    constellationId: string,
  ): boolean {
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    const connectedSourceIds = resolveConnectedSourceIds(constellationId);
    const result = evaluateConstellationUseAccess({
      userId: prototypeUserId,
      projectRole: membership?.projectRole ?? null,
      membershipStatus: membership?.status,
      connectedSourceIds,
      accessLevels: accessLevelsState,
      dataSources: dataSourcesState,
    });
    if (!result.available) {
      setConstellationAccessBlock({
        projectId,
        constellationId,
        reason: result.reason,
      });
      return false;
    }
    return true;
  }

  function projectRoleFor(projectId: string) {
    return getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    )?.projectRole ?? null;
  }

  function userCanArchiveProject(projectId: string): boolean {
    return canArchiveProject(projectRoleFor(projectId));
  }

  function userCanDeleteProject(projectId: string): boolean {
    return canDeleteProject(projectRoleFor(projectId));
  }

  function userCanRestoreProject(projectId: string): boolean {
    return canArchiveProject(projectRoleFor(projectId));
  }

  function userCanConfigureProject(projectId: string): boolean {
    return canAdministerProjectConfiguration(
      prototypeUserId,
      projectRoleFor(projectId),
    );
  }

  function isConstellationWorkingAccessible(
    projectId: string,
    constellationId: string,
  ): boolean {
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      return false;
    }
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    return evaluateConstellationUseAccess({
      userId: prototypeUserId,
      projectRole: membership?.projectRole ?? null,
      membershipStatus: membership?.status,
      connectedSourceIds: resolveConnectedSourceIds(constellationId),
      accessLevels: accessLevelsState,
      dataSources: dataSourcesState,
    }).available;
  }

  function isChatWorkingAccessible(chat: {
    chatType: string;
    projectId: string;
    constellationId?: string;
  }): boolean {
    return isWorkingChatAccessible({
      chatType: chat.chatType,
      projectId: chat.projectId,
      constellationId: chat.constellationId,
      userId: prototypeUserId,
      memberships: projectMembershipsState,
      accessLevels: accessLevelsState,
      dataSources: dataSourcesState,
      connectedSourceIds: chat.constellationId
        ? resolveConnectedSourceIds(chat.constellationId)
        : [],
    });
  }

  function guardConstellationConfigure(projectId: string): boolean {
    if (canAdministerProjectConfiguration(prototypeUserId, projectRoleFor(projectId))) {
      return true;
    }
    toast.error(CONSTELLATION_CONFIGURE_DENIED_MESSAGE);
    return false;
  }

  function guardConstellationKnowledge(projectId: string): boolean {
    if (canEditConstellationKnowledge(projectRoleFor(projectId))) {
      return true;
    }
    toast.error(CONSTELLATION_KNOWLEDGE_DENIED_MESSAGE);
    return false;
  }

  function guardAccessLevelMutation(): boolean {
    if (canAdministerAccessLevels(prototypeUserId)) return true;
    toast.error(ACCESS_LEVEL_DENIED_MESSAGE);
    return false;
  }

  function guardConstellationArchive(projectId: string): boolean {
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    if (canArchiveConstellation(membership?.projectRole)) return true;
    toast.error(PROJECT_ACTION_DENIED_MESSAGE);
    return false;
  }

  function guardConstellationDelete(projectId: string): boolean {
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    if (canDeleteConstellation(membership?.projectRole)) return true;
    toast.error(PROJECT_ACTION_DENIED_MESSAGE);
    return false;
  }

  function guardProjectArchive(projectId: string): boolean {
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    if (canArchiveProject(membership?.projectRole)) return true;
    toast.error(PROJECT_ACTION_DENIED_MESSAGE);
    return false;
  }

  function guardProjectDelete(projectId: string): boolean {
    const membership = getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    );
    if (canDeleteProject(membership?.projectRole)) return true;
    toast.error(PROJECT_ACTION_DENIED_MESSAGE);
    return false;
  }

  useEffect(() => {
    setPrototypeCurrentUserId(prototypeUserId);
    // Remembered Chat preferences belong to one user; a demo identity switch starts clean.
    rememberedConstellationRef.current = {};
    lastActiveChatByProjectRef.current = {};
    setKnowledgeNotice(null);
    // Home conversations belong to one user: a demo identity switch starts clean.
    setHomeSessions({});
    setHomeNotice(null);
    setChatActivityAt({});
  }, [prototypeUserId]);

  // Bring a fresh notice into view (it follows the last message in a populated chat).
  useEffect(() => {
    if (!knowledgeNotice) return;
    const frame = window.requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView({ block: "end" }));
    return () => window.cancelAnimationFrame(frame);
  }, [knowledgeNotice]);

  // The notice belongs to one chat: opening any other chat (or Project) retires it.
  useEffect(() => {
    setKnowledgeNotice((notice) => (notice && notice.chatId !== activeChat ? null : notice));
  }, [activeChat]);

  const prototypeUser = useMemo(
    () =>
      organizationUsersState.find((user) => user.id === prototypeUserId)
      ?? organizationUsersState.find((user) => user.status === "active")
      ?? ORGANIZATION_USERS[0]!,
    [organizationUsersState, prototypeUserId],
  );

  const prototypeProjectRole = useMemo(() => {
    const projectId = activeProjectId
      ?? chats.find((chat) => chat.id === activeChat)?.projectId
      ?? null;
    if (!projectId) return null;
    return getActiveProjectMembership(
      projectId,
      projectMembershipsState,
      prototypeUserId,
    )?.projectRole ?? null;
  }, [activeProjectId, activeChat, chats, projectMembershipsState, prototypeUserId]);

  /**
   * Simplified Core UX preview · Restart First-Time Demo: each restart signs in as a new, isolated
   * first-time demo user (a copy of the seeded first-time user, with no Projects or data), so the
   * whole first-run journey starts again. Nothing is deleted or reloaded; the user from before the
   * first restart is kept for "Return to original user".
   */
  const [demoReturnUserId, setDemoReturnUserId] = useState<string | null>(null);
  function restartFirstTimeDemo() {
    const template = organizationUsersState.find((user) => user.id === FIRST_TIME_DEMO_USER_ID);
    if (!template) return;
    const count = organizationUsersState.filter((user) => user.id.startsWith(CORE_UX_DEMO_USER_PREFIX)).length + 1;
    const demoUser: OrganizationUser = {
      ...template,
      id: `${CORE_UX_DEMO_USER_PREFIX}${Date.now()}`,
      name: `New demo user ${count}`,
      email: `new-demo-user-${count}@example.test`,
      jobTitle: "",
      mobile: "",
    };
    const nextUsers = [...organizationUsersState, demoUser];
    // Permission helpers read the runtime list: update it now so the first render already knows the user.
    setOrganizationUsersRuntime(nextUsers);
    setOrganizationUsersState(nextUsers);
    if (!prototypeUserId.startsWith(CORE_UX_DEMO_USER_PREFIX)) setDemoReturnUserId(prototypeUserId);
    setPrototypeCurrentUserId(demoUser.id);
    setPrototypeUserId(demoUser.id);
    setConstellationAccessBlock(null);
    setGalaxyAccessBlock(null);
    setMobileNavOpen(false);
    navigateHomeView("overview");
  }
  function returnFromFirstTimeDemo() {
    const target = demoReturnUserId;
    if (!target) return;
    setDemoReturnUserId(null);
    handlePrototypeUserChange(target);
    navigateHomeView("overview");
  }

  function handlePrototypeUserChange(userId: string) {
    if (!organizationUsersState.some((user) => user.id === userId && (user.status === "active" || user.id === FIRST_TIME_DEMO_USER_ID || user.id.startsWith(CORE_UX_DEMO_USER_PREFIX)))) {
      return;
    }
    setPrototypeCurrentUserId(userId);
    setPrototypeUserId(userId);
    rememberPrototypeUserId(userId);
    setConstellationAccessBlock(null);
    setGalaxyAccessBlock(null);
    setMobileNavOpen(false);

    if (
      appView === "data-source-settings"
      && dataSourceSettingsId
      && !canUserAccessDataSource(
        dataSourceSettingsId,
        accessLevelsState,
        dataSourcesState,
        userId,
      )
    ) {
      handleOpenDataSources();
      return;
    }

    if (
      appView === "access-level"
      && accessLevelId === "new"
      && !canAdministerAccessLevels(userId)
    ) {
      toast.error(ACCESS_LEVEL_CREATE_DENIED_MESSAGE);
      setAppView("access-levels");
      setAccessLevelId(null);
      if (typeof window !== "undefined") {
        const listPath = getAccessLevelsPath();
        if (window.location.pathname !== listPath) {
          luxiaHistory.replace({ luxiaView: "access-levels" }, "", listPath);
        }
      }
      return;
    }

    // Pipeline Admin is org-admin only — never leave the mounted admin view after
    // identity switch just because the nav item is hidden.
    if (appView === "admin-pipelines" && !canAdministerAccessLevels(userId)) {
      toast.error("Only Organization Admins can access Pipeline Admin.");
      setAppView("home");
      setHomeBrowseMode("overview");
      setActiveProjectId(null);
      setProjectBrowseMode("overview");
      setSettingsConstellationId(null);
      setSettingsCapabilityPath(null);
      setAccessLevelId(null);
      setOrganizationUserId(null);
      setDataSourceSettingsId(null);
      setMobileNavOpen(false);
      if (typeof window !== "undefined") {
        luxiaHistory.replace({ luxiaView: "home" }, "", "/");
      }
      return;
    }

    const projectId =
      appView === "home"
        || appView === "organization-users"
        || appView === "organization-user"
        || appView === "access-levels"
        || appView === "access-level"
        || appView === "data-sources"
        || appView === "data-source-settings"
        || appView === "admin-pipelines"
        || appView === "writing-assistant"
        || appView === "tools"
        || appView === "verifai-tool"
        || appView === "luxia-ai"
        || appView === "explore"
        ? null
        : (activeProjectId
          ?? chats.find((chat) => chat.id === activeChat)?.projectId
          ?? null);
    if (!projectId) return;

    const onProjectSurface =
      appView === "project"
      || appView === "project-members"
      || appView === "project-vidgets"
      || appView === "project-pipelines"
      || appView === "pipeline-detail"
      || appView === "pipeline-run-detail"
      || appView === "vidget-inbox"
      || appView === "vidget-settings"
      || appView === "constellation-settings"
      || appView === "galaxy-settings"
      || appView === "constellation-create"
      || appView === "chat";

    if (!canAccessProject(projectId, projectMembershipsState, userId) && onProjectSurface) {
      handleNavigateHome();
      return;
    }

    if (appView === "vidget-inbox") {
      const membership = getActiveProjectMembership(
        projectId,
        projectMembershipsState,
        userId,
      );
      if (!canReviewVidgetInbox(membership?.projectRole)) {
        toast.error(VIDGET_INBOX_DENIED_MESSAGE);
        handleOpenProjectVidgets(projectId);
        return;
      }
    }

    if (appView === "chat") {
      const chat = chats.find((item) => item.id === activeChat)
        ?? INITIAL_CHATS.find((item) => item.id === activeChat);
      if (!chat) return;
      if (!isWorkingChatAccessible({
        chatType: chat.chatType,
        projectId: chat.projectId,
        constellationId: chat.constellationId,
        userId,
        memberships: projectMembershipsState,
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
        connectedSourceIds: chat.constellationId
          ? (constellationSettingsById[chat.constellationId]
            ?? getConstellationSettingsRecord(chat.constellationId))
            ?.connectedSources.map((source) => source.id) ?? []
          : [],
      })) {
        if (canAccessProject(projectId, projectMembershipsState, userId)) {
          handleOpenProjectOverview(projectId, "overview");
        } else {
          handleNavigateHome();
        }
      }
    }
  }

  useEffect(() => {
    setHomeProjects((prev) => prev.map((project) => ({
      ...project,
      memberCount: countProjectMembers(project.id, projectMembershipsState),
    })));
  }, [projectMembershipsState, prototypeUserId]);

  function syncHomeProjectDerivedCounts(
    projectId: string,
    options?: {
      settingsById?: Record<string, ConstellationSettingsRecord>;
      constellations?: Constellation[];
      omitConstellationIds?: ReadonlySet<string>;
    },
  ) {
    const counts = deriveProjectEntityCounts(
      projectId,
      buildProjectSourceEntries(projectId, options),
    );
    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId
        ? {
          ...project,
          constellationCount: counts.constellationCount,
          sourceCount: counts.sourceCount,
          isEmpty: counts.constellationCount === 0,
        }
        : project
    )));
  }

  function handleDisconnectConstellationSource(
    constellationId: string,
    sourceId: string,
  ) {
    const current = resolveConstellationSettingsRecordForView(constellationId);
    if (!current || current.connectedSources.length <= 1) return;
    if (!guardConstellationConfigure(current.projectId)) return;
    const nextRecord: ConstellationSettingsRecord = {
      ...current,
      connectedSources: current.connectedSources.filter((source) => source.id !== sourceId),
      sourceAccessRows: current.sourceAccessRows.filter((row) => row.sourceId !== sourceId),
      updatedAt: "Just now",
    };
    setConstellationSettingsById((prev) => ({
      ...prev,
      [constellationId]: cloneConstellationSettingsRecord(nextRecord),
    }));
    syncHomeProjectDerivedCounts(current.projectId, {
      settingsById: {
        ...constellationSettingsById,
        [constellationId]: nextRecord,
      },
    });
  }

  function handleAddConstellationDataSource(
    constellationId: string,
    sourceId: string,
  ) {
    const current = resolveConstellationSettingsRecordForView(constellationId);
    if (!current) return;
    if (!guardConstellationConfigure(current.projectId)) return;
    if (current.connectedSources.some((source) => source.id === sourceId)) {
      toast.error("That Data Source is already connected to this Constellation.");
      return;
    }
    const item = dataSourcesState.find((source) => source.id === sourceId);
    if (!item) {
      toast.error("Data Source not found.");
      return;
    }
    if (
      !hasConstellationConnectAccess(
        prototypeUserId,
        sourceId,
        accessLevelsState,
        dataSourcesState,
      )
    ) {
      toast.error("You need Use or Manage access to connect this Data Source.");
      return;
    }
    if (item.status !== "active") {
      toast.error("Only active Data Sources can be connected.");
      return;
    }

    const type = (item.type.toLowerCase().includes("csv")
      ? "csv"
      : item.type.toLowerCase().includes("pdf") || item.type.toLowerCase().includes("file")
        ? "pdf"
        : "database") as ConnectedDataSource["type"];
    const nextSource: ConnectedDataSource = {
      id: item.id,
      name: item.name,
      type,
      ownership: item.ownership,
      ownerUserId: item.ownerUserId,
      owner: getDataSourceOwnerDisplay(item),
      status: item.status === "active" ? "connected" : "needs-attention",
      accessSummary: buildDataSourceAccessSummary(
        item,
        accessLevelsState,
        prototypeUserId,
        dataSourcesState,
      ),
      lastUpdated: "Just now",
      usageInConstellation:
        type === "database"
          ? "Active tables and metrics"
          : type === "csv"
            ? "Tabular file context"
            : "Primary knowledge files",
      selectable: true,
    };

    const accessRow = buildSourceAccessSummaryRow(
      nextSource,
      accessLevelsState,
      prototypeUserId,
      dataSourcesState,
    );
    const nextRecord: ConstellationSettingsRecord = {
      ...current,
      connectedSources: [...current.connectedSources, nextSource],
      sourceAccessRows: [...current.sourceAccessRows, accessRow],
      updatedAt: "Just now",
    };
    setConstellationSettingsById((prev) => ({
      ...prev,
      [constellationId]: cloneConstellationSettingsRecord(nextRecord),
    }));
    syncHomeProjectDerivedCounts(current.projectId, {
      settingsById: {
        ...constellationSettingsById,
        [constellationId]: nextRecord,
      },
    });
    toast.success(`Connected ${nextSource.name}`);
  }

  function handleManageSourceAccess(sourceId: string) {
    const level = accessLevelsState.find((entry) =>
      entry.status === "active"
      && entry.sourceGrants.some((grant) => grant.dataSourceId === sourceId),
    );
    if (level) {
      handleOpenAccessLevel(level.id);
      return;
    }
    handleOpenAccessLevels();
  }

  function handleArchiveConstellationSettings(constellationId: string) {
    const current = resolveConstellationSettingsRecordForView(constellationId);
    if (!current) return;
    if (!guardConstellationArchive(current.projectId)) return;
    const nextRecord: ConstellationSettingsRecord = {
      ...current,
      status: "archived",
      updatedAt: "Just now",
    };
    setConstellationSettingsById((prev) => ({
      ...prev,
      [constellationId]: cloneConstellationSettingsRecord(nextRecord),
    }));
    syncHomeProjectDerivedCounts(current.projectId, {
      settingsById: {
        ...constellationSettingsById,
        [constellationId]: nextRecord,
      },
    });
  }

  function handleDeleteConstellationSettings(
    projectId: string,
    constellationId: string,
  ) {
    if (!guardConstellationDelete(projectId)) return;
    removeConstellations(projectId, [constellationId]);
    handleOpenConstellationsList(projectId);
  }

  /** Removes Constellations of one Project in a single state update (one or several, e.g. from the sidebar). */
  function removeConstellations(projectId: string, constellationIds: readonly string[]) {
    const ids = new Set(constellationIds);
    if (isCoreUxPreview()) setDeletedConstellationIds((prev) => new Set([...prev, ...ids]));
    const nextSettings = { ...constellationSettingsById };
    ids.forEach((id) => { delete nextSettings[id]; });
    const nextRuntime = runtimeConstellations.filter((item) => !ids.has(item.id));
    const nextAll = allConstellations.filter((item) => !ids.has(item.id));

    setConstellationSettingsById(nextSettings);
    setCapabilityBundlesById((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { delete next[id]; });
      return next;
    });
    setRuntimeConstellations(nextRuntime);
    syncHomeProjectDerivedCounts(projectId, {
      settingsById: nextSettings,
      constellations: nextAll,
      omitConstellationIds: ids,
    });
  }

  /**
   * Atomic local Duplicate commit — builds the full clone in memory first,
   * then writes settings + capability bundle + runtime list + counts together.
   * Called only after the dialog mock job reaches success (never on cancel/fail).
   */
  function handleDuplicateConstellation(
    sourceConstellationId: string,
    name: string,
  ): { constellationId: string; projectId: string; name: string } {
    const source = allConstellations.find((item) => item.id === sourceConstellationId);
    if (!source) {
      throw new Error("Source Constellation was not found.");
    }
    const projectRole = projectRoleFor(source.projectId);
    if (!canCreateConstellation(projectRole)) {
      throw new Error("You do not have permission to duplicate this Constellation.");
    }
    const sourceSettings = resolveConstellationSettingsRecordForView(sourceConstellationId);
    if (!sourceSettings || sourceSettings.status === "archived") {
      throw new Error("This Constellation cannot be duplicated.");
    }

    const sourceBundle = resolveCapabilityBundle(
      sourceConstellationId,
      sourceSettings.instructions,
    );
    const createdBy =
      getOrganizationUserById(prototypeUserId)?.name ?? sourceSettings.createdBy;

    const draft = buildLocalConstellationDuplicate({
      sourceConstellation: {
        id: source.id,
        label: source.label,
        type: source.type,
        projectId: source.projectId,
        description: source.description,
      },
      sourceSettings,
      sourceBundle,
      name,
      createdBy,
    });

    const created: Constellation = {
      id: draft.constellation.id,
      label: draft.constellation.label,
      type: draft.constellation.type,
      projectId: draft.constellation.projectId,
      description: draft.constellation.description,
    };

    const nextRuntime = [...runtimeConstellations, created];
    const nextAll = [...CONSTELLATIONS, ...nextRuntime];
    const nextSettings = {
      ...constellationSettingsById,
      [draft.settings.id]: draft.settings,
    };

    setRuntimeConstellations(nextRuntime);
    setConstellationSettingsById(nextSettings);
    setCapabilityBundlesById((prev) => ({
      ...prev,
      [draft.constellation.id]: draft.bundle,
    }));
    commitDuplicateResponseConfidence(draft);
    syncHomeProjectDerivedCounts(created.projectId, {
      settingsById: nextSettings,
      constellations: nextAll,
    });

    return {
      constellationId: created.id,
      projectId: created.projectId,
      name: created.label,
    };
  }

  function handleOpenDuplicatedConstellation(
    projectId: string,
    constellationId: string,
  ) {
    handleOpenConstellationSettings(projectId, constellationId, "general", {
      focusHeading: true,
    });
  }

  function resolveCapabilityBundle(
    constellationId: string,
    instructions?: string,
  ): ConstellationCapabilityBundle {
    const existing = capabilityBundlesById[constellationId];
    if (existing) {
      const normalized = normalizeCapabilityBundle(existing);
      // Heal pre-Views in-memory bundles so Configuration / Views manage never crash.
      if (!Array.isArray(existing.views)) {
        queueMicrotask(() => {
          setCapabilityBundlesById((prev) => {
            const current = prev[constellationId];
            if (!current || Array.isArray(current.views)) return prev;
            return { ...prev, [constellationId]: normalizeCapabilityBundle(current) };
          });
        });
      }
      return normalized;
    }
    const constellation = allConstellations.find((item) => item.id === constellationId);
    const type = constellation?.type ?? "database";
    return createSeedCapabilityBundle(constellationId, type, instructions);
  }

  useEffect(() => {
    const constellationId = appView === "constellation-settings"
      ? settingsConstellationId
      : appView === "chat"
        ? activeConstellation.id
        : null;
    if (!constellationId) return;
    setCapabilityBundlesById((prev) => {
      if (prev[constellationId]) return prev;
      const record = constellationSettingsById[constellationId]
        ?? getConstellationSettingsRecord(constellationId);
      const constellation = allConstellations.find((item) => item.id === constellationId);
      const type = constellation?.type ?? record?.type ?? "database";
      return {
        ...prev,
        [constellationId]: createSeedCapabilityBundle(
          constellationId,
          type,
          record?.instructions,
        ),
      };
    });
  }, [
    appView,
    settingsConstellationId,
    activeConstellation.id,
    constellationSettingsById,
    allConstellations,
  ]);

  function handleUpdateCapabilityBundle(
    constellationId: string,
    next: ConstellationCapabilityBundle,
    options?: { capabilityKind?: "knowledge" | "configure" },
  ) {
    const current = resolveConstellationSettingsRecordForView(constellationId);
    if (!current) return;
    const kind = options?.capabilityKind ?? "configure";
    if (kind === "knowledge") {
      if (!guardConstellationKnowledge(current.projectId)) return;
    } else if (!guardConstellationConfigure(current.projectId)) {
      return;
    }
    const cloned = cloneCapabilityBundle(next);
    setCapabilityBundlesById((prev) => ({
      ...prev,
      [constellationId]: cloned,
    }));
    upsertConstellationSettingsRecord(constellationId, (existing) => ({
      ...existing,
      instructions: cloned.instruction.text,
      capabilitySummaries: {
        ...existing.capabilitySummaries,
        ...summarizeCapabilityBundle(cloned),
      },
      updatedAt: "Just now",
    }));
  }

  /** Chat KB Save Changes → same Constellation capability bundle as Settings. */
  function handleCommitChatKnowledgeBase(
    constellationId: string,
    knowledgeBase: KnowledgeBaseEntry[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, knowledgeBase },
      { capabilityKind: "knowledge" },
    );
  }

  /** Chat Views popup → same Constellation capability bundle.views as Settings. */
  function handleCommitChatViews(
    constellationId: string,
    nextViews: DataTableRecord[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, views: nextViews },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatTables(
    constellationId: string,
    nextTables: DataTableRecord[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, tables: nextTables },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatContextFiles(
    constellationId: string,
    nextFiles: ExtraContextFile[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, contextFiles: nextFiles },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatRelationships(
    constellationId: string,
    nextRelationships: RelationshipRecord[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, relationships: nextRelationships },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatMetrics(
    constellationId: string,
    nextMetrics: MetricRecord[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, metrics: nextMetrics },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatPdfFiles(
    constellationId: string,
    nextFiles: PDFFileRecord[],
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, pdfFiles: nextFiles },
      { capabilityKind: "configure" },
    );
  }

  function handleCommitChatCrawler(
    constellationId: string,
    nextCrawler: CrawlerState,
  ) {
    const bundle = resolveCapabilityBundle(constellationId);
    handleUpdateCapabilityBundle(
      constellationId,
      { ...bundle, crawler: nextCrawler },
      { capabilityKind: "knowledge" },
    );
  }

  function syncProjectPath(projectId: string) {
    if (typeof window === "undefined") return;
    const next = getProjectPath(projectId);
    if (window.location.pathname !== next) {
      luxiaHistory.push({ luxiaView: "project", projectId }, "", next);
    }
  }

  function syncDashboardPath(projectId: string, dashboardId: string | null = null) {
    if (typeof window === "undefined") return;
    const next = getDashboardPath(projectId, dashboardId);
    if (window.location.pathname !== next) {
      luxiaHistory.push({ luxiaView: "dashboard", projectId, dashboardId }, "", next);
    }
  }

  function syncOutputsPath(projectId: string) {
    if (typeof window === "undefined") return;
    const next = getProjectOutputsPath(projectId);
    if (window.location.pathname !== next) {
      luxiaHistory.push({ luxiaView: "project", projectId, browse: "outputs" }, "", next);
    }
  }

  function syncWorkspacePathForChat(
    chat: Pick<Chat, "id" | "chatType" | "projectId" | "constellationId">,
    options?: { replace?: boolean },
  ) {
    if (typeof window === "undefined") return;
    const next = chat.chatType === "galaxy"
      ? getGalaxyPath(chat.projectId)
      : chat.chatType === "constellation" && chat.constellationId
        ? getConstellationChatPath(chat.projectId, chat.constellationId, chat.id)
        : getChatPath(chat.id);
    if (window.location.pathname === next) return;
    const state = {
      luxiaView: "chat",
      chatId: chat.id,
      projectId: chat.projectId,
      chatType: chat.chatType,
      constellationId: chat.constellationId,
    };
    if (options?.replace) luxiaHistory.replace(state, "", next);
    else luxiaHistory.push(state, "", next);
  }

  /**
   * The one way to show a Chat. Keeps Project, active Chat, view and URL in agreement,
   * and reopens the Chat if it was closed. Callers must already have validated access.
   */
  function focusChat(
    chat: Pick<Chat, "id" | "chatType" | "projectId" | "constellationId">,
    options?: { syncUrl?: boolean; replaceUrl?: boolean },
  ) {
    setClosedChatIds((prev) => {
      if (!prev.has(chat.id)) return prev;
      const next = new Set(prev);
      next.delete(chat.id);
      return next;
    });
    setOpenedChatIds((prev) => (prev.has(chat.id) ? prev : new Set([...prev, chat.id])));
    if (chat.projectId) {
      setActiveProjectId(chat.projectId);
      lastActiveChatByProjectRef.current[chat.projectId] = chat.id;
    }
    lastOpenedAtRef.current[chat.id] = Date.now();
    noteChatActivity(chat.id);
    setActiveChat(chat.id);
    setAppView("chat");
    if (options?.syncUrl !== false) syncWorkspacePathForChat(chat, { replace: options?.replaceUrl });
  }
  focusChatRef.current = focusChat;
  chatAccessRef.current = isChatWorkingAccessible;

  /**
   * Activate an existing (or seeded) Chat by id from any entry point: checks it was not
   * deleted, checks Project membership / Constellation use access, loads a seeded Chat if
   * needed, then focuses it. Returns false when blocked (nothing changes).
   */
  /**
   * Refined R (preview c, d, e): a Project's Galaxy exists from the start, but it can only hold a
   * conversation once the Project has knowledge this user can use. Until then every way into a Galaxy
   * chat leads to the Project Overview, whose empty state shows how to add documents or data.
   */
  function galaxyNotReady(projectId: string): boolean {
    if (!isCoreUxPreview() || !(isExpertLayout() || isWorkspaceSidebar())) return false;
    return !workingAccessibleOverviewConstellations.some((item) => item.projectId === projectId);
  }
  /** One message for "nothing to answer from yet", wherever the user meets it. */
  function toastAddKnowledgeFirst(projectId: string) {
    const projectName = getProjectNameById(projectId, homeProjects) || "This Project";
    toast.message(`Add documents or data to ${projectName} first`, {
      id: `add-knowledge-first-${projectId}`,
      description: "Then you can ask questions about them.",
    });
  }
  function guideGalaxyToKnowledge(projectId: string) {
    toastAddKnowledgeFirst(projectId);
    handleOpenProjectOverview(projectId, "overview");
  }

  function activateChat(chatId: string, options?: { syncUrl?: boolean; replaceUrl?: boolean }): boolean {
    if (deletedChatIds.has(chatId)) {
      toast.message("This chat was deleted.");
      return false;
    }
    const chat = findChatById(chatId, chatsRef.current);
    if (!chat) {
      console.warn(`[Luxia] Chat "${chatId}" not found. Navigation aborted.`);
      toast.message("This chat is no longer available.");
      return false;
    }
    if (
      chat.chatType === "constellation"
      && chat.projectId
      && chat.constellationId
      && !assertConstellationUseAccess(chat.projectId, chat.constellationId)
    ) {
      return false;
    }
    if (chat.chatType === "galaxy" && chat.projectId && !canAccessProject(chat.projectId, projectMembershipsState, prototypeUserId)) {
      toast.error(PROJECT_ACTION_DENIED_MESSAGE);
      return false;
    }
    if (chat.chatType === "galaxy" && chat.projectId && galaxyNotReady(chat.projectId)) {
      guideGalaxyToKnowledge(chat.projectId);
      return false;
    }
    if (!ensureChatOpen(chatId)) return false;
    focusChat(chat, options);
    return true;
  }

  function setChatDraft(chatId: string, value: string) {
    setDraftsByChatId((prev) => ((prev[chatId] ?? "") === value ? prev : { ...prev, [chatId]: value }));
  }

  function handleOpenProjectOverview(
    projectId: string,
    browseMode: ProjectOverviewBrowseMode = "overview",
    options?: { skipMembershipCheck?: boolean; project?: HomeProjectCard; dashboardId?: string | null },
  ) {
    if (!options?.skipMembershipCheck) {
      if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
        toast.error("You are not an active member of this Project.");
        handleNavigateHome();
        return;
      }
    }

    const project = options?.project
      ?? homeProjects.find((entry) => entry.id === projectId);
    if (!project) {
      setActiveProjectId(projectId);
      setProjectBrowseMode(
        browseMode === "dashboards"
          ? "dashboards"
          : browseMode === "constellations"
            ? "constellations"
            : "overview",
      );
      setAppView("project");
      if (browseMode === "dashboards") {
        syncDashboardPath(projectId, options?.dashboardId ?? null);
      } else if (browseMode === "outputs") {
        syncOutputsPath(projectId);
      } else if (browseMode === "constellations") {
        if (typeof window !== "undefined") {
          const next = getConstellationsPath(projectId);
          if (window.location.pathname !== next) {
            luxiaHistory.push(
              { luxiaView: "project", projectId, browse: "constellations" },
              "",
              next,
            );
          }
        }
      } else {
        syncProjectPath(projectId);
      }
      setHomeScrollRequest((value) => value + 1);
      console.warn(`[Luxia] Project "${projectId}" not found. Showing not-found state.`);
      return;
    }
    setActiveProjectId(projectId);
    setProjectBrowseMode(
      browseMode === "dashboards" || browseMode === "outputs"
        ? browseMode
        : browseMode === "constellations"
          ? "constellations"
          : "overview",
    );
    setAppView("project");
    if (browseMode === "dashboards") {
      syncDashboardPath(projectId, options?.dashboardId ?? null);
    } else if (browseMode === "outputs") {
      syncOutputsPath(projectId);
    } else if (browseMode === "constellations") {
      if (typeof window !== "undefined") {
        const next = getConstellationsPath(projectId);
        if (window.location.pathname !== next) {
          luxiaHistory.push(
            { luxiaView: "project", projectId, browse: "constellations" },
            "",
            next,
          );
        }
      }
    } else {
      syncProjectPath(projectId);
    }
    setHomeScrollRequest((value) => value + 1);
  }

  /**
   * Project › Dashboards. With `dashboardId`, opens that named Dashboard;
   * without, the Project's Dashboards list.
   */
  function handleOpenProjectDashboard(projectId: string, dashboardId: string | null = null) {
    // A plain open never re-opens an output preview from an earlier output link.
    setDashboardFocusOutputId(null);
    setActiveDashboardId(dashboardId);
    handleOpenProjectOverview(projectId, "dashboards", { dashboardId });
  }

  /**
   * Project › Dashboards for one saved output (or old All outputs links). An output a Dashboard
   * shows opens in that Dashboard with its preview; one on no Dashboard opens in the Dashboards
   * page's "Saved outputs not on a Dashboard" section. Nothing is moved or changed.
   */
  function handleOpenProjectOutputs(projectId: string, options?: { outputId?: string }) {
    if (options?.outputId) {
      const host = listProjectDashboards(projectId).find((dashboard) => dashboard.outputIds.includes(options.outputId!));
      if (host) {
        setDashboardFocusOutputId(options.outputId);
        setActiveDashboardId(host.id);
        handleOpenProjectOverview(projectId, "dashboards", { dashboardId: host.id });
        return;
      }
    }
    if (options?.outputId) {
      setDashboardFocusOutputId(options.outputId);
    } else {
      setDashboardFocusOutputId(null);
      setDashboardViewResetKey((value) => value + 1);
    }
    handleOpenProjectOverview(projectId, "outputs");
  }

  function handleOpenDashboardOutput(projectId: string, outputId: string) {
    handleOpenProjectOutputs(projectId, { outputId });
  }
  function handleNavigateProjectDestination(
    destination: ProjectDestination,
    projectId: string,
  ) {
    if (destination === "galaxy") {
      handleOpenGalaxyFromHome(projectId);
      return;
    }
    // Project Quick access (Home): the same pages as the Project sidebar.
    if (destination === "chats") {
      handleOpenChatsList(projectId);
      return;
    }
    if (destination === "dashboards") {
      handleOpenProjectDashboard(projectId, null);
      return;
    }
    if (destination === "vidgets") {
      handleOpenProjectVidgets(projectId);
      return;
    }
    if (destination === "constellations") {
      handleOpenConstellationsList(projectId);
      return;
    }
    handleOpenProjectOverview(projectId, "overview");
  }

  const recentWork = useMemo<HomeRecentWorkItem[]>(() => (
    [
      // Live chats with real activity this session (created on Home or anywhere) that are not
      // part of the seeded demo list; their recency is the real open/send time.
      ...persistedChats
        .filter((c) => chatActivityAt[c.id] && !HOME_RECENT_WORK.some((item) => item.chatId === c.id))
        .map((c): HomeRecentWorkItem => ({
          id: `work-live-${c.id}`,
          title: c.label,
          kind: c.chatType === "galaxy" ? "galaxySession" : "chat",
          projectId: c.projectId,
          chatId: c.id,
          conversationId: c.id,
          constellationId: c.constellationId,
          updatedAt: "",
          lastOpenedAt: chatActivityAt[c.id],
        })),
      // Seeded demo items; when really used this session, their recency becomes the real time.
      ...HOME_RECENT_WORK.map((item) => (chatActivityAt[item.chatId]
        ? { ...item, lastOpenedAt: chatActivityAt[item.chatId], updatedAt: "" }
        : item)),
    ]
      .filter((item) =>
        Boolean(
          getActiveProjectMembership(
            item.projectId,
            projectMembershipsState,
            prototypeUserId,
          ),
        ),
      )
      .filter((item) => !deletedChatIds.has(item.chatId))
      .filter((item) => {
        const chat = chats.find((c) => c.id === item.chatId)
          ?? INITIAL_CHATS.find((c) => c.id === item.chatId);
        if (!chat) return true;
        return isChatWorkingAccessible(chat);
      })
      .map((item) => {
        const chat = chats.find((c) => c.id === item.chatId);
        const key = workItemEntityKey(item);
        const constellation = item.constellationId
          ? allConstellations.find((entry) => entry.id === item.constellationId)
          : undefined;
        const projectCard = homeProjects.find((project) => project.id === item.projectId);
        const { projectName: _legacyProjectName, ...rest } = item;
        return {
          ...rest,
          title: chat?.label ?? item.title,
          isPinned: pinnedEntityOrder.includes(key) || Boolean(chat?.pinned),
          constellationName: constellation?.label ?? item.constellationName,
          constellationSource: constellation?.type ?? item.constellationSource,
          constellationDescription: constellation?.description,
          projectDescription: projectCard?.description,
        };
      })
  ), [allConstellations, chats, persistedChats, chatActivityAt, deletedChatIds, homeProjects, pinnedEntityOrder, projectMembershipsState, prototypeUserId, accessLevelsState, dataSourcesState, constellationSettingsById]);

  useEffect(() => {
    const normalized = normalizeHomePrimaryPreference(
      primaryPreference,
      recentWork,
      dismissedContinueKeys,
    );
    if (!homePrimaryPreferencesEqual(normalized, primaryPreference)) {
      setPrimaryPreference(normalized);
      writeHomePrimaryPreference(prototypeUserId, normalized);
    }
  }, [dismissedContinueKeys, primaryPreference, prototypeUserId, recentWork]);

  function handleToggleWorkPin(itemId: string) {
    const item = (allConversationWork ?? recentWork).find((entry) => entry.id === itemId);
    if (!item) return;
    const key = workItemEntityKey(item);
    const nextOrder = togglePinnedEntityKey(pinnedEntityOrder, key);
    const pinned = nextOrder.includes(key);
    setPinnedEntityOrder(nextOrder);
    writePinnedEntityOrder(nextOrder);
    setChats((prev) => prev.map((chat) => (
      chat.id === item.chatId ? { ...chat, pinned } : chat
    )));
  }

  function handleToggleProjectPin(projectId: string) {
    const target = homeProjects.find((project) => project.id === projectId);
    if (!target || target.status === "archived") return;

    const next = togglePinnedProjectId(pinnedProjectIds, projectId);
    setPinnedProjectIds(next);
    writePinnedProjectIds(prototypeUserId, next);
    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId ? { ...project, isPinned: next.includes(projectId) } : project
    )));
  }

  function handleArchiveProject(projectId: string) {
    const target = homeProjects.find((project) => project.id === projectId);
    if (!target || target.status === "archived") return;
    if (!guardProjectArchive(projectId)) return;

    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId
        ? { ...project, status: "archived" as const, isPinned: false }
        : project
    )));

    if (pinnedProjectIds.includes(projectId)) {
      const nextPins = pinnedProjectIds.filter((id) => id !== projectId);
      setPinnedProjectIds(nextPins);
      writePinnedProjectIds(prototypeUserId, nextPins);
    }
  }

  function handleRestoreProject(projectId: string) {
    const target = homeProjects.find((project) => project.id === projectId);
    if (!target || target.status !== "archived") return;

    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId
        ? { ...project, status: "active" as const }
        : project
    )));
  }

  function handleRenameProject(projectId: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId ? { ...project, name: trimmed } : project
    )));
    setConstellationSettingsById((prev) => (
      syncProjectNameInSettingsById(prev, projectId, trimmed)
    ));
  }

  function handleEditProjectDetails(
    projectId: string,
    details: { name: string; description: string },
  ) {
    const trimmedName = details.name.trim();
    if (!trimmedName) return;
    setHomeProjects((prev) => prev.map((project) => (
      project.id === projectId
        ? {
            ...project,
            name: trimmedName,
            description: details.description.trim() || undefined,
          }
        : project
    )));
    setConstellationSettingsById((prev) => (
      syncProjectNameInSettingsById(prev, projectId, trimmedName)
    ));
  }

  function requestEditProjectDetails(projectId: string) {
    setProjectManageId(projectId);
    setProjectManageMode("edit");
  }

  function requestArchiveProject(projectId: string) {
    setProjectManageId(projectId);
    setProjectManageMode("archive");
  }

  function requestDeleteProject(projectId: string) {
    setProjectManageId(projectId);
    setProjectManageMode("delete");
  }

  function closeProjectManageDialogs() {
    setProjectManageMode(null);
    setProjectManageId(null);
  }

  function handleDeleteProject(projectId: string) {
    const target = homeProjects.find((project) => project.id === projectId);
    if (!target) return;
    if (!guardProjectDelete(projectId)) return;

    const viewingDeletedProject = activeProjectId === projectId
      || activeData?.projectId === projectId;

    setHomeProjects((prev) => prev.filter((project) => project.id !== projectId));

    setProjectMembershipsState((prev) =>
      prev.filter((membership) => membership.projectId !== projectId),
    );

    const galaxyId = target.galaxyId;
    setGalaxySessions((prev) => {
      if (!galaxyId || !(galaxyId in prev)) return prev;
      const next = { ...prev };
      delete next[galaxyId];
      return next;
    });
    setGalaxySettingsById((prev) => {
      if (!galaxyId || !(galaxyId in prev)) return prev;
      const next = { ...prev };
      delete next[galaxyId];
      return next;
    });

    if (pinnedProjectIds.includes(projectId)) {
      const nextPins = pinnedProjectIds.filter((id) => id !== projectId);
      setPinnedProjectIds(nextPins);
      writePinnedProjectIds(prototypeUserId, nextPins);
    }

    setChats((prev) => prev.filter((chat) => chat.projectId !== projectId));

    if (viewingDeletedProject) {
      handleNavigateHome();
    }
  }

  function handleSetPrimaryHero(entityKey: string) {
    if (!parseEntityKey(entityKey)) return;
    const exists = recentWork.some((item) => workItemEntityKey(item) === entityKey);
    if (!exists) return;

    const next = { mode: "manual" as const, entityKey };
    setPrimaryPreference(next);
    writeHomePrimaryPreference(prototypeUserId, next);
    if (dismissedContinueKeys.includes(entityKey)) {
      const cleared = dismissedContinueKeys.filter((key) => key !== entityKey);
      setDismissedContinueKeys(cleared);
      writeDismissedContinueKeys(prototypeUserId, cleared);
    }
  }

  function clearManualHomeFocus() {
    const next = { mode: "automatic" as const, entityKey: null };
    setPrimaryPreference(next);
    writeHomePrimaryPreference(prototypeUserId, next);
  }

  function handleShowAllOnHome() {
    setDismissedContinueKeys([]);
    writeDismissedContinueKeys(prototypeUserId, []);
    clearManualHomeFocus();
  }

  function handleDismissFromContinue(entityKey: string) {
    const next = [...new Set([...dismissedContinueKeys, entityKey])];
    setDismissedContinueKeys(next);
    writeDismissedContinueKeys(prototypeUserId, next);
    if (primaryPreference.mode === "manual" && primaryPreference.entityKey === entityKey) {
      const automatic = { mode: "automatic" as const, entityKey: null };
      setPrimaryPreference(automatic);
      writeHomePrimaryPreference(prototypeUserId, automatic);
    }
  }

  function handleRestoreToContinue(entityKey: string) {
    const next = dismissedContinueKeys.filter((key) => key !== entityKey);
    setDismissedContinueKeys(next);
    writeDismissedContinueKeys(prototypeUserId, next);
  }

  function ensureChatOpen(chatId: string) {
    const existing = chats.find((chat) => chat.id === chatId);
    if (existing) {
      setActiveChat(chatId);
      return true;
    }
    const template = INITIAL_CHATS.find((chat) => chat.id === chatId);
    if (!template) {
      console.warn(`[Luxia] Chat/Galaxy "${chatId}" not found. Navigation aborted.`);
      return false;
    }
    setChats((prev) => [...prev, template]);
    setChatMessages((prev) => ({ ...prev, [chatId]: INITIAL_MESSAGES[chatId] ?? [] }));
    if (template.chatType === "galaxy") {
      const projectName = getProjectNameById(template.projectId, homeProjects);
      if (!projectName) {
        console.warn(
          `[Luxia] Project "${template.projectId}" missing for galaxy "${chatId}". Navigation aborted.`,
        );
        return false;
      }
      setGalaxySessions((prev) => ({
        ...prev,
        [chatId]: prev[chatId] ?? createIdleGalaxySession(projectName),
      }));
    }
    setActiveChat(chatId);
    return true;
  }

  function handleContinueWork(item: HomeRecentWorkItem) {
    activateChat(item.chatId);
  }


  function handleOpenProjectFromHome(projectId: string) {
    handleOpenProjectOverview(projectId, "overview");
  }

  /**
   * Every Project has a Galaxy (its card carries the Galaxy id), but only some Projects ship with a
   * seeded Galaxy chat record. Returns the Project's Galaxy chat, creating the missing record the way
   * a new Project gets one (chat record + idle session). Idempotent; reads and updates refs only, so
   * route resolution can call it too. Callers must check Project access first.
   */
  function ensureProjectGalaxyChat(projectId: string): Chat | null {
    const project = homeProjectsRef.current.find((entry) => entry.id === projectId);
    if (!project?.galaxyId) return null;
    const existing = findChatById(project.galaxyId, chatsRef.current);
    if (existing) return existing.chatType === "galaxy" && existing.projectId === projectId ? existing : null;
    // Named as Home names it ("<Project> Galaxy"), so the heading and breadcrumb say it is the Galaxy.
    const galaxy: Chat = { id: project.galaxyId, label: `${project.name} Galaxy`, chatType: "galaxy", projectId };
    chatsRef.current = [...chatsRef.current, galaxy];
    setChats((prev) => (prev.some((chat) => chat.id === galaxy.id) ? prev : [...prev, galaxy]));
    setGalaxySessions((prev) => ({
      ...prev,
      [galaxy.id]: prev[galaxy.id] ?? createIdleGalaxySession(project.name),
    }));
    return galaxy;
  }

  function handleOpenGalaxyFromHome(projectId: string) {
    const project = homeProjects.find((entry) => entry.id === projectId);
    if (!project) {
      console.warn(`[Luxia] Project "${projectId}" not found for Galaxy open. Navigation aborted.`);
      return;
    }

    if (galaxyNotReady(projectId)) {
      guideGalaxyToKnowledge(projectId);
      return;
    }
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);

    // Projects without a seeded Galaxy record: create it (after the access check), then open it.
    if (!galaxyChat && project.galaxyId && !findChatById(project.galaxyId, chatsRef.current)) {
      if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
        toast.error(PROJECT_ACTION_DENIED_MESSAGE);
        return;
      }
      const galaxy = ensureProjectGalaxyChat(projectId);
      if (galaxy) focusChat(galaxy);
      return;
    }

    if (!galaxyChat || galaxyChat.projectId !== projectId) {
      console.warn(
        `[Luxia] Galaxy is missing or not bound to project "${projectId}". Navigation aborted.`,
      );
      return;
    }

    activateChat(galaxyChat.id);
  }

  function handleOpenGalaxySettingsFromOverview(
    projectId: string,
    section: GalaxySettingsSectionId = "general",
    options?: { explicitTab?: boolean; focusHeading?: boolean },
  ) {
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) {
      toast.error(PROJECT_ACTION_DENIED_MESSAGE);
      return;
    }

    // Projects whose Galaxy record isn't seeded get it here, after the access check above.
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects)
      ?? ensureProjectGalaxyChat(projectId)
      ?? undefined;

    if (!galaxyChat || galaxyChat.projectId !== projectId) {
      console.warn(
        `[Luxia] Galaxy is missing or not bound to project "${projectId}". Settings navigation aborted.`,
      );
      return;
    }

    setActiveProjectId(projectId);
    setGalaxySettingsSection(section);
    setAppView("galaxy-settings");
    syncGalaxySettingsPath(projectId, {
      section,
      explicitTab: options?.explicitTab ?? section !== "general",
    });
    if (options?.focusHeading) {
      setGalaxySettingsFocusHeadingToken((value) => value + 1);
    }
  }

  function syncGalaxySettingsPath(
    projectId: string,
    options?: {
      section?: GalaxySettingsSectionId;
      explicitTab?: boolean;
      replace?: boolean;
    },
  ) {
    if (typeof window === "undefined") return;
    const next = getGalaxySettingsPath(projectId, {
      tab: galaxySettingsSectionToTab(options?.section ?? "general"),
      includeTabQuery: Boolean(options?.explicitTab),
    });
    const current = `${window.location.pathname}${window.location.search}`;
    if (current === next) return;
    const state = {
      luxiaView: "galaxy-settings" as const,
      projectId,
      section: options?.section ?? "general",
    };
    if (options?.replace) {
      luxiaHistory.replace(state, "", next);
    } else {
      luxiaHistory.push(state, "", next);
    }
  }

  function handleGalaxySettingsSectionChange(
    projectId: string,
    section: GalaxySettingsSectionId,
  ) {
    if (section === galaxySettingsSection) return;
    setGalaxySettingsSection(section);
    syncGalaxySettingsPath(projectId, {
      section,
      explicitTab: true,
    });
  }

  function resolveGalaxySettingsRecord(projectId: string): GalaxySettingsRecord | null {
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    if (!galaxyChat || galaxyChat.projectId !== projectId) return null;
    const existing = galaxySettingsById[galaxyChat.id];
    const session = galaxySessions[galaxyChat.id];
    if (existing) {
      return {
        ...cloneGalaxySettingsRecord(existing),
        name: galaxyChat.label,
        projectName: getProjectNameById(projectId, homeProjects),
        routeMode: session?.routeMode ?? existing.routeMode,
        instruction: existing.instruction,
        manualConstellationIds: [...existing.manualConstellationIds],
      };
    }
    return buildGalaxySettingsRecord({
      id: galaxyChat.id,
      projectId,
      projectName: getProjectNameById(projectId, homeProjects),
      name: galaxyChat.label,
      routeMode: session?.routeMode ?? "auto",
      manualConstellationIds: [],
    });
  }

  function handleSaveGalaxySettingsGeneral(
    projectId: string,
    patch: Pick<GalaxySettingsDraft, "name">,
  ) {
    if (!guardGalaxyConfigure(projectId)) return;
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    if (!galaxyChat || galaxyChat.projectId !== projectId) return;
    const existing = resolveGalaxySettingsRecord(projectId);
    const trimmedName = patch.name.trim() || galaxyChat.label;
    setChats((prev) => prev.map((chat) => (
      chat.id === galaxyChat.id && chat.chatType === "galaxy"
        ? { ...chat, label: trimmedName }
        : chat
    )));
    setGalaxySettingsById((prev) => ({
      ...prev,
      [galaxyChat.id]: buildGalaxySettingsRecord({
        id: galaxyChat.id,
        projectId,
        projectName: getProjectNameById(projectId, homeProjects),
        name: trimmedName,
        instruction: existing?.instruction,
        routeMode: existing?.routeMode
          ?? galaxySessions[galaxyChat.id]?.routeMode
          ?? "auto",
        manualConstellationIds: existing?.manualConstellationIds ?? [],
        updatedAt: "Just now",
      }),
    }));
  }

  function handleSaveGalaxySettingsInstruction(
    projectId: string,
    patch: Pick<GalaxySettingsDraft, "instruction">,
  ) {
    if (!guardGalaxyConfigure(projectId)) return;
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    if (!galaxyChat || galaxyChat.projectId !== projectId) return;
    const existing = resolveGalaxySettingsRecord(projectId);
    setGalaxySettingsById((prev) => ({
      ...prev,
      [galaxyChat.id]: buildGalaxySettingsRecord({
        id: galaxyChat.id,
        projectId,
        projectName: getProjectNameById(projectId, homeProjects),
        name: existing?.name ?? galaxyChat.label,
        instruction: patch.instruction,
        routeMode: existing?.routeMode
          ?? galaxySessions[galaxyChat.id]?.routeMode
          ?? "auto",
        manualConstellationIds: existing?.manualConstellationIds ?? [],
        updatedAt: "Just now",
      }),
    }));
  }

  function handleSaveGalaxySettingsRouting(
    projectId: string,
    patch: Pick<GalaxySettingsDraft, "routeMode" | "manualConstellationIds">,
  ) {
    if (!guardGalaxyConfigure(projectId)) return;
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    if (!galaxyChat || galaxyChat.projectId !== projectId) return;
    const existing = resolveGalaxySettingsRecord(projectId);
    setGalaxySessions((prev) => {
      const current = prev[galaxyChat.id]
        ?? createIdleGalaxySession(getProjectNameById(projectId, homeProjects));
      return {
        ...prev,
        [galaxyChat.id]: {
          ...current,
          routeMode: patch.routeMode,
        },
      };
    });
    setGalaxySettingsById((prev) => ({
      ...prev,
      [galaxyChat.id]: buildGalaxySettingsRecord({
        id: galaxyChat.id,
        projectId,
        projectName: getProjectNameById(projectId, homeProjects),
        name: existing?.name ?? galaxyChat.label,
        instruction: existing?.instruction,
        routeMode: patch.routeMode,
        manualConstellationIds: [...patch.manualConstellationIds],
        updatedAt: "Just now",
      }),
    }));
  }

  function handleSaveGalaxyInstruction(projectId: string, instruction: string) {
    if (!guardGalaxyConfigure(projectId)) return;
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    if (!galaxyChat || galaxyChat.projectId !== projectId) return;
    const existing = resolveGalaxySettingsRecord(projectId);
    setGalaxySettingsById((prev) => ({
      ...prev,
      [galaxyChat.id]: buildGalaxySettingsRecord({
        id: galaxyChat.id,
        projectId,
        projectName: getProjectNameById(projectId, homeProjects),
        name: existing?.name ?? galaxyChat.label,
        instruction,
        routeMode: existing?.routeMode
          ?? galaxySessions[galaxyChat.id]?.routeMode
          ?? "auto",
        manualConstellationIds: existing?.manualConstellationIds ?? [],
        updatedAt: "Just now",
      }),
    }));
  }

  function guardGalaxyConfigure(projectId: string): boolean {
    if (canEditGalaxySettings(projectRoleFor(projectId))) {
      return true;
    }
    toast.error(GALAXY_CONFIGURE_DENIED_MESSAGE);
    return false;
  }

  function handleOpenChatFromHome(chatId: string) {
    activateChat(chatId);
  }


  /**
   * The name a chat answer may show for a connected Data Source. Using a Constellation needs only Project membership
   * (existing rule), but a private Data Source's name is shown only to its owner or to users an Access Level grants
   * access; everyone else sees "Private Data Source" (N-10).
   */
  function answerSourceLabel(source: { id: string; name: string; ownership: string }): string {
    if (source.ownership !== "private") return source.name;
    return resolveUserDataSourceAccess(prototypeUserId, source.id, accessLevelsState, dataSourcesState).permission ? source.name : "Private Data Source";
  }

  function handleOpenConstellationFromProject(projectId: string, constellationId: string) {
    const constellation = allConstellations.find(
      (entry) => entry.id === constellationId && entry.projectId === projectId,
    );
    if (!constellation) {
      console.warn(
        `[Luxia] Constellation "${constellationId}" not found in project "${projectId}". Navigation aborted.`,
      );
      return;
    }
    handleOpenConstellationSettings(projectId, constellationId);
  }

  function handleCreateChatForConstellation(projectId: string, constellationId: string) {
    const constellation = allConstellations.find(
      (entry) => entry.id === constellationId && entry.projectId === projectId,
    );
    if (!constellation) {
      console.warn(
        `[Luxia] Cannot create Chat — Constellation "${constellationId}" not found in project "${projectId}".`,
      );
      return;
    }
    // Same naming as every other create path ("New chat" → first question).
    const created = createChatRecord({ chatType: "constellation", projectId, constellationId });
    if (!created) return;
    focusChat(created);
  }

  const createChatForConstellationRef = useRef(handleCreateChatForConstellation);
  createChatForConstellationRef.current = handleCreateChatForConstellation;

  function handleOpenConstellationCreate(
    projectId: string,
    options?: { existingDataSourceId?: string },
  ) {
    if (!guardConstellationConfigure(projectId)) return;
    setConstellationCreateExistingSourceId(options?.existingDataSourceId ?? null);
    setActiveProjectId(projectId);
    setProjectBrowseMode("constellations");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAppView("constellation-create");
    if (typeof window !== "undefined") {
      const next = getConstellationCreatePath(projectId);
      if (window.location.pathname !== next) {
        luxiaHistory.push(
          { luxiaView: "constellation-create", projectId },
          "",
          next,
        );
      }
    }
  }

  function handleRequestCreateConstellationFromSource(sourceId: string, projectId?: string) {
    if (!dataSourcesState.some((source) => source.id === sourceId)) return;
    if (projectId) {
      if (!dataSourceConstellationHandoff.projects.some((project) => project.id === projectId)) {
        return;
      }
      handleOpenConstellationCreate(projectId, { existingDataSourceId: sourceId });
      return;
    }
    setDataSourceHandoff({ sourceId, kind: "create" });
  }

  function handleRequestConnectConstellationFromSource(sourceId: string) {
    if (!dataSourcesState.some((source) => source.id === sourceId)) return;
    setDataSourceHandoff({ sourceId, kind: "connect" });
  }

  function handleAddConstellationToProject(
    projectId: string,
    name: string,
    type: "database" | "csv" | "pdf",
  ) {
    void name;
    void type;
    handleOpenConstellationCreate(projectId);
  }

  function buildConnectedSourceFromDraft(
    draft: ConstellationCreationDraft,
  ): ReturnType<typeof buildConnectedSourceFromCreationDraft> {
    return buildConnectedSourceFromCreationDraft(draft, {
      dataSources: dataSourcesState,
      accessLevels: accessLevelsState,
      currentUserId: prototypeUserId,
    });
  }

  function handleCreateConstellationDraft(
    draft: ConstellationCreationDraft,
    tagBucket?: DataSourceTagBucket,
  ) {
    const projectId = draft.projectId;
    if (!projectId || !draft.type) return;
    if (!guardConstellationConfigure(projectId)) return;

    const existingNames = allConstellations
      .filter((item) => item.projectId === projectId)
      .map((item) => item.label);
    const readiness = getReviewReadiness(draft, existingNames);
    if (!readiness.ready) return;

    const id = `con-runtime-${Date.now()}`;
    const createdConstellation: Constellation = {
      id,
      label: draft.name.trim(),
      type: draft.type,
      projectId,
      description: draft.description.trim(),
    };
    const nextRuntime = [...runtimeConstellations, createdConstellation];
    const nextAll = [...CONSTELLATIONS, ...nextRuntime];
    setRuntimeConstellations(nextRuntime);

    const seededBase = buildSettingsForConstellation({
      id,
      projectId,
      projectName: getProjectNameById(projectId, homeProjects),
      name: draft.name.trim(),
      description: draft.description.trim(),
      type: draft.type,
    });

    const creationSource = buildConnectedSourceFromDraft(draft);
    const connectedSource = creationSource?.connected ?? null;
    const connectedSources = connectedSource ? [connectedSource] : [];

    const nextDataSources = creationSource?.catalogItem
      && !dataSourcesState.some((item) => item.id === creationSource.catalogItem!.id)
      ? [...dataSourcesState, creationSource.catalogItem]
      : dataSourcesState;

    if (nextDataSources !== dataSourcesState) {
      setDataSourcesState(nextDataSources);
    }

    if (creationSource?.catalogItem && tagBucket) {
      commitDataSourceTagBucket(creationSource.catalogItem.id, tagBucket);
    }

    const seeded: ConstellationSettingsRecord = {
      ...seededBase,
      instructions: draft.instruction.trim() || seededBase.instructions,
      connectedSources,
      sourceAccessRows: connectedSources.map((source) =>
        buildSourceAccessSummaryRow(
          source,
          accessLevelsState,
          prototypeUserId,
          nextDataSources,
        ),
      ),
    };

    const nextSettings = {
      ...constellationSettingsById,
      [id]: seeded,
    };
    setConstellationSettingsById(nextSettings);

    const instructionText = draft.instruction.trim() || seeded.instructions;
    // Existing File sources: build PDF files from the source's document records.
    const existingSourceItem = draft.dataSourceMode === "existing" && draft.existingDataSourceId
      ? nextDataSources.find((item) => item.id === draft.existingDataSourceId)
      : undefined;
    const bundle = buildCapabilityBundleFromCreationDraft(
      id,
      draft,
      connectedSource,
      instructionText,
      existingSourceItem
        ? readDataSourceDocuments(existingSourceItem.id, existingSourceItem.contentSummary)
        : undefined,
    );

    setCapabilityBundlesById((prev) => ({
      ...prev,
      [id]: bundle,
    }));
    syncHomeProjectDerivedCounts(projectId, {
      settingsById: nextSettings,
      constellations: nextAll,
    });
    if (isCoreUxPreview() && isExpertLayout() && setupGuideActiveRef.current) {
      // Expert layout: while guided setup is open its card announces the first Constellation and offers
      // Start a chat (one message, one action), so no toast.
    } else if (isCoreUxPreview()) {
      // Simplified Core UX: a clear next step. The handler is read at click time, after the new
      // Constellation is in state.
      toast.success("Constellation created.", {
        action: { label: "Start a chat", onClick: () => createChatForConstellationRef.current(projectId, id) },
      });
    } else {
      toast.success("Constellation created.");
    }
    handleOpenConstellationSettings(projectId, id);
  }

  function handleProjectNavSection(section: ProjectNavSection, targetProjectId?: string) {
    const projectId = targetProjectId ?? contextProjectId;
    if (!projectId) return;

    if (section === "overview") {
      handleOpenProjectOverview(projectId, "overview");
      return;
    }
    if (section === "galaxy") {
      handleOpenGalaxyFromHome(projectId);
      return;
    }
    if (section === "dashboard") {
      handleOpenProjectDashboard(projectId);
      return;
    }
    if (section === "constellations") {
      handleOpenConstellationsList(projectId);
      return;
    }
    if (section === "chats") {
      handleOpenChatsList(projectId);
      return;
    }
    if (section === "members") {
      handleOpenProjectMembers(projectId);
      return;
    }
    if (section === "vidgets" || section === "virtual-assistant") {
      handleOpenProjectVidgets(projectId);
      return;
    }
    if (section === "pipelines") {
      handleOpenProjectPipelines(projectId);
    }
  }

  function handleCreateProject(name: string, description = "") {
    if (!canCreateProject(prototypeUserId)) {
      toast.error(PROJECT_CREATE_DENIED_MESSAGE);
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) return;

    const stamp = Date.now();
    const id = `project-${stamp}`;
    const galaxyId = `galaxy-${stamp}`;
    const galaxyLabel = trimmed;
    const newProject: HomeProjectCard = {
      id,
      name: trimmed,
      galaxyId,
      constellationCount: 0,
      sourceCount: 0,
      memberCount: 1,
      updatedAt: "Just now",
      updatedAtTimestamp: stamp,
      isPinned: false,
      isFeatured: false,
      isEmpty: true,
      status: "active",
      description: description.trim() || undefined,
    };

    setHomeProjects((prev) => [...prev, newProject]);

    setProjectMembershipsState((prev) => [...prev, {
      id: `pm-${id}-${prototypeUserId}`,
      projectId: id,
      userId: prototypeUserId,
      projectRole: "Project Owner",
      status: "active",
      joinedOrInvitedAt: new Date(stamp).toISOString(),
    }]);

    setChats((prev) => [...prev, {
      id: galaxyId,
      label: galaxyLabel,
      chatType: "galaxy",
      projectId: id,
    }]);

    setGalaxySessions((prev) => ({
      ...prev,
      [galaxyId]: createIdleGalaxySession(trimmed),
    }));

    setGalaxySettingsById((prev) => ({
      ...prev,
      [galaxyId]: buildGalaxySettingsRecord({
        id: galaxyId,
        projectId: id,
        projectName: trimmed,
        name: galaxyLabel,
      }),
    }));

    setShowNewProjectModal(false);
    handleOpenProjectOverview(id, "overview", {
      skipMembershipCheck: true,
      project: newProject,
    });
  }

  function handleChatPin(id: string) {
    setChats((prev) => {
      const target = prev.find((chat) => chat.id === id);
      if (!target) return prev;
      const nextPinned = !target.pinned;
      const key = target.chatType === "galaxy" ? getGalaxyEntityKey(id) : getChatEntityKey(id);
      setPinnedEntityOrder((order) => {
        const next = nextPinned
          ? [...order.filter((entry) => entry !== key), key]
          : order.filter((entry) => entry !== key);
        writePinnedEntityOrder(next);
        return next;
      });
      return prev.map((chat) => (chat.id === id ? { ...chat, pinned: nextPinned } : chat));
    });
  }

  /**
   * Titles a new name must not repeat (case-insensitive). The backend rule is "unique per user
   * across Projects"; chats carry no owner yet, so ALL chats in this session are used (stricter).
   * Deleted chats are removed here, so their names become free (backend soft-delete: unverified).
   */
  function takenChatTitles(exceptId?: string): string[] {
    return persistedChats.filter((c) => c.id !== exceptId).map((c) => c.label);
  }

  /** The single default name for every new chat until its first question. */
  function newChatTitle(): string {
    return uniqueTitle(NEW_CHAT_TITLE, takenChatTitles());
  }

  function markNewChat(id: string) {
    autoTitleChatIdsRef.current.add(id);
    const mine = (createdThisSessionRef.current[prototypeUserId] ??= new Set());
    mine.add(id);
  }

  /**
   * The ONE rename path (Chat heading, capsule menu, Home). Validates (trimmed, 1–80 chars,
   * unique) and returns an error message, or null after renaming. Chat id stays the identity.
   */
  function renameChat(chatId: string, value: string): string | null {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return "This chat is no longer available.";
    const title = value.trim();
    if (title === chat.label) return null;
    const error = validateChatTitle(title, takenChatTitles(chatId));
    if (error) return error;
    setChats((p) => p.map((c) => (c.id === chatId ? { ...c, label: title } : c)));
    autoTitleChatIdsRef.current.delete(chatId);
    return null;
  }

  function noteChatActivity(chatId: string) {
    setChatActivityAt((p) => ({ ...p, [chatId]: Date.now() }));
  }

  /** Creates a chat record (access-checked) WITHOUT navigating. Shared by every create path. */
  function createChatRecord(payload: NewChatPayload, options?: { draft?: boolean; draftFrom?: string }): Chat | null {
    if (
      payload.chatType === "constellation"
      && payload.constellationId
      && !assertConstellationUseAccess(payload.projectId, payload.constellationId)
    ) {
      return null;
    }
    if (payload.chatType === "constellation" && payload.constellationId) {
      rememberedConstellationRef.current[payload.projectId] = payload.constellationId;
    }
    const id = `c${Date.now()}`;
    const projectName = getProjectNameById(payload.projectId, homeProjects);
    const created: Chat = {
      id,
      label: newChatTitle(),
      chatType: payload.chatType,
      projectId: payload.projectId,
      constellationId: payload.constellationId,
      // Galaxy chats are never drafts (each Project has its own Galaxy chat).
      ...(options?.draft && payload.chatType === "constellation"
        ? { draft: true, ...(options.draftFrom ? { draftFrom: options.draftFrom } : {}) }
        : {}),
    };
    setChats((p) => [...p, created]);
    setChatMessages((p) => ({ ...p, [id]: [] }));
    markNewChat(id);
    if (payload.chatType === "galaxy") {
      setGalaxySessions((p) => ({ ...p, [id]: createIdleGalaxySession(projectName) }));
    }
    return created;
  }

  /**
   * Constellation switch: prepare a DRAFT conversation (ready to type, not a saved Chat) in the
   * same Project. An unused draft for the same Project and Constellation (no messages, no unsent
   * text) is reused, so repeated switching never piles up "New chat (2)", "(3)"…
   * Access is checked by createChatRecord / the caller.
   */
  function startDraftChat(projectId: string, constellationId: string, draftFrom: string): Chat | null {
    const reusable = chats.find((c) =>
      c.draft
      && c.id !== draftFrom
      && c.chatType === "constellation"
      && c.projectId === projectId
      && c.constellationId === constellationId
      && !deletedChatIds.has(c.id)
      && (chatMessages[c.id]?.length ?? 0) === 0
      && !(draftsByChatId[c.id] ?? "").trim());
    if (reusable) {
      if (!assertConstellationUseAccess(projectId, constellationId)) return null;
      rememberedConstellationRef.current[projectId] = constellationId;
      if (reusable.draftFrom !== draftFrom) {
        setChats((p) => p.map((c) => (c.id === reusable.id ? { ...c, draftFrom } : c)));
      }
      return { ...reusable, draftFrom };
    }
    return createChatRecord({ chatType: "constellation", projectId, constellationId }, { draft: true, draftFrom });
  }

  /** First successful message: the draft becomes a real Chat with the SAME id (no copy, no orphan). */
  function promoteDraftChat(chatId: string) {
    setChats((p) => (p.some((c) => c.id === chatId && c.draft)
      ? p.map((c) => {
        if (c.id !== chatId) return c;
        const { draft: _draft, draftFrom: _from, ...saved } = c;
        return saved;
      })
      : p));
  }

  function handleNewChatCreate(payload: NewChatPayload, draftOverride?: string) {
    if (payload.chatType === "galaxy" && galaxyNotReady(payload.projectId)) {
      setShowNewChatModal(false);
      guideGalaxyToKnowledge(payload.projectId);
      return;
    }
    const created = createChatRecord(payload);
    if (!created) return;
    const id = created.id;
    setShowNewChatModal(false);
    // The pending question becomes this Chat's own unsent draft (never sent automatically).
    const handoffDraft = draftOverride ?? newChatQuestion;
    if (handoffDraft) setChatDraft(id, handoffDraft);
    setPendingNewChat(null);
    focusChat({
      id,
      chatType: payload.chatType,
      projectId: payload.projectId,
      constellationId: payload.constellationId,
    });
  }

  function handleRefineInboxInteraction(payload: VidgetInboxRefinePayload) {
    if (!assertConstellationUseAccess(payload.projectId, payload.constellationId)) {
      return;
    }
    const id = `c${Date.now()}`;
    const now = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    createdThisSessionRef.current[prototypeUserId] ??= new Set();
    createdThisSessionRef.current[prototypeUserId].add(id);
    setChats((prev) => [...prev, {
      id,
      label: payload.question.trim() ? uniqueTitle(titleFromQuestion(payload.question), takenChatTitles()) : newChatTitle(),
      chatType: "constellation",
      projectId: payload.projectId,
      constellationId: payload.constellationId,
    }]);
    const seeded: Message[] = [];
    if (payload.question.trim()) {
      seeded.push({
        id: `${id}-user`,
        role: "user",
        content: payload.question,
        timestamp: now,
      });
    }
    if (payload.answer.trim() || payload.presentation === "block") {
      seeded.push({
        id: `${id}-ai`,
        role: "ai",
        content: payload.answer,
        timestamp: now,
        sources: payload.sources,
        responsePresentation: {
          state: payload.presentation,
          notice: payload.notice,
        },
      });
    }
    setChatMessages((prev) => ({ ...prev, [id]: seeded }));
    setChatDraft(id, payload.question);
    focusChat({
      id,
      chatType: "constellation",
      projectId: payload.projectId,
      constellationId: payload.constellationId,
    });
  }

  /**
   * Chat to show after the current one leaves the open tabs: the nearest open tab in the
   * SAME Project, else any open tab. Never moves a conversation between Projects.
   */
  function nextOpenChatAfter(id: string, projectId: string | undefined, pool: readonly Chat[]) {
    const order = pool.map((c) => c.id);
    const index = order.indexOf(id);
    const others = pool.filter((c) => c.id !== id);
    const sameProject = others.filter((c) => c.projectId === projectId);
    const candidates = sameProject.length > 0 ? sameProject : others;
    if (candidates.length === 0) return null;
    const after = candidates.find((c) => order.indexOf(c.id) > index);
    if (refinedChatUx) {
      const before = candidates.filter((c) => order.indexOf(c.id) < index);
      return before[before.length - 1] ?? after ?? null;
    }
    return after ?? candidates[candidates.length - 1];
  }

  /** Close tab: hides the Chat from the open tabs; messages, knowledge and Galaxy state are kept. */
  function handleCloseChat(id: string) {
    const closing = chats.find((c) => c.id === id);
    if (!closing) return;
    // Close only hides the tab: the Chat, its messages, knowledge and draft are kept.
    // Capsules are Project-scoped, so the next tab comes from the same Project (never another
    // Project). Closing the Project's LAST open tab shows that Project's Chats page instead of
    // an empty Chat view. A small toast offers Undo (reopens the same Chat).
    const sameProjectOpen = openAccessibleChats.filter((c) => c.projectId === closing.projectId && keepsTab(c));
    const isLastOpen = sameProjectOpen.filter((c) => c.id !== id).length === 0;
    if (activeChat === id && !isLastOpen) {
      const nextChat = nextOpenChatAfter(id, closing.projectId, sameProjectOpen);
      if (nextChat) focusChat(nextChat);
    }
    setClosedChatIds((prev) => new Set(prev).add(id));
    if (isLastOpen && closing.projectId) handleOpenChatsList(closing.projectId);
    toast(refinedChatUx ? "Tab closed. The chat is kept." : "Chat closed", {
      id: "luxia-chat-closed",
      duration: 4000,
      action: { label: "Undo", onClick: () => { activateChat(id); } },
    });
  }

  /** After deleting from a menu or dialog: keep focus on the page (active tab, else the page heading). */
  function restoreFocusAfterRemoval() {
    for (const delay of [80, 250, 500]) {
      window.setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body && document.contains(document.activeElement)) return;
        const target = document.querySelector<HTMLElement>("[data-chat-tab][data-active] button")
          ?? document.querySelector<HTMLElement>("[data-sidebar-chats] button")
          ?? document.querySelector<HTMLElement>("h1");
        if (!target) return;
        if (target.tagName === "H1") {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.setAttribute("data-focus-landing", "");
        }
        target.focus({ preventScroll: true });
      }, delay);
    }
  }

  /** Close all tabs (refined chat variants): hides this Project's unpinned tabs; pinned tabs stay; nothing is deleted. */
  function handleCloseAllTabs() {
    const projectId = activeData?.projectId ?? activeProjectId;
    if (!projectId) return;
    const open = openAccessibleChats.filter((c) => c.projectId === projectId && keepsTab(c));
    const closing = open.filter((c) => !c.pinned).map((c) => c.id);
    if (closing.length === 0) return;
    const remaining = open.filter((c) => c.pinned);
    if (closing.includes(activeChat)) {
      if (remaining[0]) focusChat(remaining[0]);
      else handleOpenChatsList(projectId);
    }
    setClosedChatIds((prev) => new Set([...prev, ...closing]));
    toast(`${closing.length} ${closing.length === 1 ? "tab" : "tabs"} closed. The chats are kept.`, {
      id: "luxia-chat-closed",
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => setClosedChatIds((prev) => {
          const next = new Set(prev);
          for (const chatId of closing) next.delete(chatId);
          return next;
        }),
      },
    });
  }

  /** Close other tabs (refined chat variants): hides this Project's other unpinned tabs; nothing is deleted. */
  function handleCloseOtherTabs(id: string) {
    const keep = chats.find((c) => c.id === id);
    if (!keep) return;
    const closing = openAccessibleChats
      .filter((c) => c.projectId === keep.projectId && c.id !== id && !c.pinned && keepsTab(c))
      .map((c) => c.id);
    if (closing.length === 0) return;
    if (activeChat !== id) focusChat(keep);
    setClosedChatIds((prev) => new Set([...prev, ...closing]));
    toast(closing.length === 1 ? "1 tab closed. The chat is kept." : `${closing.length} tabs closed. The chats are kept.`, {
      id: "luxia-chat-closed",
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => setClosedChatIds((prev) => {
          const next = new Set(prev);
          for (const chatId of closing) next.delete(chatId);
          return next;
        }),
      },
    });
  }

  /**
   * Who may delete a Chat — the app's EXISTING rule (same as the Chat header's "Delete Chat"):
   * the user can access the Chat and it is a Constellation Chat (Galaxy Chats have no delete).
   * Chats do not record a creator, so creator-only deletion is not enforceable yet.
   */
  function canDeleteChat(chatId: string): boolean {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat || deletedChatIds.has(chatId)) return false;
    return chat.chatType === "constellation" && isChatWorkingAccessible(chat);
  }

  /** Delete Chat (after the existing confirmation dialog): removes it for this session. */
  function handleDeleteChat(id: string) {
    const target = chats.find((c) => c.id === id);
    if (!target) return;
    if (!canDeleteChat(id)) {
      toast.error("You can't delete this chat.");
      return;
    }
    if (workingAccessibleChats.filter((c) => c.id !== id).length === 0) return;
    // Only a Chat that is on screen hands over to another one; deleting from Home or any other page stays there.
    if (activeChat === id && appView === "chat") {
      const sameProjectOpen = openAccessibleChats.filter((c) => c.projectId === target.projectId && keepsTab(c));
      const nextChat = nextOpenChatAfter(id, target.projectId, sameProjectOpen)
        ?? workingAccessibleChats.find((c) => c.id !== id && c.projectId === target.projectId);
      if (nextChat) focusChat(nextChat);
      else if (target.projectId) handleOpenProjectOverview(target.projectId, "chats");
    }
    setChats((p) => p.filter((c) => c.id !== id));
    setChatMessages((p) => {
      const next = { ...p };
      delete next[id];
      return next;
    });
    setGalaxySessions((p) => {
      const next = { ...p };
      delete next[id];
      return next;
    });
    setDraftsByChatId((p) => {
      if (!(id in p)) return p;
      const next = { ...p };
      delete next[id];
      return next;
    });
    setClosedChatIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setDeletedChatIds((prev) => new Set(prev).add(id));
    if (target.pinned) {
      const key = target.chatType === "galaxy" ? getGalaxyEntityKey(id) : getChatEntityKey(id);
      setPinnedEntityOrder((order) => {
        const next = order.filter((entry) => entry !== key);
        writePinnedEntityOrder(next);
        return next;
      });
    }
  }

  /**
   * [chats bulk delete] Delete several Chats after ONE confirmation, with the single-delete rules for each
   * id: only Chats the user may delete (never a Galaxy), never the last accessible Chat, open tabs close,
   * and an active Chat on screen falls back like a single delete. Returns the ids that were NOT deleted.
   */
  function handleDeleteChats(ids: string[]): string[] {
    const allowed = ids.filter((id) => canDeleteChat(id));
    const removing = new Set(allowed);
    const refused = ids.filter((id) => !removing.has(id));
    if (allowed.length === 0) return ids;
    if (workingAccessibleChats.filter((c) => !removing.has(c.id)).length === 0) return ids;
    const active = activeChat ? chats.find((c) => c.id === activeChat) : undefined;
    if (active && removing.has(active.id) && appView === "chat") {
      const sameProjectOpen = openAccessibleChats.filter((c) => c.projectId === active.projectId && (c.id === active.id || !removing.has(c.id)) && keepsTab(c));
      const nextChat = nextOpenChatAfter(active.id, active.projectId, sameProjectOpen)
        ?? workingAccessibleChats.find((c) => !removing.has(c.id) && c.projectId === active.projectId);
      if (nextChat && !removing.has(nextChat.id)) focusChat(nextChat);
      else if (active.projectId) handleOpenProjectOverview(active.projectId, "chats");
    }
    const without = <T,>(record: Record<string, T>) => {
      if (!allowed.some((id) => id in record)) return record;
      const next = { ...record };
      allowed.forEach((id) => { delete next[id]; });
      return next;
    };
    setChats((p) => p.filter((c) => !removing.has(c.id)));
    setChatMessages(without);
    setGalaxySessions(without);
    setDraftsByChatId(without);
    setClosedChatIds((prev) => {
      if (!allowed.some((id) => prev.has(id))) return prev;
      const next = new Set(prev);
      allowed.forEach((id) => next.delete(id));
      return next;
    });
    setDeletedChatIds((prev) => {
      const next = new Set(prev);
      allowed.forEach((id) => next.add(id));
      return next;
    });
    const pinnedKeys = chats
      .filter((c) => removing.has(c.id) && c.pinned)
      .map((c) => (c.chatType === "galaxy" ? getGalaxyEntityKey(c.id) : getChatEntityKey(c.id)));
    if (pinnedKeys.length > 0) {
      setPinnedEntityOrder((order) => {
        const next = order.filter((entry) => !pinnedKeys.includes(entry));
        writePinnedEntityOrder(next);
        return next;
      });
    }
    return refused;
  }

  function handleSelectChat(chatId: string) {
    activateChat(chatId);
  }

  /**
   * Change the primary Constellation of the active Chat.
   * Empty Chat (or draft): updated in place. Chat with messages: a DRAFT conversation in the
   * same Project is prepared with the chosen Constellation (the original keeps its Project,
   * Constellation, title, messages and history); the unsent text moves to the draft. The draft
   * becomes a saved Chat only when its first message is sent.
   */
  function handleConstellationChange(conId: string) {
    const active = chats.find((c) => c.id === activeChat);
    if (!active || active.chatType !== "constellation" || !active.projectId) return;
    if (active.constellationId === conId) return;
    if (!assertConstellationUseAccess(active.projectId, conId)) return;
    rememberedConstellationRef.current[active.projectId] = conId;
    const hasMessages = (chatMessages[active.id] ?? []).length > 0;
    const newLabel = allConstellations.find((c) => c.id === conId)?.label ?? "the chosen Constellation";
    if (!hasMessages) {
      setChats((p) => p.map((c) => c.id === activeChat ? { ...c, constellationId: conId } : c));
      syncWorkspacePathForChat({
        ...active,
        constellationId: conId,
      });
      setKnowledgeNotice({ chatId: active.id, kind: "in-place", label: newLabel });
      return;
    }
    // Chat with messages: prepare a DRAFT (no saved Chat until the first message is sent).
    const created = startDraftChat(active.projectId, conId, active.id);
    if (!created) return;
    const id = created.id;
    const draft = draftsByChatId[active.id] ?? "";
    // The unsent text MOVES (never copied), so it can only be sent from one place: the draft,
    // whose Constellation is shown in the composer and the notice. A reused draft has no text.
    setDraftsByChatId((p) => {
      const next = { ...p };
      delete next[active.id];
      if (draft) next[id] = draft;
      return next;
    });
    focusChat(created);
    setKnowledgeNotice({ chatId: id, kind: "new-chat", label: newLabel, previousLabel: active.label, pending: true });
  }

  function updateGalaxySession(chatId: string, patch: Partial<GalaxySessionState>) {
    setGalaxySessions((prev) => {
      const projectId = chats.find((c) => c.id === chatId)?.projectId;
      const current = prev[chatId] ?? createIdleGalaxySession(
        getProjectNameById(projectId, homeProjects),
      );
      return {
        ...prev,
        [chatId]: {
          ...current,
          ...patch,
          projectName: getProjectNameById(projectId, homeProjects),
        },
      };
    });
  }

  function patchGalaxyMessage(chatId: string, messageId: string, patch: Partial<Message>) {
    setChatMessages((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              ...patch,
              galaxy: patch.galaxy
                ? { ...(msg.galaxy as GalaxyRoutingMeta), ...patch.galaxy }
                : msg.galaxy,
            }
          : msg,
      ),
    }));
  }

  function handleSend(text?: string) {
    const content = (text ?? draftsByChatId[activeChat] ?? "").trim();
    if (/^@verifai\b/i.test(content)) {
      setChatDraft(activeChat, content.replace(/^@verifai\b\s*/i, ""));
      openVerifai(activeChat);
      return;
    }
    sendToChat(activeChat, text, undefined, { reviewContext: true });
  }

  /** VerifAI: open Verify Review for a Chat, scoped to its Project and knowledge. */
  function openVerifai(chatId: string, created?: Chat) {
    // `created`: a chat made in this same event (Home), not in `chats` state until the next render.
    const chat = chats.find((c) => c.id === chatId) ?? (created?.id === chatId ? created : undefined);
    if (!chat?.projectId) return;
    let constellations: Array<{ id: string; label: string }>;
    if (chat.chatType === "constellation") {
      if (!chat.constellationId || !assertConstellationUseAccess(chat.projectId, chat.constellationId)) return;
      const constellation = allConstellations.find((c) => c.id === chat.constellationId);
      constellations = [{ id: chat.constellationId, label: constellation?.label ?? chat.label }];
    } else {
      constellations = workingAccessibleOverviewConstellations
        .filter((item) => item.projectId === chat.projectId)
        .map((item) => ({ id: item.id, label: item.label }));
    }
    setVerifaiLaunch({
      origin: { kind: "chat", chatId, chatType: chat.chatType },
      userId: prototypeUserId,
      projectId: chat.projectId,
      projectName: getProjectNameById(chat.projectId, homeProjects),
      constellations,
    });
  }

  function handleStartVerifai(input: VerifaiStartInput) {
    setVerifaiLaunch(null);
    const reviewId = startVerifaiReview(input);
    if (input.origin.kind !== "chat") return;
    const chatId = input.origin.chatId;
    const now = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    const uid = `u${counterRef.current++}`, aid = `a${counterRef.current++}`;
    // Like a first message: a draft chat (new, never messaged) becomes a real Chat.
    promoteDraftChat(chatId);
    noteChatActivity(chatId);
    setChatMessages((p) => ({
      ...p,
      [chatId]: [
        ...(p[chatId] ?? []),
        { id: uid, role: "user", content: `Verify ${input.document.name} against ${input.checklist.name}`, timestamp: now },
        { id: aid, role: "ai", content: "", timestamp: now, verifai: { reviewId } },
      ],
    }));
  }

  // Review context is only turned on by these explicit actions, and unsent text is never replaced.
  // Chat cards only show reviews that belong to that Chat, so `review.chatId` is set here.
  const verifaiChatActions: VerifaiChatActions = {
    askAboutFinding: (review, finding) => {
      const chatId = review.chatId;
      if (!chatId) return;
      setVerifaiFollowUp(chatId, { reviewId: review.id, findingId: finding.id });
      if (!(draftsByChatId[chatId] ?? "").trim()) {
        setChatDraft(chatId, `Why is ${finding.requirementId} a problem and how do I fix it?`);
      }
      setComposerFocusNonce((n) => n + 1);
    },
    askAboutReview: (review) => {
      if (!review.chatId) return;
      setVerifaiFollowUp(review.chatId, { reviewId: review.id });
      setComposerFocusNonce((n) => n + 1);
    },
    askFollowUp: (review, question) => {
      const chatId = review.chatId;
      if (!chatId) return;
      const draft = draftsByChatId[chatId] ?? "";
      setVerifaiFollowUp(chatId, { reviewId: review.id });
      sendToChat(chatId, question, undefined, { reviewContext: true });
      if (draft) setChatDraft(chatId, draft);
    },
    startNewReview: (review) => openVerifai(review.chatId ?? activeChat),
  };
  const activeVerifaiFollowUp = useVerifaiFollowUp(activeChat);

  const composerTools: ComposerTool[] = [{ ...VERIFAI_COMMAND, icon: <ShieldCheck size={16} /> }];

  /**
   * The ONE send pipeline (full Chat and Home inline Chat). `chatRecord` is passed when the
   * chat was created in this same event (not yet in state).
   */
  function sendToChat(chatId: string, text?: string, chatRecord?: Chat, options?: { reviewContext?: boolean }) {
    const content = (text ?? draftsByChatId[chatId] ?? "").trim();
    if (!content) return;
    setChatDraft(chatId, "");
    noteChatActivity(chatId);
    // First question of a "New chat" becomes its title (manual renames are never overwritten).
    if (autoTitleChatIdsRef.current.has(chatId) && !(chatMessages[chatId] ?? []).some((m) => m.role === "user")) {
      const title = uniqueTitle(titleFromQuestion(content), takenChatTitles(chatId));
      setChats((p) => p.map((c) => (c.id === chatId ? { ...c, label: title } : c)));
      autoTitleChatIdsRef.current.delete(chatId);
    }
    setKnowledgeNotice((notice) => (notice?.chatId === chatId ? null : notice));
    const now = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    const uid = `u${counterRef.current++}`, aid = `a${counterRef.current++}`;
    const active = chatRecord ?? chats.find((c) => c.id === chatId);
    const isGalaxy = active?.chatType === "galaxy";
    const projectName = getProjectNameById(active?.projectId, homeProjects);

    // Follow-up about a VerifAI review, only from the full Chat where its indicator is visible
    // (Home's inline chat never applies review context silently).
    const verifaiContext = options?.reviewContext ? getVerifaiFollowUp(chatId) : undefined;
    const verifaiReview = verifaiContext ? getVerifaiReview(verifaiContext.reviewId) : undefined;
    if (verifaiContext && verifaiReview) {
      setChatMessages((p) => ({
        ...p,
        [chatId]: [
          ...(p[chatId] ?? []),
          { id: uid, role: "user", content, timestamp: now },
          {
            id: aid,
            role: "ai",
            timestamp: now,
            content: answerReviewFollowUp(verifaiReview, content, verifaiContext.findingId),
            sources: [
              { id: `${aid}-doc`, label: verifaiReview.document.name },
              { id: `${aid}-checklist`, label: verifaiReview.checklist.name },
            ],
          },
        ],
      }));
      if (verifaiContext.findingId) setVerifaiFollowUp(chatId, { reviewId: verifaiReview.id });
      promoteDraftChat(chatId);
      return;
    }

    if (!isGalaxy) {
      if (
        active?.chatType === "constellation"
        && active.projectId
        && active.constellationId
        && !assertConstellationUseAccess(active.projectId, active.constellationId)
      ) {
        return;
      }
      // The first message saves a draft as a real Chat (same id, Project and Constellation).
      promoteDraftChat(chatId);
      const constellationRecord = active?.constellationId
        ? resolveConstellationSettingsRecordForView(active.constellationId)
        : undefined;
      const chatSources = (constellationRecord?.connectedSources ?? []).map((source) => ({
        id: `${aid}-${source.id}`,
        label: answerSourceLabel(source),
      }));
      setChatMessages(p => ({
        ...p,
        [chatId]: [...(p[chatId] ?? []),
        { id: uid, role: "user", content, timestamp: now },
        {
          id: aid, role: "ai", timestamp: now,
          content: chatSources.length > 0
            ? `I have searched the connected Constellation for your query.\n\nSources considered: ${chatSources.map((source) => source.label).join(", ")}.`
            : "I have searched the connected Constellation for your query.\n\nNo connected Data Source labels are available.",
          sources: chatSources,
        },
        ],
      }));
      return;
    }

    const projectId = active?.projectId ?? homeProjects[0]?.id ?? "project-01";
    const projectConstellations = getProjectConstellations(projectId, allConstellations);
    const constellationSourceMap = projectConstellations.map((constellation) => {
      const record = constellationSettingsById[constellation.id]
        ?? getConstellationSettingsRecord(constellation.id);
      return {
        id: constellation.id,
        dataSourceIds: record?.connectedSources.map((source) => source.id) ?? [],
      };
    });
    const accessibleIds = getAccessibleConstellationIds({
      projectId,
      constellationSourceMap,
      memberships: projectMembershipsState,
      accessLevels: accessLevelsState,
      dataSources: dataSourcesState,
      userId: prototypeUserId,
    });
    const accessibleConstellations = projectConstellations.filter((item) =>
      accessibleIds.includes(item.id),
    );

    if (accessibleConstellations.length === 0) {
      setGalaxyAccessBlock({
        projectId,
        reason:
          "You need Use access to every connected Data Source before Galaxy can use a Constellation.",
      });
      updateGalaxySession(chatId, {
        status: "ready",
        activityLabel: "No accessible Constellations",
        candidates: [],
        selected: null,
        selectionSource: null,
        sources: [],
        pendingManualId: null,
      });
      return;
    }

    const session = galaxySessions[chatId] ?? createIdleGalaxySession(projectName);
    const routeMode = session.routeMode === "manual" ? "manual" : "auto";

    if (routeMode === "manual" && !session.pendingManualId) {
      toast.error(GALAXY_MANUAL_ROUTE_REQUIRED_MESSAGE);
      expandGalaxyIntelligencePanel({ force: true });
      updateGalaxySession(chatId, {
        routeMode: "manual",
        status: "ready",
        activityLabel: "Select a Constellation",
        focusSection: "activity",
      });
      return;
    }

    const isManual = routeMode === "manual" && Boolean(session.pendingManualId);
    const manualOption = isManual
      ? accessibleConstellations.find((c) => c.id === session.pendingManualId)
      : null;

    if (isManual && !manualOption) {
      setGalaxyAccessBlock({
        projectId,
        reason:
          "The selected Constellation is no longer accessible with your current Data Source permissions.",
      });
      updateGalaxySession(chatId, {
        status: "ready",
        activityLabel: "Selected Constellation unavailable",
        selected: null,
        selectionSource: null,
        pendingManualId: null,
        routeMode: "manual",
        focusSection: "activity",
      });
      expandGalaxyIntelligencePanel({ force: true });
      toast.error(GALAXY_MANUAL_ROUTE_REQUIRED_MESSAGE);
      return;
    }

    const matchedConstellation = manualOption ?? accessibleConstellations[0]!;
    const matchedRecord = constellationSettingsById[matchedConstellation.id]
      ?? getConstellationSettingsRecord(matchedConstellation.id);
    const matched: GalaxyMatchedConstellation = {
      id: matchedConstellation.id,
      label: matchedConstellation.label,
      type: getConstellationSourceLabel(matchedConstellation.type),
    };
    const accessibleSources = (matchedRecord?.connectedSources ?? []).map((source) => ({
      id: `src-${source.id}`,
      label: answerSourceLabel(source),
      description:
        `${source.type === "pdf" ? "PDF" : source.type === "csv" ? "CSV" : "Database"} · ${
          source.ownership === "organizational" ? "Organizational" : "Private"
        }`,
    }));
    const answerContent = accessibleSources.length > 0
      ? `Based on accessible Constellation ${matched.label}, here is an answer using only Data Sources you can Use.\n\nSources considered: ${accessibleSources.map((source) => source.label).join(", ")}.`
      : `Based on accessible Constellation ${matched.label}, no connected Data Source labels are available.`;
    const candidates = accessibleConstellations.slice(0, 3).map((item, index) => ({
      id: item.id,
      label: item.label,
      type: getConstellationSourceLabel(item.type),
      relevance: (index === 0
        ? "High relevance"
        : index === 1
          ? "Medium relevance"
          : "Low relevance") as "High relevance" | "Medium relevance" | "Low relevance",
    }));

    galaxyManualCollapseRef.current = false;
    // Phones (refined): the panel is a sheet the user opens; asking a question does not cover the chat.
    if (!phoneInspector) expandGalaxyIntelligencePanel({ force: true });

    const baseGalaxy: GalaxyRoutingMeta = {
      projectName,
      phase: "searching",
      matched,
      selectionSource: isManual ? "manual" : "auto",
      constellationsChecked: accessibleConstellations.length,
    };

    updateGalaxySession(chatId, {
      status: "searching",
      activityLabel: isManual
        ? `Searching ${matched.label}`
        : `Searching ${projectName}`,
      candidates: [],
      selected: isManual ? matched : null,
      selectionSource: isManual ? "manual" : null,
      sources: [],
      focusSection: "activity",
      routeMode,
      pendingManualId: isManual ? session.pendingManualId : null,
    });

    setChatMessages((p) => ({
      ...p,
      [chatId]: [
        ...(p[chatId] ?? []),
        { id: uid, role: "user", content, timestamp: now },
        { id: aid, role: "ai", content: "", timestamp: now, galaxy: baseGalaxy },
      ],
    }));

    if (isManual) {
      window.setTimeout(() => {
        updateGalaxySession(chatId, {
          status: "answering",
          activityLabel: "Generating answer",
          selected: matched,
          selectionSource: "manual",
        });
        patchGalaxyMessage(chatId, aid, {
          content: answerContent,
          galaxy: { ...baseGalaxy, phase: "answering" },
        });
      }, 700);
      window.setTimeout(() => {
        updateGalaxySession(chatId, {
          status: "complete",
          activityLabel: "Answer complete",
          selected: matched,
          selectionSource: "manual",
          sources: accessibleSources,
          focusSection: "sources",
        });
        patchGalaxyMessage(chatId, aid, {
          content: answerContent,
          sources: accessibleSources.map((s) => ({ id: `${aid}-${s.id}`, label: s.label })),
          galaxy: { ...baseGalaxy, phase: "complete" },
        });
      }, 1800);
      return;
    }

    const phases: Array<{ phase: GalaxyRoutingPhase; delay: number }> = [
      { phase: "finding", delay: 700 },
      { phase: "matched", delay: 1500 },
      { phase: "answering", delay: 2300 },
      { phase: "complete", delay: 3200 },
    ];

    phases.forEach(({ phase, delay }) => {
      window.setTimeout(() => {
        if (phase === "finding") {
          updateGalaxySession(chatId, {
            status: "matching",
            activityLabel: "Comparing relevant matches",
            candidates,
          });
          patchGalaxyMessage(chatId, aid, { galaxy: { ...baseGalaxy, phase } });
          return;
        }
        if (phase === "matched") {
          updateGalaxySession(chatId, {
            status: "matching",
            activityLabel: "Best match found",
            candidates,
            selected: matched,
            selectionSource: "auto",
            focusSection: "selected",
          });
          patchGalaxyMessage(chatId, aid, { galaxy: { ...baseGalaxy, phase } });
          return;
        }
        if (phase === "answering") {
          updateGalaxySession(chatId, {
            status: "answering",
            activityLabel: "Generating answer",
            selected: matched,
            selectionSource: "auto",
            candidates,
          });
          patchGalaxyMessage(chatId, aid, {
            content: answerContent,
            galaxy: { ...baseGalaxy, phase },
          });
          return;
        }
        updateGalaxySession(chatId, {
          status: "complete",
          activityLabel: "Answer complete",
          selected: matched,
          selectionSource: "auto",
          candidates,
          sources: accessibleSources,
          focusSection: "sources",
        });
        patchGalaxyMessage(chatId, aid, {
          content: answerContent,
          sources: accessibleSources.map((s) => ({ id: `${aid}-${s.id}`, label: s.label })),
          galaxy: { ...baseGalaxy, phase: "complete" },
        });
      }, delay);
    });
  }

  function handleOpenGalaxyConstellation() {
    expandGalaxyIntelligencePanel({ force: true });
    const session = galaxySessions[activeChat];
    const matchedId = session?.selected?.id;
    if (!matchedId) {
      toast.message("Select an accessible Constellation before opening Chat.");
      return;
    }
    const match = allConstellations.find((c) => c.id === matchedId);
    if (!match) return;
    if (!assertConstellationUseAccess(match.projectId, match.id)) return;
    const existing = chats.find(
      (c) => c.chatType === "constellation" && c.constellationId === match.id,
    );
    if (existing) {
      activateChat(existing.id);
      return;
    }
    const id = `c${Date.now()}`;
    const created: Chat = {
      id,
      label: match.label,
      chatType: "constellation",
      projectId: match.projectId,
      constellationId: match.id,
    };
    setChats((p) => [...p, created]);
    setChatMessages((p) => ({ ...p, [id]: [] }));
    focusChat(created);
  }

  function handleViewGalaxyActivity() {
    expandGalaxyIntelligencePanel({ force: true });
    const session = galaxySessions[activeChat];
    const focusSection = session?.selected && (
      session.status === "matching" ||
      session.status === "answering" ||
      session.status === "complete"
    )
      ? "selected"
      : "activity";
    updateGalaxySession(activeChat, {
      expandSignal: (session?.expandSignal ?? 0) + 1,
      focusSection,
    });
  }

  const activeGalaxySession = activeData?.chatType === "galaxy"
    ? (() => {
      const session = galaxySessions[activeChat]
        ?? createIdleGalaxySession(getProjectNameById(activeData.projectId, homeProjects));
      return {
        ...session,
        projectName: getProjectNameById(activeData.projectId, homeProjects),
      };
    })()
    : null;

  useEffect(() => {
    if (!activeGalaxySession) return;

    const signal = activeGalaxySession.expandSignal;
    if (signal > galaxyExpandSignalSeenRef.current) {
      galaxyExpandSignalSeenRef.current = signal;
      if (!phoneInspector) expandGalaxyIntelligencePanel({ force: true });
      return;
    }

    const { status, selected, focusSection } = activeGalaxySession;
    const working =
      status === "searching" ||
      status === "matching" ||
      status === "answering";
    const hasBestMatch = Boolean(selected) && (
      status === "matching" ||
      status === "answering" ||
      status === "complete"
    );

    if (working || hasBestMatch || focusSection) {
      expandGalaxyIntelligencePanel();
    }
  }, [
    activeGalaxySession?.status,
    activeGalaxySession?.selected?.id,
    activeGalaxySession?.expandSignal,
    activeGalaxySession?.focusSection,
  ]);

  const galaxyProjectName = getProjectNameById(activeData?.projectId, homeProjects);

  const galaxyRouteOptions = useMemo(() => {
    const projectId = activeData?.projectId ?? homeProjects[0]?.id ?? "project-01";
    const projectConstellations = getProjectConstellations(projectId, allConstellations);
    const constellationSourceMap = projectConstellations.map((constellation) => {
      const record = constellationSettingsById[constellation.id]
        ?? getConstellationSettingsRecord(constellation.id);
      return {
        id: constellation.id,
        dataSourceIds: record?.connectedSources.map((source) => source.id) ?? [],
      };
    });
    const accessibleIds = new Set(
      getAccessibleConstellationIds({
        projectId,
        constellationSourceMap,
        memberships: projectMembershipsState,
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
        userId: prototypeUserId,
      }),
    );
    const seeds = projectConstellations
      .filter((constellation) => accessibleIds.has(constellation.id))
      .map((constellation) => ({
        id: constellation.id,
        label: constellation.label,
        type: getConstellationSourceLabel(constellation.type),
      }));
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    const savedSettings = galaxyChat ? galaxySettingsById[galaxyChat.id] : undefined;
    const savedRouteMode = savedSettings?.routeMode
      ?? (galaxyChat ? galaxySessions[galaxyChat.id]?.routeMode : undefined)
      ?? "auto";
    const manualIds = savedSettings?.manualConstellationIds ?? [];
    const filteredSeeds =
      savedRouteMode === "manual" && manualIds.length > 0
        ? seeds.filter((seed) => manualIds.includes(seed.id))
        : seeds;
    return buildGalaxyRouteCatalog(galaxyProjectName, filteredSeeds);
  }, [
    activeData?.projectId,
    allConstellations,
    chats,
    galaxyProjectName,
    galaxySessions,
    galaxySettingsById,
    homeProjects,
    constellationSettingsById,
    projectMembershipsState,
    accessLevelsState,
    dataSourcesState,
    prototypeUserId,
  ]);

  const pendingManual = activeGalaxySession?.pendingManualId
    ? (() => {
        const found = galaxyRouteOptions.find((o) => o.id === activeGalaxySession.pendingManualId);
        return found ? { id: found.id, label: found.label, type: found.type } : null;
      })()
    : null;

  useEffect(() => {
    if (!activeGalaxySession || activeData?.chatType !== "galaxy") return;
    const projectId = activeData.projectId;
    if (!projectId) return;
    if (galaxyRouteOptions.length === 0) {
      if (
        activeGalaxySession.selected
        || activeGalaxySession.pendingManualId
        || (activeGalaxySession.sources?.length ?? 0) > 0
      ) {
        updateGalaxySession(activeChat, {
          selected: null,
          selectionSource: null,
          pendingManualId: null,
          candidates: [],
          sources: [],
          activityLabel: "No accessible Constellations",
          routeMode: activeGalaxySession.routeMode === "manual" ? "manual" : "auto",
        });
        setGalaxyAccessBlock({
          projectId,
          reason:
            "You need Use access to every connected Data Source before Galaxy can use a Constellation.",
        });
      }
      return;
    }
    if (
      activeGalaxySession.pendingManualId
      && !galaxyRouteOptions.some((option) => option.id === activeGalaxySession.pendingManualId)
    ) {
      updateGalaxySession(activeChat, {
        pendingManualId: null,
        routeMode: activeGalaxySession.routeMode === "manual" ? "manual" : "auto",
        selected: null,
        selectionSource: null,
        activityLabel: "Selected Constellation unavailable",
      });
    }
  }, [
    activeChat,
    activeData?.chatType,
    activeData?.projectId,
    activeGalaxySession?.pendingManualId,
    activeGalaxySession?.selected?.id,
    activeGalaxySession?.sources?.length,
    galaxyRouteOptions,
  ]);

  const settingsConstellation = settingsConstellationId
    ? allConstellations.find((item) => item.id === settingsConstellationId)
    : undefined;

  const settingsProjectExists = activeProjectId
    ? Boolean(homeProjects.find((project) => project.id === activeProjectId))
    : false;

  const settingsUnavailable = !activeProjectId
    || !settingsProjectExists
    || !settingsConstellation
    || settingsConstellation.projectId !== activeProjectId;

  const settingsRecord = settingsConstellationId
    ? resolveConstellationSettingsRecordForView(settingsConstellationId)
    : undefined;

  const settingsCapabilityId = settingsCapabilityPath
    ? capabilityIdFromPath(settingsCapabilityPath)
    : null;

  const settingsCapabilityUnavailable = Boolean(settingsCapabilityPath)
    && (
      !settingsCapabilityId
      || !settingsConstellation
      || !isCapsuleCapabilityAllowed(settingsCapabilityId, settingsConstellation.type)
    );

  useEffect(() => {
    if (
      appView === "access-level"
      && accessLevelId === "new"
      && !canAdministerAccessLevels(prototypeUserId)
    ) {
      toast.error(ACCESS_LEVEL_CREATE_DENIED_MESSAGE);
      setAppView("access-levels");
      setAccessLevelId(null);
      if (typeof window !== "undefined") {
        const listPath = getAccessLevelsPath();
        if (window.location.pathname !== listPath) {
          luxiaHistory.replace({ luxiaView: "access-levels" }, "", listPath);
        }
      }
    }
  }, [appView, accessLevelId, prototypeUserId]);

  useEffect(() => {
    if (appView !== "admin-pipelines") return;
    if (canAdministerAccessLevels(prototypeUserId)) return;
    toast.error("Only Organization Admins can access Pipeline Admin.");
    setAppView("home");
    setHomeBrowseMode("overview");
    setActiveProjectId(null);
    setProjectBrowseMode("overview");
    setSettingsConstellationId(null);
    setSettingsCapabilityPath(null);
    setAccessLevelId(null);
    setOrganizationUserId(null);
    setDataSourceSettingsId(null);
    setMobileNavOpen(false);
    if (typeof window !== "undefined") {
      luxiaHistory.replace({ luxiaView: "home" }, "", "/");
    }
  }, [appView, prototypeUserId]);

  const editingAccessLevel = useMemo(() => {
    if (appView !== "access-level" || !accessLevelId) {
      accessLevelCreateDraftRef.current = null;
      return null;
    }
    if (accessLevelId === "new") {
      if (!canAdministerAccessLevels(prototypeUserId)) {
        accessLevelCreateDraftRef.current = null;
        return null;
      }
      if (!accessLevelCreateDraftRef.current) {
        accessLevelCreateDraftRef.current = buildEmptyAccessLevel();
      }
      return accessLevelCreateDraftRef.current;
    }
    accessLevelCreateDraftRef.current = null;
    return accessLevelsState.find((level) => level.id === accessLevelId) ?? null;
  }, [appView, accessLevelId, accessLevelsState, prototypeUserId]);

  const projectNamesById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const project of homeProjects) map[project.id] = project.name;
    return map;
  }, [homeProjects]);

  const membersProject = activeProjectId
    ? {
      id: activeProjectId,
      name: getProjectNameById(activeProjectId, homeProjects),
    }
    : null;

  const membersProjectExists = activeProjectId
    ? Boolean(homeProjects.find((project) => project.id === activeProjectId))
    : false;

  const membersForProject = activeProjectId
    ? projectMembershipsState.filter((membership) => membership.projectId === activeProjectId)
    : [];

  const dataSourceForSettings = dataSourceSettingsId
    ? dataSourcesState.find((source) => source.id === dataSourceSettingsId)
      ?? getDataSourceById(dataSourceSettingsId)
      ?? null
    : null;

  const canAccessDataSourceSettings = Boolean(
    dataSourceForSettings
    && canUserAccessDataSource(
      dataSourceForSettings.id,
      accessLevelsState,
      dataSourcesState,
      prototypeUserId,
    ),
  );

  const dataSourceHandoffSource = dataSourceHandoff
    ? dataSourcesState.find((source) => source.id === dataSourceHandoff.sourceId)
    : undefined;

  const contextProjectMembership = useMemo(() => {
    if (!contextProjectId) return null;
    return getActiveProjectMembership(
      contextProjectId,
      projectMembershipsState,
      prototypeUserId,
    ) ?? null;
  }, [contextProjectId, projectMembershipsState, prototypeUserId]);

  const writingAssistantDashboardProjects = useMemo(() => {
    return homeProjects
      .map((project) => {
        const membership = getActiveProjectMembership(
          project.id,
          projectMembershipsState,
          prototypeUserId,
        );
        if (!canCreateDashboard(membership?.projectRole)) return null;
        return { id: project.id, name: project.name };
      })
      .filter((project): project is { id: string; name: string } => Boolean(project));
  }, [homeProjects, projectMembershipsState, prototypeUserId]);

  const writingAssistantViewableProjects = useMemo(() => {
    return homeProjects
      .map((project) => {
        const membership = getActiveProjectMembership(
          project.id,
          projectMembershipsState,
          prototypeUserId,
        );
        if (!canViewProjectDashboard(membership?.projectRole)) return null;
        return { id: project.id, name: project.name };
      })
      .filter((project): project is { id: string; name: string } => Boolean(project));
  }, [homeProjects, projectMembershipsState, prototypeUserId]);

  const showProjectContext = Boolean(contextProjectId && contextProjectMembership);

  useEffect(() => {
    setProjectAssistantOpen(false);
  }, [contextProjectId]);

  const projectAssistantMessages = contextProjectId
    ? projectAssistantSessions[contextProjectId] ?? []
    : [];

  /**
   * Accessible Chats per Project for Home's Project Quick access: the same chats and access rule
   * as the Project sidebar / Chats page (isWorkingChatAccessible), for every Project at once.
   */
  const homeProjectChatCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    // Refined R (preview c, d, e): a Chat nobody started is not counted (same rule as the sidebar).
    const honestStates = isWorkspaceSidebar() || isExpertLayout();
    for (const chat of overviewChats) {
      if (honestStates && chat.started === false) continue;
      const accessible = isWorkingChatAccessible({
        chatType: chat.chatSource === "galaxy" ? "galaxy" : "constellation",
        projectId: chat.projectId,
        constellationId: chat.constellationId,
        userId: prototypeUserId,
        memberships: projectMembershipsState,
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
        connectedSourceIds: chat.constellationId
          ? (constellationSettingsById[chat.constellationId]
            ?? getConstellationSettingsRecord(chat.constellationId))
            ?.connectedSources.map((source) => source.id) ?? []
          : [],
      });
      if (accessible) counts[chat.projectId] = (counts[chat.projectId] ?? 0) + 1;
    }
    return counts;
  }, [overviewChats, prototypeUserId, projectMembershipsState, accessLevelsState, dataSourcesState, constellationSettingsById]);

  const sidebarProjectChats = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    // Refined R (preview c, d, e): a Chat created with the Project but never used is not listed or
    // counted as a conversation (it stays a real resource and is reused by New Chat).
    const honestStates = isWorkspaceSidebar() || isExpertLayout();
    return overviewChats
      .filter((chat) => chat.projectId === contextProjectId)
      .filter((chat) => !(honestStates && chat.started === false))
      .filter((chat) => isWorkingChatAccessible({
        chatType: chat.chatSource === "galaxy" ? "galaxy" : "constellation",
        projectId: chat.projectId,
        constellationId: chat.constellationId,
        userId: prototypeUserId,
        memberships: projectMembershipsState,
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
        connectedSourceIds: chat.constellationId
          ? (constellationSettingsById[chat.constellationId]
            ?? getConstellationSettingsRecord(chat.constellationId))
            ?.connectedSources.map((source) => source.id) ?? []
          : [],
      }))
      .map((chat) => ({
        id: chat.id,
        label: chat.label,
        chatSource: chat.chatSource,
        constellationId: chat.constellationId,
        lastOpenedTimestamp: chat.lastOpenedTimestamp,
        pinned: chats.find((item) => item.id === chat.id)?.pinned,
        draft: Boolean((draftsByChatId[chat.id] ?? "").trim()),
      }));
  }, [
    draftsByChatId,
    contextProjectId,
    contextProjectMembership,
    overviewChats,
    constellationSettingsById,
    prototypeUserId,
    accessLevelsState,
    dataSourcesState,
    chats,
  ]);

  /**
   * Chat Finder data: the SAME accessible collection as the sidebar's Chats (all of the
   * Project's chats, closed ones included, deleted ones excluded) — so counts always agree.
   */
  const finderChats: FinderChat[] = sidebarProjectChats.map((chat) => {
    const overview = overviewChats.find((item) => item.id === chat.id);
    return {
      id: chat.id,
      label: chat.label,
      chatType: chat.chatSource,
      constellationId: chat.constellationId,
      constellationLabel: overview?.constellationName,
      source: overview?.constellationSource,
      pinned: Boolean(chat.pinned),
      closed: closedChatIds.has(chat.id),
      lastOpenedTimestamp: lastOpenedAtRef.current[chat.id] ?? chat.lastOpenedTimestamp,
    };
  });
  /** Header narrower than the Find chats button comfortably fits → it moves into ⋯ (or icon-only for Galaxy). */
  const chatHeaderCompact = viewportWidth - leftNavWidth < 640;

  const sidebarProjectConstellations = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    return overviewConstellations
      .filter((item) => item.projectId === contextProjectId)
      .filter((item) => {
        const record = constellationSettingsById[item.id]
          ?? getConstellationSettingsRecord(item.id);
        const connectedSourceIds = record?.connectedSources.map((source) => source.id) ?? [];
        return evaluateConstellationUseAccess({
          userId: prototypeUserId,
          projectRole: contextProjectMembership.projectRole,
          membershipStatus: contextProjectMembership.status,
          connectedSourceIds,
          accessLevels: accessLevelsState,
          dataSources: dataSourcesState,
        }).available;
      })
      .map((item) => ({
        id: item.id,
        label: item.label,
        type: item.type,
        updatedAtTimestamp: item.updatedAtTimestamp,
      }));
  }, [
    contextProjectId,
    contextProjectMembership,
    overviewConstellations,
    constellationSettingsById,
    prototypeUserId,
    accessLevelsState,
    dataSourcesState,
  ]);

  /** The context Project's named Dashboards (sidebar Dashboards panel). */
  const sidebarProjectDashboards = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    return listProjectDashboards(contextProjectId).map((item) => ({
      id: item.id,
      label: item.name,
      updatedAtTimestamp: item.updatedAtTimestamp,
    }));
  }, [contextProjectId, contextProjectMembership, projectDashboardsSnapshot]);

  const sidebarProjectVidgets = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    return getVidgetsForProject(contextProjectId, vidgetsState).map((item) => ({
      id: item.id,
      label: item.name,
      updatedAtTimestamp: new Date(item.updatedAt).getTime() || 0,
    }));
  }, [contextProjectId, contextProjectMembership, vidgetsState]);

  const sidebarProjectPipelines = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    if (!canViewProjectPipelines()) return [];
    return getPipelinesForProject(contextProjectId, pipelinesState).map((item) => ({
      id: item.id,
      label: item.name,
      dagId: item.dagId,
      updatedAtTimestamp: item.lastRunAt ? Date.parse(item.lastRunAt) || 0 : 0,
    }));
  }, [contextProjectId, contextProjectMembership, pipelinesState]);

  const sidebarPipelineCount = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return 0;
    if (!canViewProjectPipelines()) return 0;
    return getVisiblePipelineCountForProject(contextProjectId, pipelinesState);
  }, [contextProjectId, contextProjectMembership, pipelinesState]);

  useEffect(() => {
    setDashboardFocusOutputId(null);
    setDashboardViewResetKey((value) => value + 1);
    // activeDashboardId is not reset here: every way into the Dashboard page sets it
    // (route, sidebar, Home tile), and clearing it on a Project change would drop the
    // Dashboard a Home tile just asked to open.
  }, [activeProjectId]);

  /** Accessible saved Chats, plus the draft that is open right now (its tab only while open). */
  const workingAccessibleChats = useMemo(
    () => chats.filter((chat) => (!chat.draft || chat.id === activeChat) && isChatWorkingAccessible(chat)),
    [
      chats,
      activeChat,
      prototypeUserId,
      projectMembershipsState,
      accessLevelsState,
      dataSourcesState,
      constellationSettingsById,
    ],
  );
  // Simplified Core UX (unified sidebar, variants c and e): All conversations lists every conversation this
  // user can open — the recent work first, then every other saved, accessible Chat or Galaxy conversation.
  // The Home "Continue where you left off" tile keeps the recent subset. Original mode keeps recentWork.
  const allConversationWork = useMemo<HomeRecentWorkItem[] | undefined>(() => {
    if (!isWorkspaceSidebar() || !isCoreUxPreview()) return undefined;
    const listed = new Set(recentWork.map((item) => item.chatId));
    const extra = workingAccessibleChats
      .filter((chat) => !chat.draft && !listed.has(chat.id) && !deletedChatIds.has(chat.id))
      .filter((chat) => Boolean(getActiveProjectMembership(chat.projectId, projectMembershipsState, prototypeUserId)))
      .filter((chat) => homeProjects.some((project) => project.id === chat.projectId && project.status !== "archived"))
      .map((chat): HomeRecentWorkItem => {
        const constellation = chat.constellationId ? allConstellations.find((entry) => entry.id === chat.constellationId) : undefined;
        return {
          id: `work-all-${chat.id}`,
          title: chat.label,
          kind: chat.chatType === "galaxy" ? "galaxySession" : "chat",
          projectId: chat.projectId,
          chatId: chat.id,
          conversationId: chat.id,
          constellationId: chat.chatType === "galaxy" ? undefined : chat.constellationId,
          constellationName: chat.chatType === "galaxy" ? undefined : constellation?.label,
          constellationSource: chat.chatType === "galaxy" ? undefined : constellation?.type,
          updatedAt: "",
          isPinned: Boolean(chat.pinned),
        };
      });
    return [...recentWork, ...extra];
  }, [recentWork, workingAccessibleChats, deletedChatIds, projectMembershipsState, prototypeUserId, allConstellations, homeProjects]);

  /**
   * Leaving a draft without sending: its unsent text goes back to the Chat it came from (where it
   * was typed, with that Chat's Constellation), so Back / opening that Chat shows it again. It
   * only moves into an empty composer and is never copied, so it can never be sent twice or to a
   * Constellation the user did not see. The unused draft stays hidden and is reused later.
   */
  const previousActiveChatRef = useRef(activeChat);
  useEffect(() => {
    const leftId = previousActiveChatRef.current;
    previousActiveChatRef.current = activeChat;
    if (!leftId || leftId === activeChat) return;
    const left = chats.find((c) => c.id === leftId);
    if (!left?.draft || !left.draftFrom || (chatMessages[leftId]?.length ?? 0) > 0) return;
    const sourceId = left.draftFrom;
    if (deletedChatIds.has(sourceId) || !chats.some((c) => c.id === sourceId)) return;
    setDraftsByChatId((p) => {
      const text = p[leftId] ?? "";
      if (!text.trim() || (p[sourceId] ?? "").trim()) return p;
      const next = { ...p };
      delete next[leftId];
      next[sourceId] = text;
      return next;
    });
    // Only the change of active chat matters here; the other values are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChat]);

  /** The open tabs: accessible Chats that are not closed. */
  const openAccessibleChats = useMemo(
    () => workingAccessibleChats.filter((chat) => !closedChatIds.has(chat.id)),
    [workingAccessibleChats, closedChatIds],
  );
  /** Capsules show only the CURRENT Project's open Chats; other Projects' Chats are kept, not shown. */
  const capsuleProjectId = activeData?.projectId ?? activeProjectId;
  const projectOpenChats = useMemo(
    () => openAccessibleChats.filter((chat) => chat.projectId === capsuleProjectId),
    [openAccessibleChats, capsuleProjectId],
  );


  const workingAccessibleOverviewChats = useMemo(
    () => overviewChats.filter((chat) => isChatWorkingAccessible({
      chatType: chat.chatSource === "galaxy" ? "galaxy" : "constellation",
      projectId: chat.projectId,
      constellationId: chat.constellationId,
    })),
    [
      overviewChats,
      prototypeUserId,
      projectMembershipsState,
      accessLevelsState,
      dataSourcesState,
      constellationSettingsById,
    ],
  );

  const accessibleHomeProjects = useMemo(
    () => {
      // Personal Project collection: active membership required (Org Admin included).
      const visible = homeProjects.filter((project) =>
        Boolean(
          getActiveProjectMembership(
            project.id,
            projectMembershipsState,
            prototypeUserId,
          ),
        ),
      );
      return visible.map((project) => {
        const membership = getActiveProjectMembership(
          project.id,
          projectMembershipsState,
          prototypeUserId,
        )!;
        const viewerProjectRole = membership.projectRole;
        const accessibleConstellations = overviewConstellations.filter((item) => {
          if (item.projectId !== project.id) return false;
          const record = constellationSettingsById[item.id]
            ?? getConstellationSettingsRecord(item.id);
          const connectedSourceIds = record?.connectedSources.map((source) => source.id) ?? [];
          return evaluateConstellationUseAccess({
            userId: prototypeUserId,
            projectRole: membership.projectRole,
            membershipStatus: membership.status,
            connectedSourceIds,
            accessLevels: accessLevelsState,
            dataSources: dataSourcesState,
          }).available;
        });
        const sourceIds = new Set<string>();
        for (const item of accessibleConstellations) {
          const record = constellationSettingsById[item.id]
            ?? getConstellationSettingsRecord(item.id);
          for (const source of record?.connectedSources ?? []) {
            sourceIds.add(source.id);
          }
        }
        return {
          ...project,
          constellationCount: accessibleConstellations.length,
          sourceCount: sourceIds.size,
          isEmpty: accessibleConstellations.length === 0,
          viewerProjectRole,
        };
      });
    },
    [
      homeProjects,
      projectMembershipsState,
      prototypeUserId,
      overviewConstellations,
      constellationSettingsById,
      accessLevelsState,
      dataSourcesState,
    ],
  );

  const sidebarSwitchableProjects = useMemo(
    () => accessibleHomeProjects.map((project) => ({
      id: project.id,
      label: project.name,
      projectRole: project.viewerProjectRole ?? null,
    })),
    [accessibleHomeProjects],
  );

  const prototypeUsersForDemo = useMemo(() => {
    const inProjectContext = Boolean(activeProjectId);
    return organizationUsersState
      .filter((user) => user.status === "active" || user.id === FIRST_TIME_DEMO_USER_ID)
      .map((user) => {
        const projectRole = activeProjectId
          ? getActiveProjectMembership(
            activeProjectId,
            projectMembershipsState,
            user.id,
          )?.projectRole ?? null
          : null;
        return {
          id: user.id,
          name: user.name,
          orgRole: user.orgRole,
          projectRole,
          contextLabel: user.id === FIRST_TIME_DEMO_USER_ID
            ? "First-time Demo User"
            : formatDemoIdentityContextLabel({
              orgRole: user.orgRole,
              projectRole,
              includeProjectRole: inProjectContext,
            }),
        };
      });
  }, [activeProjectId, organizationUsersState, projectMembershipsState]);

  const privateDataSourceCountForUser = useMemo(
    () => dataSourcesState.filter(
      (source) => source.ownership === "private" && source.ownerUserId === prototypeUserId,
    ).length,
    [dataSourcesState, prototypeUserId],
  );

  const organizationalDataSourceCount = useMemo(
    () => dataSourcesState.filter((source) => source.ownership === "organizational").length,
    [dataSourcesState],
  );

  const organizationMemberSummary = useMemo(() => ({
    total: organizationUsersState.length,
    active: organizationUsersState.filter((user) => user.status === "active").length,
    invited: organizationUsersState.filter((user) => user.status === "pending").length,
  }), [organizationUsersState]);

  const organizationUsageMetrics = useMemo(() => ({
    projects: filterActiveProjects(homeProjects).length,
    users: organizationUsersState.length,
    dataSources: dataSourcesState.length,
    accessLevels: accessLevelsState.length,
    constellations: CANONICAL_CONSTELLATIONS.length,
    chats: persistedChats.length,
    dashboardOutputs: PROJECT_DASHBOARD_OUTPUTS.length,
    vidgets: vidgetsState.length,
  }), [
    homeProjects,
    organizationUsersState,
    dataSourcesState,
    accessLevelsState,
    persistedChats,
    vidgetsState,
  ]);

  const workingAccessibleOverviewConstellations = useMemo(() => {
    return overviewConstellations.filter((item) => {
      if (!canAccessProject(item.projectId, projectMembershipsState, prototypeUserId)) {
        return false;
      }
      const membership = getActiveProjectMembership(
        item.projectId,
        projectMembershipsState,
        prototypeUserId,
      );
      const record = constellationSettingsById[item.id]
        ?? getConstellationSettingsRecord(item.id);
      const connectedSourceIds = record?.connectedSources.map((source) => source.id) ?? [];
      return evaluateConstellationUseAccess({
        userId: prototypeUserId,
        projectRole: membership?.projectRole ?? null,
        membershipStatus: membership?.status,
        connectedSourceIds,
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
      }).available;
    });
  }, [
    overviewConstellations,
    projectMembershipsState,
    prototypeUserId,
    constellationSettingsById,
    accessLevelsState,
    dataSourcesState,
  ]);

  /** Composer context: Projects the user is a member of, with their usable knowledge count. */
  const composerProjectOptions: ProjectContextOption[] = useMemo(
    () => sidebarSwitchableProjects.map((project) => ({
      id: project.id,
      label: project.label,
      role: project.projectRole,
      knowledgeCount: workingAccessibleOverviewConstellations.filter((item) => item.projectId === project.id).length,
    })),
    [sidebarSwitchableProjects, workingAccessibleOverviewConstellations],
  );
  const coreUxPreview = useCoreUxPreview();
  // Simplified Core UX · workspace sidebar (preview variants c and e): every accessible Project with
  // its conversations across Ask Luxia, Galaxy and Constellation chats. Built from the existing stores; opening
  // uses the existing handlers, so Chat Tabs stay in sync.
  const workspaceSidebarOn = useWorkspaceSidebar();
  const [pendingAskDeleteId, setPendingAskDeleteId] = useState<string | null>(null);
  // Sidebar resource management (Simplified Core UX): one rename dialog and the bulk confirmations, reusing the
  // existing handlers and rules (renameChat, handleRenameProject, the Ask Luxia store, handleDeleteChats,
  // handleDeleteProject with its guard).
  const [sidebarRename, setSidebarRename] = useState<{ kind: "project" | "chat" | "ask" | "dashboard"; id: string; value: string; error: string | null } | null>(null);
  const [pendingBulkDashboardDelete, setPendingBulkDashboardDelete] = useState<{ ids: string[]; done: (failedIds: string[]) => void } | null>(null);
  const [pendingBulkConstellationDelete, setPendingBulkConstellationDelete] = useState<{ projectId: string; ids: string[]; done: (failedIds: string[]) => void } | null>(null);
  const [pendingBulkConversationDelete, setPendingBulkConversationDelete] = useState<{ keys: string[]; done: (failedKeys: string[]) => void } | null>(null);
  const [pendingBulkProjectDelete, setPendingBulkProjectDelete] = useState<{ ids: string[]; skipped: string[]; done: (failedIds: string[]) => void } | null>(null);
  // Pinned chats in the Primary Sidebar: the user's order (per user; prototype storage only). Project chats keep
  // their existing pin flag; Ask Luxia conversations are pinned through this list alone.
  const chatPinOrderKey = `luxia-sidebar-unified:v1:${prototypeUserId}:pinned-chat-order`;
  const [chatPinOrder, setChatPinOrder] = useState<string[]>(() => readStoredIdList(chatPinOrderKey));
  const chatPinOrderKeyRef = useRef(chatPinOrderKey);
  useEffect(() => {
    if (chatPinOrderKeyRef.current === chatPinOrderKey) return;
    chatPinOrderKeyRef.current = chatPinOrderKey;
    setChatPinOrder(readStoredIdList(chatPinOrderKey));
  }, [chatPinOrderKey]);
  const writeChatPinOrder = (next: string[]) => {
    setChatPinOrder(next);
    try { window.localStorage.setItem(chatPinOrderKey, JSON.stringify(next)); } catch { /* prototype only */ }
  };
  // Project visit order, remembered per user (the Projects panel's Recently opened group).
  const projectVisitsKey = `luxia-sidebar-unified:v1:${prototypeUserId}:project-visits`;
  const [projectVisits, setProjectVisits] = useState<string[]>(() => readStoredIdList(projectVisitsKey));
  const projectVisitsKeyRef = useRef(projectVisitsKey);
  useEffect(() => {
    if (projectVisitsKeyRef.current === projectVisitsKey) return;
    projectVisitsKeyRef.current = projectVisitsKey;
    const stored = readStoredIdList(projectVisitsKey);
    setProjectVisits(stored);
  }, [projectVisitsKey]);
  // When each Project was last opened (per user; prototype storage only): orders Recent Activity with chats.
  const projectVisitTimesKey = `luxia-sidebar-unified:v1:${prototypeUserId}:project-visit-times`;
  const readVisitTimes = (key: string): Record<string, number> => {
    try { const parsed = JSON.parse(window.localStorage.getItem(key) ?? "{}"); return parsed && typeof parsed === "object" ? parsed : {}; } catch { return {}; }
  };
  const [projectVisitTimes, setProjectVisitTimes] = useState<Record<string, number>>(() => readVisitTimes(projectVisitTimesKey));
  const projectVisitTimesKeyRef = useRef(projectVisitTimesKey);
  useEffect(() => {
    if (projectVisitTimesKeyRef.current === projectVisitTimesKey) return;
    projectVisitTimesKeyRef.current = projectVisitTimesKey;
    setProjectVisitTimes(readVisitTimes(projectVisitTimesKey));
  }, [projectVisitTimesKey]);
  useEffect(() => {
    if (!workspaceSidebarOn || !contextProjectId) return;
    setProjectVisits((prev) => {
      if (prev[0] === contextProjectId) return prev;
      const next = [contextProjectId, ...prev.filter((projectId) => projectId !== contextProjectId)].slice(0, 30);
      try { window.localStorage.setItem(projectVisitsKey, JSON.stringify(next)); } catch { /* prototype only */ }
      return next;
    });
  }, [contextProjectId, workspaceSidebarOn, projectVisitsKey]);
  // A Project counts as opened on its own pages; opening one of its chats counts as opening that chat.
  const onProjectPage = Boolean(contextProjectId) && appView !== "chat";
  useEffect(() => {
    if (!workspaceSidebarOn || !onProjectPage || !contextProjectId) return;
    setProjectVisitTimes((prev) => {
      const next = { ...prev, [contextProjectId]: Date.now() };
      try { window.localStorage.setItem(projectVisitTimesKey, JSON.stringify(next)); } catch { /* prototype only */ }
      return next;
    });
  }, [contextProjectId, onProjectPage, workspaceSidebarOn, projectVisitTimesKey]);
  // When each chat was last opened by this user, however it was opened (sidebar, tab, link, reload); prototype
  // storage only. Feeds Recent Activity; Home's own recency is unchanged.
  const chatOpenTimesKey = `luxia-sidebar-unified:v1:${prototypeUserId}:chat-open-times`;
  const [chatOpenTimes, setChatOpenTimes] = useState<Record<string, number>>(() => readVisitTimes(chatOpenTimesKey));
  const chatOpenTimesKeyRef = useRef(chatOpenTimesKey);
  useEffect(() => {
    if (chatOpenTimesKeyRef.current === chatOpenTimesKey) return;
    chatOpenTimesKeyRef.current = chatOpenTimesKey;
    setChatOpenTimes(readVisitTimes(chatOpenTimesKey));
  }, [chatOpenTimesKey]);
  useEffect(() => {
    if (!workspaceSidebarOn || appView !== "chat" || !activeChat) return;
    setChatOpenTimes((prev) => {
      const next = { ...prev, [activeChat]: Date.now() };
      try { window.localStorage.setItem(chatOpenTimesKey, JSON.stringify(next)); } catch { /* prototype only */ }
      return next;
    });
  }, [activeChat, appView, workspaceSidebarOn, chatOpenTimesKey]);
  const sidebarAskLuxia = useLuxiaAiConversations(prototypeUserId);
  // Ask Luxia conversations count as opened on the Luxia AI page, and on Home when the user opens or starts one
  // there (not on every Home visit that merely shows the last conversation). Same store as the chats above.
  const askOpenedRef = useRef<string | null>(sidebarAskLuxia.homeConversationId);
  useEffect(() => {
    const askId = sidebarAskLuxia.homeConversationId;
    if (!workspaceSidebarOn || !askId) { askOpenedRef.current = askId; return; }
    const opened = appView === "luxia-ai" || (appView === "home" && askOpenedRef.current !== askId);
    askOpenedRef.current = askId;
    if (!opened) return;
    setChatOpenTimes((prev) => {
      const next = { ...prev, [`ask:${askId}`]: Date.now() };
      try { window.localStorage.setItem(chatOpenTimesKey, JSON.stringify(next)); } catch { /* prototype only */ }
      return next;
    });
  }, [appView, sidebarAskLuxia.homeConversationId, workspaceSidebarOn, chatOpenTimesKey]);
  // Owner decision (13 Dec 2026): selecting a Project as a destination always opens its Overview, from every
  // entry point. Work is resumed only from an explicit chat or resource (Recent chats, Find a chat, Chats panel,
  // Home Continue, chat tabs, direct links). The former "last place" memory is no longer read or written.
  // The last Project this user worked in (shown in the switcher while no Project is current).
  const sidebarLastProject = (() => {
    if (!workspaceSidebarOn) return null;
    const lastId = projectVisits.find((projectId) => accessibleHomeProjects.some((project) => project.id === projectId && project.status !== "archived"));
    const lastProject = lastId ? accessibleHomeProjects.find((project) => project.id === lastId) : undefined;
    if (!lastProject) return null;
    const membership = getActiveProjectMembership(lastProject.id, projectMembershipsState, prototypeUserId);
    const galaxyReady = Boolean(membership) && overviewConstellations.some((item) => {
      if (item.projectId !== lastProject.id) return false;
      const record = constellationSettingsById[item.id] ?? getConstellationSettingsRecord(item.id);
      return evaluateConstellationUseAccess({
        userId: prototypeUserId,
        projectRole: membership!.projectRole,
        membershipStatus: membership!.status,
        connectedSourceIds: record?.connectedSources.map((source) => source.id) ?? [],
        accessLevels: accessLevelsState,
        dataSources: dataSourcesState,
      }).available;
    });
    return { id: lastProject.id, label: lastProject.name, showGalaxy: Boolean(membership), galaxyReady };
  })();
  const sidebarWorkspace: SidebarWorkspace | undefined = (() => {
    if (!workspaceSidebarOn) return undefined;
    const started = (chat: Chat) => INITIAL_CHATS.some((seed) => seed.id === chat.id) || (chatMessages[chat.id]?.length ?? 0) > 0;
    const saved = workingAccessibleChats.filter((chat) => !chat.draft);
    const projects = accessibleHomeProjects.filter((project) => project.status !== "archived");
    const projectName = new Map(projects.map((project) => [project.id, project.name]));
    const seededOrder = new Map(recentWork.map((item, index) => [item.chatId, index]));
    const projectChats = saved
      .filter((chat) => projectName.has(chat.projectId) && started(chat))
      .map((chat) => ({
        key: `chat:${chat.id}`,
        id: chat.id,
        title: chat.label,
        kind: (chat.chatType === "galaxy" ? "galaxy" : "constellation") as "galaxy" | "constellation",
        projectId: chat.projectId,
        projectName: projectName.get(chat.projectId),
        pinned: Boolean(chat.pinned),
        at: chatActivityAt[chat.id] ?? 0,
        order: seededOrder.get(chat.id) ?? Number.MAX_SAFE_INTEGER,
      }));
    const askPins = new Set(chatPinOrder.filter((key) => key.startsWith("ask:")));
    const asks = sidebarAskLuxia.conversations.map((conversation) => ({
      key: `ask:${conversation.id}`,
      id: conversation.id,
      title: conversation.title,
      kind: "ask" as const,
      projectId: undefined,
      projectName: undefined,
      at: conversation.updatedAt,
      order: Number.MAX_SAFE_INTEGER,
      pinned: askPins.has(`ask:${conversation.id}`),
    }));
    // Activity with a real time first (newest first), then seeded demo Chats in their existing order.
    const activityRank = new Map([...projectChats, ...asks]
      .sort((a, b) => (b.at - a.at) || (a.order - b.order))
      .map((item, index) => [item.key, index]));
    const activityAt = new Map([...projectChats, ...asks].map((item) => [item.key, item.at]));
    const lastOpenedAt = new Map(overviewChats.map((chat) => [chat.id, chat.lastOpenedTimestamp]));
    const orderedProjects = projects.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
    // The Chats collection: every conversation this user can open, most recent activity first.
    const constellationName = new Map(allConstellations.map((entry) => [entry.id, entry.label]));
    const conversations: SidebarConversation[] = [
      ...saved.filter((chat) => projectName.has(chat.projectId)).map((chat) => ({
        key: `chat:${chat.id}`,
        id: chat.id,
        title: chat.label,
        kind: (chat.chatType === "galaxy" ? "galaxy" : "constellation") as "galaxy" | "constellation",
        projectId: chat.projectId,
        projectName: projectName.get(chat.projectId),
        detail: chat.chatType === "galaxy" ? undefined : (chat.constellationId ? constellationName.get(chat.constellationId) : undefined),
        at: activityAt.get(`chat:${chat.id}`) || lastOpenedAt.get(chat.id) || undefined,
        pinned: Boolean(chat.pinned),
        draft: Boolean((draftsByChatId[chat.id] ?? "").trim()),
      })),
      ...asks.map(({ key, id, title, kind, at, pinned }) => ({ key, id, title, kind, at: at || undefined, pinned })),
    ].sort((a, b) => (activityRank.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (activityRank.get(b.key) ?? Number.MAX_SAFE_INTEGER) || a.title.localeCompare(b.title, undefined, { numeric: true }));
    // Pinned chats in the user's order; a chat pinned elsewhere (a Chat Tab, Home) joins at the end.
    const pinnedConversations = conversations.filter((item) => item.pinned);
    // Never by activity: chats pinned elsewhere follow the existing pin order (when each was pinned).
    const pinRank = new Map(chatPinOrder.map((key, index) => [key, index]));
    const entityRank = new Map(pinnedEntityOrder.map((key, index) => [key.replace(/^galaxy:/, "chat:"), index]));
    const pinnedChats = pinnedConversations
      .slice()
      .sort((a, b) => (pinRank.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (pinRank.get(b.key) ?? Number.MAX_SAFE_INTEGER)
        || (entityRank.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (entityRank.get(b.key) ?? Number.MAX_SAFE_INTEGER)
        || a.title.localeCompare(b.title, undefined, { numeric: true }));
    // Recent Activity: Projects and chats (Project, Galaxy and Ask Luxia) ordered only by when THIS user last opened
    // them (per-user access history in prototype storage; never creation or modification dates, never other users'
    // activity). Built only from accessible, non-deleted items, so a removed or unauthorized resource never appears.
    // Constellations, Dashboards, Vidgets, Pipelines, Data Sources and Tools are not included.
    const recentActivity: SidebarActivity[] = [
      ...orderedProjects.filter((project) => projectVisitTimes[project.id]).map((project) => ({ key: `project:${project.id}`, type: "project" as const, id: project.id, title: project.name, at: projectVisitTimes[project.id] })),
      ...conversations.map((item) => ({ key: item.key, type: "chat" as const, id: item.id, title: item.title, chatKind: item.kind, projectName: item.projectName, at: chatOpenTimes[item.kind === "ask" ? `ask:${item.id}` : item.id] ?? 0 })).filter((item) => item.at > 0),
    ].sort((a, b) => b.at - a.at).slice(0, 6).map(({ at: _at, ...item }) => item);
    return {
      projects: orderedProjects.map((project) => ({ id: project.id, name: project.name, role: project.viewerProjectRole ?? undefined })),
      // Search: the Constellations this user can open (the same access rules as Home), in active Projects only.
      constellations: workingAccessibleOverviewConstellations
        .filter((item) => projectName.has(item.projectId))
        .map((item) => ({ id: item.id, label: item.label, projectId: item.projectId, projectName: projectName.get(item.projectId) })),
      onOpenConstellation: (projectId, constellationId) => whenUnsavedNavigationAllows(() => handleOpenConstellationFromProject(projectId, constellationId)),
      conversations,
      pinnedChats,
      recentActivity,
      recentProjectIds: projectVisits,
      pinnedProjectIds,
      storageScope: prototypeUserId,
      activeChatId: appView === "chat" ? activeChat : null,
      activeAskId: appView === "home" || appView === "luxia-ai" ? sidebarAskLuxia.homeConversationId : null,
      allChatsActive: appView === "home" && homeBrowseMode === "your-work",
      projectsPageActive: appView === "home" && (homeBrowseMode === "projects" || homeBrowseMode === "pinned-projects"),
      onAllProjects: () => whenUnsavedNavigationAllows(() => navigateHomeView("projects")),
      canCreateProject: canCreateProject(prototypeUserId),
      onOpenProject: (projectId) => whenUnsavedNavigationAllows(() => handleOpenProjectOverview(projectId, "overview")),
      onOpenChat: (chatId) => whenUnsavedNavigationAllows(() => handleSelectChat(chatId)),
      onOpenAsk: (conversationId) => whenUnsavedNavigationAllows(() => handleOpenLuxiaAi(conversationId)),
      onNewProject: () => setShowNewProjectModal(true),
      onNewChat: () => (showProjectContext && contextProjectId
        // Inside a Project the new chat stays in that Project (the Project's own New Chat rules); the
        // leave guard asks when the chat is created, not when the Create Chat form opens.
        ? whenUnsavedNavigationAllows(() => handleNewChatFromProject(contextProjectId), { capsule: false })
        : whenUnsavedNavigationAllows(() => {
        // Elsewhere: a fresh Ask Luxia box on Home, with the unified context selector.
        setHomeLuxiaAiConversation(prototypeUserId, null);
        navigateHomeView("overview");
        window.setTimeout(() => document.querySelector<HTMLTextAreaElement>("[data-home-ask-composer] textarea")?.focus(), 120);
      })),
      onAllChats: () => whenUnsavedNavigationAllows(() => navigateHomeView("your-work")),
      onTogglePinProject: (projectId) => handleToggleProjectPin(projectId),
      onTogglePinChat: (item) => {
        const key = `${item.kind === "ask" ? "ask" : "chat"}:${item.id}`;
        const wasPinned = item.kind === "ask"
          ? chatPinOrder.includes(key)
          : Boolean(workingAccessibleChats.find((chat) => chat.id === item.id)?.pinned);
        if (item.kind !== "ask") handleChatPin(item.id);
        writeChatPinOrder(wasPinned ? chatPinOrder.filter((entry) => entry !== key) : [...chatPinOrder.filter((entry) => entry !== key), key]);
      },
      onSetChatsPinned: (items, pinned) => {
        let order = chatPinOrder;
        for (const item of items) {
          const key = `${item.kind === "ask" ? "ask" : "chat"}:${item.id}`;
          const isPinned = item.kind === "ask" ? order.includes(key) : Boolean(workingAccessibleChats.find((chat) => chat.id === item.id)?.pinned);
          if (isPinned === pinned) continue;
          if (item.kind !== "ask") handleChatPin(item.id);
          order = pinned ? [...order.filter((entry) => entry !== key), key] : order.filter((entry) => entry !== key);
        }
        writeChatPinOrder(order);
      },
      onSetProjectsPinned: (projectIds, pinned) => {
        const active = new Set(homeProjects.filter((project) => project.status !== "archived").map((project) => project.id));
        const next = pinned
          ? [...pinnedProjectIds, ...projectIds.filter((id) => active.has(id) && !pinnedProjectIds.includes(id))]
          : pinnedProjectIds.filter((id) => !projectIds.includes(id));
        setPinnedProjectIds(next);
        writePinnedProjectIds(prototypeUserId, next);
        setHomeProjects((prev) => prev.map((project) => (projectIds.includes(project.id) ? { ...project, isPinned: next.includes(project.id) } : project)));
      },
      projectPermissions: (projectId) => ({
        rename: userCanConfigureProject(projectId),
        archive: userCanArchiveProject(projectId),
        delete: userCanDeleteProject(projectId),
      }),
      onRenameProject: (projectId) => {
        const project = homeProjects.find((entry) => entry.id === projectId);
        if (project && userCanConfigureProject(projectId)) setSidebarRename({ kind: "project", id: projectId, value: project.name, error: null });
      },
      onArchiveProject: (projectId) => { if (userCanArchiveProject(projectId)) requestArchiveProject(projectId); },
      onDeleteProject: (projectId) => { if (userCanDeleteProject(projectId)) requestDeleteProject(projectId); },
      onDeleteProjects: (projectIds, done) => {
        const ids = projectIds.filter((id) => userCanDeleteProject(id));
        if (ids.length === 0) { toast.error(PROJECT_ACTION_DENIED_MESSAGE); return; }
        setPendingBulkProjectDelete({ ids, skipped: projectIds.filter((id) => !ids.includes(id)), done });
      },
      canRenameConversation: (item) => item.kind !== "galaxy",
      onRenameConversation: (item) => {
        if (item.kind === "ask") {
          const conversation = sidebarAskLuxia.conversations.find((entry) => entry.id === item.id);
          if (conversation) setSidebarRename({ kind: "ask", id: item.id, value: conversation.title, error: null });
          return;
        }
        const chat = workingAccessibleChats.find((entry) => entry.id === item.id);
        if (chat && chat.chatType !== "galaxy") setSidebarRename({ kind: "chat", id: item.id, value: chat.label, error: null });
      },
      onDeleteConversations: (keys, done) => setPendingBulkConversationDelete({ keys, done }),
      dashboardPermissions: (dashboardId) => {
        const dashboard = contextProjectId ? listProjectDashboards(contextProjectId).find((item) => item.id === dashboardId) : undefined;
        const input = { projectRole: contextProjectMembership?.projectRole, dashboardOwnerId: dashboard?.createdByUserId ?? "", currentUserId: prototypeUserId };
        return { rename: Boolean(dashboard) && canRenameDashboard(input), delete: Boolean(dashboard) && canDeleteDashboard(input) };
      },
      onRenameDashboard: (dashboardId) => {
        const dashboard = contextProjectId ? listProjectDashboards(contextProjectId).find((item) => item.id === dashboardId) : undefined;
        if (dashboard) setSidebarRename({ kind: "dashboard", id: dashboardId, value: dashboard.name, error: null });
      },
      onDeleteDashboards: (dashboardIds, done) => setPendingBulkDashboardDelete({ ids: dashboardIds, done }),
      canDeleteConstellations: canDeleteConstellation(contextProjectMembership?.projectRole),
      onDeleteConstellations: (constellationIds, done) => { if (contextProjectId) setPendingBulkConstellationDelete({ projectId: contextProjectId, ids: constellationIds, done }); },
      canDeleteConversation: (item) => (item.kind === "ask"
        ? true
        : canDeleteChat(item.id) && workingAccessibleChats.some((chat) => chat.id !== item.id)),
      onDeleteConversation: (item) => {
        if (item.kind === "ask") setPendingAskDeleteId(item.id);
        else setPendingDeleteChatId(item.id);
      },
    };
  })();
  /** Simplified Core UX picker: member Projects with their usable knowledge count. */
  const composerPickerProjects: HomeProjectCard[] = useMemo(
    () => accessibleHomeProjects.flatMap((project) => {
      const option = composerProjectOptions.find((entry) => entry.id === project.id);
      return option ? [{ ...project, constellationCount: option.knowledgeCount }] : [];
    }),
    [accessibleHomeProjects, composerProjectOptions],
  );
  // Simplified Core UX guided setup: facts come from the real workspace; progress is mock (prototype).
  const setupFacts = useMemo(() => ({
    userName: prototypeUser.name,
    hasProject: accessibleHomeProjects.some((project) => project.status !== "archived"),
    canCreateProject: canCreateProject(prototypeUserId),
    usableKnowledge: workingAccessibleOverviewConstellations.length > 0,
    canAddKnowledge: accessibleHomeProjects.some((project) => project.status !== "archived" && canCreateConstellation(project.viewerProjectRole)),
    knowledgeProjectName: accessibleHomeProjects.find((project) => project.status !== "archived" && canCreateConstellation(project.viewerProjectRole))?.name ?? null,
    askedQuestion: workingAccessibleChats.some((chat) => (chatMessages[chat.id] ?? []).some((message) => message.role === "user")),
  }), [prototypeUser, accessibleHomeProjects, prototypeUserId, workingAccessibleOverviewConstellations, workingAccessibleChats, chatMessages]);
  useEffect(() => {
    if (!coreUxPreview) return;
    publishSetupEnv({
      userId: prototypeUserId,
      facts: setupFacts,
      view: appView,
      actions: {
        goHome: () => handleNavigateHome(),
        openNewProject: () => setShowNewProjectModal(true),
        openProject: (purpose) => {
          const projectId = purpose === "question"
            ? workingAccessibleOverviewConstellations[0]?.projectId
            : accessibleHomeProjects.find((project) => project.status !== "archived" && canCreateConstellation(project.viewerProjectRole))?.id;
          if (projectId) handleOpenProjectOverview(projectId);
          else if (purpose === "knowledge") toast.message("A Project Owner or Manager adds knowledge.");
        },
        addKnowledge: () => {
          const target = accessibleHomeProjects.find((project) => project.status !== "archived" && canCreateConstellation(project.viewerProjectRole));
          if (target) handleOpenConstellationCreate(target.id);
          else toast.message("A Project Owner or Manager adds knowledge.");
        },
        askFirstQuestion: () => {
          // On a Constellation's settings page (just created): a chat with that Constellation.
          if (appView === "constellation-settings" && activeProjectId && settingsConstellationId
            && workingAccessibleOverviewConstellations.some((item) => item.id === settingsConstellationId)) {
            handleCreateChatForConstellation(activeProjectId, settingsConstellationId);
            return;
          }
          const first = workingAccessibleOverviewConstellations[0];
          if (first) handleNewChatFromProject(first.projectId);
        },
      },
    });
  }); // eslint-disable-line react-hooks/exhaustive-deps
  /** Composer context: knowledge of the ACTIVE Chat's Project that the user can use. */
  const composerKnowledgeOptions: KnowledgeContextOption[] = useMemo(
    () => knowledgeOptionsFor(activeData?.projectId),
    [activeData?.projectId, chats, homeProjects, deletedChatIds, workingAccessibleOverviewConstellations], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // VerifAI Tool scope: Projects with an active membership (their real role, never implied by Org
  // Admin) and only the Constellations this user can Use.
  const verifaiToolProjects: VerifaiToolProject[] = useMemo(
    () => accessibleHomeProjects.map((project) => ({
      id: project.id,
      name: project.name,
      role: getActiveProjectMembership(project.id, projectMembershipsState, prototypeUserId)?.projectRole ?? null,
    })),
    [accessibleHomeProjects, projectMembershipsState, prototypeUserId],
  );
  const verifaiToolConstellations: VerifaiToolConstellation[] = useMemo(
    () => workingAccessibleOverviewConstellations.map((item) => ({ id: item.id, label: item.label, projectId: item.projectId })),
    [workingAccessibleOverviewConstellations],
  );
  /** Same rule and data as the VerifAI workspace: a Project role and a Constellation the user can use. */
  const homeCanRunVerifaiReview = useMemo(
    () => verifaiToolProjects.some((project) =>
      verifaiToolConstellations.some((constellation) => constellation.projectId === project.id)
      && canRunVerifaiReview(project.role, true)),
    [verifaiToolProjects, verifaiToolConstellations],
  );
  const verifaiChatLabel = useCallback(
    (chatId: string) => chats.find((chat) => chat.id === chatId)?.label ?? null,
    [chats],
  );
  const handleVerifaiReviewUnavailable = useCallback(() => {
    setVerifaiToolReviewId(null);
    if (typeof window !== "undefined" && window.location.pathname !== getVerifaiToolPath()) {
      luxiaHistory.replace({ luxiaView: "verifai-tool" }, "", getVerifaiToolPath());
    }
    // Next frame: on a direct URL this runs in the same commit that mounts the Toaster.
    window.requestAnimationFrame(() => notifyRouteUnavailable("This review isn't available."));
    // notifyRouteUnavailable only reads refs and the toast API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------------------------
  // Home inline Project Chat (uses the shared chat records, messages, drafts and send pipeline)
  // ---------------------------------------------------------------------------------------------

  /** What Home shows for a Project: a valid real chat and/or the chosen knowledge (never stale). */
  function resolveHomeSession(projectId: string) {
    const stored = homeSessions[projectId];
    const options = knowledgeOptionsFor(projectId);
    let chat = stored?.chatId ? chats.find((c) => c.id === stored.chatId) : undefined;
    if (chat && (deletedChatIds.has(chat.id) || chat.projectId !== projectId || !isChatWorkingAccessible(chat))) chat = undefined;
    let knowledge: KnowledgeContextOption | null = null;
    if (chat) {
      const current = chat;
      // Any Galaxy chat of this Project shows as "Galaxy" (a Project may have several).
      knowledge = options.find((o) => (current.chatType === "galaxy"
        ? o.kind === "galaxy"
        : o.kind === "constellation" && o.id === current.constellationId)) ?? null;
      if (!knowledge) chat = undefined;
    }
    if (!knowledge && stored?.knowledge) {
      const wanted = stored.knowledge;
      knowledge = options.find((o) => o.kind === wanted.kind && o.id === wanted.id) ?? null;
    }
    if (!knowledge) {
      // Same safe rule as the full Chat: remembered → only option → ask (never arbitrary).
      const resolved = resolveNewChatKnowledge(options.filter((o) => o.kind === "constellation"), rememberedConstellationRef.current[projectId]);
      if (resolved.kind === "use") knowledge = resolved.constellation;
    }
    if (!chat && knowledge?.kind === "galaxy" && !stored?.fresh) {
      const galaxyId = knowledge.id;
      chat = chats.find((c) => c.id === galaxyId);
    }
    const draft = chat ? (draftsByChatId[chat.id] ?? "") : (stored?.draft ?? "");
    return { chat: chat ?? null, knowledge, options, draft };
  }

  function setHomeDraft(projectId: string, value: string) {
    const current = resolveHomeSession(projectId);
    if (current.chat) { setChatDraft(current.chat.id, value); return; }
    setHomeSessions((p) => ({
      ...p,
      [projectId]: { chatId: null, knowledge: current.knowledge ? { kind: current.knowledge.kind, id: current.knowledge.id } : null, draft: value, fresh: p[projectId]?.fresh },
    }));
  }

  /**
   * Knowledge change on Home: the full Chat's rules. Galaxy → the Project's Galaxy chat.
   * Empty Constellation chat → changed in place. Populated chat → kept; the next message starts a
   * new chat. The unsent question moves along (never overwriting another chat's draft).
   */
  function selectHomeKnowledge(projectId: string, option: KnowledgeContextOption) {
    const current = resolveHomeSession(projectId);
    if (current.knowledge && current.knowledge.kind === option.kind && current.knowledge.id === option.id) return;
    const previous = current.chat;
    const previousHasMessages = previous ? (chatMessages[previous.id]?.length ?? 0) > 0 : false;
    const draft = current.draft;
    const releaseDraft = () => {
      if (!previous || !(draftsByChatId[previous.id] ?? "")) return;
      setDraftsByChatId((p) => { const next = { ...p }; delete next[previous.id]; return next; });
    };
    if (option.kind === "galaxy") {
      const galaxy = chats.find((c) => c.id === option.id);
      if (!galaxy || !isChatWorkingAccessible(galaxy)) { toast.error(PROJECT_ACTION_DENIED_MESSAGE); return; }
      if (draft && !(draftsByChatId[galaxy.id] ?? "").trim()) { releaseDraft(); setChatDraft(galaxy.id, draft); }
      setHomeSessions((p) => ({ ...p, [projectId]: { chatId: galaxy.id, knowledge: { kind: "galaxy", id: galaxy.id }, draft: "" } }));
      setHomeNotice(previous ? { projectId, notice: { chatId: galaxy.id, kind: "to-galaxy", label: "Galaxy" } } : null);
      return;
    }
    if (!assertConstellationUseAccess(projectId, option.id)) return;
    rememberedConstellationRef.current[projectId] = option.id;
    if (previous && previous.chatType === "constellation" && !previousHasMessages) {
      setChats((p) => p.map((c) => (c.id === previous.id ? { ...c, constellationId: option.id } : c)));
      setHomeSessions((p) => ({ ...p, [projectId]: { chatId: previous.id, knowledge: { kind: "constellation", id: option.id }, draft: "" } }));
      setHomeNotice({ projectId, notice: { chatId: previous.id, kind: "in-place", label: option.label } });
      return;
    }
    releaseDraft();
    setHomeSessions((p) => ({ ...p, [projectId]: { chatId: null, knowledge: { kind: "constellation", id: option.id }, draft } }));
    setHomeNotice(previous ? {
      projectId,
      notice: previous.chatType === "galaxy"
        ? { chatId: `home:${projectId}`, kind: "from-galaxy", label: option.label, pending: true }
        : { chatId: `home:${projectId}`, kind: "new-chat", label: option.label, previousLabel: previous.label, pending: true },
    } : null);
  }

  /** The chat for Home's current scope; created on first need as a draft (an unused empty one is reused). */
  function ensureHomeChat(projectId: string): Chat | null {
    const current = resolveHomeSession(projectId);
    if (current.chat) return current.chat;
    const knowledge = current.knowledge;
    if (!knowledge) return null;
    if (knowledge.kind === "galaxy") {
      // Only after "New conversation" (otherwise the Project's Galaxy chat is resolved above).
      const galaxy = createChatRecord({ chatType: "galaxy", projectId });
      if (!galaxy) return null;
      setHomeSessions((p) => ({ ...p, [projectId]: { chatId: galaxy.id, knowledge: { kind: "galaxy", id: knowledge.id }, draft: "" } }));
      return galaxy;
    }
    // Reuse an unused empty chat or draft (drafts are not in workingAccessibleChats unless open).
    const reusable = chats.find((c) =>
      c.projectId === projectId
      && c.chatType === "constellation"
      && c.constellationId === knowledge.id
      && !deletedChatIds.has(c.id)
      && isChatWorkingAccessible(c)
      && (chatMessages[c.id]?.length ?? 0) === 0
      && !(draftsByChatId[c.id] ?? "").trim());
    // A DRAFT until its first message (sending right away promotes it in sendToChat), so
    // "Open full chat" before any message never lists an empty chat.
    const chat = reusable ?? createChatRecord({ chatType: "constellation", projectId, constellationId: knowledge.id }, { draft: true });
    if (!chat) return null;
    setHomeSessions((p) => ({ ...p, [projectId]: { chatId: chat.id, knowledge: { kind: "constellation", id: knowledge.id }, draft: "" } }));
    return chat;
  }

  function sendHomeProjectChat(projectId: string) {
    // The question stays in the box; the user is told what is needed first.
    if (galaxyNotReady(projectId)) {
      toastAddKnowledgeFirst(projectId);
      return;
    }
    const current = resolveHomeSession(projectId);
    const text = current.draft.trim();
    if (!text || !current.knowledge) return;
    const chat = ensureHomeChat(projectId);
    if (!chat) return;
    setHomeNotice((n) => (n?.projectId === projectId ? null : n));
    sendToChat(chat.id, text, chat);
  }

  /**
   * Home "New conversation": never deletes anything. The current chat (messages AND unsent draft)
   * stays as it is; Home prepares a fresh conversation in the same Project and knowledge, and the
   * new chat is only created by its first message. Undo returns to the previous chat.
   */
  function startNewHomeConversation(projectId: string) {
    const current = resolveHomeSession(projectId);
    const previous = current.chat;
    if (!previous || !current.knowledge || (chatMessages[previous.id]?.length ?? 0) === 0) return;
    const knowledge = { kind: current.knowledge.kind, id: current.knowledge.id };
    const keptDraft = Boolean((draftsByChatId[previous.id] ?? "").trim());
    setHomeSessions((p) => ({ ...p, [projectId]: { chatId: null, knowledge, draft: "", fresh: true } }));
    setHomeNotice((n) => (n?.projectId === projectId ? null : n));
    toast("New conversation", {
      id: "luxia-home-new-conversation",
      description: `"${previous.label}" keeps its messages${keptDraft ? " and unsent text" : ""}.`,
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => setHomeSessions((p) => ({ ...p, [projectId]: { chatId: previous.id, knowledge, draft: "" } })),
      },
    });
  }

  /** Open the SAME chat in the full Chat (no duplicate, nothing sent; the draft goes along). */
  function openHomeChatInFullChat(projectId: string) {
    if (galaxyNotReady(projectId)) {
      guideGalaxyToKnowledge(projectId);
      return;
    }
    const current = resolveHomeSession(projectId);
    const chat = ensureHomeChat(projectId);
    if (!chat) return;
    if (!current.chat && current.draft) setChatDraft(chat.id, current.draft);
    setHomeNotice(null);
    if (chatsRef.current.some((c) => c.id === chat.id)) activateChat(chat.id);
    else focusChat(chat);
  }

  function homeProjectChatFor(projectId: string): HomeProjectChatController | null {
    if (!canAccessProject(projectId, projectMembershipsState, prototypeUserId)) return null;
    const current = resolveHomeSession(projectId);
    const chat = current.chat;
    const msgs = chat ? chatMessages[chat.id] ?? [] : [];
    return {
      projectId,
      projectName: getProjectNameById(projectId, homeProjects) || "Project",
      options: current.options,
      knowledge: current.knowledge,
      onSelectKnowledge: (option) => selectHomeKnowledge(projectId, option),
      chatId: chat?.id ?? null,
      chatLabel: chat?.label ?? null,
      // New entry point, gated: only chats this demo identity created in this session (no owner
      // field exists yet — real owner-only Rename needs the backend).
      canRename: Boolean(chat && createdThisSessionRef.current[prototypeUserId]?.has(chat.id)),
      onRename: (value) => (chat ? renameChat(chat.id, value) : "This chat is no longer available."),
      messageCount: msgs.length,
      renderMessages: () => msgs.map((msg) => (msg.role === "user"
        ? <UserBubble key={msg.id} message={msg} />
        : (
          <AICard
            key={msg.id}
            message={msg}
            constellationId={chat?.chatType === "constellation" ? chat.constellationId : msg.galaxy?.matched.id}
            onOpenInWritingAssistant={(content) => {
              if (queueWritingAssistantHandoff(content, { projectId })) handleOpenWritingAssistant();
            }}
          />
        ))),
      draft: current.draft,
      onDraftChange: (value) => setHomeDraft(projectId, value),
      onSend: () => sendHomeProjectChat(projectId),
      canOpenFullChat: Boolean(chat || current.knowledge),
      canStartNew: Boolean(chat && msgs.length > 0),
      lastMessagePreview: msgs.length
        ? `${msgs[msgs.length - 1].role === "user" ? "You" : "Luxia"}: ${String(msgs[msgs.length - 1].content ?? "").replace(/\s+/g, " ").slice(0, 120)}`
        : undefined,
      onStartNew: () => startNewHomeConversation(projectId),
      onOpenFullChat: () => whenUnsavedNavigationAllows(() => openHomeChatInFullChat(projectId)),
      // Same as "@verifai" in Project Chat: the Verify Review dialog for this chat (created as a
      // draft if it has no message yet; the first review message saves it).
      onVerify: current.knowledge
        ? () => {
          const target = ensureHomeChat(projectId);
          if (target) openVerifai(target.id, target);
        }
        : undefined,
      notice: homeNotice?.projectId === projectId ? homeNotice.notice : null,
    };
  }

  /** Accessible knowledge for a Project: its Galaxy chat (if accessible) + usable Constellations. */
  function knowledgeOptionsFor(projectId: string | null | undefined): KnowledgeContextOption[] {
    if (!projectId) return [];
    const options: KnowledgeContextOption[] = [];
    const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
    // Refined R: the Galaxy is offered as a context only once it can answer (see galaxyNotReady).
    if (galaxyChat && galaxyChat.projectId === projectId && !deletedChatIds.has(galaxyChat.id) && isChatWorkingAccessible(galaxyChat) && !galaxyNotReady(projectId)) {
      // Refined R: Galaxy keeps its name; the description says what it means in everyday words.
      options.push({ kind: "galaxy", id: galaxyChat.id, label: "Galaxy", description: isWorkspaceSidebar() ? "All your knowledge · opens the Galaxy chat" : isExpertLayout() ? "All knowledge you can access in this Project" : undefined });
    }
    for (const item of workingAccessibleOverviewConstellations) {
      if (item.projectId !== projectId) continue;
      options.push({
        kind: "constellation",
        id: item.id,
        label: item.label,
        source: item.type === "pdf" ? "PDF" : item.type === "csv" ? "CSV" : "DB",
        description: item.description,
      });
    }
    return options;
  }

  /**
   * Per Data Source: how many Constellations this user can access connect it.
   * Only visible Constellations count, so Home never reveals relationships the
   * user can't see (the Data Sources library counts every Constellation).
   */
  const visibleConstellationsBySource = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of workingAccessibleOverviewConstellations) {
      const record = constellationSettingsById[item.id] ?? getConstellationSettingsRecord(item.id);
      const sourceIds = new Set(
        record?.connectedSources.map((source) => source.id)
          ?? getCanonicalConstellationById(item.id)?.dataSourceIds
          ?? [],
      );
      for (const sourceId of sourceIds) counts.set(sourceId, (counts.get(sourceId) ?? 0) + 1);
    }
    return counts;
  }, [workingAccessibleOverviewConstellations, constellationSettingsById]);

  /** Explore Luxia state for the nav dot (important unread updates). */
  const exploreFeed = useExploreFeed(prototypeUserId);

  const projectActivityNavigationContext = useMemo(() => {
    if (!activeProjectId) return null;
    const projectChats = workingAccessibleOverviewChats.filter(
      (chat) => chat.projectId === activeProjectId,
    );
    const projectConstellations = workingAccessibleOverviewConstellations.filter(
      (entry) => entry.projectId === activeProjectId,
    );
    return buildActivityNavigationContext({
      projectId: activeProjectId,
      chatIds: projectChats.map((chat) => chat.id),
      constellationIds: projectConstellations.map((entry) => entry.id),
      outputIds: getProjectDashboardOutputs(activeProjectId).map((output) => output.id),
      vidgetIds: getVidgetsForProject(activeProjectId, vidgetsState).map((vidget) => vidget.id),
      hasGalaxy: Boolean(findGalaxyChatForProject(activeProjectId, chats, homeProjects)),
    });
  }, [
    activeProjectId,
    workingAccessibleOverviewChats,
    workingAccessibleOverviewConstellations,
    vidgetsState,
    chats,
    homeProjects,
  ]);

  function handleOpenProjectActivity(item: ProjectActivityItem) {
    if (!projectActivityNavigationContext || item.projectId !== projectActivityNavigationContext.projectId) {
      return;
    }
    openProjectActivity(item, projectActivityNavigationContext, {
      onOpenChat: handleOpenChatFromHome,
      onOpenConstellation: handleOpenConstellationFromProject,
      onOpenDashboard: handleOpenProjectDashboard,
      onOpenDashboardOutput: handleOpenDashboardOutput,
      onOpenVidget: handleOpenVidgetSettings,
      onOpenGalaxy: handleOpenGalaxyFromHome,
      onOpenGalaxySettings: handleOpenGalaxySettingsFromOverview,
    });
  }

  const projectAssistantConstellations = useMemo(() => {
    if (!contextProjectId || !contextProjectMembership) return [];
    return workingAccessibleOverviewConstellations
      .filter((item) => item.projectId === contextProjectId)
      .map((item) => ({ id: item.id, name: item.label }));
  }, [
    contextProjectId,
    contextProjectMembership,
    workingAccessibleOverviewConstellations,
  ]);

  useEffect(() => {
    if (appView !== "chat") return;
    const chat = chats.find((item) => item.id === activeChat);
    if (!chat) return;
    if (isChatWorkingAccessible(chat)) return;
    // Never swap in another chat: the Project's Chats page (if still a member) or Home, with a notice.
    leaveUnavailableChatRef.current(chat.projectId);
  }, [
    appView,
    activeChat,
    chats,
    projectMembershipsState,
    prototypeUserId,
    accessLevelsState,
    dataSourcesState,
    constellationSettingsById,
  ]);

  // External shared review: no LeftNav / Project membership required (prototype).
  /**
   * Refined R (preview c, d, e · S6): one readiness rule for every way into a Galaxy conversation, including
   * links, Back/Forward, a reload, Chat Tabs and switching Projects. A Galaxy whose Project has no usable
   * knowledge is never shown as ready: before paint, the Project Overview (which says what to add) replaces
   * the Galaxy address in history, with the same message as every other entry point.
   */
  const notReadyGalaxyProjectId = appView === "chat" && activeData?.chatType === "galaxy" && activeData.projectId
    && galaxyNotReady(activeData.projectId)
    ? activeData.projectId
    : null;
  useLayoutEffect(() => {
    if (!notReadyGalaxyProjectId) return;
    // After the toast host has subscribed (on a first load the redirect runs before it).
    window.setTimeout(() => toastAddKnowledgeFirst(notReadyGalaxyProjectId), 0);
    if (typeof window !== "undefined") {
      luxiaHistory.replace({ luxiaView: "project", projectId: notReadyGalaxyProjectId }, "", getProjectPath(notReadyGalaxyProjectId));
    }
    setActiveProjectId(notReadyGalaxyProjectId);
    setProjectBrowseMode("overview");
    setAppView("project");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notReadyGalaxyProjectId]);

  if (appView === "shared-review" && sharedReviewShareId) {
    return (
      <>
        <SharedReviewPage shareId={sharedReviewShareId} />
        <Toaster richColors closeButton position="top-right" />
      </>
    );
  }

  if (!prototypeSignedIn) {
    return (
      <>
        <LoginPage
          onSignedIn={(rememberMe, userId) => {
            writePrototypeSignedIn(rememberMe);
            setPrototypeUserId(userId);
            setPrototypeSignedIn(true);
            const pending = consumePendingMfaNudge();
            if (pending) {
              const account = findPrototypeAccount(pending);
              if (account) {
                setMfaNudgeEmail(pending);
                setMfaNudgeOpen(true);
              }
            }
          }}
        />
        <Toaster richColors closeButton position="top-right" />
      </>
    );
  }

  // One frame while a refresh / deep link is restored (signed in), so Home never flashes first.
  if (routeRestoring) {
    return <div className="h-dvh w-full" style={{ background: "var(--luxia-surface-background)" }} aria-busy="true" />;
  }

  if (inAppMfaSetupEmail) {
    return (
      <>
        <InAppMfaSetupHost
          email={inAppMfaSetupEmail}
          onComplete={() => {
            setInAppMfaSetupEmail(null);
            setMfaNudgeOpen(false);
            setMfaNudgeEmail(null);
          }}
          onCancel={() => {
            setInAppMfaSetupEmail(null);
          }}
        />
        <Toaster richColors closeButton position="top-right" />
      </>
    );
  }

  /** The Project Chat / Galaxy tab strip: one element, placed by the connected-tabs experiment flag. */
  const chatTabBar = (
    <ChatTabBar
      chats={tabsFollowOpened ? projectOpenChats.filter((chat) => keepsTab(chat) || chat.id === activeChat) : projectOpenChats} activeId={activeChat}
      galaxyTabLabel="galaxy"
      onSelect={(id) => whenUnsavedNavigationAllows(() => handleSelectChat(id))}
      onNew={handleNewChatInProject}
      onClose={(id) => (id === activeChat ? whenUnsavedNavigationAllows(() => handleCloseChat(id)) : handleCloseChat(id))}
      onPin={handleChatPin}
      onRename={(id, label) => renameChat(id, label)}
      projects={homeProjects}
      constellations={allConstellations}
      refined={refinedChatUx}
      onCloseOthers={refinedChatUx ? (id) => whenUnsavedNavigationAllows(() => handleCloseOtherTabs(id)) : undefined}
      onCloseAll={refinedChatUx ? () => whenUnsavedNavigationAllows(handleCloseAllTabs) : undefined}
      compact={phoneInspector}
    />
  );

  return (
    <div
      className="flex h-dvh max-h-dvh overflow-hidden"
      style={{ background: activeData?.chatType === "galaxy" ? "#FAFAFC" : "#FAFDFF" }}
      data-refined-phone={phoneInspector ? "" : undefined}
    >
      <MfaInAppNudge
        open={mfaNudgeOpen && Boolean(mfaNudgeEmail)}
        onSetup={() => {
          if (!mfaNudgeEmail) return;
          setMfaNudgeOpen(false);
          setInAppMfaSetupEmail(mfaNudgeEmail);
        }}
        onRemindLater={() => {
          if (mfaNudgeEmail) snoozeMfaNudge(mfaNudgeEmail);
          setMfaNudgeOpen(false);
          setMfaNudgeEmail(null);
        }}
      />
      {isMobileNav && !mobileNavOpen ? (
        <button
          type="button"
          // Navigation opener (not "Home", not "Back"): the sidebar's own dark surface + PanelLeftOpen.
          className="fixed left-3 top-3 z-[45] flex h-11 w-11 items-center justify-center rounded-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.7)] focus-visible:ring-offset-2"
          style={{
            background: LX.gradient.nav,
            border: "1px solid rgba(255, 255, 255, 0.10)",
            boxShadow: "0 4px 14px rgba(8, 5, 18, 0.22)",
          }}
          aria-label="Open navigation"
          aria-expanded={false}
          aria-controls={SIDEBAR_ID}
          data-luxia-nav-opener=""
          onClick={() => setMobileNavOpen(true)}
        >
          <PanelLeftOpen size={18} strokeWidth={1.9} aria-hidden />
        </button>
      ) : null}

      <LeftNav
        workspace={sidebarWorkspace}
        workspaceLastProject={sidebarLastProject}
        collapsed={leftNavCollapsed}
        onToggleCollapsed={handleLeftNavToggle}
        isMobileDrawer={isMobileNav}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        homeActive={appView === "home" || appView === "luxia-ai"}
        organizationUsersActive={
          appView === "organization-users" || appView === "organization-user"
        }
        accessLevelsActive={appView === "access-levels" || appView === "access-level"}
        dataSourcesActive={appView === "data-sources" || appView === "data-source-settings"}
        adminPipelinesActive={appView === "admin-pipelines"}
        toolsActive={appView === "tools" || appView === "writing-assistant" || appView === "verifai-tool"}
        canAdministerPipelines={canAdministerAccessLevels(prototypeUserId)}
        collapsePipelinesCollector={
          viewportWidth < 1280
          && (appView === "pipeline-detail" || appView === "pipeline-run-detail")
        }
        projectId={contextProjectId}
        projectLabel={contextProjectLabel}
        showProjectContext={showProjectContext}
        showGalaxy={Boolean(contextProjectMembership)}
        activeProjectSection={activeProjectSection}
        activeChatId={appView === "chat" ? activeChat : null}
        activeConstellationId={
          appView === "constellation-settings" || appView === "constellation-create"
            ? settingsConstellationId
            : null
        }
        activeDashboardId={
          appView === "project" && projectBrowseMode === "dashboards"
            ? activeDashboardId
            : null
        }
        activeVidgetId={appView === "vidget-settings" ? vidgetId : null}
        activePipelineId={
          appView === "pipeline-detail" || appView === "pipeline-run-detail"
            ? pipelineId
            : null
        }
        projectChats={sidebarProjectChats}
        projectConstellations={sidebarProjectConstellations}
        projectDashboards={sidebarProjectDashboards}
        projectVidgets={sidebarProjectVidgets}
        projectPipelines={sidebarProjectPipelines}
        switchableProjects={sidebarSwitchableProjects}
        chatTotalCount={sidebarProjectChats.length}
        constellationTotalCount={sidebarProjectConstellations.length}
        dashboardTotalCount={sidebarProjectDashboards.length}
        vidgetTotalCount={sidebarProjectVidgets.length}
        pipelineTotalCount={sidebarPipelineCount}
        onHomeClick={() => whenUnsavedNavigationAllows(handleNavigateHome)}
        onOrganizationUsersClick={() => whenUnsavedNavigationAllows(handleOpenOrganizationUsers)}
        onAccessLevelsClick={() => whenUnsavedNavigationAllows(handleOpenAccessLevels)}
        onDataSourcesClick={() => whenUnsavedNavigationAllows(handleOpenDataSources)}
        onAdminPipelinesClick={() => whenUnsavedNavigationAllows(handleOpenAdminPipelines)}
        onToolsClick={() => whenUnsavedNavigationAllows(handleOpenTools)}
        exploreActive={appView === "explore"}
        exploreUnreadCount={exploreFeed.state.hideIndicator ? 0 : exploreFeed.important.length}
        onExploreClick={() => whenUnsavedNavigationAllows(() => handleOpenExplore())}
        onProjectSectionClick={(section, projectId) => {
          whenUnsavedNavigationAllows(() => handleProjectNavSection(section, projectId));
        }}
        onSwitchProject={(projectId) => {
          whenUnsavedNavigationAllows(() => {
            handleOpenProjectOverview(projectId, "overview");
          });
        }}
        onOpenChat={(chatId) => whenUnsavedNavigationAllows(() => handleSelectChat(chatId))}
        canDeleteChat={canDeleteChat}
        onRequestDeleteChat={(chatId) => setPendingDeleteChatId(chatId)}
        onRequestDeleteChats={(chatIds, done) => setPendingBulkChatDelete({ ids: chatIds, done })} // [chats bulk delete]
        onOpenConstellation={(projectId, constellationId) => {
          whenUnsavedNavigationAllows(() => {
            handleOpenConstellationSettings(projectId, constellationId, "general");
          });
        }}
        onOpenDashboard={(projectId, dashboardId) => {
          whenUnsavedNavigationAllows(() => handleOpenProjectDashboard(projectId, dashboardId));
        }}
        onOpenVidget={(projectId, nextVidgetId) => {
          whenUnsavedNavigationAllows(() => {
            handleOpenVidgetSettings(projectId, nextVidgetId);
          });
        }}
        onOpenPipeline={(projectId, nextPipelineId) => {
          whenUnsavedNavigationAllows(() => {
            handleOpenPipelineDetail(projectId, nextPipelineId);
          });
        }}
        prototypeUser={prototypeUser}
        prototypeProjectRole={prototypeProjectRole}
        activeProjectLabel={
          activeProjectId
            ? getProjectNameById(activeProjectId, homeProjects)
            : null
        }
        prototypeUsers={prototypeUsersForDemo}
        onPrototypeUserChange={handlePrototypeUserChange}
        onReplaySetup={coreUxPreview ? () => { whenUnsavedNavigationAllows(() => { handleNavigateHome(); replaySetup(); }); } : undefined}
        onSettingsClick={() => {
          whenUnsavedNavigationAllows(() => handleOpenAccountSettings("profile"));
        }}
        onLogout={() => {
          whenUnsavedNavigationAllows(() => {
            clearPrototypeSignedIn();
            setPrototypeSignedIn(false);
          });
        }}
        onSecondaryRailOpenChange={setLeftNavSecondaryOpen}
        workspaceChatsPanel={ENABLE_WORKSPACE_DEFAULT_LAYOUT ? { openToken: workspaceChatsToken, inWorkspace: inChatWorkspace } : undefined} // [workspace default layout]
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {appView === "home" ? (
          <HomePageShell scrollRequest={homeScrollRequest} variant="standard">
            <HomePage
              homeLayoutUserId={prototypeUserId}
              canRunVerifaiReview={homeCanRunVerifaiReview}
              projects={accessibleHomeProjects}
              recentWork={recentWork}
              allConversationWork={allConversationWork}
              pinnedProjectIds={pinnedProjectIds}
              pinnedEntityOrder={pinnedEntityOrder}
              primaryPreference={primaryPreference}
              dismissedContinueKeys={dismissedContinueKeys}
              browseMode={homeBrowseMode}
              onBrowseModeChange={navigateHomeView}
              onPrimaryPreferenceChange={(preference) => {
                setPrimaryPreference(preference);
                writeHomePrimaryPreference(prototypeUserId, preference);
              }}
              onDismissFromContinue={handleDismissFromContinue}
              onRestoreToContinue={handleRestoreToContinue}
              onSetPrimaryHero={handleSetPrimaryHero}
              onShowAllOnHome={handleShowAllOnHome}
              onToggleProjectPin={handleToggleProjectPin}
              onArchiveProject={requestArchiveProject}
              onRestoreProject={handleRestoreProject}
              onEditProject={requestEditProjectDetails}
              onDeleteProject={requestDeleteProject}
              canEditProject={userCanConfigureProject}
              canArchiveProject={userCanArchiveProject}
              canDeleteProject={userCanDeleteProject}
              canRestoreProject={userCanRestoreProject}
              onToggleWorkPin={handleToggleWorkPin}
              onContinueWork={handleContinueWork}
              onOpenProject={handleOpenProjectFromHome}
              onOpenGalaxy={handleOpenGalaxyFromHome}
              onOpenGalaxySettings={handleOpenGalaxySettingsFromOverview}
              onOpenChat={handleOpenChatFromHome}
              onOpenConstellation={handleOpenConstellationFromProject}
              unifiedSearch={sidebarWorkspace ? {
                chats: sidebarWorkspace.conversations,
                projects: sidebarWorkspace.projects,
                constellations: sidebarWorkspace.constellations,
                onOpenAsk: sidebarWorkspace.onOpenAsk,
                onSeeAll: (query) => window.dispatchEvent(new CustomEvent(OPEN_WORKSPACE_SEARCH_EVENT, { detail: { query } })),
              } : undefined}
              searchConstellations={workingAccessibleOverviewConstellations.map((item) => ({
                id: item.id,
                label: item.label,
                projectId: item.projectId,
                type: item.type,
                description: item.description,
                sourceCount: item.sourceCount,
              }))}
              onNewChat={handleNewChat}
              onNewChatInProject={handleNewChatFromProject}
              projectChat={homeProjectChatFor}
              // Same answer action as the Ask Luxia workspace: Ask Luxia has no Project, so the document has none.
              onOpenInWritingAssistant={(content) => {
                if (queueWritingAssistantHandoff(content, { projectId: null })) handleOpenWritingAssistant();
              }}
              homeVidgets={vidgetsState}
              onOpenProjectVidgets={handleOpenProjectVidgets}
              onOpenVidgetSettings={(projectId, vidgetId) => handleOpenVidgetSettings(projectId, vidgetId)}
              projectChatCounts={homeProjectChatCounts}
              onNewProject={() => setShowNewProjectModal(true)}
              onNavigateProjectDestination={handleNavigateProjectDestination}
              onOpenProjectDashboards={(projectId) => handleOpenProjectOverview(projectId, "dashboards")}
              homeTileDataSources={dataSourcesState
                .filter((source) =>
                  canUserAccessDataSource(source.id, accessLevelsState, dataSourcesState, prototypeUserId))
                .map((source) => ({
                  id: source.id,
                  name: source.name,
                  typeLabel: String(source.type),
                  ownership: source.ownership,
                  status: source.status,
                  connector: source.connector,
                  contentSummary: source.contentSummary,
                  myAccess: getLibraryMyAccessLabel(source.id, accessLevelsState, dataSourcesState, prototypeUserId) ?? undefined,
                  visibleConstellationCount: visibleConstellationsBySource.get(source.id) ?? 0,
                }))}
              onOpenDataSource={(dataSourceId) => handleOpenDataSourceSettings(dataSourceId)}
              onOpenDataSources={handleOpenDataSources}
              onOpenExplore={(section, slug) => handleOpenExplore(section ?? null, { slug, from: "home" })}
              onOpenDashboard={(projectId, dashboardId) => handleOpenProjectDashboard(projectId, dashboardId ?? null)}
              onOpenTool={handleOpenTool}
              onOpenTools={handleOpenTools}
              onOpenLuxiaAi={(conversationId) => handleOpenLuxiaAi(conversationId)}
            />
            {/* Home "+" → VerifAI in a Project chat: the same Verify Review dialog as Project Chat. */}
            <VerifyReviewModal
              open={Boolean(verifaiLaunch)}
              context={verifaiLaunch}
              onOpenChange={(open) => { if (!open) setVerifaiLaunch(null); }}
              onStart={handleStartVerifai}
            />
          </HomePageShell>
        ) : appView === "project" ? (
          <HomePageShell
            scrollRequest={homeScrollRequest}
            variant="standard"
          >
            {projectBrowseMode === "dashboards" || projectBrowseMode === "outputs" ? (
              <ProjectDashboardsPage
                projectId={activeProjectId}
                dashboardId={projectBrowseMode === "dashboards" ? activeDashboardId : null}
                tab={projectBrowseMode === "outputs" ? "outputs" : "dashboards"}
                projects={homeProjects}
                projectRole={prototypeProjectRole}
                currentUserId={prototypeUserId}
                focusOutputId={dashboardFocusOutputId}
                viewResetKey={dashboardViewResetKey}
                onNavigateHome={handleNavigateHome}
                onViewProjects={() => navigateHomeView("projects")}
                onOpenProjectOverview={(projectId) => {
                  handleOpenProjectOverview(projectId, "overview");
                }}
                onOpenGalaxy={handleOpenGalaxyFromHome}
                onOpenDashboard={handleOpenProjectDashboard}
                onOpenAllOutputs={(projectId) => handleOpenProjectOutputs(projectId)}
              />
            ) : projectBrowseMode === "constellations" && activeProjectId ? (
              <ConstellationsLibrary
                projectId={activeProjectId}
                projectName={getProjectNameById(activeProjectId, homeProjects)}
                constellations={(
                  userCanConfigureProject(activeProjectId)
                    ? overviewConstellations
                    : workingAccessibleOverviewConstellations
                ).filter((item) => item.projectId === activeProjectId)}
                onNavigateHome={handleNavigateHome}
                onBack={() => handleOpenProjectOverview(activeProjectId, "overview")}
                onOpen={(constellationId) => {
                  if (isConstellationWorkingAccessible(activeProjectId, constellationId)) {
                    handleOpenConstellationFromProject(activeProjectId, constellationId);
                    return;
                  }
                  handleOpenConstellationSettings(activeProjectId, constellationId);
                }}
                onOpenSettings={(constellationId) =>
                  handleOpenConstellationSettings(activeProjectId, constellationId)
                }
                onAdd={
                  userCanConfigureProject(activeProjectId)
                    ? () =>
                        handleAddConstellationToProject(
                          activeProjectId,
                          `Constellation name ${String(overviewConstellations.filter((item) => item.projectId === activeProjectId).length + 1).padStart(2, "0")}`,
                          "database",
                        )
                    : undefined
                }
              />
            ) : projectBrowseMode === "chats" && activeProjectId ? (
              <ChatsLibrary
                projectId={activeProjectId}
                projectName={getProjectNameById(activeProjectId, homeProjects)}
                chats={workingAccessibleOverviewChats.filter((chat) => chat.projectId === activeProjectId)}
                onNavigateHome={handleNavigateHome}
                onBack={() => handleOpenProjectOverview(activeProjectId, "overview")}
                onOpenChat={handleOpenChatFromHome}
                onNewChat={() => handleNewChatFromProject(activeProjectId)}
                canDeleteChat={workspaceSidebarOn ? canDeleteChat : undefined}
                onDeleteChats={workspaceSidebarOn ? (chatIds, done) => setPendingBulkChatDelete({ ids: chatIds, done }) : undefined}
              />
            ) : projectBrowseMode === "activity" && activeProjectId && projectActivityNavigationContext ? (
              <ActivityLibrary
                projectId={activeProjectId}
                projectName={getProjectNameById(activeProjectId, homeProjects)}
                items={getProjectActivity(activeProjectId)}
                navigationContext={projectActivityNavigationContext}
                onNavigateHome={handleNavigateHome}
                onBack={() => handleOpenProjectOverview(activeProjectId, "overview")}
                onOpen={handleOpenProjectActivity}
              />
            ) : (
              <ProjectOverviewPage
                coreUx={coreUxPreview && activeProjectId ? {
                  totalConstellations: overviewConstellations.filter((item) => item.projectId === activeProjectId).length,
                } : undefined}
                projectId={activeProjectId}
                // Refined R: every action on the Overview uses the viewer's membership role (Galaxy
                // settings included), the same source as Add Constellation and Create Vidget.
                projects={isExpertLayout()
                  ? homeProjects.map((project) => (project.id === activeProjectId ? { ...project, viewerProjectRole: projectRoleFor(project.id) ?? project.viewerProjectRole } : project))
                  : homeProjects}
                galaxyNameById={galaxyNameById}
                galaxyInstructionById={galaxyInstructionById}
                // Refined R: the Chats page lists the same conversations as the sidebar and Overview.
                chats={isWorkspaceSidebar() || isExpertLayout() ? workingAccessibleOverviewChats.filter((chat) => chat.started !== false) : workingAccessibleOverviewChats}
                constellations={workingAccessibleOverviewConstellations}
                initialBrowseMode="overview"
                onBrowseModeChange={setProjectBrowseMode}
                onNavigateHome={handleNavigateHome}
                onViewProjects={() => navigateHomeView("projects")}
                onOpenGalaxy={handleOpenGalaxyFromHome}
                onOpenGalaxySettings={handleOpenGalaxySettingsFromOverview}
                onOpenChat={handleOpenChatFromHome}
                onOpenConstellation={handleOpenConstellationFromProject}
                onOpenConstellationSettings={handleOpenConstellationSettings}
                onViewAllConstellations={handleOpenConstellationsList}
                onViewAllChats={handleOpenChatsList}
                onNewChat={handleNewChatFromProject}
                onAddConstellation={
                  activeProjectId && userCanConfigureProject(activeProjectId)
                    ? handleAddConstellationToProject
                    : undefined
                }
                onOpenDashboard={handleOpenProjectDashboard}
                onOpenAllOutputs={(projectId) => handleOpenProjectOutputs(projectId)}
                onOpenDashboardOutput={handleOpenDashboardOutput}
                onViewAllActivity={handleOpenActivityList}
                activityNavigationContext={projectActivityNavigationContext ?? undefined}
                onRenameProject={
                  activeProjectId && userCanConfigureProject(activeProjectId)
                    ? handleRenameProject
                    : undefined
                }
                onEditProject={
                  activeProjectId && userCanConfigureProject(activeProjectId)
                    ? requestEditProjectDetails
                    : undefined
                }
                onArchiveProject={
                  activeProjectId && userCanArchiveProject(activeProjectId)
                    ? requestArchiveProject
                    : undefined
                }
                onDeleteProject={
                  activeProjectId && userCanDeleteProject(activeProjectId)
                    ? requestDeleteProject
                    : undefined
                }
                onViewAllVidgets={handleOpenProjectVidgets}
                vidgets={
                  activeProjectId
                    ? getVidgetsForProject(activeProjectId, vidgetsState)
                    : []
                }
                onCreateVidgetFromGalaxy={(projectId) =>
                  handleOpenCreateVidget(projectId, { kind: "galaxy" })
                }
                onCreateVidget={(projectId) =>
                  handleOpenCreateVidget(projectId, { kind: "choose" })
                }
                canManageVidgets={(projectId) => canManageVidgets(projectRoleFor(projectId))}
                onAskProjectAssistant={() => setProjectAssistantOpen(true)}
                onOpenVirtualAssistant={(projectId, vidgetId) => {
                  handleOpenVidgetSettings(projectId, vidgetId);
                }}
              />
            )}
          </HomePageShell>
        ) : appView === "constellation-create" && activeProjectId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <ConstellationCreatePage
              projectId={activeProjectId}
              projectName={getProjectNameById(activeProjectId, homeProjects)}
              existingConstellationNames={allConstellations
                .filter((item) => item.projectId === activeProjectId)
                .map((item) => item.label)}
              unavailable={!homeProjects.some((project) => project.id === activeProjectId)}
              accessLevels={accessLevelsState}
              dataSources={dataSourcesState}
              currentUserId={prototypeUserId}
              initialExistingDataSourceId={constellationCreateExistingSourceId}
              navigationGuardRef={constellationCreateGuardRef}
              onNavigateHome={handleNavigateHome}
              onOpenProject={(projectId) => handleOpenProjectOverview(projectId, "overview")}
              onCancel={(projectId) => handleOpenConstellationsList(projectId)}
              onCreate={handleCreateConstellationDraft}
            />
          </HomePageShell>
        ) : appView === "galaxy-settings" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId ?? "";
              const settingsRecord = projectId
                ? resolveGalaxySettingsRecord(projectId)
                : null;
              const membership = projectId
                ? getActiveProjectMembership(
                  projectId,
                  projectMembershipsState,
                  prototypeUserId,
                )
                : null;
              const projectConstellations = projectId
                ? allConstellations.filter((item) => item.projectId === projectId)
                : [];
              const constellationItems = projectId && membership
                ? buildGalaxyConstellationRoutingItems({
                  projectConstellations: projectConstellations.map((item) => ({
                    id: item.id,
                    label: item.label,
                    type: item.type,
                  })),
                  projectRole: membership.projectRole,
                  membershipStatus: membership.status,
                  userId: prototypeUserId,
                  accessLevels: accessLevelsState,
                  dataSources: dataSourcesState,
                  constellationSettingsById,
                })
                : [];
              const fallbackRecord = settingsRecord ?? buildGalaxySettingsRecord({
                id: "galaxy-unavailable",
                projectId: projectId || "unavailable",
                projectName: projectId
                  ? getProjectNameById(projectId, homeProjects)
                  : "Project unavailable",
                name: "Galaxy unavailable",
              });

              return (
                <GalaxySettingsPage
                  record={fallbackRecord}
                  unavailable={!settingsRecord}
                  unavailableReason="This Galaxy settings view is unavailable."
                  constellationItems={constellationItems}
                  activeSection={galaxySettingsSection}
                  onSectionChange={(section) => {
                    if (!projectId) return;
                    handleGalaxySettingsSectionChange(projectId, section);
                  }}
                  focusHeadingToken={galaxySettingsFocusHeadingToken}
                  onSaveGeneral={(draft) => {
                    if (!projectId) return;
                    handleSaveGalaxySettingsGeneral(projectId, draft);
                  }}
                  onSaveInstruction={(draft) => {
                    if (!projectId) return;
                    handleSaveGalaxySettingsInstruction(projectId, draft);
                  }}
                  onSaveRouting={(draft) => {
                    if (!projectId) return;
                    handleSaveGalaxySettingsRouting(projectId, draft);
                  }}
                  onOpenGalaxy={handleOpenGalaxyFromHome}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenConstellations={handleOpenConstellationsList}
                  onOpenConstellationResponse={(constellationId) => {
                    if (!projectId) return;
                    handleOpenConstellationSettings(projectId, constellationId, "response");
                  }}
                  onOpenAccessLevels={handleOpenAccessLevels}
                  onOpenDataSources={handleOpenDataSources}
                  currentProjectRole={membership?.projectRole ?? null}
                  onCreateVidget={
                    canManageVidgets(membership?.projectRole)
                      ? (pid) => handleOpenCreateVidget(pid, { kind: "galaxy" })
                      : undefined
                  }
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "constellation-settings" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId ?? "";
              const constellationId = settingsConstellationId ?? "";
              const constellationProjectId =
                settingsConstellation?.projectId
                || settingsRecord?.projectId
                || projectId;
              const constellationProjectRole = projectRoleFor(constellationProjectId);
              const fallbackRecord = settingsRecord ?? buildSettingsForConstellation({
                id: constellationId || "unavailable",
                projectId: projectId || "unavailable",
                projectName: projectId
                  ? getProjectNameById(projectId, homeProjects)
                  : "Project unavailable",
                name: settingsConstellation?.label ?? "Constellation unavailable",
                description: "",
                type: settingsConstellation?.type ?? "database",
              });
              const liveCapabilityBundle = constellationId && !settingsUnavailable
                ? resolveCapabilityBundle(constellationId, fallbackRecord.instructions)
                : null;
              const settingsPageRecord: ConstellationSettingsRecord = {
                ...fallbackRecord,
                projectName: projectId
                  ? getProjectNameById(projectId, homeProjects)
                  : fallbackRecord.projectName,
                name: settingsConstellation?.label ?? fallbackRecord.name,
                capabilitySummaries: {
                  ...fallbackRecord.capabilitySummaries,
                  ...(liveCapabilityBundle
                    ? summarizeCapabilityBundle(liveCapabilityBundle)
                    : {}),
                },
              };

              if (settingsCapabilityPath) {
                const capabilityBundle = liveCapabilityBundle
                  ?? resolveCapabilityBundle(
                    constellationId || "unavailable",
                    fallbackRecord.instructions,
                  );
                return (
                  <ConstellationCapabilityManagePage
                    project={{
                      id: projectId || "unavailable",
                      name: projectId
                        ? getProjectNameById(projectId, homeProjects)
                        : "Project unavailable",
                    }}
                    constellation={{
                      id: constellationId || "unavailable",
                      name: settingsConstellation?.label ?? fallbackRecord.name,
                      type: settingsConstellation?.type ?? fallbackRecord.type,
                      status: fallbackRecord.status,
                    }}
                    capabilityId={settingsCapabilityId ?? "instr"}
                    bundle={capabilityBundle}
                    connectedSourceIds={settingsPageRecord.connectedSources.map((source) => source.id)}
                    documentSources={{
                      // Connected File Data Sources this user can at least view.
                      sources: dataSourcesState.filter((item) =>
                        item.contentSummary?.kind === "file"
                        && settingsPageRecord.connectedSources.some((source) => source.id === item.id)
                        && Boolean(resolveUserDataSourceAccess(prototypeUserId, item.id, accessLevelsState, dataSourcesState).permission)),
                      accessLevels: accessLevelsState,
                      dataSources: dataSourcesState,
                      currentUserId: prototypeUserId,
                    }}
                    onUpdateBundle={(next) => {
                      if (!constellationId || settingsUnavailable) return;
                      const capId = settingsCapabilityId ?? "instr";
                      const isKnowledgeCap = capId === "kb" || capId === "instr" || capId === "crawler";
                      const role = constellationProjectRole;
                      if (isKnowledgeCap) {
                        if (!canEditConstellationKnowledge(role)) return;
                        handleUpdateCapabilityBundle(constellationId, next, {
                          capabilityKind: "knowledge",
                        });
                        return;
                      }
                      if (!canAdministerProjectConfiguration(prototypeUserId, role)) return;
                      handleUpdateCapabilityBundle(constellationId, next, {
                        capabilityKind: "configure",
                      });
                    }}
                    readOnly={(() => {
                      const capId = settingsCapabilityId ?? "instr";
                      const isKnowledgeCap = capId === "kb" || capId === "instr" || capId === "crawler";
                      const role = constellationProjectRole;
                      if (isKnowledgeCap) return !canEditConstellationKnowledge(role);
                      return !canAdministerProjectConfiguration(prototypeUserId, role);
                    })()}
                    unavailable={
                      settingsUnavailable
                      || settingsCapabilityUnavailable
                      || !settingsCapabilityId
                    }
                    unavailableReason={
                      settingsUnavailable
                        ? "This Constellation settings view is unavailable."
                        : "This capability is not available for this Constellation type."
                    }
                    navigationGuardRef={capabilityManageGuardRef}
                    onBackToSettings={() => {
                      if (!projectId || !constellationId) {
                        handleNavigateHome();
                        return;
                      }
                      handleOpenConstellationSettings(
                        projectId,
                        constellationId,
                        "configuration",
                        { explicitTab: true, focusHeading: true },
                      );
                    }}
                    onNavigateHome={handleNavigateHome}
                    onOpenProject={handleOpenProjectFromHome}
                    onOpenConstellations={handleOpenConstellationsList}
                    onOpenConstellation={(pid, cid) => {
                      handleOpenConstellationSettings(pid, cid, "general", {
                        focusHeading: true,
                      });
                    }}
                  />
                );
              }

              return (
                <ConstellationSettingsPage
                  record={settingsPageRecord}
                  sourceDisplayName={answerSourceLabel}
                  unavailable={settingsUnavailable || !settingsRecord}
                  unavailableReason="This Constellation settings view is unavailable."
                  activeSection={settingsSection}
                  onSectionChange={(section) => {
                    if (!projectId || !constellationId) return;
                    handleConstellationSettingsSectionChange(
                      projectId,
                      constellationId,
                      section,
                    );
                  }}
                  focusHeadingToken={settingsFocusHeadingToken}
                  relatedChats={persistedChats
                    .filter((chat) =>
                      chat.chatType === "constellation"
                      && chat.projectId === projectId
                      && chat.constellationId === constellationId
                      && isChatWorkingAccessible(chat),
                    )
                    .map((chat) => ({ id: chat.id, label: chat.label }))}
                  relatedVidgets={getVidgetsForProject(projectId, vidgetsState)
                    .filter((item) =>
                      item.sourceType === "constellation"
                      && item.constellationId === constellationId,
                    )
                    .map((item) => ({ id: item.id, label: item.name }))}
                  onCreateChat={
                    projectId
                    && constellationId
                    && isConstellationWorkingAccessible(projectId, constellationId)
                      ? handleCreateChatForConstellation
                      : undefined
                  }
                  onOpenChat={handleOpenChatFromHome}
                  onOpenVidget={(pid, nextVidgetId) => {
                    handleOpenVidgetSettings(pid, nextVidgetId);
                  }}
                  onSaveGeneral={(draft) => {
                    if (!constellationId || settingsUnavailable) return;
                    handleSaveConstellationSettings(constellationId, draft);
                  }}
                  onManageCapability={(capabilityId) => {
                    if (!projectId || !constellationId || settingsUnavailable) return;
                    const isKnowledgeCap = capabilityId === "kb" || capabilityId === "instr" || capabilityId === "crawler";
                    const role = constellationProjectRole;
                    if (isKnowledgeCap) {
                      // KB may open read-only for Members; instr/crawler still require edit.
                      if (capabilityId !== "kb" && !canEditConstellationKnowledge(role)) return;
                    } else if (!canAdministerProjectConfiguration(prototypeUserId, role)) {
                      return;
                    }
                    handleOpenConstellationCapability(
                      projectId,
                      constellationId,
                      capabilityId,
                    );
                  }}
                  onAddDataSource={(sourceId) => {
                    if (!constellationId || settingsUnavailable) return;
                    handleAddConstellationDataSource(constellationId, sourceId);
                  }}
                  onOpenDataSourceSettings={handleOpenDataSourceSettings}
                  onManageSourceAccess={handleManageSourceAccess}
                  onDisconnectSource={(sourceId) => {
                    if (!constellationId || settingsUnavailable) return;
                    handleDisconnectConstellationSource(constellationId, sourceId);
                  }}
                  onArchive={() => {
                    if (!constellationId || settingsUnavailable) return;
                    handleArchiveConstellationSettings(constellationId);
                  }}
                  onDelete={() => {
                    if (!projectId || !constellationId || settingsUnavailable) return;
                    handleDeleteConstellationSettings(projectId, constellationId);
                  }}
                  onDuplicateConstellation={(name) => {
                    if (!constellationId || settingsUnavailable) {
                      throw new Error("This Constellation cannot be duplicated.");
                    }
                    return handleDuplicateConstellation(constellationId, name);
                  }}
                  onOpenDuplicatedConstellation={handleOpenDuplicatedConstellation}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={handleOpenProjectFromHome}
                  onOpenConstellations={handleOpenConstellationsList}
                  onOpenConstellation={handleOpenConstellationFromProject}
                  onOpenMembers={handleOpenProjectMembers}
                  onOpenAccessLevels={handleOpenAccessLevels}
                  accessLevels={accessLevelsState}
                  dataSources={dataSourcesState}
                  currentUserId={prototypeUserId}
                  currentProjectRole={constellationProjectRole}
                  onCreateVidget={
                    canManageVidgets(projectRoleFor(projectId))
                      ? (pid, constellationId) =>
                        handleOpenCreateVidget(pid, {
                          kind: "constellation",
                          constellationId,
                        })
                      : undefined
                  }
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "project-vidgets" && activeProjectId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId;
              const project = homeProjects.find((entry) => entry.id === projectId);
              const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
              const projectGalaxyId = project?.galaxyId
                ?? galaxyChat?.id
                ?? null;
              const galaxyName = projectGalaxyId
                ? (galaxyNameById[projectGalaxyId] ?? galaxyChat?.label ?? "")
                : "";
              const constellationProjectById = Object.fromEntries(
                allConstellations.map((item) => [item.id, item.projectId]),
              );
              return (
                <VidgetsPage
                  projectId={projectId}
                  projectName={getProjectNameById(projectId, homeProjects)}
                  galaxyName={galaxyName}
                  projectGalaxyId={projectGalaxyId}
                  vidgets={getVidgetsForProject(projectId, vidgetsState)}
                  constellationNameById={constellationNameById}
                  constellationProjectById={constellationProjectById}
                  canManage={canManageVidgets(projectRoleFor(projectId))}
                  canReviewInbox={canReviewVidgetInbox(projectRoleFor(projectId))}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenInbox={(id) =>
                    handleOpenVidgetInbox(projectId, {
                      query: id ? { vidgetId: id } : undefined,
                    })
                  }
                  onCreate={() => handleOpenCreateVidget(projectId, { kind: "choose" })}
                  onOpen={(id) => handleOpenVidgetSettings(projectId, id)}
                  onPreview={(id) =>
                    handleOpenVidgetSettings(projectId, id, "interface", true)
                  }
                  onOpenSharedReview={handleOpenSharedReview}
                  onRename={(id, name) => {
                    if (!canManageVidgets(projectRoleFor(projectId))) {
                      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
                      return;
                    }
                    const trimmed = name.trim();
                    if (!trimmed) return;
                    setVidgetsState((prev) =>
                      prev.map((item) =>
                        item.id === id
                          ? { ...item, name: trimmed, updatedAt: new Date().toISOString() }
                          : item,
                      ),
                    );
                    toast.success("Vidget renamed");
                  }}
                  onDuplicate={(id) => {
                    if (!canManageVidgets(projectRoleFor(projectId))) {
                      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
                      return;
                    }
                    const source = vidgetsState.find(
                      (item) => item.id === id && item.projectId === projectId,
                    );
                    if (!source) return;
                    const copy = duplicateVidget(source);
                    setVidgetsState((prev) => [copy, ...prev]);
                    toast.success("Vidget duplicated");
                  }}
                  onDelete={(id) => {
                    if (!canManageVidgets(projectRoleFor(projectId))) {
                      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
                      return;
                    }
                    setVidgetsState((prev) =>
                      prev.filter(
                        (item) => !(item.id === id && item.projectId === projectId),
                      ),
                    );
                    toast.success("Vidget deleted");
                  }}
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "project-pipelines" && activeProjectId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <PipelinesPage
              projectId={activeProjectId}
              projectName={getProjectNameById(activeProjectId, homeProjects)}
              pipelines={getPipelinesForProject(activeProjectId, pipelinesState)}
              onNavigateHome={handleNavigateHome}
              onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
              onOpenPipeline={(id) => handleOpenPipelineDetail(activeProjectId, id)}
            />
          </HomePageShell>
        ) : appView === "pipeline-detail" && activeProjectId && pipelineId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId;
              const pipeline = getPipelineById(projectId, pipelineId, pipelinesState);
              if (!pipeline) {
                return (
                  <PipelineRouteMissingState
                    title="Pipeline not found"
                    description="This pipeline could not be found or is no longer available."
                    actionLabel="Back to Pipelines"
                    onAction={() => handleOpenProjectPipelines(projectId)}
                  />
                );
              }
              const feedsName = pipeline.feedsConstellationId
                ? constellationNameById[pipeline.feedsConstellationId] ?? null
                : null;
              const role = projectRoleFor(projectId);
              const orgAdmin = isOrganizationAdmin(prototypeUserId);
              return (
                <PipelineDetailPage
                  projectId={projectId}
                  projectName={getProjectNameById(projectId, homeProjects)}
                  pipeline={pipeline}
                  runs={getRunsForPipeline(projectId, pipelineId, pipelineRunsState)}
                  tasks={pipelineTasksState.filter(
                    (task) =>
                      task.projectId === projectId && task.pipelineId === pipelineId,
                  )}
                  variables={getVariablesForPipeline(
                    projectId,
                    pipelineId,
                    pipelineVariablesState,
                  )}
                  feedsConstellationName={feedsName}
                  projectRole={role}
                  isOrgAdmin={orgAdmin}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenPipelines={handleOpenProjectPipelines}
                  onOpenRun={(runId, taskKey) =>
                    handleOpenPipelineRun(projectId, pipelineId, runId, taskKey)
                  }
                  onRunPipeline={() =>
                    handlePrototypeRunPipeline(projectId, pipelineId)
                  }
                  onSaveVariables={(next) =>
                    handlePrototypeSavePipelineVariables(projectId, pipelineId, next)
                  }
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "pipeline-run-detail"
          && activeProjectId
          && pipelineId
          && pipelineRunId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId;
              const pipeline = getPipelineById(projectId, pipelineId, pipelinesState);
              const run = pipeline
                ? getRunById(projectId, pipelineId, pipelineRunId, pipelineRunsState)
                : null;
              if (!pipeline) {
                return (
                  <PipelineRouteMissingState
                    title="Pipeline not found"
                    description="This pipeline could not be found or is no longer available."
                    actionLabel="Back to Pipelines"
                    onAction={() => handleOpenProjectPipelines(projectId)}
                  />
                );
              }
              if (!run) {
                return (
                  <PipelineRouteMissingState
                    title="Run not found"
                    description="This run is unavailable or no longer exists for this pipeline."
                    actionLabel="Back to pipeline"
                    onAction={() => handleOpenPipelineDetail(projectId, pipelineId)}
                  />
                );
              }
              const role = projectRoleFor(projectId);
              const orgAdmin = isOrganizationAdmin(prototypeUserId);
              return (
                <PipelineRunDetailPage
                  key={`${pipelineRunId}:${pipelineRunFocusTaskKey ?? ""}`}
                  projectId={projectId}
                  projectName={getProjectNameById(projectId, homeProjects)}
                  pipeline={pipeline}
                  run={run}
                  tasks={getTasksForRun(pipelineRunId, pipelineTasksState)}
                  initialSelectedTaskKey={pipelineRunFocusTaskKey}
                  projectRole={role}
                  isOrgAdmin={orgAdmin}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenPipelines={handleOpenProjectPipelines}
                  onOpenPipeline={(id) => handleOpenPipelineDetail(projectId, id)}
                  onRetryTask={(taskId) =>
                    handlePrototypeRetryPipelineTask(
                      projectId,
                      pipelineId,
                      pipelineRunId,
                      taskId,
                    )
                  }
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "vidget-inbox" && activeProjectId ? (
          <HomePageShell
            scrollRequest={homeScrollRequest}
            framed={false}
            containLayout
          >
            {(() => {
              const projectId = activeProjectId;
              const constellationTypeById = Object.fromEntries(
                allConstellations.map((item) => [item.id, item.type]),
              );
              return (
                <VidgetInboxPage
                  projectId={projectId}
                  projectName={getProjectNameById(projectId, homeProjects)}
                  sessionId={vidgetInboxSessionId}
                  search={vidgetInboxSearch}
                  vidgets={getVidgetsForProject(projectId, vidgetsState)}
                  constellationNameById={constellationNameById}
                  constellationTypeById={constellationTypeById}
                  canReview={canReviewVidgetInbox(projectRoleFor(projectId))}
                  canManage={canManageVidgets(projectRoleFor(projectId))}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenVidgets={handleOpenProjectVidgets}
                  onCreateVidget={
                    canManageVidgets(projectRoleFor(projectId))
                      ? () => handleOpenCreateVidget(projectId, { kind: "choose" })
                      : undefined
                  }
                  onNavigateInbox={({ query, history }) =>
                    handleOpenVidgetInbox(projectId, {
                      query,
                      history,
                    })
                  }
                  onRefine={handleRefineInboxInteraction}
                  onOpenSharedReview={handleOpenSharedReview}
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "vidget-settings" && activeProjectId && vidgetId ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const projectId = activeProjectId;
              const record =
                getVidgetForProject(projectId, vidgetId, vidgetsState) ?? null;
              if (!record) {
                return (
                  <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-start justify-center gap-4 py-16">
                    <p className="luxia-type-overline-data" style={{ color: "var(--luxia-purple-60)" }}>
                      Vidget settings
                    </p>
                    <h1 className="luxia-type-title-page" style={{ color: "var(--luxia-purple-70)" }}>
                      Unavailable
                    </h1>
                    <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                      This Vidget is not available in the current Project.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="compact"
                      onClick={() => handleOpenProjectVidgets(projectId)}
                    >
                      Back to Vidgets
                    </Button>
                  </div>
                );
              }
              const galaxyChat = findGalaxyChatForProject(projectId, chats, homeProjects);
              const project = homeProjects.find((entry) => entry.id === projectId);
              const projectGalaxyId = project?.galaxyId
                ?? galaxyChat?.id
                ?? null;
              const galaxyName = projectGalaxyId
                ? (galaxyNameById[projectGalaxyId] ?? null)
                : null;
              const constellationOptions = allConstellations
                .filter((item) => item.projectId === projectId)
                .map((item) => ({
                  id: item.id,
                  name: item.label,
                  description: item.description,
                }));
              const projectConstellations = constellationOptions.map((item) => ({
                id: item.id,
                projectId,
                name: item.name,
              }));
              const boundConstellation = record.constellationId
                ? allConstellations.find((item) => item.id === record.constellationId)
                : undefined;
              const sourceDisplay = resolveVidgetSourceDisplay(record, {
                projectGalaxyId,
                galaxyName,
                constellation: boundConstellation
                  ? {
                      id: boundConstellation.id,
                      projectId: boundConstellation.projectId,
                      name: boundConstellation.label,
                    }
                  : record.constellationId
                    ? null
                    : undefined,
                projectConstellations,
              });
              const constellationName = sourceDisplay.available
                && sourceDisplay.sourceType === "constellation"
                ? sourceDisplay.label
                : null;
              const resolvedGalaxyName = sourceDisplay.available
                && sourceDisplay.sourceType === "galaxy"
                ? sourceDisplay.label
                : galaxyName ?? "";
              return (
                <VidgetSettingsPage
                  record={record}
                  projectId={projectId}
                  projectName={getProjectNameById(projectId, homeProjects)}
                  galaxyName={resolvedGalaxyName}
                  constellationName={constellationName}
                  constellationOptions={constellationOptions}
                  sourceAvailable={sourceDisplay.available}
                  sourceDisplayLabel={sourceDisplay.label}
                  activeSection={vidgetSettingsSection}
                  focusPreviewOnMount={vidgetSettingsFocusPreview}
                  onPreviewFocusHandled={() => setVidgetSettingsFocusPreview(false)}
                  onSectionChange={(section) => {
                    setVidgetSettingsSection(section);
                    if (typeof window === "undefined") return;
                    const next = getVidgetSettingsPath(projectId, record.id, {
                      tab: vidgetSettingsSectionToTab(section),
                    });
                    const current = `${window.location.pathname}${window.location.search}`;
                    if (current === next) return;
                    luxiaHistory.push(
                      {
                        luxiaView: "vidget-settings",
                        projectId,
                        vidgetId: record.id,
                        section,
                      },
                      "",
                      next,
                    );
                  }}
                  onSave={(nextRecord) => {
                    if (!canManageVidgets(projectRoleFor(projectId))) {
                      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
                      return;
                    }
                    if (
                      nextRecord.id !== record.id
                      || nextRecord.projectId !== projectId
                    ) {
                      toast.error("This Vidget is not available in the current Project.");
                      return;
                    }
                    const locked = withLockedVidgetSource(nextRecord, record);
                    const scopeCheck = validateVidgetScopeForProject(
                      locked,
                      allConstellations.map((item) => ({
                        id: item.id,
                        projectId: item.projectId,
                      })),
                    );
                    if (!scopeCheck.valid) {
                      toast.error(scopeCheck.message ?? "Invalid Vidget source scope.");
                      return;
                    }
                    setVidgetsState((prev) =>
                      prev.map((item) =>
                        item.id === locked.id && item.projectId === projectId
                          ? cloneVidget(locked)
                          : item,
                      ),
                    );
                    toast.success("Vidget saved");
                  }}
                  onPublish={(nextRecord) => {
                    if (!canManageVidgets(projectRoleFor(projectId))) {
                      toast.error(VIDGET_MANAGE_DENIED_MESSAGE);
                      return false;
                    }
                    if (!sourceDisplay.available) {
                      toast.error("Cannot publish: the Vidget source is unavailable.");
                      return false;
                    }
                    if (
                      nextRecord.id !== record.id
                      || nextRecord.projectId !== projectId
                    ) {
                      toast.error("This Vidget is not available in the current Project.");
                      return false;
                    }
                    const locked = withLockedVidgetSource(nextRecord, record);
                    const publishScopeCheck = validateVidgetScopeForProject(
                      locked,
                      allConstellations.map((item) => ({
                        id: item.id,
                        projectId: item.projectId,
                      })),
                    );
                    if (!publishScopeCheck.valid) {
                      toast.error(
                        publishScopeCheck.message ?? "Cannot publish: invalid Vidget source scope.",
                      );
                      return false;
                    }
                    setVidgetsState((prev) =>
                      prev.map((item) =>
                        item.id === locked.id && item.projectId === projectId
                          ? cloneVidget(locked)
                          : item,
                      ),
                    );
                    return true;
                  }}
                  onNavigateHome={handleNavigateHome}
                  onOpenProject={(pid) => handleOpenProjectOverview(pid, "overview")}
                  onOpenVidgets={handleOpenProjectVidgets}
                  currentProjectRole={projectRoleFor(projectId)}
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "project-members" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {membersProject && membersProjectExists ? (
              <ProjectMembersPage
                project={membersProject}
                memberships={membersForProject}
                accessLevels={accessLevelsState}
                organizationUsers={organizationUsersState.filter(
                  (user) => user.status === "active",
                )}
                dataSources={dataSourcesState}
                projectRequiredSourceIds={getProjectRequiredDataSourceIds(membersProject.id)}
                onSaveMemberships={(memberships) => {
                  setProjectMembershipsState((prev) => {
                    const others = prev.filter(
                      (membership) => membership.projectId !== membersProject.id,
                    );
                    return [...others, ...memberships];
                  });
                  setHomeProjects((prev) => prev.map((project) => (
                    project.id === membersProject.id
                      ? {
                        ...project,
                        memberCount: countProjectMembers(
                          membersProject.id,
                          memberships,
                        ),
                      }
                      : project
                  )));
                }}
                onNavigateHome={handleNavigateHome}
                onOpenProject={handleOpenProjectFromHome}
                onOpenAccessLevels={handleOpenAccessLevels}
                onOpenDataSourceSettings={handleOpenDataSourceSettings}
              />
            ) : (
              <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-start justify-center gap-4 py-16">
                <p className="luxia-type-overline-data" style={{ color: "var(--luxia-purple-60)" }}>
                  Members & Roles
                </p>
                <h1 className="luxia-type-title-page" style={{ color: "var(--luxia-purple-70)" }}>
                  Unavailable
                </h1>
                <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                  This Project is not available in the current workspace.
                </p>
                <Button type="button" variant="outline" size="compact" onClick={handleNavigateHome}>
                  Back to Home
                </Button>
              </div>
            )}
          </HomePageShell>
        ) : appView === "organization-users" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <OrganizationUsersPage
              users={organizationUsersState}
              memberships={projectMembershipsState}
              accessLevels={accessLevelsState}
              onOpenUser={handleOpenOrganizationUser}
              onInvite={() => {
                if (!canAdministerAccessLevels(prototypeUserId)) {
                  toast.error("You do not have permission to invite organization users.");
                  return;
                }
                setInviteOrganizationUserOpen(true);
              }}
              onUpdateOrgRole={(userId, orgRole) => {
                if (!canAdministerAccessLevels(prototypeUserId)) {
                  toast.error("You do not have permission to edit Organization roles.");
                  return;
                }
                setOrganizationUsersState((prev) =>
                  prev.map((user) =>
                    user.id === userId ? { ...user, orgRole } : user,
                  ),
                );
                toast.success("Organization role updated");
              }}
              onRemoveUser={(userId) => {
                if (!canAdministerAccessLevels(prototypeUserId)) {
                  toast.error("You do not have permission to remove organization users.");
                  return;
                }
                removeOrganizationUserCompletely(userId);
                toast.success("User removed from organization");
              }}
              onResendInvitation={(userId) => {
                if (!canAdministerAccessLevels(prototypeUserId)) return;
                const user = organizationUsersState.find((entry) => entry.id === userId);
                toast.success(
                  user
                    ? `Invitation resent to ${user.email}`
                    : "Invitation resent",
                );
              }}
              onCancelInvitation={(userId) => {
                if (!canAdministerAccessLevels(prototypeUserId)) return;
                removeOrganizationUserCompletely(userId);
                toast.success("Invitation cancelled");
              }}
              onNavigateHome={handleNavigateHome}
              canAdminister={canAdministerAccessLevels(prototypeUserId)}
            />
          </HomePageShell>
        ) : appView === "organization-user" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {(() => {
              const detailUser = organizationUsersState.find(
                (user) => user.id === organizationUserId,
              );
              if (!detailUser) {
                return (
                  <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-start justify-center gap-4 py-16">
                    <p
                      className="luxia-type-overline-data"
                      style={{ color: "var(--luxia-purple-60)" }}
                    >
                      Users
                    </p>
                    <h1
                      className="luxia-type-title-page"
                      style={{ color: "var(--luxia-purple-70)" }}
                    >
                      User unavailable
                    </h1>
                    <Button
                      type="button"
                      variant="outline"
                      size="compact"
                      onClick={handleOpenOrganizationUsers}
                    >
                      Back to Users
                    </Button>
                  </div>
                );
              }
              return (
                <OrganizationUserDetailPage
                  user={detailUser}
                  memberships={projectMembershipsState}
                  accessLevels={accessLevelsState}
                  dataSources={dataSourcesState}
                  projectOptions={homeProjects.map((project) => ({
                    id: project.id,
                    name: project.name,
                  }))}
                  onNavigateHome={handleNavigateHome}
                  onNavigateUsers={handleOpenOrganizationUsers}
                  onOpenProject={handleOpenProjectFromHome}
                  onOpenProjectMembers={handleOpenProjectMembers}
                  onOpenAccessLevel={handleOpenAccessLevel}
                  canEditProjectRoles={canAdministerAccessLevels(prototypeUserId)}
                  onUpdateProjectRole={(membershipId, projectRole) => {
                    if (!canAdministerAccessLevels(prototypeUserId)) return;
                    setProjectMembershipsState((prev) =>
                      prev.map((membership) => {
                        if (membership.id !== membershipId) return membership;
                        if (membership.projectRole === "Project Owner") {
                          return membership;
                        }
                        if (projectRole === "Project Owner") return membership;
                        return { ...membership, projectRole };
                      }),
                    );
                    toast.success("Project role updated");
                  }}
                />
              );
            })()}
          </HomePageShell>
        ) : appView === "access-levels" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <AccessLevelsPage
              accessLevels={accessLevelsState}
              onOpen={handleOpenAccessLevel}
              onCreate={handleCreateAccessLevel}
              onDelete={(id) => {
                if (!guardAccessLevelMutation()) return;
                setAccessLevelsState((prev) => prev.filter((level) => level.id !== id));
              }}
              onNavigateHome={handleNavigateHome}
              canAdminister={canAdministerAccessLevels(prototypeUserId)}
            />
          </HomePageShell>
        ) : appView === "data-sources" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <DataSourcesPage
              dataSources={dataSourcesState}
              accessLevels={accessLevelsState}
              currentUserId={prototypeUserId}
              constellationConnections={allConstellations.map((item) => {
                const record = constellationSettingsById[item.id]
                  ?? getConstellationSettingsRecord(item.id);
                return {
                  id: item.id,
                  dataSourceIds: record?.connectedSources.map((source) => source.id)
                    ?? getCanonicalConstellationById(item.id)?.dataSourceIds
                    ?? [],
                };
              })}
              constellationHandoff={dataSourceConstellationHandoff}
              onOpenSource={handleOpenDataSourceSettings}
              onSaveSource={(nextSource) => {
                setDataSourcesState((prev) =>
                  prev.map((item) => (item.id === nextSource.id ? nextSource : item)),
                );
              }}
              onCreateConstellationFromSource={handleRequestCreateConstellationFromSource}
              onAddToExistingConstellation={handleRequestConnectConstellationFromSource}
              onNavigateHome={handleNavigateHome}
              onNewDataSource={() => setDataSourceCreationOpen(true)}
            />
          </HomePageShell>
        ) : appView === "admin-pipelines"
          && canAdministerAccessLevels(prototypeUserId) ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <AdminPipelinesPage onNavigateHome={handleNavigateHome} />
          </HomePageShell>
        ) : appView === "explore" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <ExplorePage
              userId={prototypeUserId}
              section={exploreSection}
              slug={exploreSlug}
              returnTo={exploreReturnTo}
              onOpenEntry={(section: ExploreContentSectionId, slug, from) => handleOpenExplore(section, { slug, from })}
              onSectionChange={(section: ExploreSectionId) => {
                setExploreSection(section);
                setExploreSlug(null);
                setExploreReturnTo(null);
                const next = getExplorePath(section);
                if (window.location.pathname !== next) luxiaHistory.push({ luxiaView: "explore" }, "", next);
              }}
              onNavigateHome={handleNavigateHome}
              onAction={handleExploreAction}
            />
          </HomePageShell>
        ) : appView === "luxia-ai" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <LuxiaAiWorkspacePage
              key={prototypeUserId}
              userId={prototypeUserId}
              conversationId={luxiaAiConversationId}
              abilities={{
                canCreateProject: canCreateProject(),
                canAddDataSources: canCreateOrganizationalDataSource(prototypeUserId),
                hasProjects: filterActiveProjects(accessibleHomeProjects).length > 0,
              }}
              actions={{
                projects: () => navigateHomeView("projects"),
                "new-project": canCreateProject() ? () => setShowNewProjectModal(true) : undefined,
                "data-sources": handleOpenDataSources,
                "writing-assistant": handleOpenWritingAssistant,
                verifai: () => handleOpenVerifaiTool(),
                tools: handleOpenTools,
                "chat-history": () => navigateHomeView("your-work"),
                explore: () => handleOpenExplore("whats-new"),
              }}
              onOpenConversation={(conversationId, options) => handleOpenLuxiaAi(conversationId, options)}
              onNavigateHome={handleNavigateHome}
              onOpenAllConversations={() => navigateHomeView("your-work")}
              onOpenTool={handleOpenTool}
              onOpenTools={handleOpenTools}
              // Same "@" Tools as Project Chat. Ask Luxia has no Project or Chat, so VerifAI opens its own
              // workspace (Project › Constellation chosen there) instead of the Chat-scoped Verify Review;
              // offered only when the VerifAI access rule allows this user to run a review somewhere.
              composerTools={homeCanRunVerifaiReview ? composerTools : undefined}
              onSelectComposerTool={(id) => { if (id === VERIFAI_COMMAND.id) handleOpenVerifaiTool(); }}
              // Project Chat's "Open in Writing Assistant"; Ask Luxia has no Project, so the document has none.
              onOpenInWritingAssistant={(content) => {
                if (queueWritingAssistantHandoff(content, { projectId: null })) handleOpenWritingAssistant();
              }}
            />
          </HomePageShell>
        ) : appView === "tools" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <ToolsPage
              onNavigateHome={handleNavigateHome}
              onOpenTool={(tool) => handleOpenTool(tool.id)}
            />
          </HomePageShell>
        ) : appView === "verifai-tool" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <VerifaiToolPage
              key={prototypeUserId}
              userId={prototypeUserId}
              projects={verifaiToolProjects}
              constellations={verifaiToolConstellations}
              chatLabel={verifaiChatLabel}
              view={verifaiToolView}
              reviewId={verifaiToolReviewId}
              onOpenReview={(id) => handleOpenVerifaiTool(id)}
              onOpenWorkspace={() => handleOpenVerifaiTool(null)}
              onOpenHistory={() => handleOpenVerifaiTool(null, "history")}
              onNavigateHome={handleNavigateHome}
              onNavigateTools={handleOpenTools}
              onReviewUnavailable={handleVerifaiReviewUnavailable}
            />
          </HomePageShell>
        ) : appView === "writing-assistant" ? (
          <HomePageShell
            scrollRequest={homeScrollRequest}
            framed={false}
            containLayout
          >
            <WritingAssistantPage
              onNavigateHome={handleNavigateHome}
              onNavigateTools={handleOpenTools}
              currentUserId={prototypeUserId}
              dashboardEligibleProjects={writingAssistantDashboardProjects}
              viewableProjects={writingAssistantViewableProjects}
              onOpenDashboardOutput={(projectId, outputId) => {
                whenUnsavedNavigationAllows(() => {
                  if (outputId) {
                    handleOpenDashboardOutput(projectId, outputId);
                  } else {
                    handleOpenProjectDashboard(projectId);
                  }
                });
              }}
            />
          </HomePageShell>
        ) : appView === "access-level" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            {editingAccessLevel ? (
              <AccessLevelEditorPage
                record={editingAccessLevel}
                otherLevels={accessLevelsState.filter((level) => level.id !== editingAccessLevel.id)}
                dataSources={dataSourcesState}
                organizationUsers={organizationUsersState}
                canAdminister={canAdministerAccessLevels(prototypeUserId)}
                onSave={(record) => {
                  if (!guardAccessLevelMutation()) return;
                  const wasNew = Boolean(editingAccessLevel?.isNew);
                  setAccessLevelsState((prev) => {
                    const index = prev.findIndex((level) => level.id === record.id);
                    const saved = cloneAccessLevel({ ...record, isNew: undefined });
                    if (index >= 0) {
                      const next = [...prev];
                      next[index] = saved;
                      return next;
                    }
                    return [...prev, saved];
                  });
                  if (wasNew) {
                    toast.success("Access Level created");
                  }
                  handleOpenAccessLevel(record.id);
                }}
                onCancel={handleOpenAccessLevels}
                onDelete={(id) => {
                  if (!guardAccessLevelMutation()) return;
                  setAccessLevelsState((prev) => prev.filter((level) => level.id !== id));
                  handleOpenAccessLevels();
                }}
                onNavigateHome={handleNavigateHome}
                onOpenAccessLevels={handleOpenAccessLevels}
                onOpenDataSourceSettings={handleOpenDataSourceSettings}
                onOpenConstellationSettings={(projectId, constellationId) => {
                  handleOpenConstellationSettings(projectId, constellationId, "access");
                }}
                onOpenProject={handleOpenProjectFromHome}
                projectNames={projectNamesById}
              />
            ) : (
              <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-start justify-center gap-4 py-16">
                <p className="luxia-type-overline-data" style={{ color: "var(--luxia-purple-60)" }}>
                  Access Levels
                </p>
                <h1 className="luxia-type-title-page" style={{ color: "var(--luxia-purple-70)" }}>
                  Unavailable
                </h1>
                <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
                  This Access Level is not available in the current workspace.
                </p>
                <Button type="button" variant="outline" size="compact" onClick={handleOpenAccessLevels}>
                  Back to Access Levels
                </Button>
              </div>
            )}
          </HomePageShell>
        ) : appView === "data-source-settings" ? (
          <HomePageShell scrollRequest={homeScrollRequest} framed={false}>
            <DataSourceSettingsPage
              source={dataSourceForSettings}
              accessLevels={accessLevelsState}
              dataSources={dataSourcesState}
              projects={homeProjects}
              constellations={allConstellations}
              constellationConnections={allConstellations.map((item) => {
                const record = constellationSettingsById[item.id]
                  ?? getConstellationSettingsRecord(item.id);
                return {
                  id: item.id,
                  label: item.label,
                  projectId: item.projectId,
                  dataSourceIds: record?.connectedSources.map((source) => source.id)
                    ?? getCanonicalConstellationById(item.id)?.dataSourceIds
                    ?? [],
                };
              })}
              memberships={projectMembershipsState}
              currentUserId={prototypeUserId}
              focusSection={dataSourceSettingsFocus}
              canAccess={canAccessDataSourceSettings}
              onNavigateHome={handleNavigateHome}
              onOpenDataSources={handleOpenDataSources}
              onOpenAccessLevels={handleOpenAccessLevels}
              onOpenAccessLevel={handleOpenAccessLevel}
              onOpenProject={handleOpenProjectFromHome}
              onOpenConstellationSettings={(projectId, constellationId) => {
                handleOpenConstellationSettings(projectId, constellationId, "access");
              }}
              onSaveSource={(nextSource) => {
                setDataSourcesState((prev) =>
                  prev.map((item) => (item.id === nextSource.id ? nextSource : item)),
                );
              }}
              onBack={handleOpenDataSources}
              navigationGuardRef={documentReviewGuardRef}
            />
          </HomePageShell>
        ) : (
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${connectedTabsClass("root")}`} /* [connected-tabs experiment] */>
          <PageHeader
            chatLabel={activeData?.label ?? "Chat 1"}
            chat={activeData ?? INITIAL_CHATS[0]}
            projectName={getProjectNameById(activeData?.projectId, homeProjects)}
            constellationId={
              activeData?.chatType === "constellation"
                && activeData.constellationId
                && resolvedConstellation
                && activeData.constellationId === resolvedConstellation.id
                ? resolvedConstellation.id
                : undefined
            }
            constellationLabel={
              activeData?.chatType === "constellation"
                ? (
                  resolvedConstellation
                    && activeData.constellationId === resolvedConstellation.id
                    ? resolvedConstellation.label
                    : "Constellation"
                )
                : undefined
            }
            onNavigateHome={() => whenUnsavedNavigationAllows(handleNavigateHome)}
            onOpenProject={(...args: Parameters<typeof handleOpenProjectFromHome>) =>
              whenUnsavedNavigationAllows(() => handleOpenProjectFromHome(...args))}
            onOpenConstellation={(...args: Parameters<typeof handleOpenConstellationFromProject>) =>
              whenUnsavedNavigationAllows(() => handleOpenConstellationFromProject(...args))}
            onRenameChat={(name) => renameChat(activeChat, name)}
            onDeleteChat={() => handleDeleteChat(activeChat)}
            deleteLabel={refinedChatUx ? "Delete chat…" : undefined}
            settingsInMenu={phoneInspector}
            hideDelete={refinedChatUx && !(canDeleteChat(activeChat) && workingAccessibleChats.some((chat) => chat.id !== activeChat))}
            settingsLabel={refinedChatUx
              && !canAdministerProjectConfiguration(prototypeUserId, prototypeProjectRole)
              && (activeData?.chatType === "galaxy" || !canEditConstellationKnowledge(prototypeProjectRole))
              ? "View settings" : undefined}
            leadingAction={phoneInspector ? (
              // Phone: the Knowledge (or Galaxy) button sits in the header's action row, early in the focus order.
              <span ref={setPhoneActionsSlot} className="inline-flex" data-phone-actions-slot="" />
            ) :
              !SHOW_FIND_CHATS_HEADER_ACTION || (chatHeaderCompact && activeData?.chatType !== "galaxy") ? undefined : (
                <Button
                  type="button"
                  {...LUXIA_PAGE_HEADER_ACTION.settings}
                  onClick={openChatFinder}
                  aria-label="Find chats: search and filter chats in this Project"
                  title="Find chats"
                  className={chatHeaderCompact ? "px-2.5" : undefined}
                  data-luxia-find-chats=""
                >
                  <SearchIcon size={16} aria-hidden />
                  {chatHeaderCompact ? null : "Find chats"}
                </Button>
              )
            }
            leadingMenuItems={SHOW_FIND_CHATS_HEADER_ACTION && chatHeaderCompact && activeData?.chatType !== "galaxy"
              ? [{ id: "find-chats", label: "Find chats", icon: <SearchIcon size={15} strokeWidth={1.8} aria-hidden />, onSelect: () => window.setTimeout(openChatFinder, 0) }]
              : []}
            onOpenGalaxySettings={
              activeData?.chatType === "galaxy" && activeData.projectId
                ? () => whenUnsavedNavigationAllows(() => handleOpenGalaxySettingsFromOverview(activeData.projectId))
                : undefined
            }
            onOpenConstellationSettings={
              activeData?.chatType === "constellation"
                && activeData.projectId
                && activeData.constellationId
                ? () => whenUnsavedNavigationAllows(() => handleOpenConstellationSettings(
                  activeData.projectId,
                  activeData.constellationId!,
                ))
                : undefined
            }
            // [connected-tabs experiment] with the experiment on, the strip sits above the workspace instead.
            tabs={ENABLE_CONNECTED_WORKSPACE_TABS ? undefined : chatTabBar}
          />

          <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
            {/* [connected-tabs experiment] one column owns the tab strip AND the workspace, so their left and
                right edges are the same; the Inspector stays a sibling. Off: the original column only. */}
            <ConnectedWorkspaceColumn tabBar={chatTabBar} marginLeft={LUXIA_PAGE_INTRO.padInline}>
            <div
              className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${connectedTabsClass("workspace")}`} /* [connected-tabs experiment] */
              style={{ minWidth: 0 }}
              data-chat-workspace=""
            >
            <div
              className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical luxia-scrollbar-messages pt-6 pb-5"
              style={{ paddingInline: LUXIA_PAGE_INTRO.padInline }}
            >
              {messages.length === 0 && knowledgeNotice?.chatId === activeChat ? <KnowledgeChangeNotice notice={knowledgeNotice} /> : null}
              {messages.length === 0
                ? (activeData?.chatType === "galaxy"
                  ? (
                    <GalaxyEmptyState
                      projectName={getProjectNameById(activeData.projectId, homeProjects)}
                      onPrompt={handleSend}
                    />
                  )
                  : <EmptyState onPrompt={handleSend} knowledgeName={refinedChatUx && activeData?.chatType === "constellation" ? activeConstellation?.label : undefined} />)
                : <VerifaiChatActionsContext.Provider value={verifaiChatActions}>
                  <DateSeparator label="Today" />
                  {messages.map(msg =>
                    msg.role === "user"
                      ? <UserBubble key={msg.id} message={msg} />
                      : <AICard
                          key={msg.id}
                          message={msg}
                          constellationId={
                            activeData?.chatType === "constellation"
                              ? activeData.constellationId
                              : msg.galaxy?.matched.id
                          }
                          onOpenGalaxyConstellation={
                            activeData?.chatType === "galaxy" ? handleOpenGalaxyConstellation : undefined
                          }
                          onViewGalaxyActivity={
                            activeData?.chatType === "galaxy" ? handleViewGalaxyActivity : undefined
                          }
                          onOpenInWritingAssistant={handleOpenChatInWritingAssistant}
                        />
                  )}
                  {knowledgeNotice?.chatId === activeChat ? <KnowledgeChangeNotice notice={knowledgeNotice} /> : null}
                  {/* Simplified Core UX: the guided setup's completion note appears here, in the conversation flow. */}
                  {coreUxPreview ? <div data-core-ux-completion-slot="" className="empty:hidden" /> : null}
                  <div ref={messagesEndRef} className="h-2 flex-shrink-0" aria-hidden="true" />
                </VerifaiChatActionsContext.Provider>}
            </div>
            <PromptComposer value={draftsByChatId[activeChat] ?? ""} onChange={(value) => setChatDraft(activeChat, value)} onSend={() => handleSend()}
              fieldContext={<VerifaiComposerIndicator chatId={activeChat} />}
              placeholder={activeVerifaiFollowUp ? "Ask a follow-up question…" : "Ask something"}
              tools={activeData?.projectId ? composerTools : undefined}
              onSelectTool={(id) => { if (id === VERIFAI_COMMAND.id) openVerifai(activeChat); }}
              inlineContext={phoneInspector && viewportWidth < 600 && activeData?.chatType !== "galaxy"}
              contextControls={activeData?.projectId ? (coreUxPreview ? (
                <UnifiedContextControl
                  projects={composerPickerProjects}
                  projectId={activeData.projectId}
                  projectName={getProjectNameById(activeData.projectId, homeProjects) || "Project"}
                  knowledge={composerKnowledgeOptions.find((o) => o.id === (activeData.chatType === "galaxy" ? activeData.id : activeData.constellationId)) ?? null}
                  knowledgeOptionsFor={knowledgeOptionsFor}
                  hasMessages={messages.length > 0}
                  hasDraft={Boolean((draftsByChatId[activeChat] ?? "").trim())}
                  chatLabel={activeData.chatType === "galaxy" ? "Galaxy" : activeData.label}
                  canAddKnowledge={(projectId) => canCreateConstellation(composerPickerProjects.find((p) => p.id === projectId)?.viewerProjectRole)}
                  onAddKnowledge={(projectId) => whenUnsavedNavigationAllows(() => handleOpenConstellationsList(projectId))}
                  knowledgeOnly={refinedChatUx}
                  onCommit={(projectId, option) => (projectId === activeData.projectId && !refinedChatUx
                    ? handleComposerSelectContext(projectId, option)
                    : whenUnsavedNavigationAllows(() => handleComposerSelectContext(projectId, option)))}
                />
              ) : (
                <ComposerContextRow
                  projects={composerProjectOptions}
                  projectId={activeData.projectId}
                  onSelectProject={(projectId) => whenUnsavedNavigationAllows(() => handleComposerSelectProject(projectId))}
                  knowledge={composerKnowledgeOptions}
                  knowledgeId={activeData.chatType === "galaxy" ? activeData.id : activeData.constellationId ?? null}
                  onSelectKnowledge={handleComposerSelectKnowledge}
                  hasMessages={messages.length > 0}
                  chatLabel={activeData.chatType === "galaxy" ? "Galaxy" : activeData.label}
                />
              )) : undefined}
              language={language} onLanguageChange={setLanguage}
              constellationType={activeConstellation.type}
              assistantMode={assistantMode} onModeChange={setAssistantMode}
              chatType={activeData?.chatType ?? "constellation"}
              focusKey={composerFocusNonce > 0
                ? `${activeChat}:${composerFocusNonce}`
                : activeData?.chatType === "galaxy" ? activeChat : undefined}
              galaxyRoute={activeGalaxySession ? {
                routeMode: activeGalaxySession.routeMode,
                pendingManual,
                options: galaxyRouteOptions,
                onSelectAuto: () => {
                  updateGalaxySession(activeChat, {
                    routeMode: "auto",
                    pendingManualId: null,
                  });
                  if (activeData?.projectId) {
                    const current = resolveGalaxySettingsRecord(activeData.projectId);
                    if (current) {
                      setGalaxySettingsById((prev) => ({
                        ...prev,
                        [activeChat]: {
                          ...current,
                          routeMode: "auto",
                          updatedAt: "Just now",
                        },
                      }));
                    }
                  }
                },
                onSelectManual: (option) => {
                  updateGalaxySession(activeChat, {
                    routeMode: "manual",
                    pendingManualId: option.id,
                  });
                  if (activeData?.projectId) {
                    const current = resolveGalaxySettingsRecord(activeData.projectId);
                    if (current) {
                      setGalaxySettingsById((prev) => ({
                        ...prev,
                        [activeChat]: {
                          ...current,
                          routeMode: "manual",
                          updatedAt: "Just now",
                        },
                      }));
                    }
                  }
                },
                onClearManual: () => updateGalaxySession(activeChat, {
                  routeMode: "manual",
                  pendingManualId: null,
                }),
              } : undefined}
            />
            <VerifyReviewModal
              open={Boolean(verifaiLaunch)}
              context={verifaiLaunch}
              onOpenChange={(open) => { if (!open) setVerifaiLaunch(null); }}
              onStart={handleStartVerifai}
            />
            </div>
            </ConnectedWorkspaceColumn>

          {phoneInspectorSheet(activeData?.chatType === "galaxy" && activeGalaxySession ? (
            <div
              className="flex h-full min-h-0 flex-shrink-0 flex-col self-stretch overflow-hidden"
              style={{
                width: renderedGalaxyOuterWidth,
                transition: "width 220ms ease-out",
              }}
              data-galaxy-shell="true"
            >
              {renderedGalaxyCollapsed ? (
                <GalaxyCollapsedRail
                  status={activeGalaxySession.status}
                  onExpand={() => expandGalaxyIntelligencePanel({ force: true })}
                />
              ) : (
                <GalaxyActivityPanel
                  key={activeData.id}
                  constellationCount={refinedChatUx
                    ? workingAccessibleOverviewConstellations.filter((item) => item.projectId === activeData.projectId).length
                    : undefined}
                  session={activeGalaxySession}
                  width={phoneInspector ? Math.max(0, viewportWidth - GALAXY_OUTER_CHROME) : clampedGalaxyWidth}
                  routeOptions={galaxyRouteOptions}
                  pendingManual={pendingManual}
                  instructionValue={galaxyInstructionById[activeChat]}
                  onSaveInstruction={
                    activeData.projectId
                    && canEditGalaxySettings(projectRoleFor(activeData.projectId))
                      ? (instruction) => {
                          handleSaveGalaxyInstruction(activeData.projectId, instruction);
                        }
                      : undefined
                  }
                  onResizeStart={handleGalaxyResizeStart}
                  onOpenConstellation={handleOpenGalaxyConstellation}
                  onCollapse={collapseGalaxyIntelligencePanel}
                  contentOpacity={galaxyPanelContentOpaque ? 1 : 0}
                  onSelectAuto={() => {
                    updateGalaxySession(activeChat, {
                      routeMode: "auto",
                      pendingManualId: null,
                    });
                    if (activeData.projectId) {
                      const current = resolveGalaxySettingsRecord(activeData.projectId);
                      if (current) {
                        setGalaxySettingsById((prev) => ({
                          ...prev,
                          [activeChat]: {
                            ...current,
                            routeMode: "auto",
                            updatedAt: "Just now",
                          },
                        }));
                      }
                    }
                  }}
                  onEnterSpecific={() => updateGalaxySession(activeChat, {
                    routeMode: "manual",
                  })}
                  onSelectManual={(option) => {
                    updateGalaxySession(activeChat, {
                      routeMode: "manual",
                      pendingManualId: option.id,
                    });
                    if (activeData.projectId) {
                      const current = resolveGalaxySettingsRecord(activeData.projectId);
                      if (current) {
                        setGalaxySettingsById((prev) => ({
                          ...prev,
                          [activeChat]: {
                            ...current,
                            routeMode: "manual",
                            updatedAt: "Just now",
                          },
                        }));
                      }
                    }
                  }}
                  onClearManual={() => updateGalaxySession(activeChat, {
                    routeMode: "manual",
                    pendingManualId: null,
                  })}
                />
              )}
            </div>
          ) : (
            <ConstellationSidebar
              key={`${activeData?.id ?? "chat"}-${activeConstellation.id}`}
              width={clampedInspectorWidth}
              onResizeStart={handleSidebarResizeStart}
              collapsed={phoneInspector ? false : sidebarCollapsed}
              onCollapse={handleInspectorCollapseToggle}
              constellation={activeConstellation}
              allConstellations={allConstellations.filter((item) =>
                workingAccessibleOverviewConstellations.some((entry) => entry.id === item.id)
                || item.id === activeConstellation.id,
              )}
              onConstellationChange={handleConstellationChange}
              knowledgeOptions={activeData?.projectId ? composerKnowledgeOptions : undefined}
              onSelectKnowledge={refinedChatUx
                ? (option) => whenUnsavedNavigationAllows(() => handleComposerSelectKnowledge(option))
                : handleComposerSelectKnowledge}
              navigationGuardRef={refinedChatUx ? capsuleGuardRef : undefined}
              refinedCapsule={refinedChatUx}
              knowledgeHasMessages={messages.length > 0}
              knowledgeChatLabel={activeData?.label}
              knowledgeProjectName={getProjectNameById(activeData?.projectId, homeProjects) || undefined}
              onOpenConstellationSettings={(projectId, constellationId) =>
                whenUnsavedNavigationAllows(() => handleOpenConstellationSettings(projectId, constellationId, "general"))
              }
              projectId={activeData?.projectId ?? homeProjects[0]?.id ?? "project-01"}
              allowConstellationChange={activeData?.chatType === "constellation"}
              isGalaxyChat={false}
              canConfigure={canAdministerProjectConfiguration(
                prototypeUserId,
                prototypeProjectRole,
              )}
              canEditKnowledge={canEditConstellationKnowledge(prototypeProjectRole)}
              knowledgeBase={
                resolveCapabilityBundle(activeConstellation.id).knowledgeBase
              }
              onCommitKnowledgeBase={(next) =>
                handleCommitChatKnowledgeBase(activeConstellation.id, next)
              }
              views={resolveCapabilityBundle(activeConstellation.id).views}
              onCommitViews={(next) =>
                handleCommitChatViews(activeConstellation.id, next)
              }
              tables={resolveCapabilityBundle(activeConstellation.id).tables}
              onCommitTables={(next) =>
                handleCommitChatTables(activeConstellation.id, next)
              }
              contextFiles={
                resolveCapabilityBundle(activeConstellation.id).contextFiles
              }
              onCommitContextFiles={(next) =>
                handleCommitChatContextFiles(activeConstellation.id, next)
              }
              relationships={
                resolveCapabilityBundle(activeConstellation.id).relationships
              }
              onCommitRelationships={(next) =>
                handleCommitChatRelationships(activeConstellation.id, next)
              }
              metrics={resolveCapabilityBundle(activeConstellation.id).metrics}
              onCommitMetrics={(next) =>
                handleCommitChatMetrics(activeConstellation.id, next)
              }
              pdfFiles={resolveCapabilityBundle(activeConstellation.id).pdfFiles}
              onCommitPdfFiles={(next) =>
                handleCommitChatPdfFiles(activeConstellation.id, next)
              }
              pdfFileTagSourceIds={resolveConnectedSourceIds(activeConstellation.id)}
              crawler={resolveCapabilityBundle(activeConstellation.id).crawler}
              onCommitCrawler={(next) =>
                handleCommitChatCrawler(activeConstellation.id, next)
              }
            />
          ), Boolean(activeData?.chatType === "galaxy" && activeGalaxySession))}
          </div>
        </div>
        )}
      </div>

      <ChatFinderOverlay
        open={chatFinderOpen && appView === "chat" && Boolean(activeData)}
        onClose={closeChatFinder}
        chats={finderChats}
        activeChatId={activeChat}
        projectName={getProjectNameById(activeData?.projectId, homeProjects) || "this Project"}
        onOpenChat={(chatId) => {
          setChatFinderOpen(false);
          whenUnsavedNavigationAllows(() => activateChat(chatId));
        }}
        onOpenAllChats={() => {
          setChatFinderOpen(false);
          const projectId = activeData?.projectId;
          if (projectId) whenUnsavedNavigationAllows(() => handleOpenChatsList(projectId));
        }}
      />
      {pendingDeleteChatId ? (() => {
        const target = chats.find((c) => c.id === pendingDeleteChatId);
        const name = target?.label ?? "this chat";
        return (
          <DeleteChatDialog
            open
            entityName={name}
            onClose={() => setPendingDeleteChatId(null)}
            onDelete={() => {
              handleDeleteChat(pendingDeleteChatId);
              if (refinedChatUx) restoreFocusAfterRemoval();
            }}
          />
        );
      })() : null}
      {pendingAskDeleteId ? (() => {
        const target = sidebarAskLuxia.conversations.find((conversation) => conversation.id === pendingAskDeleteId);
        return (
          <DeleteChatDialog
            open
            entityName={target?.title ?? "this conversation"}
            entityType="conversation"
            onClose={() => setPendingAskDeleteId(null)}
            onDelete={() => {
              deleteLuxiaAiConversation(prototypeUserId, pendingAskDeleteId);
              toast("Conversation deleted", { id: "luxia-ask-deleted" });
              restoreFocusAfterRemoval();
            }}
          />
        );
      })() : null}
      {sidebarRename ? (
        <LuxiaAiRenameDialog
          open
          autoFocus
          title={sidebarRename.kind === "project" ? "Rename Project" : sidebarRename.kind === "chat" ? "Rename chat" : sidebarRename.kind === "dashboard" ? "Rename Dashboard" : "Rename conversation"}
          value={sidebarRename.value}
          error={sidebarRename.error}
          onChange={(value) => setSidebarRename((current) => (current ? { ...current, value, error: null } : current))}
          onCancel={() => setSidebarRename(null)}
          onConfirm={() => {
            const { kind, id, value } = sidebarRename;
            const name = value.trim();
            if (!name) return;
            if (kind === "project") {
              if (!userCanConfigureProject(id)) { toast.error(PROJECT_ACTION_DENIED_MESSAGE); setSidebarRename(null); return; }
              handleRenameProject(id, name);
            } else if (kind === "ask") {
              renameLuxiaAiConversation(prototypeUserId, id, name);
            } else if (kind === "dashboard") {
              const dashboard = getProjectDashboard(id);
              if (!dashboard || !canRenameDashboard({ projectRole: projectRoleFor(dashboard.projectId), dashboardOwnerId: dashboard.createdByUserId, currentUserId: prototypeUserId })) { toast.error(PROJECT_ACTION_DENIED_MESSAGE); setSidebarRename(null); return; }
              renameProjectDashboard(id, name);
            } else {
              const error = renameChat(id, name);
              if (error) { setSidebarRename((current) => (current ? { ...current, error } : current)); return; }
            }
            setSidebarRename(null);
          }}
        />
      ) : null}
      {pendingBulkConversationDelete ? (() => { // one confirmation for chats and Ask Luxia conversations together
        const n = pendingBulkConversationDelete.keys.length;
        return (
          <DeleteChatDialog
            open
            entityName={`${n} ${n === 1 ? "conversation" : "conversations"}`}
            title={`Delete ${n} ${n === 1 ? "conversation" : "conversations"}?`}
            description={<p>This action cannot be undone.</p>}
            confirmLabel="Delete"
            onClose={() => setPendingBulkConversationDelete(null)}
            onDelete={() => {
              const { keys, done } = pendingBulkConversationDelete;
              const askIds = keys.filter((key) => key.startsWith("ask:")).map((key) => key.slice(4));
              const chatIds = keys.filter((key) => key.startsWith("chat:")).map((key) => key.slice(5)).filter((id) => canDeleteChat(id));
              const blocked = keys.filter((key) => key.startsWith("chat:") && !chatIds.includes(key.slice(5)));
              const failedChats = chatIds.length ? handleDeleteChats(chatIds) : [];
              if (askIds.length) deleteLuxiaAiConversations(prototypeUserId, askIds);
              const failed = [...blocked, ...failedChats.map((id) => `chat:${id}`)];
              const deleted = keys.length - failed.length;
              if (deleted > 0) toast(`${deleted} ${deleted === 1 ? "conversation" : "conversations"} deleted`, { id: "chats-bulk-deleted" });
              if (failed.length > 0) toast.error(`${failed.length} ${failed.length === 1 ? "conversation" : "conversations"} couldn't be deleted`, { id: "chats-bulk-failed" });
              done(failed);
            }}
          />
        );
      })() : null}
      {pendingBulkDashboardDelete ? (() => { // Dashboards: each checked again against the Dashboard rules
        const n = pendingBulkDashboardDelete.ids.length;
        return (
          <DeleteChatDialog
            open
            entityName={`${n} ${n === 1 ? "Dashboard" : "Dashboards"}`}
            title={`Delete ${n} ${n === 1 ? "Dashboard" : "Dashboards"}?`}
            description={<p>Saved outputs stay in the Project. This action cannot be undone.</p>}
            confirmLabel="Delete"
            onClose={() => setPendingBulkDashboardDelete(null)}
            onDelete={() => {
              const { ids, done } = pendingBulkDashboardDelete;
              const failed = ids.filter((id) => {
                const dashboard = getProjectDashboard(id);
                if (!dashboard || !canDeleteDashboard({ projectRole: projectRoleFor(dashboard.projectId), dashboardOwnerId: dashboard.createdByUserId, currentUserId: prototypeUserId })) return true;
                return !deleteProjectDashboard(id);
              });
              const deleted = ids.length - failed.length;
              if (deleted > 0) toast(`${deleted} ${deleted === 1 ? "Dashboard" : "Dashboards"} deleted`, { id: "dashboards-bulk-deleted" });
              if (failed.length > 0) toast.error(PROJECT_ACTION_DENIED_MESSAGE, { id: "dashboards-bulk-failed" });
              done(failed);
            }}
          />
        );
      })() : null}
      {pendingBulkConstellationDelete ? (() => { // Constellations: Owner / Manager only (guardConstellationDelete)
        const n = pendingBulkConstellationDelete.ids.length;
        const names = pendingBulkConstellationDelete.ids.map((id) => allConstellations.find((item) => item.id === id)?.label).filter(Boolean).join(", ");
        return (
          <DeleteChatDialog
            open
            entityName={`${n} ${n === 1 ? "Constellation" : "Constellations"}`}
            title={`Delete ${n} ${n === 1 ? "Constellation" : "Constellations"}?`}
            // The approved Constellation delete wording (Settings page), for one or several.
            description={<p>{names}. {n === 1 ? DESTRUCTIVE_CONFIRM.constellationDelete.description : "This permanently removes the Constellations and their configuration. Connected Data Sources will not be deleted."}</p>}
            confirmLabel="Delete"
            onClose={() => setPendingBulkConstellationDelete(null)}
            onDelete={() => {
              const { projectId, ids, done } = pendingBulkConstellationDelete;
              if (!guardConstellationDelete(projectId)) { done(ids); return; }
              removeConstellations(projectId, ids);
              if ((appView === "constellation-settings" || appView === "constellation-create") && settingsConstellationId && ids.includes(settingsConstellationId)) handleOpenConstellationsList(projectId);
              toast(`${ids.length} ${ids.length === 1 ? "Constellation" : "Constellations"} deleted`, { id: "constellations-bulk-deleted" });
              done([]);
            }}
          />
        );
      })() : null}
      {pendingBulkProjectDelete ? (() => { // Projects: only those this user may delete (Project Owner) are ever sent
        const n = pendingBulkProjectDelete.ids.length;
        const names = pendingBulkProjectDelete.ids.map((id) => homeProjects.find((project) => project.id === id)?.name).filter(Boolean).join(", ");
        return (
          <DeleteChatDialog
            open
            entityName={`${n} ${n === 1 ? "Project" : "Projects"}`}
            title={`Delete ${n} ${n === 1 ? "Project" : "Projects"}?`}
            description={<>
              <p>{names}. Their chats, Constellations and settings are deleted too. This action cannot be undone.</p>
              {pendingBulkProjectDelete.skipped.length ? <p className="mt-2">{pendingBulkProjectDelete.skipped.length} selected {pendingBulkProjectDelete.skipped.length === 1 ? "Project stays" : "Projects stay"}: only a Project Owner can delete a Project.</p> : null}
            </>}
            confirmLabel="Delete"
            onClose={() => setPendingBulkProjectDelete(null)}
            onDelete={() => {
              const { ids, skipped, done } = pendingBulkProjectDelete;
              const failed = ids.filter((id) => !userCanDeleteProject(id));
              const deletedIds = ids.filter((id) => !failed.includes(id));
              deletedIds.forEach((id) => handleDeleteProject(id));
              // One pin update for the whole selection (each single delete reads the same pin list).
              const nextPins = pinnedProjectIds.filter((id) => !deletedIds.includes(id));
              setPinnedProjectIds(nextPins);
              writePinnedProjectIds(prototypeUserId, nextPins);
              const deleted = ids.length - failed.length;
              if (deleted > 0) toast(`${deleted} ${deleted === 1 ? "Project" : "Projects"} deleted`, { id: "projects-bulk-deleted" });
              if (failed.length > 0) toast.error(PROJECT_ACTION_DENIED_MESSAGE, { id: "projects-bulk-failed" });
              done([...failed, ...skipped]);
            }}
          />
        );
      })() : null}
      {pendingBulkChatDelete ? ( // [chats bulk delete] one confirmation for the whole selection (Cancel focused first)
        <DeleteChatDialog
          open
          entityName={`${pendingBulkChatDelete.ids.length} ${pendingBulkChatDelete.ids.length === 1 ? "conversation" : "conversations"}`}
          title={`Delete ${pendingBulkChatDelete.ids.length} ${pendingBulkChatDelete.ids.length === 1 ? "conversation" : "conversations"}?`}
          description={<p>This action cannot be undone.</p>}
          confirmLabel="Delete"
          onClose={() => setPendingBulkChatDelete(null)}
          onDelete={() => {
            const { ids, done } = pendingBulkChatDelete;
            const failed = handleDeleteChats(ids);
            const deleted = ids.length - failed.length;
            if (deleted > 0) toast(`${deleted} ${deleted === 1 ? "conversation" : "conversations"} deleted`, { id: "chats-bulk-deleted" });
            if (failed.length > 0) toast.error(`${failed.length} ${failed.length === 1 ? "conversation" : "conversations"} couldn't be deleted`, { id: "chats-bulk-failed" });
            done(failed);
          }}
        />
      ) : null}
      {showNewChatModal && (
        <NewChatModal
          onCreate={(payload: NewChatPayload, draftOverride?: string) => whenUnsavedNavigationAllows(() => handleNewChatCreate(payload, draftOverride))}
          onClose={() => {
            setShowNewChatModal(false);
            setPendingNewChat(null);
          }}
          lockedProjectId={newChatLockedProjectId}
          question={newChatQuestion}
          constellations={allConstellations.filter((item) =>
            workingAccessibleOverviewConstellations.some((entry) => entry.id === item.id),
          )}
          projects={homeProjectsAsSelectOptions(accessibleHomeProjects)}
        />
      )}
      {showNewProjectModal && (
        <NewProjectModal
          open={showNewProjectModal}
          onClose={() => setShowNewProjectModal(false)}
          onCreate={handleCreateProject}
        />
      )}
      <AlertDialog
        open={Boolean(constellationAccessBlock)}
        onOpenChange={(open) => !open && setConstellationAccessBlock(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Constellation unavailable</AlertDialogTitle>
            <AlertDialogDescription>
              {constellationAccessBlock?.reason
                ?? "You need Use access to every connected Data Source before you can use this Constellation."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            {constellationAccessBlock ? (
              <AlertDialogAction
                onClick={() => {
                  const { projectId, constellationId } = constellationAccessBlock;
                  setConstellationAccessBlock(null);
                  // Access tab explains membership; it is not a Request Access workflow.
                  handleOpenConstellationSettings(projectId, constellationId, "access");
                }}
              >
                View access details
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={Boolean(galaxyAccessBlock)}
        onOpenChange={(open) => !open && setGalaxyAccessBlock(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              No accessible Constellations are currently available in this Project.
            </AlertDialogTitle>
            <AlertDialogDescription>
              {galaxyAccessBlock?.reason
                ?? "You need Use access to every connected Data Source before Galaxy can use a Constellation."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            {galaxyAccessBlock ? (
              <AlertDialogAction
                onClick={() => {
                  const { projectId } = galaxyAccessBlock;
                  setGalaxyAccessBlock(null);
                  const projectConstellations = getProjectConstellations(
                    projectId,
                    allConstellations,
                  );
                  const first = projectConstellations[0];
                  if (first) {
                    handleOpenConstellationSettings(projectId, first.id, "access");
                    return;
                  }
                  handleOpenProjectMembers(projectId);
                }}
              >
                View access details
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <NewDataSourceFlow
        open={dataSourceCreationOpen}
        currentUserId={prototypeUserId}
        allowOrganizational={canCreateOrganizationalDataSource(prototypeUserId)}
        existingSources={dataSourcesState}
        returnContext={{ kind: "library" }}
        onOpenChange={setDataSourceCreationOpen}
        onCreated={(source, _returnContext, options) => {
          setDataSourcesState((prev) => {
            if (prev.some((item) => item.id === source.id)) return prev;
            return [...prev, source];
          });
          if (!options?.openSettings) {
            toast.success(`Created ${source.name}`);
          }
          if (options?.openSettings) {
            // Pass the just-created row so access check does not race setState.
            handleOpenDataSourceSettings(source.id, { createdSource: source });
            return;
          }
          if (appView !== "data-sources") {
            handleOpenDataSources();
          }
        }}
        eligibleProjects={dataSourceConstellationHandoff.projects}
        onCreateConstellationFromSource={handleRequestCreateConstellationFromSource}
      />
      <CreateConstellationFromDataSourceDialog
        open={dataSourceHandoff?.kind === "create"}
        sourceName={dataSourceHandoffSource?.name ?? "this Data Source"}
        projects={dataSourceConstellationHandoff.projects}
        onOpenChange={(open) => {
          if (!open) setDataSourceHandoff(null);
        }}
        onConfirm={(projectId) => {
          if (!dataSourceHandoff) return;
          const sourceId = dataSourceHandoff.sourceId;
          setDataSourceHandoff(null);
          handleOpenConstellationCreate(projectId, { existingDataSourceId: sourceId });
        }}
      />
      <ConnectDataSourceToConstellationDialog
        open={dataSourceHandoff?.kind === "connect"}
        sourceId={dataSourceHandoff?.sourceId ?? ""}
        sourceName={dataSourceHandoffSource?.name ?? "this Data Source"}
        constellations={dataSourceConstellationHandoff.constellations}
        onOpenChange={(open) => {
          if (!open) setDataSourceHandoff(null);
        }}
        onConfirm={(constellationId) => {
          if (!dataSourceHandoff) return;
          handleAddConstellationDataSource(constellationId, dataSourceHandoff.sourceId);
          setDataSourceHandoff(null);
        }}
      />
      <InviteOrganizationUserDialog
        open={inviteOrganizationUserOpen}
        onOpenChange={setInviteOrganizationUserOpen}
        projects={homeProjects.map((project) => ({
          id: project.id,
          name: project.name,
        }))}
        accessLevels={accessLevelsState}
        existingEmails={organizationUsersState.map((user) => user.email)}
        onInvite={handleInviteOrganizationUser}
      />
      <CreateVidgetDialog
        open={createVidgetOpen}
        onOpenChange={setCreateVidgetOpen}
        projectName={
          createVidgetProjectId
            ? getProjectNameById(createVidgetProjectId, homeProjects)
            : ""
        }
        galaxyId={(() => {
          if (!createVidgetProjectId) return null;
          const project = homeProjects.find((entry) => entry.id === createVidgetProjectId);
          if (project?.galaxyId) return project.galaxyId;
          return findGalaxyChatForProject(
            createVidgetProjectId,
            chats,
            homeProjects,
          )?.id ?? null;
        })()}
        galaxyName={(() => {
          if (!createVidgetProjectId) return "";
          const galaxyChat = findGalaxyChatForProject(
            createVidgetProjectId,
            chats,
            homeProjects,
          );
          if (galaxyChat) return galaxyNameById[galaxyChat.id] ?? galaxyChat.label;
          return getProjectNameById(createVidgetProjectId, homeProjects);
        })()}
        constellations={
          createVidgetProjectId
            ? allConstellations
              .filter((item) => item.projectId === createVidgetProjectId)
              .map((item) => ({
                id: item.id,
                name: item.label,
                type: item.type,
                description: item.description,
              }))
            : []
        }
        sourcePreset={createVidgetPreset}
        onCreate={handleCreateVidgetSubmit}
      />
      <Toaster richColors closeButton position="top-right" />
      <CoreUxPreviewBanner
        contentLeft={isWorkspaceSidebar() ? leftNavWidth : 0}
        demo={{
          onRestart: restartFirstTimeDemo,
          returnName: demoReturnUserId ? organizationUsersState.find((user) => user.id === demoReturnUserId)?.name ?? "original user" : null,
          onReturn: returnFromFirstTimeDemo,
        }}
      />
      {coreUxPreview ? <GuidedStepLayer /> : null}
      <ProjectAssistantHost
        projectId={contextProjectId}
        projectName={contextProjectLabel ?? "Project"}
        constellations={projectAssistantConstellations}
        // Ask Navigator helps navigate a Project (Project Overview and other Project pages);
        // it is not offered inside the Chat environment (Constellation or Galaxy Chat).
        // Simplified Core UX preview: not over Create Constellation, where the floating button sat on
        // top of the form's Continue / Create action.
        // Refined R: not offered while the Project has no knowledge it could answer from.
        visible={showProjectContext && appView !== "chat" && !(coreUxPreview && appView === "constellation-create")
          && !(coreUxPreview && isExpertLayout() && projectAssistantConstellations.length === 0)}
        open={projectAssistantOpen}
        onOpenChange={setProjectAssistantOpen}
        messages={projectAssistantMessages}
        onMessagesChange={(next) => {
          if (!contextProjectId) return;
          setProjectAssistantSessions((prev) => ({
            ...prev,
            [contextProjectId]: next,
          }));
        }}
      />
      <ProjectManageDialogs
        mode={projectManageMode}
        project={
          projectManageId
            ? homeProjects.find((project) => project.id === projectManageId) ?? null
            : null
        }
        onClose={closeProjectManageDialogs}
        onEditDetails={handleEditProjectDetails}
        onArchive={handleArchiveProject}
        onDelete={handleDeleteProject}
      />
      {prototypeUser ? (
        <LuxiaSettingsDialog
          open={accountSettingsOpen}
          onOpenChange={(open) => {
            if (!open) handleCloseAccountSettings();
            else setAccountSettingsOpen(true);
          }}
          user={prototypeUser}
          activeSection={accountSettingsSection}
          onSectionChange={handleAccountSettingsSectionChange}
          canViewOrganizationAnalytics={canViewOrganizationAnalytics(prototypeUserId)}
          privateDataSourceCount={privateDataSourceCountForUser}
          memberSummary={organizationMemberSummary}
          accessLevelCount={accessLevelsState.length}
          organizationalDataSourceCount={organizationalDataSourceCount}
          usageMetrics={organizationUsageMetrics}
          directoryUsers={organizationUsersState}
          vidgets={vidgetsState}
          onOpenDataSources={handleSettingsOpenDataSources}
          onOpenUsers={handleSettingsOpenUsers}
          onOpenAccessLevels={handleSettingsOpenAccessLevels}
          onUpdateProfile={handleUpdateProfile}
          onUpdateProfileMfa={handleUpdateProfileMfa}
        />
      ) : null}
    </div>
  );
}
