import { useEffect, useRef, type ReactNode } from "react";
import { Clock3, Users } from "lucide-react";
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
import { VidgetsCollectionHomeTile, type HomeVidgetTileItem } from "@/app/features/home/homeBuilder/ToolHomeTile";
import {
  GlyphChip,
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
  /**
   * Expert layout corrections (preview variants d and e): one primary next step in empty states,
   * collection backing only behind two or more items, no New Chat before there is knowledge, and the
   * onboarding slot inside the Constellations empty state.
   */
  expert?: boolean;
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
 * The fixed composition: the same places in every state, each container showing the Home variant its
 * content calls for (none: the empty state, with the creation action as its way forward where the
 * user may create; one or more: the single-item or collection variant, with a compact internal
 * creation action).
 * A primary zone (8) and a supporting zone (4), each an independent column that follows its own
 * content (no tile is stretched, and neither zone waits for the other, so no gap opens mid-page):
 *   ┌──── 4 ─────────┬──── 4 ─────┬──── 4 ──────────┐
 *   │ Constellations │ Chats      │ Galaxy          │
 *   ├────────────────┴────────────┤ Navigator       │
 *   │ Outputs & Dashboards        │ Vidgets         │
 *   ├─────────────────────────────┤                 │
 *   │ Recent activity             │                 │
 *   └─────────────────────────────┴─────────────────┘
 * Previews show a representative selection (Constellations and Chats 4, outputs 4, Vidgets 3,
 * activity 4) with the full count and View all.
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
  // The internal Add Constellation (empty state's action, or the compact action beside View all).
  const createConstellation = addConstellation
    ? { label: "Add Constellation", onClick: addConstellation, data: "data-core-ux-add-constellation", emphasis: props.expert ? "primary" as const : undefined }
    : undefined;
  const constellationsTile = () => {
    const sorted = props.constellations.slice().sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp);
    if (sorted.length === 1) {
      const only = sorted[0];
      const chatsWithIt = started.filter((chat) => chat.constellationId === only.id);
      return (
        <OverviewTile section="constellations">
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
            create={createConstellation}
          />
        </OverviewTile>
      );
    }
    const restricted = sorted.length === 0 && props.totalConstellations > 0;
    return (
      <OverviewTile section="constellations" layered>
        <ConstellationsCollectionHomeTile
          density="medium"
          grouped={false}
          maxItems={4}
          items={sorted.map(constellationItem)}
          label="Constellations"
          viewAll={props.onViewAllConstellations ? { label: "View all", ariaLabel: "View all Constellations", onClick: props.onViewAllConstellations } : undefined}
          emptyArt={(className) => <ConstellationsArt className={className} />}
          create={restricted ? undefined : createConstellation}
          emptyAfter={props.expert ? <div data-core-ux-guide-slot="constellations-empty" className="empty:hidden" /> : undefined}
          empty={restricted
            ? {
              title: "No Constellations available to you",
              body: `This Project has ${plural(props.totalConstellations, "Constellation")}, but ${props.totalConstellations === 1 ? "its Data Source is" : "their Data Sources are"} not shared with you.`,
            }
            : addConstellation
              ? { title: "Add your first Constellation", body: "Choose documents, a table or a database for Luxia to answer from." }
              : { title: "No Constellations yet", body: "A Project Owner or Manager can add Constellations to this Project." }}
        />
      </OverviewTile>
    );
  };
  // The onboarding guide places its coach mark here, under the Constellations tile.
  const constellations = (className: string) => (
    <div key="constellations" className={`flex min-w-0 flex-col ${className}`}>
      {constellationsTile()}
      {props.expert ? null : <div data-core-ux-guide-slot="constellations" className="min-w-0 empty:hidden" />}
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
  // Refined R (expert variants): a Chat nobody started is neither listed nor counted.
  const chatsShown = props.expert ? started : started.length > 0 ? started : props.chats;
  // The same total as the Project's Chats page and navigation; Chats created with the Project and never
  // used are counted but not listed beside started ones.
  const notStarted = props.chats.length - started.length;
  const chatCount = notStarted === 0
    ? plural(props.chats.length, "Chat")
    : started.length === 0
      ? `${plural(props.chats.length, "Chat")} · Not started`
      : `${plural(props.chats.length, "Chat")} · ${notStarted} not started`;
  const chatCountLine = props.expert ? (started.length > 0 ? plural(started.length, "Chat") : "") : chatCount;
  // The internal New Chat; once there is knowledge it is the first-question action for guidance.
  // Expert layout: New Chat only once there is knowledge to answer from (before that, the tile says so).
  const createChat = props.expert && !ready
    ? undefined
    : {
      label: "New Chat",
      onClick: props.onNewChat,
      data: ready ? "data-core-ux-start-chat" : "data-project-overview-new-chat",
      emphasis: props.expert && ready && started.length === 0 ? "primary" as const : undefined,
    };
  const chats = (className: string) => (
    <OverviewTile key="chats" section="chats" layered className={className}>
      <ChatsCollectionHomeTile
        density="medium"
        maxItems={4}
        chats={chatsShown.map(chatItem)}
        listOnly={started.length === 0}
        label="Chats"
        summary={plural(chatsShown.length, "Chat")}
        count={chatCountLine}
        viewAll={props.onViewAllChats ? { label: "View all", ariaLabel: "View all Chats", onClick: props.onViewAllChats } : undefined}
        create={createChat}
        empty={ready
          ? { title: "Ask your first question", body: "Ask about the documents or data in this Project." }
          : props.expert
            ? { title: "No Chats yet", body: "Chats start once this Project has a Constellation you can use." }
            : { title: "No Chats yet", body: "Chats answer from this Project's Constellations. Once one is added, start a Chat here." }}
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
    ? { label: "Create Vidget", onClick: props.onCreateVidget, data: "data-project-overview-create-vidget" }
    : undefined;
  // The collection's Small form at every count: its empty state, its single card, or compact rows.
  const vidgets = (className: string) => (
    <OverviewTile key="vidgets" section="vidgets" layered className={className}>
      <VidgetsCollectionHomeTile
        density="small"
        items={props.vidgets.map(vidgetItem)}
        label="Vidgets"
        viewAll={props.onViewAllVidgets ? { label: "View all", ariaLabel: "View all Vidgets", onClick: props.onViewAllVidgets } : undefined}
        empty={{
          title: "No Vidgets yet",
          body: props.onCreateVidget
            ? "Deploy Galaxy or a Constellation as an assistant on a website, WhatsApp or VoIP."
            : "A Project Owner or Manager can create Vidgets for this Project.",
        }}
        create={createVidget}
      />
    </OverviewTile>
  );

  // Outputs: Home's collection with preview cards (Full width), or its Small empty state.
  const outputs = (className: string, width: "wide" | "large" = "wide") => (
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
        density={props.outputs.length === 0 ? "small" : width}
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
        items={props.activity.slice(0, 4).map((item): HomeCollectionItem => ({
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

  if (props.expert) {
    // Expert layout (R3): the order never changes and emphasis follows the Project's state. Rows add up
    // to 12 columns; families with nothing to show yet wait in one "Later in this Project" row of Small
    // tiles, and the Galaxy takes the featured surface only once it can answer.
    const galaxySmall = (
      <OverviewTile key="galaxy" section="galaxy" individual galaxyState="not-ready">
        <GalaxyHomeTile
          density="small"
          galaxy={galaxyItem}
          unavailableReason="Ready once this Project has a Constellation you can use."
        />
      </OverviewTile>
    );
    const span = (node: ReactNode, cols: 4 | 6 | 8 | 12, key: string) => (
      <div key={key} className={`min-w-0 ${cols === 4 ? "xl:col-span-4" : cols === 6 ? "xl:col-span-6" : cols === 8 ? "xl:col-span-8" : "xl:col-span-12"}`}>{node}</div>
    );
    const later: ReactNode[] = [];
    const rows: ReactNode[] = [];
    if (!ready) {
      rows.push(span(constellations(""), 8, "constellations"), span(chats(""), 4, "chats"));
      later.push(galaxySmall);
      later.push(outputs(""), vidgets(""), activity(""));
    } else {
      rows.push(span(constellations(""), 4, "constellations"), span(chats(""), 8, "chats"));
      const hasOutputs = props.outputs.length > 0;
      const hasActivity = props.activity.length > 0;
      const hasVidgets = props.vidgets.length > 0;
      // A row never leaves columns empty: when a partner is missing, the family that would otherwise
      // wait in the Later row takes the space with its own empty state.
      let navigatorPlaced = false;
      let outputsPlaced = true;
      if (hasOutputs) rows.push(span(outputs("", "large"), 8, "outputs"), span(galaxy(""), 4, "galaxy"));
      else if (navigator) {
        rows.push(span(galaxy(""), 6, "galaxy"), span(navigator, 6, "navigator"));
        navigatorPlaced = true;
      } else rows.push(span(outputs(""), 8, "outputs"), span(galaxy(""), 4, "galaxy"));
      if (!hasOutputs && navigatorPlaced) outputsPlaced = false;
      let vidgetsPlaced = hasVidgets;
      const support = [hasVidgets ? vidgets("") : null, navigatorPlaced ? null : navigator].filter(Boolean);
      if (hasActivity) {
        if (!support.length) { support.push(vidgets("")); vidgetsPlaced = true; }
        rows.push(span(activity(""), 8, "activity"), span(<div className="flex min-w-0 flex-col gap-6">{support}</div>, 4, "support"));
      } else if (support.length === 2) {
        rows.push(...support.map((node, index) => span(node, 6, `support-${index}`)));
        later.push(activity(""));
      } else if (support.length === 1) {
        rows.push(span(activity(""), 8, "activity"), span(support[0], 4, "support"));
      } else later.push(activity(""));
      if (!outputsPlaced) later.unshift(outputs(""));
      if (!vidgetsPlaced) later.push(vidgets(""));
    }
    // The Later row keeps one rhythm (four Small tiles per row); a lone tile is never stretched.
    const laterCols = "md:grid-cols-2 2xl:grid-cols-4";
    return (
      <div className="flex min-w-0 flex-col gap-8" data-project-overview-tiles="" data-project-overview-state={ready ? "ready" : "no-knowledge"} data-project-overview-composition="expert" data-home-tile-lip="count">
        <div className="grid min-w-0 grid-cols-1 items-start gap-x-4 gap-y-6 xl:grid-cols-12">{rows}</div>
        {later.length ? (
          <section aria-labelledby="project-overview-later" className="min-w-0" data-project-overview-later="">
            <h2 id="project-overview-later" className="mb-3 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>Later in this Project</h2>
            <div className={`grid min-w-0 grid-cols-1 items-start gap-x-4 gap-y-6 ${laterCols}`}>{later}</div>
          </section>
        ) : null}
      </div>
    );
  }

  // One composition for every state (sections never move when resources change); each tile shows
  // the variant and preview capacity its content calls for.
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-x-4 gap-y-6 xl:grid-cols-12" data-project-overview-tiles="" data-project-overview-state={ready ? "ready" : "no-knowledge"} data-home-tile-lip={props.expert ? "count" : undefined}>
      <div className="flex min-w-0 flex-col gap-6 xl:col-span-8">
        <div className="grid min-w-0 grid-cols-1 items-start gap-x-4 gap-y-6 md:grid-cols-2">
          {constellations("")}
          {chats("")}
        </div>
        {outputs("", "large")}
        {activity("")}
      </div>
      <div className="grid min-w-0 grid-cols-1 items-start gap-x-4 gap-y-6 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
        {galaxy("")}
        {navigator}
        {vidgets("")}
      </div>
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
