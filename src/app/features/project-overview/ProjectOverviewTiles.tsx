import { useEffect, useRef, type ReactNode } from "react";
import { Clock3, Plus, Users } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaSettingsIcon,
  LuxiaVirtualAssistantIcon,
} from "@/assets/icons";
import { GalaxyArt, GalaxyMarkArt } from "@/app/features/home/homeBuilder/GalaxyArt";
import { ChatBubblesArt } from "@/app/features/home/homeBuilder/ChatHomeTiles";
import { DashboardBoardArt } from "@/app/features/home/homeBuilder/DashboardHomeTiles";
import { ConstellationsArt } from "@/app/features/home/homeBuilder/KnowledgeHomeTiles";
import { VidgetArt } from "@/app/features/home/homeBuilder/ToolHomeTile";
import { HomeCollectionItemCard } from "@/app/features/home/homeBuilder/CollectionHomeTile";
import { HomeTileSectionHeader, type HomeTileSection } from "@/app/features/home/homeBuilder/HomeTileSectionHeader";
import {
  HT,
  HomeTileFacts,
  HomeTileOverline,
  HomeTileStatus,
  HomeTileSurface,
  HomeTileSurfaceProvider,
  HomeTileText,
  useHomeTileButtonClass,
} from "@/app/features/home/homeBuilder/HomeTileSurface";
import {
  GlyphChip,
  HOME_TILE_CTA_FOOTER,
  HOME_TILE_PANEL_BUTTON,
  HOME_TILE_LEAD_STAGE_ART,
  HOME_TILE_START_STAGE_ART,
  HomeTileEmptyState,
  HomeTileEmptyStateSmall,
  HomeTileListRow,
  HomeTileMeta,
  HomeTileOutlineAction,
  HomeTilePrimaryAction,
  HomeTileSmallAction,
  HomeTileStackCard,
  HomeTileStage,
  KnowledgeGlyph,
  MoreRow,
  OpenCue,
  OutputThumb,
  TileSummaryRow,
  TypeMixBar,
  homeTileTitleStyle,
  knowledgeKindOf,
  plural,
} from "@/app/features/home/homeBuilder/homeTileVisuals";
import type { HomeTileSurfaceStyle } from "@/app/features/home/homeBuilder/types";
import { ProjectNavigatorIcon } from "@/app/features/project-assistant/ProjectNavigatorIcon";
import { reportInlineNavigatorVisible } from "@/app/features/project-assistant/inlineNavigatorEntry";
import { galaxyHeliosCapabilityCount } from "@/app/features/galaxy-settings/data";
import { GALAXY_DEFAULT_INSTRUCTION } from "@/app/features/galaxy/constants";
import { VidgetChannelMetaIcon } from "@/app/features/vidgets/vidgetMetaIcons";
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
 * Project Overview: the Home Tile components in a fixed arrangement (no Home Builder controls).
 * Every action is a handler the Overview already receives; an absent handler means the user may
 * not perform it, so its control is not rendered.
 */
export interface ProjectOverviewTilesProps {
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
const ROW_LIMIT = 4;
const OUTPUT_LIMIT = 4;
const ACTIVITY_LIMIT = 5;
/** Empty-state illustration widths of the Home collection tiles (stacked / beside the text). */
const EMPTY_ART = { stack: "w-[118px]", wide: "w-[150px]" };

const SECTIONS = {
  navigator: {
    title: "Project Navigator",
    subtitle: "Your guide to this Project.",
    icon: <ProjectNavigatorIcon size={SECTION_ICON} />,
  },
  galaxy: {
    title: "Galaxy",
    subtitle: "Ask across this Project's Constellations.",
    icon: <LuxiaGalaxyIcon size={SECTION_ICON} color="currentColor" />,
  },
  constellations: {
    title: "Constellations",
    subtitle: "The knowledge this Project answers from.",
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
 * One fixed tile: the Home section heading above a Home tile card. Collections use the layered
 * collection surface in its content-height form; single-purpose tiles are one card. `heading`:
 * "full" (collections), "individual" (one item, Home's family label) or "card" (the card names
 * itself; the heading stays for assistive tech).
 */
function OverviewTile({
  section,
  surface = "default",
  layered = false,
  heading = "full",
  className,
  children,
}: {
  section: SectionKey;
  surface?: HomeTileSurfaceStyle;
  layered?: boolean;
  heading?: "full" | "individual" | "card";
  className: string;
  children: ReactNode;
}) {
  const headingId = `project-overview-tile-${section}`;
  return (
    <section aria-labelledby={headingId} className={`flex min-w-0 flex-col ${className}`} data-project-overview-tile={section}>
      {heading === "card" ? (
        <h2 id={headingId} className="sr-only">{SECTIONS[section].title}</h2>
      ) : (
        <HomeTileSectionHeader section={{ ...SECTIONS[section], individual: heading === "individual" }} id={headingId} />
      )}
      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col [&>*]:flex-1"
        data-home-tile-layered={layered ? "" : undefined}
        data-home-layer-surface={layered ? surface : undefined}
        data-home-layer-fit={layered ? "content" : undefined}
      >
        <HomeTileSurfaceProvider value={surface}>{children}</HomeTileSurfaceProvider>
      </div>
    </section>
  );
}

/**
 * How a collection lays out its items, by count (the Home collection rule for a Medium tile):
 * one item is featured with the family illustration, two or three share the height as stacked
 * cards, four or more are a list.
 */
type Composition = "featured" | "stack" | "list";
function compositionFor(count: number): Composition {
  return count === 1 ? "featured" : count <= 3 ? "stack" : "list";
}

interface CollectionEntry {
  key: string;
  leading: (size: number) => ReactNode;
  title: string;
  ariaLabel: string;
  onOpen?: () => void;
  meta?: ReactNode;
  aside?: ReactNode;
  control?: ReactNode;
}

function CollectionItems({ entries, label, art, list = false }: {
  entries: CollectionEntry[];
  label: string;
  art: (className: string) => ReactNode;
  /** Always a list (a narrow column, or items that are not worth featuring). */
  list?: boolean;
}) {
  const composition = list ? "list" : compositionFor(entries.length);
  if (composition === "featured") {
    const entry = entries[0];
    return (
      <div className="mb-3 mt-3 flex min-h-0 min-w-0 flex-1 flex-col rounded-[14px] bg-[var(--home-tile-panel)] px-3.5 pb-1.5 pt-3.5" data-project-overview-composition="featured">
        <HomeTileStage inset="card" min={56} max={150}>{art(HOME_TILE_LEAD_STAGE_ART)}</HomeTileStage>
        <div className="-mx-2 mt-1.5">
          <HomeTileListRow leading={entry.leading(36)} title={entry.title} ariaLabel={entry.ariaLabel} onOpen={entry.onOpen} meta={entry.meta} aside={entry.aside} control={entry.control} />
        </div>
      </div>
    );
  }
  if (composition === "stack") {
    return (
      <ul className="mb-3 mt-3 flex min-h-0 min-w-0 flex-1 flex-col gap-2.5" aria-label={label} data-project-overview-composition="stack">
        {entries.map((entry) => (
          <li key={entry.key} className="flex min-h-[64px] min-w-0 flex-1">
            <HomeTileStackCard leading={entry.leading(40)} title={entry.title} ariaLabel={entry.ariaLabel} onOpen={entry.onOpen} meta={entry.meta} aside={entry.aside} control={entry.control} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="-mx-2.5 mt-2 flex min-w-0 flex-col gap-0.5 pb-3" aria-label={label} data-project-overview-composition="list">
      {entries.slice(0, ROW_LIMIT).map((entry) => (
        <li key={entry.key} className="min-w-0">
          <HomeTileListRow leading={entry.leading(34)} title={entry.title} ariaLabel={entry.ariaLabel} onOpen={entry.onOpen} meta={entry.meta} aside={entry.aside} control={entry.control} />
        </li>
      ))}
    </ul>
  );
}

/** Items a collection shows: every one up to three (featured or stacked), else the first ROW_LIMIT. */
function shownCount(count: number, list = false): number {
  return list || compositionFor(count) === "list" ? Math.min(count, ROW_LIMIT) : count;
}

const PLUS = <Plus size={14} strokeWidth={2.2} aria-hidden />;

/** A collection's own action ("Add Constellation", "New Chat", "Create Vidget"). */
function AddAction({ label, onClick, data }: { label: string; onClick: () => void; data?: string }) {
  return <HomeTileOutlineAction label={label} onClick={onClick} leading={PLUS} data={data} />;
}

/** Foot of a collection: how many are not shown, and the collection's own action. */
function CollectionFooter({ hidden, action }: { hidden: number; action?: ReactNode }) {
  if (hidden <= 0 && !action) return null;
  return (
    <div className="mt-auto flex min-w-0 items-center justify-between gap-3 border-t pt-3" style={{ borderColor: HT.divider }}>
      {hidden > 0 ? <MoreRow hidden={hidden} className="" /> : <span />}
      {action}
    </div>
  );
}

// Navigator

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
  // Home's Small Individual tile: name and one line beside the identity mark, the open action at the foot.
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

// Galaxy

function summarizeInstruction(value: string): string {
  return value.split("\n").map((line) => line.trim()).find(Boolean) ?? value;
}

function GalaxyTile({
  constellations,
  galaxyInstruction,
  onOpenGalaxy,
  onOpenGalaxySettings,
  onCreateVidget,
}: {
  constellations: ProjectOverviewConstellation[];
  galaxyInstruction?: string;
  onOpenGalaxy: () => void;
  onOpenGalaxySettings: () => void;
  onCreateVidget?: () => void;
}) {
  const buttonClass = `luxia-home-primary-cta relative z-[1] gap-2 ${useHomeTileButtonClass() ?? ""}`;
  const ready = constellations.length > 0;
  const tools = galaxyHeliosCapabilityCount();
  const instruction = summarizeInstruction(galaxyInstruction ?? GALAXY_DEFAULT_INSTRUCTION);
  const named = constellations.slice().sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp).slice(0, 3);
  const more = constellations.length - named.length;

  return (
    <HomeTileSurface density="large" label="Galaxy" className="@container">
      <div
        className="flex min-h-0 min-w-0 flex-1 items-stretch gap-6"
        data-project-overview-galaxy={ready ? "ready" : "not-ready"}
        data-core-ux-galaxy-state={ready ? undefined : "not-ready"}
      >
        <div className="hidden w-[34%] max-w-[260px] shrink-0 @min-[34rem]:flex">
          <HomeTileStage placement="start" className="w-full">
            <GalaxyArt className={HOME_TILE_START_STAGE_ART} empty={!ready} />
          </HomeTileStage>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 py-1">
          {ready ? (
            <>
              <div className="min-w-0 space-y-2">
                <h3 className="min-w-0 truncate font-bold" style={homeTileTitleStyle("lg")}>
                  {`Answers from ${plural(constellations.length, "Constellation")}`}
                </h3>
                <ul className="flex min-w-0 flex-col gap-1.5" aria-label="Connected Constellations">
                  {named.map((item) => (
                    <li key={item.id} className="flex min-w-0 items-center gap-2">
                      <KnowledgeGlyph kind={knowledgeKindOf(item.type)} size={22} />
                      <span className="min-w-0 truncate luxia-type-body-dense" style={{ color: HT.text }}>{item.label}</span>
                      <span className="shrink-0 luxia-type-meta" style={{ color: HT.muted }}>{typeLabel(item.type)}</span>
                    </li>
                  ))}
                </ul>
                {more > 0 ? <MoreRow hidden={more} className="" /> : null}
              </div>
              <div className="flex min-w-0 flex-col gap-3 border-t pt-3" style={{ borderColor: HT.divider }}>
                <HomeTileFacts facts={[
                  { label: "Capabilities", value: plural(tools, "Tool") },
                  { label: "Routing", value: "Best-match, by Helios" },
                ]} />
                <div className="min-w-0 space-y-1">
                  <HomeTileOverline>Instruction</HomeTileOverline>
                  <HomeTileText lines={2}>{instruction}</HomeTileText>
                </div>
              </div>
            </>
          ) : (
            <div className="min-w-0 space-y-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <GlyphChip size={30}><GalaxyMarkArt size={20} empty /></GlyphChip>
                <h3 className="font-bold" style={homeTileTitleStyle("lg")}>Not ready yet</h3>
              </div>
              <HomeTileText lines={3}>
                Galaxy answers across this Project's Constellations. It is ready once the Project has a Constellation you can use.
              </HomeTileText>
            </div>
          )}
          <div className={`flex min-w-0 flex-wrap items-center gap-2 pt-1 ${HOME_TILE_CTA_FOOTER}`}>
            {ready ? (
              <span className="min-w-[10rem] flex-1 @min-[40rem]:max-w-[14rem]">
                <HomeTilePrimaryAction label="Open Galaxy" onClick={onOpenGalaxy} ariaLabel="Open Galaxy" emphasis="primary" data="data-project-overview-galaxy-open" />
              </span>
            ) : null}
            {ready && onCreateVidget ? (
              <Button type="button" variant="secondary" onClick={onCreateVidget} className={buttonClass} data-project-overview-galaxy-vidget="">
                <LuxiaVirtualAssistantIcon size={16} color="currentColor" aria-hidden />
                Create Vidget
              </Button>
            ) : null}
            <Button type="button" variant="secondary" onClick={onOpenGalaxySettings} aria-label="Galaxy settings" className={buttonClass} data-project-overview-galaxy-settings="">
              <LuxiaSettingsIcon size={16} color="currentColor" aria-hidden />
              Settings
            </Button>
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

// Constellations

function typeLabel(type: ProjectOverviewConstellation["type"]): string {
  if (type === "pdf") return "PDF";
  if (type === "csv") return "CSV";
  return "Database";
}

function ConstellationsTile({
  constellations,
  totalConstellations,
  onOpen,
  onOpenSettings,
  onViewAll,
  onAdd,
}: {
  constellations: ProjectOverviewConstellation[];
  totalConstellations: number;
  onOpen: (id: string) => void;
  onOpenSettings: (id: string) => void;
  onViewAll?: () => void;
  onAdd?: () => void;
}) {
  const sorted = constellations.slice().sort((a, b) => b.updatedAtTimestamp - a.updatedAtTimestamp);
  const counts = { database: 0, pdf: 0, csv: 0 };
  for (const item of constellations) counts[item.type] += 1;
  const art = (className: string) => <ConstellationsArt className={className} />;

  if (constellations.length === 0) {
    return (
      <HomeTileSurface density="medium" label="Constellations">
        {totalConstellations === 0 ? (
          <HomeTileEmptyState
            art={art}
            artClassName={EMPTY_ART.wide}
            wide
            title={onAdd ? "Add your first Constellation" : "No Constellations yet"}
            body={onAdd
              ? "Choose documents, a table or a database for Luxia to answer from."
              : "A Project Owner or Manager can add Constellations to this Project."}
            action={onAdd ? { label: "Add Constellation", onClick: onAdd } : undefined}
            actionData="data-core-ux-add-constellation"
          />
        ) : (
          <HomeTileEmptyState
            art={art}
            artClassName={EMPTY_ART.wide}
            wide
            title="No Constellations available to you"
            body={`This Project has ${plural(totalConstellations, "Constellation")}, but ${totalConstellations === 1 ? "its Data Source is" : "their Data Sources are"} not shared with you.`}
          />
        )}
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label="Constellations">
      <TileSummaryRow
        summary={plural(constellations.length, "Constellation")}
        clearance=""
        action={onViewAll ? { label: "View all", ariaLabel: "View all Constellations", onClick: onViewAll } : undefined}
      />
      {constellations.length > 1 ? (
        <div className="mt-2">
          <TypeMixBar
            label="Constellations by type"
            segments={[
              { key: "database", label: "Database", count: counts.database },
              { key: "pdf", label: "PDF", count: counts.pdf },
              { key: "csv", label: "CSV", count: counts.csv },
            ]}
          />
        </div>
      ) : null}
      <CollectionItems
        label="Constellations"
        art={art}
        entries={sorted.map((item) => ({
          key: item.id,
          leading: (size) => <KnowledgeGlyph kind={knowledgeKindOf(item.type)} size={size} />,
          title: item.label,
          ariaLabel: `Open ${item.label}`,
          onOpen: () => onOpen(item.id),
          meta: <HomeTileMeta>{`${typeLabel(item.type)} · ${plural(item.sourceCount, "source")}`}</HomeTileMeta>,
          control: (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="tertiary"
                  size="iconCompact"
                  aria-label={`Open settings for ${item.label}`}
                  onClick={() => onOpenSettings(item.id)}
                  className="relative z-[1]"
                >
                  <LuxiaSettingsIcon size={16} color="currentColor" aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Constellation settings</TooltipContent>
            </Tooltip>
          ),
        }))}
      />
      <CollectionFooter
        hidden={constellations.length - shownCount(constellations.length)}
        action={onAdd ? <AddAction label="Add Constellation" onClick={onAdd} data="data-project-overview-add-constellation" /> : undefined}
      />
    </HomeTileSurface>
  );
}

// Chats

/** The first conversation (a usable Constellation, no Chat started yet): opens New Chat. */
function FirstChatAction({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${HOME_TILE_PANEL_BUTTON} items-center gap-3 px-3.5 py-3`} data-core-ux-start-chat="">
      <GlyphChip size={36} tone="strong"><LuxiaChatIcon size={18} color="currentColor" /></GlyphChip>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold" style={homeTileTitleStyle("sm")}>Ask your first question</span>
        <HomeTileText>Ask about the documents or data in this Project.</HomeTileText>
      </span>
      <HomeTileOutlineAction label="New Chat" leading={PLUS} proxy />
    </button>
  );
}

function chatContext(chat: ProjectOverviewChat): ReactNode {
  if (chat.chatSource === "galaxy") return <HomeTileMeta icon={<GalaxyMarkArt size={13} />}>Galaxy</HomeTileMeta>;
  if (!chat.constellationName) return undefined;
  return (
    <HomeTileMeta icon={<LuxiaConstellationIcon size={13} color="currentColor" />}>
      {chat.constellationSource ? `${chat.constellationName} · ${typeLabel(chat.constellationSource)}` : chat.constellationName}
    </HomeTileMeta>
  );
}

function ChatsTile({
  chats,
  hasUsableConstellation,
  onOpen,
  onViewAll,
  onNewChat,
}: {
  chats: ProjectOverviewChat[];
  hasUsableConstellation: boolean;
  onOpen: (id: string) => void;
  onViewAll?: () => void;
  onNewChat: () => void;
}) {
  const started = chats.some((chat) => chat.started !== false);
  const firstChat = hasUsableConstellation && !started;

  if (chats.length === 0) {
    return (
      <HomeTileSurface density="medium" label="Chats">
        <HomeTileEmptyState
          art={(className) => <ChatBubblesArt className={className} />}
          artClassName={EMPTY_ART.stack}
          wide={false}
          title={hasUsableConstellation ? "Ask your first question" : "No Chats yet"}
          body={hasUsableConstellation
            ? "Ask about the documents or data in this Project."
            : "Chats answer from this Project's Constellations. Once one is added, start a Chat here."}
          action={{ label: "New Chat", onClick: onNewChat }}
          actionData={hasUsableConstellation ? "data-core-ux-start-chat" : "data-project-overview-new-chat"}
        />
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label="Chats">
      <TileSummaryRow
        summary={plural(chats.length, "Chat")}
        clearance=""
        action={onViewAll ? { label: "View all", ariaLabel: "View all Chats", onClick: onViewAll } : undefined}
      />
      <CollectionItems
        label="Chats"
        list={!started}
        art={(className) => <ChatBubblesArt className={className} />}
        entries={chats.map((chat) => ({
          key: chat.id,
          leading: (size) => <GlyphChip size={size}><LuxiaChatIcon size={Math.round(size * 0.52)} color="currentColor" /></GlyphChip>,
          title: chat.label,
          ariaLabel: `Open ${chat.label}`,
          onOpen: () => onOpen(chat.id),
          meta: chatContext(chat),
          aside: chat.started === false ? <HomeTileStatus>Not started</HomeTileStatus> : chat.lastOpenedAt,
        }))}
      />
      {firstChat ? <div className="pb-3"><FirstChatAction onClick={onNewChat} /></div> : null}
      <CollectionFooter
        hidden={chats.length - shownCount(chats.length, !started)}
        action={firstChat ? undefined : <AddAction label="New Chat" onClick={onNewChat} data="data-project-overview-new-chat" />}
      />
    </HomeTileSurface>
  );
}

// Outputs & Dashboards

function OutputsTile({
  outputs,
  dashboardCount,
  onOpenDashboards,
  onOpenAllOutputs,
  onOpenOutput,
}: {
  outputs: ProjectDashboardOutput[];
  dashboardCount: number;
  onOpenDashboards?: () => void;
  onOpenAllOutputs?: () => void;
  onOpenOutput?: (id: string) => void;
}) {
  const dashboardsLabel = dashboardCount === 0 ? "Dashboards" : plural(dashboardCount, "Dashboard");
  const open = (id: string) => (onOpenOutput ? onOpenOutput(id) : onOpenAllOutputs?.());

  const dashboardsCue = onOpenDashboards
    ? <OpenCue label={dashboardsLabel} ariaLabel={`Open ${dashboardsLabel}`} onClick={onOpenDashboards} />
    : null;

  if (outputs.length === 0) {
    return (
      <HomeTileSurface density="small" label="Outputs & Dashboards" className="@container">
        <div className="flex min-h-0 min-w-0 flex-1 items-center gap-3">
          <HomeTileEmptyStateSmall
            art={(className) => <DashboardBoardArt className={className} empty />}
            title="No saved outputs yet"
            body="Charts, tables and reports saved from a Chat appear here."
          />
          {dashboardsCue}
        </div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="large" label="Outputs & Dashboards" className="@container">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>
          {`${plural(outputs.length, "saved output")} · last updated ${outputs[0].updatedAt}`}
        </p>
        <span className="flex shrink-0 items-center gap-3">
          {dashboardsCue}
          {onOpenAllOutputs ? <OpenCue label="View all outputs" onClick={onOpenAllOutputs} /> : null}
        </span>
      </div>
      {(
        <ul className="mt-3 grid min-w-0 grid-cols-1 gap-3 @min-[36rem]:grid-cols-2 @min-[52rem]:grid-cols-4" aria-label="Saved outputs">
          {outputs.slice(0, OUTPUT_LIMIT).map((item) => (
            <li key={item.id} className="min-w-0">
              <HomeCollectionItemCard
                item={{
                  id: item.id,
                  title: item.name,
                  meta: `${outputTypeLabel(item.outputType)} · ${item.sourceContext}`,
                  detail: `Updated ${item.updatedAt}`,
                  preview: <OutputThumb type={item.outputType} height={76} />,
                  openLabel: `Open ${item.name}, ${outputTypeLabel(item.outputType)}, from ${item.sourceContext}`,
                  onOpen: () => open(item.id),
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </HomeTileSurface>
  );
}

// Vidgets

function VidgetsTile({
  vidgets,
  onViewAll,
  onCreate,
  onOpen,
}: {
  vidgets: ProjectWidgetItem[];
  onViewAll?: () => void;
  onCreate?: () => void;
  onOpen?: (id: string) => void;
}) {
  if (vidgets.length === 0) {
    return (
      <HomeTileSurface density="small" label="Vidgets" className="@container">
        <HomeTileEmptyStateSmall
          art={(className) => <VidgetArt className={className} />}
          title="No Vidgets yet"
          body="Assistants built on this Project appear here once a Project Owner or Manager creates one."
          action={onCreate ? { label: "Create Vidget", onClick: onCreate } : undefined}
          actionData="data-project-overview-create-vidget"
        />
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label="Vidgets">
      <TileSummaryRow
        summary={plural(vidgets.length, "Vidget")}
        clearance=""
        action={onViewAll ? { label: "View all", ariaLabel: "View all Vidgets", onClick: onViewAll } : undefined}
      />
      <CollectionItems
        label="Vidgets"
        list={vidgets.length > 1}
        art={(className) => <VidgetArt className={className} />}
        entries={vidgets.map((item) => ({
          key: item.id,
          leading: (size) => <GlyphChip size={size}><LuxiaVirtualAssistantIcon size={Math.round(size * 0.52)} color="currentColor" /></GlyphChip>,
          title: item.name,
          ariaLabel: `Open ${item.name}`,
          onOpen: onOpen ? () => onOpen(item.id) : undefined,
          meta: <HomeTileMeta icon={<VidgetChannelMetaIcon channel={item.channel} />}>{`${item.channelLabel} · ${item.sourceLabel}`}</HomeTileMeta>,
          aside: <HomeTileStatus>{item.statusLabel}</HomeTileStatus>,
        }))}
      />
      <CollectionFooter
        hidden={vidgets.length - shownCount(vidgets.length, vidgets.length > 1)}
        action={onCreate ? <AddAction label="Create Vidget" onClick={onCreate} data="data-project-overview-create-vidget" /> : undefined}
      />
    </HomeTileSurface>
  );
}

// Recent activity

function activityIcon(type: ProjectActivityType) {
  switch (type) {
    case "chat":
      return <LuxiaChatIcon size={16} color="currentColor" />;
    case "constellation":
      return <LuxiaConstellationIcon size={16} color="currentColor" />;
    case "source":
      return <LuxiaDatasourceIcon size={16} color="currentColor" />;
    case "dashboard":
    case "output":
      return <LuxiaDashboardIcon size={16} color="currentColor" />;
    case "virtual-assistant":
    case "widget":
      return <LuxiaVirtualAssistantIcon size={16} color="currentColor" />;
    case "member":
      return <Users size={16} strokeWidth={1.75} />;
    default:
      return <LuxiaGalaxyIcon size={16} color="currentColor" />;
  }
}

function ActivityTile({
  items,
  context,
  onOpen,
  onViewAll,
}: {
  items: ProjectActivityItem[];
  context: ActivityNavigationContext;
  onOpen: (item: ProjectActivityItem) => void;
  onViewAll?: () => void;
}) {
  if (items.length === 0) {
    return (
      <HomeTileSurface density="small" label="Recent activity" className="@container">
        <HomeTileEmptyStateSmall
          title="No activity yet"
          body="New Chats, Constellations, outputs and Vidgets in this Project appear here."
        />
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density="medium" label="Recent activity" className="@container">
      <TileSummaryRow
        summary="Latest first"
        clearance=""
        action={onViewAll ? { label: "View all activity", onClick: onViewAll } : undefined}
      />
      <ul className="-mx-2.5 mt-2 grid min-w-0 grid-cols-1 gap-x-6 gap-y-0.5 @min-[52rem]:grid-cols-2" aria-label="Recent activity">
        {items.slice(0, ACTIVITY_LIMIT).map((item) => (
          <li key={item.id} className="min-w-0">
            <HomeTileListRow
              leading={<GlyphChip size={32}>{activityIcon(item.type)}</GlyphChip>}
              title={item.primary}
              ariaLabel={`Open ${item.primary}`}
              onOpen={activityHasDestination(item, context) ? () => onOpen(item) : undefined}
              meta={item.secondary ? <HomeTileMeta>{item.secondary}</HomeTileMeta> : undefined}
              aside={item.timestamp}
            />
          </li>
        ))}
      </ul>
    </HomeTileSurface>
  );
}

// Page

/**
 * The fixed composition, ordered by the Project's state.
 * With usable knowledge: Galaxy beside Navigator and Vidgets, Constellations beside Chats, then
 * Outputs and Recent activity.
 *   ┌──────────── 8 ────────────┬──── 4 ────┐
 *   │ Galaxy                    │ Navigator │
 *   │                           │ Vidgets   │
 *   ├────────── 6 ──────┬───────┴── 6 ──────┤
 *   │ Constellations    │ Chats             │
 *   ├───────────────────┴───────────────────┤
 *   │ Outputs & Dashboards / Recent activity│
 *   └───────────────────────────────────────┘
 * Without it: adding knowledge leads, the Galaxy says it is not ready yet, and what has nothing to
 * show yet is a compact row of Small empty tiles.
 */
export function ProjectOverviewTiles(props: ProjectOverviewTilesProps) {
  const { onAskProject } = props;
  const ready = props.constellations.length > 0;

  const navigator = onAskProject ? (
    <OverviewTile key="navigator" section="navigator" surface="soft" heading="individual" className="">
      <NavigatorTile onAskProject={onAskProject} />
    </OverviewTile>
  ) : null;
  const galaxy = (className: string) => (
    <OverviewTile key="galaxy" section="galaxy" surface="featured" heading="individual" className={className}>
      <GalaxyTile
        constellations={props.constellations}
        galaxyInstruction={props.galaxyInstruction}
        onOpenGalaxy={props.onOpenGalaxy}
        onOpenGalaxySettings={props.onOpenGalaxySettings}
        onCreateVidget={props.onCreateVidgetFromGalaxy}
      />
    </OverviewTile>
  );
  const constellations = (className: string) => (
    <OverviewTile key="constellations" section="constellations" layered className={className}>
      <ConstellationsTile
        constellations={props.constellations}
        totalConstellations={props.totalConstellations}
        onOpen={props.onOpenConstellation}
        onOpenSettings={props.onOpenConstellationSettings}
        onViewAll={props.onViewAllConstellations}
        onAdd={props.onAddConstellation}
      />
    </OverviewTile>
  );
  const chats = (className: string) => (
    <OverviewTile key="chats" section="chats" layered className={className}>
      <ChatsTile
        chats={props.chats}
        hasUsableConstellation={ready}
        onOpen={props.onOpenChat}
        onViewAll={props.onViewAllChats}
        onNewChat={props.onNewChat}
      />
    </OverviewTile>
  );
  const outputs = (className: string) => (
    <OverviewTile key="outputs" section="outputs" layered className={className}>
      <OutputsTile
        outputs={props.outputs}
        dashboardCount={props.dashboardCount}
        onOpenDashboards={props.onOpenDashboards}
        onOpenAllOutputs={props.onOpenAllOutputs}
        onOpenOutput={props.onOpenOutput}
      />
    </OverviewTile>
  );
  const vidgets = (className: string) => (
    <OverviewTile key="vidgets" section="vidgets" layered className={className}>
      <VidgetsTile
        vidgets={props.vidgets}
        onViewAll={props.onViewAllVidgets}
        onCreate={props.onCreateVidget}
        onOpen={props.onOpenVidget}
      />
    </OverviewTile>
  );
  const activity = (className: string) => (
    <OverviewTile key="activity" section="activity" className={className}>
      <ActivityTile
        items={props.activity}
        context={props.activityContext}
        onOpen={props.onOpenActivity}
        onViewAll={props.onViewAllActivity}
      />
    </OverviewTile>
  );

  if (ready) {
    return (
      <div className="grid min-w-0 grid-cols-12 gap-x-4 gap-y-6" data-project-overview-tiles="" data-project-overview-state="ready">
        {galaxy("col-span-12 lg:col-span-8")}
        <div className="col-span-12 flex min-w-0 flex-col gap-6 lg:col-span-4">
          {navigator}
          {vidgets("")}
        </div>
        {constellations("col-span-12 lg:col-span-6")}
        {chats("col-span-12 lg:col-span-6")}
        {outputs("col-span-12")}
        {activity("col-span-12")}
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
    <div className="grid min-w-0 grid-cols-12 gap-x-4 gap-y-6" data-project-overview-tiles="" data-project-overview-state="no-knowledge">
      <div className="col-span-12 flex min-w-0 flex-col gap-6 lg:col-span-8">
        {constellations("")}
        {chats("")}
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
