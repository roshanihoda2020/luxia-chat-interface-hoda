import { useEffect, useMemo, useState } from "react";
import { fallbackGalaxyName } from "@/app/features/home/homeBuilder";
import type { HomeProjectCard } from "@/app/features/project/types";
import {
  resolveVidgetSourceDisplay,
  type VidgetRecord,
} from "@/app/features/vidgets";
import { VIDGET_CHANNEL_LABELS, VIDGET_STATUS_LABELS } from "@/app/features/vidgets/types";
import { getProjectActivity, getProjectDashboardOutputs } from "./data";
import { listProjectDashboards, useProjectDashboards } from "./projectDashboardStore";
import type { ActivityNavigationContext } from "./activityNavigation";
import { openProjectActivity } from "./activityNavigation";
import { ProjectHeader, ProjectNotFoundState } from "./ProjectHeader";
import { ProjectOverviewTiles } from "./ProjectOverviewTiles";
import type {
  ProjectActivityItem,
  ProjectOverviewBrowseMode,
  ProjectOverviewChat,
  ProjectOverviewConstellation,
  ProjectWidgetItem,
} from "./types";

export interface ProjectOverviewPageProps {
  projectId: string | null;
  projects: HomeProjectCard[];
  galaxyNameById: Record<string, string>;
  galaxyInstructionById?: Record<string, string>;
  chats: ProjectOverviewChat[];
  constellations: ProjectOverviewConstellation[];
  vidgets?: VidgetRecord[];
  initialBrowseMode?: ProjectOverviewBrowseMode;
  onNavigateHome: () => void;
  onViewProjects: () => void;
  onOpenGalaxy: (projectId: string) => void;
  onOpenGalaxySettings: (projectId: string) => void;
  onOpenChat: (chatId: string) => void;
  onOpenConstellation: (projectId: string, constellationId: string) => void;
  onOpenConstellationSettings?: (projectId: string, constellationId: string) => void;
  onViewAllConstellations?: (projectId: string) => void;
  onViewAllChats?: (projectId: string) => void;
  onNewChat: (projectId: string) => void;
  onAddConstellation?: (projectId: string, name: string, type: "database" | "csv" | "pdf") => void;
  /** Project › Dashboards (a named Dashboard when `dashboardId` is given). */
  onOpenDashboard?: (projectId: string, dashboardId?: string | null) => void;
  /** Project › All Outputs. */
  onOpenAllOutputs?: (projectId: string) => void;
  onOpenDashboardOutput?: (projectId: string, outputId: string) => void;
  onOpenVirtualAssistant?: (projectId: string, vidgetId: string) => void;
  onViewAllActivity?: (projectId: string) => void;
  activityNavigationContext?: ActivityNavigationContext;
  onViewAllVidgets?: (projectId: string) => void;
  onCreateVidget?: (projectId: string) => void;
  onCreateVidgetFromGalaxy?: (projectId: string) => void;
  canManageVidgets?: (projectId: string) => boolean;
  onAskProjectAssistant?: (projectId: string) => void;
  onBrowseModeChange?: (mode: ProjectOverviewBrowseMode) => void;
  onRenameProject?: (projectId: string, name: string) => void;
  onEditProject?: (projectId: string) => void;
  onArchiveProject?: (projectId: string) => void;
  onDeleteProject?: (projectId: string) => void;
  /**
   * For every user and Project: the page's
   * main actions (Add Constellation, New Chat) move to the header, as on other Luxia pages; the
   * Overview reads Navigator → Galaxy → Constellations and Chats → Outputs → Vidgets → Activity;
   * empty states say what is actually the case.
   */
  coreUx?: {
    /** Every non-archived Constellation of the Project, whether or not this user can use it. */
    totalConstellations: number;
  };
}

const DESIGNED_BROWSE_MODES: ProjectOverviewBrowseMode[] = ["overview"];

export function ProjectOverviewPage({
  projectId,
  projects,
  galaxyNameById,
  galaxyInstructionById,
  chats,
  constellations,
  initialBrowseMode = "overview",
  onNavigateHome,
  onViewProjects,
  onOpenGalaxy,
  onOpenGalaxySettings,
  onOpenChat,
  onOpenConstellation,
  onNewChat,
  onAddConstellation,
  onOpenDashboard,
  onOpenAllOutputs,
  onOpenDashboardOutput,
  onBrowseModeChange,
  onRenameProject,
  onEditProject,
  onArchiveProject,
  onDeleteProject,
  onOpenConstellationSettings,
  onViewAllConstellations,
  onViewAllChats,
  onOpenVirtualAssistant,
  onViewAllActivity,
  onViewAllVidgets,
  activityNavigationContext,
  onCreateVidget,
  onCreateVidgetFromGalaxy,
  canManageVidgets,
  onAskProjectAssistant,
  vidgets = [],
  coreUx,
}: ProjectOverviewPageProps) {
  // The Overview as fixed Home tiles. Without it, the original Overview.
  // Expert layout corrections.
  const [browseMode, setBrowseMode] = useState<ProjectOverviewBrowseMode>(
    DESIGNED_BROWSE_MODES.includes(initialBrowseMode) ? initialBrowseMode : "overview",
  );

  useEffect(() => {
    const next = DESIGNED_BROWSE_MODES.includes(initialBrowseMode)
      ? initialBrowseMode
      : "overview";
    setBrowseMode(next);
    if (next !== initialBrowseMode) {
      onBrowseModeChange?.(next);
    }
  }, [projectId, initialBrowseMode, onBrowseModeChange]);

  useEffect(() => {
    if (!DESIGNED_BROWSE_MODES.includes(browseMode)) {
      setBrowseMode("overview");
      onBrowseModeChange?.("overview");
    }
  }, [browseMode, onBrowseModeChange]);

  const project = useMemo(
    () => (projectId ? projects.find((entry) => entry.id === projectId) ?? null : null),
    [projectId, projects],
  );

  const projectChats = useMemo(
    () =>
      (projectId ? chats.filter((chat) => chat.projectId === projectId) : [])
        .slice()
        .sort((a, b) => b.lastOpenedTimestamp - a.lastOpenedTimestamp),
    [chats, projectId],
  );

  const projectConstellations = useMemo(
    () => (projectId ? constellations.filter((item) => item.projectId === projectId) : []),
    [constellations, projectId],
  );

  const activity = useMemo(
    () => (projectId ? getProjectActivity(projectId) : []),
    [projectId],
  );
  // Re-render when Dashboards change (the outputs module shows their count).
  useProjectDashboards();
  const dashboardOutputs = useMemo(
    () => (projectId ? getProjectDashboardOutputs(projectId) : []),
    [projectId],
  );
  const widgets = useMemo((): ProjectWidgetItem[] => {
    if (!projectId || !project) return [];
    const galaxyName =
      galaxyNameById[project.galaxyId]
      ?? null;
    return vidgets
      .filter((item) => item.projectId === projectId)
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((item) => {
        const constellation = item.constellationId
          ? projectConstellations.find((entry) => entry.id === item.constellationId)
          : undefined;
        const source = resolveVidgetSourceDisplay(item, {
          projectGalaxyId: project.galaxyId,
          galaxyName,
          constellation: constellation
            ? {
                id: constellation.id,
                projectId: constellation.projectId,
                name: constellation.label,
              }
            : item.constellationId
              ? null
              : undefined,
          projectConstellations: projectConstellations.map((entry) => ({
            id: entry.id,
            projectId: entry.projectId,
            name: entry.label,
          })),
        });
        return {
          id: item.id,
          projectId: item.projectId,
          name: item.name,
          channel: item.channel,
          channelLabel: VIDGET_CHANNEL_LABELS[item.channel],
          sourceType: item.sourceType,
          sourceLabel: source.label,
          statusLabel: VIDGET_STATUS_LABELS[item.status],
          sourceAvailable: source.available,
          updatedAt: item.updatedAt,
        };
      });
  }, [projectId, project, vidgets, galaxyNameById, projectConstellations]);

  if (!projectId || !project) {
    return (
      <ProjectNotFoundState
        onBackHome={onNavigateHome}
        onViewProjects={onViewProjects}
      />
    );
  }

  const resolvedProject = project;

  function handleActivityOpen(item: ProjectActivityItem) {
    if (!activityNavigationContext) return;
    openProjectActivity(item, activityNavigationContext, {
      onOpenChat,
      onOpenConstellation,
      onOpenDashboard: (projectId, dashboardId) => onOpenDashboard?.(projectId, dashboardId ?? null),
      onOpenDashboardOutput: (projectId, outputId) =>
        onOpenDashboardOutput?.(projectId, outputId),
      onOpenVidget: (projectId, vidgetId) =>
        onOpenVirtualAssistant?.(projectId, vidgetId),
      onOpenGalaxy,
      onOpenGalaxySettings,
    });
  }

  const resolvedActivityContext = activityNavigationContext ?? {
    projectId: resolvedProject.id,
    chatIds: new Set(projectChats.map((chat) => chat.id)),
    constellationIds: new Set(projectConstellations.map((item) => item.id)),
    outputIds: new Set(dashboardOutputs.map((item) => item.id)),
    vidgetIds: new Set(widgets.map((item) => item.id)),
    hasGalaxy: Boolean(resolvedProject.galaxyId),
  };

  // No header shortcuts: each container carries its own action. An empty Constellations container is
  // itself the way to add one (for users who may).
  const addConstellation = onAddConstellation
    ? () => onAddConstellation(resolvedProject.id, "Constellation name", "database")
    : undefined;

  const projectRef = resolvedProject.id;
  const canCreateVidget = canManageVidgets?.(projectRef) ?? false;
  return (
    <>
      <ProjectHeader
        project={resolvedProject}
        onNavigateHome={onNavigateHome}
        // Expert layout: rename only for users who may rename (App passes the handler only then).
        onRenameProject={(onRenameProject ? (name) => onRenameProject(projectRef, name) : undefined)}
        onEditProject={onEditProject}
        onArchiveProject={onArchiveProject}
        onDeleteProject={onDeleteProject}
      />
      <ProjectOverviewTiles
        project={resolvedProject}
        galaxyName={galaxyNameById[resolvedProject.galaxyId] ?? fallbackGalaxyName(resolvedProject.galaxyId, resolvedProject.name)}
        chats={projectChats}
        constellations={projectConstellations}
        totalConstellations={Math.max(
          coreUx?.totalConstellations ?? resolvedProject.constellationCount,
          projectConstellations.length,
        )}
        outputs={dashboardOutputs}
        dashboardCount={listProjectDashboards(projectRef).length}
        vidgets={widgets}
        activity={activity}
        activityContext={resolvedActivityContext}
        galaxyInstruction={resolvedProject.galaxyId ? galaxyInstructionById?.[resolvedProject.galaxyId] : undefined}
        onAskProject={onAskProjectAssistant ? () => onAskProjectAssistant(projectRef) : undefined}
        onOpenGalaxy={() => onOpenGalaxy(projectRef)}
        onOpenGalaxySettings={() => onOpenGalaxySettings(projectRef)}
        onCreateVidgetFromGalaxy={canCreateVidget && onCreateVidgetFromGalaxy ? () => onCreateVidgetFromGalaxy(projectRef) : undefined}
        onOpenConstellation={(constellationId) => onOpenConstellation(projectRef, constellationId)}
        onOpenConstellationSettings={(constellationId) =>
          (onOpenConstellationSettings ?? onOpenConstellation)(projectRef, constellationId)}
        onViewAllConstellations={onViewAllConstellations ? () => onViewAllConstellations(projectRef) : undefined}
        onAddConstellation={addConstellation}
        onOpenChat={onOpenChat}
        onViewAllChats={onViewAllChats ? () => onViewAllChats(projectRef) : undefined}
        onNewChat={() => onNewChat(projectRef)}
        onOpenDashboards={onOpenDashboard ? () => onOpenDashboard(projectRef, null) : undefined}
        onOpenAllOutputs={onOpenAllOutputs ? () => onOpenAllOutputs(projectRef) : undefined}
        onOpenOutput={onOpenDashboardOutput ? (outputId) => onOpenDashboardOutput(projectRef, outputId) : undefined}
        onViewAllVidgets={onViewAllVidgets ? () => onViewAllVidgets(projectRef) : undefined}
        onCreateVidget={canCreateVidget && onCreateVidget ? () => onCreateVidget(projectRef) : undefined}
        onOpenVidget={onOpenVirtualAssistant ? (vidgetId) => onOpenVirtualAssistant(projectRef, vidgetId) : undefined}
        onOpenActivity={handleActivityOpen}
        onViewAllActivity={onViewAllActivity ? () => onViewAllActivity(projectRef) : undefined}
      />
    </>
  );
}
