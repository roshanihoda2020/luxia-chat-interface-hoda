import { useEffect, useRef, type ReactNode } from "react";
import { Clock3, Plus, Users } from "lucide-react";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaVirtualAssistantIcon,
} from "@/assets/icons";
import { canEditGalaxySettings } from "@/app/features/permissions/accessGuards";
import type { HomeProjectCard } from "@/app/features/project/types";
import { formatHomeChatActivity } from "@/app/features/home/homeBuilder/chatActivity";
import { ChatsCollectionHomeTile, type HomeChatTileItem } from "@/app/features/home/homeBuilder/ChatHomeTiles";
import { CollectionHomeTile, type HomeCollectionItem } from "@/app/features/home/homeBuilder/CollectionHomeTile";
import { DashboardBoardArt } from "@/app/features/home/homeBuilder/DashboardHomeTiles";
import { GalaxyHomeTile, type HomeGalaxyTileItem } from "@/app/features/home/homeBuilder/GalaxyHomeTiles";
import { HomeTileSectionHeader, type HomeTileSection } from "@/app/features/home/homeBuilder/HomeTileSectionHeader";
import {
  HomeTileFacts,
  HomeTileOverline,
  HomeTileSurface,
  HomeTileSurfaceProvider,
  HomeTileText,
} from "@/app/features/home/homeBuilder/HomeTileSurface";
import {
  ConstellationHomeTile,
  ConstellationsArt,
  ConstellationsCollectionHomeTile,
  type HomeConstellationTileItem,
} from "@/app/features/home/homeBuilder/KnowledgeHomeTiles";
import { VidgetHomeTile, VidgetsCollectionHomeTile, type HomeVidgetTileItem } from "@/app/features/home/homeBuilder/ToolHomeTile";
import {
  GlyphChip,
  HomeTileOutlineAction,
  HomeTileSmallAction,
  OpenCue,
  OutputThumb,
  homeTileTitleStyle,
  knowledgeKindOf,
  plural,
} from "@/app/features/home/homeBuilder/homeTileVisuals";
import type { HomeTileSurfaceStyle } from "@/app/features/home/homeBuilder/types";
import { ProjectNavigatorIcon } from "@/app/features/project-assistant/ProjectNavigatorIcon";
import { reportInlineNavigatorVisible } from "@/app/features/project-assistant/inlineNavigatorEntry";
import { galaxyHeliosCapabilityCount } from "@/app/features/galaxy-settings/data";
import { GALAXY_DEFAULT_INSTRUCTION } from "@/app/features/galaxy/constants";
import type { ActivityNavigationContext } from "./activityNavigation";
import { activityHasDestination } from "./activityNavigation";
import { outputTypeLabel } from "./DashboardOutputPreviews";
import type {
  ProjectActivityItem,
  ProjectActivityType,
  ProjectDashboardOutput,
  ProjectOverviewChat,
  ProjectOverviewConstellation,
  ProjectWidgetItem,
} from "./types";

/**
 * Project Overview (Simplified Core UX preview): the Home tile components in a fixed composition
 * (no Home Builder controls), each family shown with the variant its content calls for. Every action
 * is a handler the Overview already receives; an absent handler means the user may not perform it.
 */
export interface ProjectOverviewTilesProps {
  project: HomeProjectCard;
  chats: ProjectOverviewChat[];
  /** Constellations of this Project the user can use. */
  constellations: ProjectOverviewConstellation[];
  /** Every non-archived Constellation of the Project, usable by this user or not. */
  totalConstellations: number;
  outputs: ProjectDashboardOutput[];
  dashboardCount: number;
  vidgets: ProjectWidgetItem[];
  activity: ProjectActivityItem[];
  activityContext: ActivityNavigationContext;
  galaxyInstruction?: string;
  onAskProject?: () => void;
  onOpenGalaxy: () => void;
  onOpenGalaxySettings: () => void;
  onCreateVidgetFromGalaxy?: () => void;
  onOpenConstellation: (constellationId: string) => void;
  onOpenConstellationSettings: (constellationId: string) => void;
  onViewAllConstellations?: () => void;
  onAddConstellation?: () => void;
  onOpenChat: (chatId: string) => void;
  onViewAllChats?: () => void;
  onNewChat: () => void;
  onOpenDashboards?: () => void;
  onOpenAllOutputs?: () => void;
  onOpenOutput?: (outputId: string) => void;
  onViewAllVidgets?: () => void;
  onCreateVidget?: () => void;
  onOpenVidget?: (vidgetId: string) => void;
  onOpenActivity: (item: ProjectActivityItem) => void;
  onViewAllActivity?: () => void;
}

const SECTION_ICON = 22;

const SECTIONS = {
  navigator: { title: "Project Navigator", icon: <ProjectNavigatorIcon size={SECTION_ICON} /> },
  galaxy: { title: "Galaxy", icon: <LuxiaGalaxyIcon size={SECTION_ICON} color="currentColor" /> },
  constellations: {
    title: "Constellations",
    subtitle: "The knowledge this Project answers from.",
    shortSubtitle: "This Project's knowledge.",
    icon: <LuxiaConstellationIcon size={SECTION_ICON} color="currentColor" />,
  },
  constellation: { title: "Constellation", icon: <LuxiaConstellationIcon size={SECTION_ICON} color="currentColor" /> },
  chats: {
    title: "Chats",
    subtitle: "Most recently opened first.",
    icon: <LuxiaChatIcon size={SECTION_ICON} color="currentColor" />,
  },
  outputs: {
    title: "Outputs & Dashboards",
    subtitle: "Charts, tables and reports saved from this Project's Chats.",
    shortSubtitle: "Saved from Chats.",
    icon: <LuxiaDashboardIcon size={SECTION_ICON} color="currentColor" />,
  },
  vidgets: {
    title: "Vidgets",
    subtitle: "Customer-facing assistants built on this Project.",
    shortSubtitle: "Customer-facing assistants.",
    icon: <LuxiaVirtualAssistantIcon size={SECTION_ICON} color="currentColor" />,
  },
  vidget: { title: "Vidget", icon: <LuxiaVirtualAssistantIcon size={SECTION_ICON} color="currentColor" /> },
  activity: {
    title: "Recent activity",
    subtitle: "Latest changes in this Project.",
    icon: <Clock3 size={SECTION_ICON} strokeWidth={1.75} />,
  },
} satisfies Record<string, HomeTileSection>;

type SectionKey = keyof typeof SECTIONS;

/**
 * One fixed tile: the Home section heading (with the section's own actions at its end) above a Home
 * tile. Collections sit on Home's layered collection surface, in its content-height form; a tile for
 * one item uses the family label, as on Home.
 */
function OverviewTile({
  section,
  surface = "default",
  layered = false,
  individual = false,
  actions,
  galaxyState,
  className = "",
  children,
}: {
  /** The Galaxy's readiness, for guidance and checks ("not-ready" without usable knowledge). */
  galaxyState?: "not-ready";
  section: SectionKey;
  surface?: HomeTileSurfaceStyle;
  layered?: boolean;
  individual?: boolean;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const headingId = `project-overview-tile-${section}`;
  return (
    <section aria-labelledby={headingId} className={`flex min-w-0 flex-col ${className}`} data-project-overview-tile={section} data-core-ux-galaxy-state={galaxyState}>
      <HomeTileSectionHeader section={{ ...SECTIONS[section], individual }} id={headingId} actions={actions} />
      <div
        className="flex min-h-0 min-w-0 flex-col"
        data-home-tile-layered={layered ? "" : undefined}
        data-home-layer-surface={layered ? surface : undefined}
        data-home-layer-fit={layered ? "content" : undefined}
      >
        <HomeTileSurfaceProvider value={surface}>{children}</HomeTileSurfaceProvider>
      </div>
    </section>
  );
}

const PLUS = <Plus size={14} strokeWidth={2.2} aria-hidden />;

/** A section's own action in its heading (Add Constellation, New Chat, Create Vidget). */
function SectionAction({ label, onClick, data }: { label: string; onClick: () => void; data: string }) {
  return <HomeTileOutlineAction label={label} onClick={onClick} leading={PLUS} data={data} />;
}

function typeLabel(type: ProjectOverviewConstellation["type"]): string {
  if (type === "pdf") return "PDF";
  if (type === "csv") return "CSV";
  return "Database";
}

function relative(timestamp: number | undefined, label: string | undefined) {
  return formatHomeChatActivity(timestamp, label);
}

/** The Chat's own "last opened" label, as the Project's Chat records state it. */
function openedActivity(label: string) {
  const text = label.trim();
  return { short: text, long: `Opened ${text.charAt(0).toLowerCase()}${text.slice(1)}`, exact: text };
}

// Navigator

/**
 * Home's Small Individual tile anatomy (name and one line beside the identity mark, the open action
 * at the foot). While it is on screen the floating Ask Navigator steps aside: both open the same panel.
 */
function NavigatorTile({ onAskProject }: { onAskProject: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => reportInlineNavigatorVisible(entry.isIntersecting), { threshold: 0.5 });
    observer.observe(el);
    return () => {
      observer.disconnect();
      reportInlineNavigatorVisible(false);
    };
  }, []);
  return (
    <HomeTileSurface density="small" label="Project Navigator">
      <div ref={ref} className="relative -m-1 flex min-h-0 min-w-0 flex-1 flex-col justify-between gap-3 rounded-[10px] p-1" data-project-overview-navigator="">
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="font-bold" style={homeTileTitleStyle("md")}>Ask about this Project</h3>
            <HomeTileText lines={2}>Explore Project knowledge, find answers, and get oriented quickly.</HomeTileText>
          </div>
          <GlyphChip size={44} tone="strong"><ProjectNavigatorIcon size={22} /></GlyphChip>
        </div>
        <HomeTileSmallAction label="Open Navigator" onClick={onAskProject} ariaLabel="Open Navigator" stretched />
      </div>
    </HomeTileSurface>
  );
}

// Page

/**
 * The fixed composition, ordered by the Project's state; each container uses the Home variant its
 * content calls for (none: the empty state; one item: the Individual tile; several: the collection).
 *
 * With usable knowledge:
 *   ┌──── 4 ─────┬──── 4 ─────────┬──── 4 ────┐
 *   │ Galaxy     │ Constellations │ Chats     │
 *   ├────────────┼────────────────┴───────────┤
 *   │ Navigator  │ Recent activity            │
 *   │ Vidgets    │                            │
 *   ├────────────┴────────────────────────────┤
 *   │ Outputs & Dashboards                    │
 *   └─────────────────────────────────────────┘
 * Without it: adding knowledge leads, the Galaxy says what it needs, and sections with nothing to
 * show yet share a row of Small empty tiles.
 */
export function ProjectOverviewTiles(props: ProjectOverviewTilesProps) {
  const { project, onAskProject } = props;
  const ready = props.constellations.length > 0;
  const started = props.chats.filter((chat) => chat.started !== false);
  const role = project.viewerProjectRole;

  // Galaxy: Home's Individual Galaxy tile (Medium) with this Project's configuration as its details.
  const galaxyItem: HomeGalaxyTileItem = {
    id: project.id,
    title: `${project.name} Galaxy`,
    projectName: project.name,
    constellationCount: props.constellations.length,
    sourceCount: project.sourceCount ?? 0,
    projectUpdatedAt: project.updatedAt,
    constellations: props.constellations
      .slice()
      .sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp)
      .map((item) => ({ id: item.id, label: item.label, typeLabel: typeLabel(item.type) })),
    openLabel: `Open Galaxy for ${project.name}`,
    onOpen: props.onOpenGalaxy,
    // Every member may open the Galaxy settings; the settings page itself is editable or read-only by role.
    settings: { mode: role && canEditGalaxySettings(role) ? "edit" : "view", onOpen: props.onOpenGalaxySettings },
  };
  const instruction = (props.galaxyInstruction ?? GALAXY_DEFAULT_INSTRUCTION).split("\n").map((line) => line.trim()).find(Boolean) ?? "";
  const galaxyDetails = ready ? (
    <div className="flex min-w-0 flex-col gap-2.5">
      <HomeTileFacts facts={[
        { label: "Capabilities", value: plural(galaxyHeliosCapabilityCount(), "Tool") },
        { label: "Routing", value: "Best-match, by Helios" },
      ]} />
      <div className="min-w-0 space-y-0.5">
        <HomeTileOverline>Instruction</HomeTileOverline>
        <HomeTileText lines={2}>{instruction}</HomeTileText>
      </div>
      {props.onCreateVidgetFromGalaxy ? (
        <OpenCue label="Create Vidget from this Galaxy" onClick={props.onCreateVidgetFromGalaxy} className="self-start" />
      ) : null}
    </div>
  ) : undefined;
  const galaxy = (className: string) => (
    <OverviewTile key="galaxy" section="galaxy" surface="featured" individual className={className} galaxyState={ready ? undefined : "not-ready"}>
      <GalaxyHomeTile
        density="medium"
        galaxy={galaxyItem}
        details={galaxyDetails}
        unavailableReason={ready ? undefined : "Not ready yet. Galaxy answers once this Project has a Constellation you can use."}
        settingsLabel
      />
    </OverviewTile>
  );

  // Constellations: the empty state, the Individual Constellation tile, or the collection.
  const constellationItem = (item: ProjectOverviewConstellation): HomeConstellationTileItem => ({
    id: item.id,
    title: item.label,
    kind: knowledgeKindOf(item.type),
    typeLabel: typeLabel(item.type),
    projectId: item.projectId,
    projectName: project.name,
    openLabel: `Open Constellation ${item.label}`,
    onOpen: () => props.onOpenConstellation(item.id),
  });
  const addConstellation = props.onAddConstellation;
  const constellationsTile = (wide: boolean) => {
    const sorted = props.constellations.slice().sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp);
    if (sorted.length === 1) {
      const only = sorted[0];
      const chatsWithIt = started.filter((chat) => chat.constellationId === only.id);
      return (
        <OverviewTile
          section="constellation"
          individual
          actions={addConstellation ? <SectionAction label="Add Constellation" onClick={addConstellation} data="data-project-overview-add-constellation" /> : null}
        >
          <ConstellationHomeTile
            density="medium"
            item={constellationItem(only)}
            description={only.description}
            sourceCount={only.sourceCount}
            recentChatCount={chatsWithIt.length}
            recentChats={chatsWithIt.map((chat) => ({
              id: chat.id,
              title: chat.label,
              when: chat.lastOpenedAt,
              openLabel: `Open ${chat.label}`,
              onOpen: () => props.onOpenChat(chat.id),
            }))}
            settings={{ label: "Settings", ariaLabel: `Open settings for ${only.label}`, onClick: () => props.onOpenConstellationSettings(only.id) }}
          />
        </OverviewTile>
      );
    }
    const restricted = sorted.length === 0 && props.totalConstellations > 0;
    return (
      <OverviewTile
        section="constellations"
        layered
        actions={addConstellation && sorted.length > 0 ? <SectionAction label="Add Constellation" onClick={addConstellation} data="data-project-overview-add-constellation" /> : null}
      >
        <ConstellationsCollectionHomeTile
          density={wide ? "wide" : "medium"}
          grouped={false}
          items={sorted.map(constellationItem)}
          label="Constellations"
          viewAll={props.onViewAllConstellations ? { label: "View all", ariaLabel: "View all Constellations", onClick: props.onViewAllConstellations } : undefined}
          emptyArt={(className) => <ConstellationsArt className={className} />}
          emptyActionData="data-core-ux-add-constellation"
          empty={restricted
            ? {
              title: "No Constellations available to you",
              body: `This Project has ${plural(props.totalConstellations, "Constellation")}, but ${props.totalConstellations === 1 ? "its Data Source is" : "their Data Sources are"} not shared with you.`,
            }
            : addConstellation
              ? {
                title: "Add your first Constellation",
                body: "Choose documents, a table or a database for Luxia to answer from.",
                action: { label: "Add Constellation", onClick: addConstellation },
              }
              : { title: "No Constellations yet", body: "A Project Owner or Manager can add Constellations to this Project." }}
        />
      </OverviewTile>
    );
  };
  // The onboarding guide places its coach mark here, under the Constellations tile.
  const constellations = (className: string, wide: boolean) => (
    <div key="constellations" className={`flex min-w-0 flex-col ${className}`}>
      {constellationsTile(wide)}
      <div data-core-ux-guide-slot="constellations" className="min-w-0 empty:hidden" />
    </div>
  );

  // Chats: the collection (Home's own variants by count); Chats never started are listed, not featured.
  const chatItem = (chat: ProjectOverviewChat): HomeChatTileItem => ({
    id: chat.id,
    title: chat.label,
    constellationName: chat.chatSource === "constellation" ? chat.constellationName : undefined,
    constellationType: chat.constellationSource ? typeLabel(chat.constellationSource) : undefined,
    // A Chat that was never started has no time to show; the count line says so.
    activity: chat.started === false ? undefined : openedActivity(chat.lastOpenedAt),
    openLabel: `Open ${chat.label}`,
    onOpen: () => props.onOpenChat(chat.id),
  });
  const firstQuestion = ready && started.length === 0;
  const chatsShown = started.length > 0 ? started : props.chats;
  const chats = (className: string, density: "medium" | "two-thirds") => (
    <OverviewTile
      key="chats"
      section="chats"
      layered
      className={className}
      actions={props.chats.length > 0
        ? <SectionAction label="New Chat" onClick={props.onNewChat} data={firstQuestion ? "data-core-ux-start-chat" : "data-project-overview-new-chat"} />
        : null}
    >
      <ChatsCollectionHomeTile
        density={density}
        chats={chatsShown.map(chatItem)}
        listOnly={started.length === 0}
        label="Chats"
        summary={plural(chatsShown.length, "Chat")}
        count={started.length === 0 && props.chats.length > 0 ? `${plural(props.chats.length, "Chat")} · Not started` : plural(chatsShown.length, "Chat")}
        viewAll={props.onViewAllChats ? { label: "View all", ariaLabel: "View all Chats", onClick: props.onViewAllChats } : undefined}
        emptyActionData={ready ? "data-core-ux-start-chat" : "data-project-overview-new-chat"}
        empty={ready
          ? { title: "Ask your first question", body: "Ask about the documents or data in this Project.", action: { label: "New Chat", onClick: props.onNewChat } }
          : { title: "No Chats yet", body: "Chats answer from this Project's Constellations. Once one is added, start a Chat here.", action: { label: "New Chat", onClick: props.onNewChat } }}
      />
    </OverviewTile>
  );

  // Vidgets: the empty Small tile, the Individual Vidget tile, or the collection.
  const vidgetItem = (item: ProjectWidgetItem): HomeVidgetTileItem => ({
    id: item.id,
    name: item.name,
    projectId: item.projectId,
    projectName: project.name,
    channel: item.channelLabel,
    status: item.statusLabel,
    source: item.sourceLabel,
    sourceKind: item.sourceType === "galaxy" ? "Galaxy" : "Constellation",
    updatedAt: relative(item.updatedAt ? Date.parse(item.updatedAt) : undefined, item.updatedAt)?.short ?? "",
    actionLabel: "Open Vidget",
    openLabel: `Open Vidget ${item.name}`,
    onOpen: () => props.onOpenVidget?.(item.id),
  });
  const createVidget = props.onCreateVidget
    ? <SectionAction label="Create Vidget" onClick={props.onCreateVidget} data="data-project-overview-create-vidget" />
    : null;
  const vidgets = (className: string) => (props.vidgets.length === 1 ? (
    <OverviewTile key="vidgets" section="vidget" individual className={className} actions={createVidget}>
      <VidgetHomeTile density="small" item={vidgetItem(props.vidgets[0])} />
    </OverviewTile>
  ) : (
    <OverviewTile key="vidgets" section="vidgets" layered className={className} actions={createVidget}>
      <VidgetsCollectionHomeTile
        density={props.vidgets.length === 0 ? "small" : "medium"}
        items={props.vidgets.map(vidgetItem)}
        label="Vidgets"
        viewAll={props.onViewAllVidgets ? { label: "View all", ariaLabel: "View all Vidgets", onClick: props.onViewAllVidgets } : undefined}
        empty={{
          title: "No Vidgets yet",
          body: props.onCreateVidget
            ? "Deploy Galaxy or a Constellation as an assistant on a website, WhatsApp or VoIP."
            : "A Project Owner or Manager can create Vidgets for this Project.",
        }}
      />
    </OverviewTile>
  ));

  // Outputs: Home's collection with preview cards (Full width), or its Small empty state.
  const outputs = (className: string) => (
    <OverviewTile
      key="outputs"
      section="outputs"
      layered
      className={className}
      actions={props.onOpenDashboards
        ? <OpenCue label={props.dashboardCount === 0 ? "Dashboards" : plural(props.dashboardCount, "Dashboard")} onClick={props.onOpenDashboards} />
        : null}
    >
      <CollectionHomeTile
        density={props.outputs.length === 0 ? "small" : "wide"}
        layout="cards"
        label="Outputs & Dashboards"
        icon={(size) => <LuxiaDashboardIcon size={size} color="currentColor" />}
        items={props.outputs.map((item): HomeCollectionItem => ({
          id: item.id,
          title: item.name,
          meta: `${outputTypeLabel(item.outputType)} · ${item.sourceContext}`,
          detail: `Updated ${item.updatedAt}`,
          preview: <OutputThumb type={item.outputType} height={72} />,
          openLabel: `Open ${item.name}, ${outputTypeLabel(item.outputType)}, from ${item.sourceContext}`,
          onOpen: props.onOpenOutput ? () => props.onOpenOutput?.(item.id) : props.onOpenAllOutputs,
        }))}
        summary={props.outputs.length > 0 ? `${plural(props.outputs.length, "saved output")} · last updated ${props.outputs[0].updatedAt}` : ""}
        viewAll={props.onOpenAllOutputs ? { label: "View all outputs", onClick: props.onOpenAllOutputs } : undefined}
        emptyArt={(className) => <DashboardBoardArt className={className} empty />}
        empty={{ title: "No saved outputs yet", body: "Charts, tables and reports saved from a Chat appear here." }}
      />
    </OverviewTile>
  );

  // Recent activity: Home's collection rows (Large), or its Small empty state.
  const activity = (className: string) => (
    <OverviewTile key="activity" section="activity" layered className={className}>
      <CollectionHomeTile
        density={props.activity.length === 0 ? "small" : "large"}
        label="Recent activity"
        icon={(size) => <Clock3 size={size} strokeWidth={1.75} />}
        items={props.activity.slice(0, 6).map((item): HomeCollectionItem => ({
          id: item.id,
          title: item.primary,
          meta: item.secondary,
          aside: item.timestamp,
          leading: <GlyphChip size={26}>{activityIcon(item.type)}</GlyphChip>,
          openLabel: `Open ${item.primary}`,
          onOpen: activityHasDestination(item, props.activityContext) ? () => props.onOpenActivity(item) : undefined,
        }))}
        summary="Latest first"
        viewAll={props.onViewAllActivity ? { label: "View all activity", onClick: props.onViewAllActivity } : undefined}
        empty={{ title: "No activity yet", body: "New Chats, Constellations, outputs and Vidgets in this Project appear here." }}
      />
    </OverviewTile>
  );

  const navigator = onAskProject ? (
    <OverviewTile key="navigator" section="navigator" surface="soft" individual>
      <NavigatorTile onAskProject={onAskProject} />
    </OverviewTile>
  ) : null;

  if (ready) {
    return (
      <div className="grid min-w-0 grid-cols-12 items-start gap-x-4 gap-y-6" data-project-overview-tiles="" data-project-overview-state="ready">
        {galaxy("col-span-12 md:col-span-6 xl:col-span-4")}
        {constellations("col-span-12 md:col-span-6 xl:col-span-4", false)}
        {chats("col-span-12 xl:col-span-4", "medium")}
        <div className="col-span-12 flex min-w-0 flex-col gap-6 xl:col-span-4">
          {navigator}
          {vidgets("")}
        </div>
        {activity("col-span-12 xl:col-span-8")}
        {outputs("col-span-12")}
      </div>
    );
  }

  // Sections with nothing to show share one row of Small tiles; the others keep a full row.
  const later = [
    { key: "outputs", empty: props.outputs.length === 0, render: outputs },
    { key: "vidgets", empty: props.vidgets.length === 0, render: vidgets },
    { key: "activity", empty: props.activity.length === 0, render: activity },
  ];
  const empties = later.filter((entry) => entry.empty);
  const emptySpan = empties.length === 3 ? "lg:col-span-4" : empties.length === 2 ? "lg:col-span-6" : "";
  return (
    <div className="grid min-w-0 grid-cols-12 items-start gap-x-4 gap-y-6" data-project-overview-tiles="" data-project-overview-state="no-knowledge">
      <div className="col-span-12 flex min-w-0 flex-col gap-6 lg:col-span-8">
        {constellations("", true)}
        {chats("", "two-thirds")}
      </div>
      <div className="col-span-12 flex min-w-0 flex-col gap-6 lg:col-span-4">
        {galaxy("")}
        {navigator}
      </div>
      {later.filter((entry) => !entry.empty).map((entry) => entry.render("col-span-12"))}
      {empties.map((entry) => entry.render(`col-span-12 ${emptySpan}`))}
    </div>
  );
}

function activityIcon(type: ProjectActivityType) {
  switch (type) {
    case "chat":
      return <LuxiaChatIcon size={13} color="currentColor" />;
    case "constellation":
      return <LuxiaConstellationIcon size={13} color="currentColor" />;
    case "source":
      return <LuxiaDatasourceIcon size={13} color="currentColor" />;
    case "dashboard":
    case "output":
      return <LuxiaDashboardIcon size={13} color="currentColor" />;
    case "virtual-assistant":
    case "widget":
      return <LuxiaVirtualAssistantIcon size={13} color="currentColor" />;
    case "member":
      return <Users size={13} strokeWidth={1.75} />;
    default:
      return <LuxiaGalaxyIcon size={13} color="currentColor" />;
  }
}
