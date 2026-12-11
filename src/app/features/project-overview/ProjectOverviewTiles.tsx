import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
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
  navigator: { title: "Project Navigator", subtitle: "Help finding your way in this Project.", shortSubtitle: "Find your way around.", icon: <ProjectNavigatorIcon size={SECTION_ICON} /> },
  galaxy: { title: "Galaxy", subtitle: "Answers from all of this Project's knowledge.", shortSubtitle: "All of this Project's knowledge.", icon: <LuxiaGalaxyIcon size={SECTION_ICON} color="currentColor" /> },
  constellations: {
    title: "Constellations",
    subtitle: "The knowledge this Project answers from.",
    shortSubtitle: "This Project's knowledge.",
    icon: <LuxiaConstellationIcon size={SECTION_ICON} color="currentColor" />,
  },
  chats: {
    title: "Chats",
    subtitle: "Conversations with this Project's knowledge.",
    shortSubtitle: "Your conversations here.",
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

/** Refined R (expert variants): section headings grow with larger text instead of spilling over. */
const FluidHeadings = createContext(false);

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
  minBody,
  children,
}: {
  /** Refined R: the catalog preset's body height as a minimum (rows align; content may grow). */
  minBody?: number;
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
  const fluid = useContext(FluidHeadings);
  return (
    <section aria-labelledby={headingId} className={`flex min-w-0 flex-col ${className}`} data-project-overview-tile={section} data-overview-section="" data-core-ux-galaxy-state={galaxyState}>
      <HomeTileSectionHeader section={{ ...SECTIONS[section], individual }} id={headingId} actions={actions} fluid={fluid} />
      <div
        className={`flex min-h-0 min-w-0 flex-col ${minBody ? "flex-1" : ""}`}
        style={minBody ? { minHeight: minBody } : undefined}
        data-overview-body=""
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
    // Expert: the word Galaxy first, so a shortened title in a Small tile still says what it is.
    title: props.expert ? `Galaxy · ${project.name}` : `${project.name} Galaxy`,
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
        props.expert
          ? { label: "Answers from", value: plural(props.constellations.length, "Constellation") }
          : { label: "Routing", value: "Best-match, by Helios" },
      ]} />
      {/* Refined R: the instruction lives in Galaxy settings; Vidgets are created from the Vidgets tile. */}
      {props.expert ? null : (
        <div className="min-w-0 space-y-0.5">
          <HomeTileOverline>Instruction</HomeTileOverline>
          <HomeTileText lines={2}>{instruction}</HomeTileText>
        </div>
      )}
      {props.onCreateVidgetFromGalaxy && !props.expert ? (
        <OpenCue label="Create Vidget from this Galaxy" onClick={props.onCreateVidgetFromGalaxy} className="self-start" />
      ) : null}
    </div>
  ) : undefined;
  const galaxy = (className: string, minBody?: number) => (
    <OverviewTile key="galaxy" section="galaxy" surface="featured" individual={!props.expert} className={className} minBody={minBody} galaxyState={ready ? undefined : "not-ready"}>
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
    // Refined R: a first-time Project names the action by what the user has (documents or data); the
    // Constellation term follows once one exists.
    ? { label: props.expert && props.constellations.length === 0 && props.totalConstellations === 0 ? "Add documents or data" : "Add Constellation", onClick: addConstellation, data: "data-core-ux-add-constellation", emphasis: props.expert ? "primary" as const : undefined }
    : undefined;
  const constellationsTile = (minBody?: number, density: "medium" | "large" = "medium") => {
    const sorted = props.constellations.slice().sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp);
    if (sorted.length === 1) {
      const only = sorted[0];
      const chatsWithIt = started.filter((chat) => chat.constellationId === only.id);
      return (
        <OverviewTile section="constellations" minBody={minBody}>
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
      <OverviewTile section="constellations" layered minBody={minBody}>
        <ConstellationsCollectionHomeTile
          density={density}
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
              ? props.expert
                ? { title: "Add what this Project should know", body: "Upload documents or a spreadsheet, or connect a database. Luxia answers your questions from them; each set you add is called a Constellation." }
                : { title: "Add your first Constellation", body: "Choose documents, a table or a database for Luxia to answer from." }
              : props.expert
                ? { title: "Nothing added yet", body: "A Project Owner or Manager adds this Project's documents or data. Ask them when you need it." }
                : { title: "No Constellations yet", body: "A Project Owner or Manager can add Constellations to this Project." }}
        />
      </OverviewTile>
    );
  };
  // The onboarding guide places its coach mark here, under the Constellations tile.
  const constellations = (className: string, minBody?: number, density: "medium" | "large" = "medium") => (
    <div key="constellations" className={`flex min-w-0 flex-col ${className}`} data-overview-wrap="">
      {constellationsTile(minBody, density)}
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
      label: props.expert ? "New chat" : "New Chat",
      onClick: props.onNewChat,
      data: ready ? "data-core-ux-start-chat" : "data-project-overview-new-chat",
      emphasis: props.expert && ready && started.length === 0 ? "primary" as const : undefined,
    };
  const chats = (className: string, minBody?: number) => (
    <OverviewTile key="chats" section="chats" layered className={className} minBody={minBody}>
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
            ? { title: "No Chats yet", body: "Once this Project has documents or data, ask questions about them here." }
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
  const vidgets = (className: string, minBody?: number, density: "small" | "medium" | "large" | "wide" = "small", twoThirds = false) => (
    <OverviewTile key="vidgets" section="vidgets" layered className={className} minBody={minBody}>
      <VidgetsCollectionHomeTile
        density={density}
        twoThirds={twoThirds}
        items={props.vidgets.map(vidgetItem)}
        label="Vidgets"
        viewAll={props.onViewAllVidgets ? { label: "View all", ariaLabel: "View all Vidgets", onClick: props.onViewAllVidgets } : undefined}
        empty={{
          title: "No Vidgets yet",
          body: props.expert
            ? !ready ? "Available once documents or data are added." : props.onCreateVidget ? "Assistants for your website or WhatsApp." : "Owners and Managers create these."
            : props.onCreateVidget
              ? "Deploy Galaxy or a Constellation as an assistant on a website, WhatsApp or VoIP."
              : "A Project Owner or Manager can create Vidgets for this Project.",
        }}
        create={props.expert && !ready ? undefined : createVidget}
      />
    </OverviewTile>
  );

  // Outputs: Home's collection with preview cards (Full width), or its Small empty state.
  const outputs = (className: string, width: "wide" | "large" | "medium" = "wide", minBody?: number, compact = false) => (
    <OverviewTile
      key="outputs"
      section="outputs"
      layered
      className={className}
      minBody={minBody}
      // A Small tile keeps its whole heading; Dashboards stay one step away in the sidebar.
      actions={!compact && props.onOpenDashboards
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
        empty={{ title: "No saved outputs yet", body: props.expert ? "Saved from your Chats." : "Charts, tables and reports saved from a Chat appear here." }}
      />
    </OverviewTile>
  );

  // Recent activity: Home's collection rows (Large), or its Small empty state.
  const activity = (className: string, minBody?: number, density: "medium" | "large" | "wide" = "large") => (
    <OverviewTile key="activity" section="activity" layered className={className} minBody={minBody}>
      <CollectionHomeTile
        density={props.activity.length === 0 ? "small" : density}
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
        empty={{ title: "No activity yet", body: props.expert ? "Changes in this Project appear here." : "New Chats, Constellations, outputs and Vidgets in this Project appear here." }}
      />
    </OverviewTile>
  );

  const navigator = onAskProject ? (
    <OverviewTile key="navigator" section="navigator" surface="soft" individual={!props.expert}>
      <NavigatorTile onAskProject={onAskProject} />
    </OverviewTile>
  ) : null;

  if (props.expert) {
    // Refined R · controlled adaptive composition on the Universal Tile Catalog. Two patterns, chosen
    // by readiness, each built only from catalog tiles at sizes the catalog allows for them:
    //   Not ready: Constellations Large (the one next step) | Chats Large; families that cannot work
    //              yet wait as Small tiles under "Later in this Project".
    //   Ready:     Constellations, Chats and Galaxy as three Mediums; families with content follow in
    //              rows that add up to 12; empty but available families (and Navigator) are Small tiles.
    // Tiles in a row share top and bottom: the row takes its tallest content's height (no preset
    // minimum, no fixed heights), so nothing is made taller than its content needs.
    type Preset = "small" | "medium" | "large" | "two-thirds" | "wide";
    const SPAN: Record<Preset, string> = {
      small: "xl:col-span-3",
      medium: "xl:col-span-4",
      large: "xl:col-span-6",
      "two-thirds": "xl:col-span-8",
      wide: "md:col-span-2 xl:col-span-12",
    };
    // Two columns below xl: the odd tile at the end of a row takes the full width (no half-empty row).
    const cell = (node: ReactNode, size: Preset, key: string, last = false) => (
      <div key={key} className={`flex min-w-0 flex-col ${SPAN[size]} ${last && size !== "wide" ? "md:col-span-2" : ""}`} data-overview-preset={size}>{node}</div>
    );
    const row = (items: { node: ReactNode; size: Preset; key: string }[]) => items.map((item, index) => cell(item.node, item.size, item.key, items.length % 2 === 1 && index === items.length - 1));
    const galaxySmall = (
      <OverviewTile key="galaxy" section="galaxy" galaxyState="not-ready">
        <GalaxyHomeTile
          density="small"
          galaxy={{ ...galaxyItem, projectName: galaxyItem.title }}
          unavailableReason="Ready after documents or data are added."
        />
      </OverviewTile>
    );
    const rows: ReactNode[] = [];
    const smalls: ReactNode[] = [];
    if (!ready) {
      rows.push(...row([
        { node: constellations("", undefined, "large"), size: "large", key: "constellations" },
        { node: chats(""), size: "large", key: "chats" },
      ]));
      smalls.push(
        cell(galaxySmall, "small", "galaxy"),
        cell(outputs("", "wide", undefined, true), "small", "outputs"),
        cell(vidgets(""), "small", "vidgets"),
        cell(activity(""), "small", "activity"),
      );
    } else {
      rows.push(...row([
        { node: constellations(""), size: "medium", key: "constellations" },
        { node: chats(""), size: "medium", key: "chats" },
        { node: galaxy(""), size: "medium", key: "galaxy" },
      ]));
      // Families with content, in a stable order; each gets the catalog size the count of families allows.
      const filled: { key: string; build: (size: Preset) => ReactNode }[] = [];
      if (props.outputs.length > 0) filled.push({ key: "outputs", build: (size) => outputs("", size === "medium" ? "medium" : size === "wide" ? "wide" : "large", undefined, size === "medium") });
      if (props.activity.length > 0) filled.push({ key: "activity", build: (size) => activity("", undefined, size === "medium" ? "medium" : size === "wide" ? "wide" : "large") });
      if (props.vidgets.length > 0) filled.push({ key: "vidgets", build: (size) => vidgets("", undefined, size === "two-thirds" ? "large" : size === "small" ? "small" : size, size === "two-thirds") });
      const sizes: Preset[][] = [[], ["wide"], ["two-thirds", "medium"], ["medium", "medium", "medium"]];
      rows.push(...row(filled.map((family, index) => ({ node: family.build(sizes[filled.length][index]), size: sizes[filled.length][index], key: family.key }))));
      if (props.outputs.length === 0) smalls.push(cell(outputs("", "wide", undefined, true), "small", "outputs"));
      if (props.activity.length === 0) smalls.push(cell(activity(""), "small", "activity"));
      if (props.vidgets.length === 0) smalls.push(cell(vidgets(""), "small", "vidgets"));
      if (navigator) smalls.push(cell(navigator, "small", "navigator"));
    }
    return (
      <FluidHeadings.Provider value>
      <div className="flex min-w-0 flex-col gap-8" data-project-overview-tiles="" data-project-overview-state={ready ? "ready" : "no-knowledge"} data-project-overview-composition="expert" data-home-tile-lip="count">
        <div className="grid min-w-0 grid-cols-1 items-stretch gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-12">{rows}</div>
        {smalls.length ? (
          <section aria-labelledby="project-overview-later" className="min-w-0" data-project-overview-later="">
            <div className="mb-3">
              <p id="project-overview-later" className="luxia-type-overline-form" style={{ color: "var(--luxia-text-secondary)" }}>{ready ? "Also in this Project" : "Later in this Project"}</p>
              <p className="mt-0.5 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                {ready ? "Ready to use when you need them." : "These start working once documents or data are added."}
              </p>
            </div>
            <div className="grid min-w-0 grid-cols-1 items-stretch gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-12">{smalls}</div>
          </section>
        ) : null}
      </div>
      </FluidHeadings.Provider>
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
