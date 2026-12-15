// Development-only visual catalog of the existing Luxia tiles (tile-catalog.html). Renders the real tile
// components with neutral demo data, laid out by the real HomeTileGrid so every tile has its product size.
// Nothing here changes product components, layouts, settings or user data.
import { useMemo, useState, type ReactNode } from "react";
import {
  HOME_LAYOUT_SCHEMA_VERSION,
  HOME_TILE_SECTIONS,
  HOME_TILE_SIZE_PRESETS,
  HomeTileGrid,
  type HomeLayout,
  type HomeTile,
  type HomeTileSurfaceStyle,
  type HomeTileType,
} from "@/app/features/home/homeBuilder";
import type { HomeTileSize } from "@/app/features/home/homeBuilder/types";
import { ChatHomeTile, ChatsCollectionHomeTile } from "@/app/features/home/homeBuilder/ChatHomeTiles";
import { GalaxiesCollectionHomeTile, GalaxyHomeTile } from "@/app/features/home/homeBuilder/GalaxyHomeTiles";
import { ConstellationHomeTile, ConstellationsCollectionHomeTile, DataSourceHomeTile, DataSourcesCollectionHomeTile } from "@/app/features/home/homeBuilder/KnowledgeHomeTiles";
import { DashboardHomeTile, DashboardsCollectionHomeTile, LegacyDashboardHomeTile } from "@/app/features/home/homeBuilder/DashboardHomeTiles";
import { LegacyToolHomeTile, ToolHomeTile, ToolsCollectionHomeTile, VidgetHomeTile, VidgetsCollectionHomeTile } from "@/app/features/home/homeBuilder/ToolHomeTile";
import { ProjectHomeTile } from "@/app/features/home/homeBuilder/ProjectHomeTile";
import { ProjectListHomeTile, ProjectsEmptyTile } from "@/app/features/home/homeBuilder/ProjectListHomeTile";
import { CollectionHomeTile } from "@/app/features/home/homeBuilder/CollectionHomeTile";
import { HomeUnavailableTile } from "@/app/features/home/homeBuilder/HomeTileSurface";
import { TryExampleHomeTile } from "@/app/features/home/homeBuilder/GuideHomeTiles";
import { ProjectsPreview } from "@/app/features/project";
import { ProjectOverviewTiles } from "@/app/features/project-overview/ProjectOverviewTiles";
import { LuxiaDashboardIcon } from "@/assets/icons";
import { Clock3 } from "lucide-react";
import * as F from "./fixtures";
import { FAMILY_NOTES } from "./notes";

type State = "populated" | "empty" | "unavailable" | "archived" | "not-ready" | "restricted";
type Surface = HomeTileSurfaceStyle;
interface Entry {
  key: string;
  family: string;
  type: HomeTileType;
  size: HomeTileSize;
  surface: Surface;
  state: State;
  caption: string;
  node: ReactNode;
}

const SURFACES: Surface[] = ["default", "soft", "featured"];
const SIZE_LABEL: Record<HomeTileSize, string> = { small: "Small", medium: "Medium", large: "Large", "two-thirds": "Two-thirds", wide: "Full width", "wide-tall": "Full-tall" };
const COUNTS = [1, 2, 3, 4, 6, 9];
const empty = (what: string) => ({ title: `No ${what} yet`, body: `Your ${what} appear here.`, action: { label: "Create", onClick: F.noop } });
const viewAll = { label: "View all", ariaLabel: "View all", onClick: F.noop };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** two-thirds and wide-tall are grid sizes; the components take a base density plus a flag. */
const base = (size: HomeTileSize) => (size === "two-thirds" ? "large" : size === "wide-tall" ? "wide" : size) as "small" | "medium" | "large" | "wide";

// ---------------------------------------------------------------------------------------------------
// Entries per family (product tiles)
// ---------------------------------------------------------------------------------------------------
function productEntries(): Entry[] {
  const out: Entry[] = [];
  const add = (e: Omit<Entry, "key">) => out.push({ ...e, key: `${e.family}|${e.caption}|${e.size}|${e.surface}|${e.state}|${out.length}` });
  const appearances = (family: string, type: HomeTileType, size: HomeTileSize, node: ReactNode) =>
    SURFACES.forEach((surface) => add({ family, type, size, surface, state: "populated", caption: `Appearance · ${surface}`, node }));

  // Projects collection
  (["small", "medium", "large", "two-thirds", "wide"] as HomeTileSize[]).forEach((size) => {
    COUNTS.forEach((n) => add({ family: "Projects", type: "projects-collection", size, surface: "default", state: "populated", caption: plural(n, "item"),
      node: <ProjectListHomeTile view="updated" projects={F.projects.slice(0, n)} total={n} density={base(size)} twoThirds={size === "two-thirds"} onOpenProject={F.noop} onViewAll={F.noop} onNavigate={F.noop} quickAccessFor={() => ({ constellations: 5, chats: 6, dashboards: 2, vidgets: 1 })} /> }));
    add({ family: "Projects", type: "projects-collection", size, surface: "default", state: "empty", caption: "0 items",
      node: <ProjectsEmptyTile density={size === "two-thirds" ? "two-thirds" : base(size)} label="Projects" view="updated" empty={empty("Projects")} /> });
  });
  add({ family: "Projects", type: "projects-collection", size: "wide-tall", surface: "default", state: "populated", caption: "9 items (Projects preview)",
    node: <ProjectsPreview projects={F.projects} pinnedProjectOrder={[F.projects[0].id]} onViewAll={F.noop} onToggleProjectPin={F.noop} onOpenProject={F.noop} sections="recent" recentSection={{ title: "Recently updated projects", order: "updated" }} recentPreviewCount={6} onRecentPreviewCountChange={F.noop} recentViewMode="grid" onRecentViewModeChange={F.noop} headingIdSuffix="-catalog" /> });
  appearances("Projects", "projects-collection", "large", <ProjectListHomeTile view="updated" projects={F.projects.slice(0, 4)} total={4} density="large" onOpenProject={F.noop} onViewAll={F.noop} />);

  // Project (individual)
  (["small", "medium", "large", "two-thirds"] as HomeTileSize[]).forEach((size) => {
    add({ family: "Project", type: "project", size, surface: "default", state: "populated", caption: "Project",
      node: <ProjectHomeTile project={F.projects[0]} density={base(size) as "small" | "medium" | "large"} twoThirds={size === "two-thirds"} onOpenProject={F.noop} onNavigate={F.noop} onTogglePin={F.noop} quickAccess={{ constellations: 5, chats: 6, dashboards: 2, vidgets: 1 }} /> });
    add({ family: "Project", type: "project", size, surface: "default", state: "archived", caption: "Archived Project",
      node: <ProjectHomeTile project={F.archivedProject} density={base(size) as "small" | "medium" | "large"} twoThirds={size === "two-thirds"} onOpenProject={F.noop} onNavigate={F.noop} /> });
  });
  add({ family: "Project", type: "project", size: "medium", surface: "default", state: "unavailable", caption: "No longer available", node: <HomeUnavailableTile typeLabel="Project" /> });
  appearances("Project", "project", "medium", <ProjectHomeTile project={F.projects[1]} density="medium" onOpenProject={F.noop} onNavigate={F.noop} quickAccess={{ constellations: 5, chats: 6 }} />);

  // Chats collection
  (["small", "medium", "large", "two-thirds", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Chats", type: "chats-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: plural(n, "item"),
      node: <ChatsCollectionHomeTile density={size === "two-thirds" ? "two-thirds" : base(size)} chats={F.chats(n)} label="Recent chats" summary={plural(n, "Chat")} count={plural(n, "Chat")} empty={empty("Chats")} viewAll={viewAll} onNewChat={F.noop} /> }));
  });
  appearances("Chats", "chats-collection", "large", <ChatsCollectionHomeTile density="large" chats={F.chats(4)} label="Recent chats" summary="4 Chats" count="4 Chats" empty={empty("Chats")} viewAll={viewAll} />);

  // Chat (individual)
  (["small", "medium"] as HomeTileSize[]).forEach((size) => {
    add({ family: "Chat", type: "chat", size, surface: "default", state: "populated", caption: "Chat", node: <ChatHomeTile density={size as "small" | "medium"} chat={F.chats(1)[0]} openProject={{ ariaLabel: "Open Project", onClick: F.noop }} /> });
  });
  add({ family: "Chat", type: "chat", size: "medium", surface: "default", state: "unavailable", caption: "No longer available", node: <HomeUnavailableTile typeLabel="Chat" /> });
  appearances("Chat", "chat", "medium", <ChatHomeTile density="medium" chat={F.chats(2)[1]} />);

  // Galaxies collection
  (["small", "medium", "large", "two-thirds", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Galaxies", type: "galaxies-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: plural(n, "item") + (size === "two-thirds" ? " (renders Large)" : ""),
      node: <GalaxiesCollectionHomeTile density={base(size)} galaxies={F.galaxies(n)} label="Galaxies" summary={plural(n, "Galaxy")} count={plural(n, "Galaxy")} empty={empty("Galaxies")} viewAll={viewAll} /> }));
  });

  // Galaxy (individual)
  (["small", "medium"] as HomeTileSize[]).forEach((size) => {
    const d = size as "small" | "medium";
    add({ family: "Galaxy", type: "galaxy", size, surface: "featured", state: "populated", caption: "Galaxy (Home)", node: <GalaxyHomeTile density={d} galaxy={F.galaxies(1)[0]} openProject={{ ariaLabel: "Open Project", onClick: F.noop }} /> });
    add({ family: "Galaxy", type: "galaxy", size, surface: "featured", state: "not-ready", caption: "Galaxy · not ready", node: <GalaxyHomeTile density={d} galaxy={{ ...F.galaxies(1)[0], constellationCount: 0, constellations: [] }} unavailableReason="Ready after documents or data are added." /> });
  });
  add({ family: "Galaxy", type: "galaxy", size: "medium", surface: "featured", state: "populated", caption: "Galaxy (Project Overview: details + Settings)",
    node: <GalaxyHomeTile density="medium" galaxy={F.galaxies(1)[0]} settingsLabel details={<p className="luxia-type-meta">Capabilities · 2 Tools — Answers from · 5 Constellations</p>} /> });
  add({ family: "Galaxy", type: "galaxy", size: "medium", surface: "default", state: "unavailable", caption: "No longer available", node: <HomeUnavailableTile typeLabel="Galaxy" /> });
  appearances("Galaxy", "galaxy", "medium", <GalaxyHomeTile density="medium" galaxy={F.galaxies(2)[1]} />);

  // Constellations collection (render-only on Home; used on Project Overview)
  (["small", "medium", "large", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Constellations", type: "constellations-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: `${plural(n, "item")} · grouped by Project (Home)`,
      node: <ConstellationsCollectionHomeTile density={base(size)} items={F.constellations(n)} label="Constellations" empty={empty("Constellations")} viewAll={viewAll} /> }));
  });
  add({ family: "Constellations", type: "constellations-collection", size: "medium", surface: "default", state: "populated", caption: "6 items · Project Overview (not grouped, max 4, Add)",
    node: <ConstellationsCollectionHomeTile density="medium" items={F.constellations(6)} label="Constellations" grouped={false} maxItems={4} empty={empty("Constellations")} viewAll={viewAll} create={{ label: "Add Constellation", onClick: F.noop }} /> });
  add({ family: "Constellations", type: "constellations-collection", size: "medium", surface: "default", state: "restricted", caption: "0 usable · restricted (Overview copy)",
    node: <ConstellationsCollectionHomeTile density="medium" items={[]} label="Constellations" grouped={false} empty={{ title: "No Constellations available to you", body: "This Project has 3 Constellations, but their Data Sources are not shared with you." }} /> });

  // Constellation (individual)
  (["small", "medium"] as HomeTileSize[]).forEach((size) => {
    add({ family: "Constellation", type: "constellation", size, surface: "default", state: "populated", caption: "Constellation",
      node: <ConstellationHomeTile density={size as "small" | "medium"} item={F.constellations(1)[0]} description="Sales and finance tables for quarterly reporting." recentChatCount={2} sourceCount={2}
        continueChat={{ label: "Continue Chat", ariaLabel: "Continue Chat", onClick: F.noop }} settings={{ label: "Settings", ariaLabel: "Settings", onClick: F.noop }}
        recentChats={F.chats(2).map((c) => ({ id: c.id, title: c.title, when: c.activity?.short, openLabel: c.openLabel, onOpen: F.noop }))} /> });
  });

  // Data Sources (render-only on Home)
  (["small", "medium", "large", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Data Sources", type: "data-sources-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: plural(n, "item"),
      node: <DataSourcesCollectionHomeTile density={base(size)} items={F.dataSources(n)} label="Data Sources" empty={empty("Data Sources")} onOpenAll={F.noop} /> }));
  });
  (["small", "medium"] as HomeTileSize[]).forEach((size) => add({ family: "Data Source", type: "data-source", size, surface: "default", state: "populated", caption: "Data Source", node: <DataSourceHomeTile density={size as "small" | "medium"} item={F.dataSources(1)[0]} /> }));

  // Dashboards
  (["small", "medium", "large", "two-thirds", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Dashboards", type: "dashboards-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: plural(n, "item"),
      node: <DashboardsCollectionHomeTile density={base(size)} twoThirds={size === "two-thirds"} items={F.dashboards(n)} total={n} label="Dashboards" empty={empty("Dashboards")} viewAll={viewAll} /> }));
  });
  (["small", "medium", "large", "two-thirds"] as HomeTileSize[]).forEach((size) => add({ family: "Dashboard", type: "dashboard", size, surface: "default", state: "populated", caption: "Dashboard",
    node: <DashboardHomeTile density={base(size) as "small" | "medium" | "large"} twoThirds={size === "two-thirds"} item={F.dashboards(1)[0]} openProject={{ ariaLabel: "Open Project", onClick: F.noop }} /> }));
  add({ family: "Dashboard", type: "dashboard", size: "medium", surface: "default", state: "unavailable", caption: "No longer available (Choose / Remove)",
    node: <HomeUnavailableTile typeLabel="Dashboard" actions={[{ label: "Choose Dashboard", onClick: F.noop }, { label: "Remove", onClick: F.noop }]} /> });

  // Vidgets
  (["small", "medium", "large", "two-thirds", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, ...COUNTS].forEach((n) => add({ family: "Vidgets", type: "vidgets-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: plural(n, "item"),
      node: <VidgetsCollectionHomeTile density={base(size)} twoThirds={size === "two-thirds"} items={F.vidgets(n)} label="Vidgets" empty={empty("Vidgets")} viewAll={viewAll} /> }));
  });
  add({ family: "Vidgets", type: "vidgets-collection", size: "small", surface: "default", state: "restricted", caption: "0 items · no create permission (Overview copy)",
    node: <VidgetsCollectionHomeTile density="small" items={[]} label="Vidgets" empty={{ title: "No Vidgets yet", body: "Owners and Managers create these." }} /> });
  (["small", "medium", "large", "two-thirds"] as HomeTileSize[]).forEach((size) => add({ family: "Vidget", type: "vidget", size, surface: "default", state: "populated", caption: "Vidget",
    node: <VidgetHomeTile density={base(size) as "small" | "medium" | "large"} twoThirds={size === "two-thirds"} item={F.vidgets(1)[0]} /> }));

  // Tools
  (["small", "medium", "two-thirds"] as HomeTileSize[]).forEach((size) => add({ family: "Tools", type: "tools-collection", size, surface: "soft", state: "populated", caption: `${plural(F.tools.length, "tool")}`,
    node: <ToolsCollectionHomeTile density={base(size)} twoThirds={size === "two-thirds"} tools={F.tools} onOpen={F.noop} label="Tools" viewAll={viewAll} /> }));
  add({ family: "Tools", type: "tools-collection", size: "medium", surface: "soft", state: "restricted", caption: "One tool unavailable (reason shown)",
    node: <ToolsCollectionHomeTile density="medium" tools={F.tools} onOpen={F.noop} label="Tools" unavailable={(id) => (id === F.tools[F.tools.length - 1]?.id ? "Needs a Project with a Constellation" : undefined)} /> });
  F.tools.forEach((tool) => (["small", "medium", "large"] as HomeTileSize[]).forEach((size) => add({ family: "Tool", type: "tool", size, surface: "default", state: "populated", caption: tool.name ?? tool.id,
    node: <ToolHomeTile tool={tool} density={size as "small" | "medium" | "large"} onOpen={F.noop} /> })));
  add({ family: "Tool", type: "tool", size: "medium", surface: "default", state: "restricted", caption: "Unavailable reason",
    node: <ToolHomeTile tool={F.tools[0]} density="medium" onOpen={F.noop} unavailableReason="Needs a Project with a Constellation" /> });

  // Generic collection (Project Overview: Outputs & Dashboards = cards, Recent activity = rows)
  (["small", "medium", "large", "wide"] as HomeTileSize[]).forEach((size) => {
    [0, 4].forEach((n) => {
      add({ family: "Outputs & Activity (Overview)", type: "dashboards-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: `Outputs · cards · ${plural(n, "item")}`,
        node: <CollectionHomeTile density={n === 0 ? "small" : base(size)} layout="cards" label="Outputs & Dashboards" icon={(s) => <LuxiaDashboardIcon size={s} color="currentColor" />} items={F.genericItems(n, "cards")} summary={`${plural(n, "saved output")}`} viewAll={{ label: "View all outputs", onClick: F.noop }} empty={{ title: "No saved outputs yet", body: "Saved from your Chats." }} /> });
      add({ family: "Outputs & Activity (Overview)", type: "chats-collection", size, surface: "default", state: n === 0 ? "empty" : "populated", caption: `Recent activity · rows · ${plural(n, "item")}`,
        node: <CollectionHomeTile density={n === 0 ? "small" : base(size)} label="Recent activity" icon={(s) => <Clock3 size={s} strokeWidth={1.75} />} items={F.genericItems(n, "rows")} summary="Latest first" viewAll={{ label: "View all activity", onClick: F.noop }} empty={{ title: "No activity yet", body: "Changes in this Project appear here." }} /> });
    });
  });

  // Discover (system section on Home)
  (["medium", "large", "wide"] as HomeTileSize[]).forEach((size) => add({ family: "Discover (system section)", type: "try-example", size, surface: "featured", state: "populated", caption: "Discover",
    node: <TryExampleHomeTile density={base(size) as "medium" | "large"} examples={DISCOVER} onHide={F.noop} /> }));
  return out;
}

const DISCOVER = [
  { id: "ask", title: "Ask across your Project", outcome: "Answers from every Constellation", actionLabel: "Try it", opens: "Galaxy", art: "galaxy" as const, onTry: F.noop },
  { id: "write", title: "Draft with Writing Assistant", outcome: "Polished text in minutes", actionLabel: "Try it", opens: "Writing Assistant", art: "write" as const, onTry: F.noop },
  { id: "verify", title: "Check a document", outcome: "Findings with sources", actionLabel: "Try it", opens: "VerifAI", art: "verify" as const, onTry: F.noop },
];

function legacyEntries(): Entry[] {
  return [
    { key: "legacy-tool", family: "Legacy (not used in the product)", type: "tool", size: "medium", surface: "default", state: "populated", caption: "LegacyToolHomeTile",
      node: <LegacyToolHomeTile tool={F.tools[0]} density="medium" onOpen={F.noop} /> },
    { key: "legacy-dashboard", family: "Legacy (not used in the product)", type: "dashboard", size: "medium", surface: "default", state: "populated", caption: "LegacyDashboardHomeTile",
      node: <LegacyDashboardHomeTile density="medium" item={F.dashboards(1)[0]} openProject={{ ariaLabel: "Open Project", onClick: F.noop }} /> },
  ];
}

// ---------------------------------------------------------------------------------------------------
// Layout: entries placed left to right, wrapping at 12 columns, rendered by the real HomeTileGrid
// ---------------------------------------------------------------------------------------------------
function toLayout(entries: Entry[]): HomeLayout {
  let x = 0, y = 0, rowH = 0;
  const tiles: HomeTile[] = entries.map((entry) => {
    const preset = HOME_TILE_SIZE_PRESETS[entry.size];
    if (x + preset.w > 12) { x = 0; y += rowH; rowH = 0; }
    const tile = { id: entry.key, type: entry.type, x, y, w: preset.w, h: preset.h, config: { surface: entry.surface } } as HomeTile;
    x += preset.w; rowH = Math.max(rowH, preset.h);
    return tile;
  });
  return { schemaVersion: HOME_LAYOUT_SCHEMA_VERSION, tiles };
}

function Grid({ entries, editing = false }: { entries: Entry[]; editing?: boolean }) {
  const byId = useMemo(() => new Map(entries.map((e) => [e.key, e])), [entries]);
  const [edited, setEdited] = useState<HomeLayout | null>(null);
  const layout = editing && edited ? edited : toLayout(entries);
  return (
    <HomeTileGrid
      layout={layout}
      editing={editing}
      renderTile={(tile) => byId.get(tile.id)?.node ?? null}
      getTileLabel={(tile) => byId.get(tile.id)?.caption ?? tile.type}
      getTileSection={(tile) => {
        const e = byId.get(tile.id);
        if (!e) return null;
        return { ...HOME_TILE_SECTIONS[e.type], title: `${e.family} · ${SIZE_LABEL[e.size]}`, subtitle: `${e.caption} · ${e.surface} · ${e.state}` };
      }}
      onLayoutChange={editing ? (next) => setEdited(next) : undefined}
      onRemoveTile={editing ? F.noop : undefined}
      onConfigureTile={editing ? F.noop : undefined}
      onSetTileSurface={editing ? F.noop : undefined}
    />
  );
}

// ---------------------------------------------------------------------------------------------------
// Project Overview compositions (the real component)
// ---------------------------------------------------------------------------------------------------
function overviewProps(kind: "not-ready" | "one" | "three") {
  const project = F.projects[0];
  const ready = kind !== "not-ready";
  const now = Date.now();
  const cons = ready ? Array.from({ length: 5 }, (_, i) => ({ id: `con-${i}`, label: `Constellation name ${String(i + 1).padStart(2, "0")}`, type: (["database", "pdf", "csv"] as const)[i % 3] as never, projectId: project.id, sourceCount: 2, updatedAtTimestamp: now - i * 3600_000 })) : [];
  const chats = ready ? Array.from({ length: 6 }, (_, i) => ({ id: `chat-${i}`, label: `Chat name ${String(i + 1).padStart(2, "0")}`, projectId: project.id, chatSource: "constellation" as const, constellationId: `con-${i % 5}`, constellationName: `Constellation name 0${(i % 5) + 1}`, lastOpenedAt: "2h ago", lastOpenedTimestamp: now - i * 3600_000, started: true })) : [];
  const outputs = kind === "three" || kind === "one" ? Array.from({ length: 4 }, (_, i) => ({ id: `out-${i}`, projectId: project.id, name: `Output name 0${i + 1}`, outputType: (i % 2 ? "table" : "chart") as never, conversationSource: "galaxy" as never, sourceContext: "Galaxy", updatedAt: "2h ago", updatedAtTimestamp: now, createdByUserId: "user-05" })) : [];
  const activity = kind === "three" ? Array.from({ length: 4 }, (_, i) => ({ id: `act-${i}`, projectId: project.id, type: "chat" as never, primary: `Chat name 0${i + 1} was created`, secondary: "Constellation name 01", timestamp: "2h", timestampValue: now })) : [];
  const vidgets = kind === "three" ? Array.from({ length: 3 }, (_, i) => ({ id: `vid-${i}`, projectId: project.id, name: `Vidget name 0${i + 1}`, channel: "website" as never, channelLabel: "Website", sourceType: "galaxy" as never, sourceLabel: "Galaxy name 01", statusLabel: "Live", sourceAvailable: true, updatedAt: "2h ago" })) : [];
  return {
    project, galaxyName: "Galaxy name 01", chats, constellations: cons, totalConstellations: cons.length, outputs, dashboardCount: 2, vidgets, activity,
    activityContext: { projectId: project.id, chatIds: new Set<string>(), constellationIds: new Set<string>(), outputIds: new Set<string>(), vidgetIds: new Set<string>(), hasGalaxy: true },
    onAskProject: F.noop, onOpenGalaxy: F.noop, onOpenGalaxySettings: F.noop, onOpenConstellation: F.noop, onOpenConstellationSettings: F.noop, onViewAllConstellations: F.noop,
    onAddConstellation: F.noop, onOpenChat: F.noop, onViewAllChats: F.noop, onNewChat: F.noop, onOpenDashboards: F.noop, onOpenAllOutputs: F.noop, onOpenOutput: F.noop,
    onViewAllVidgets: F.noop, onCreateVidget: F.noop, onOpenVidget: F.noop, onOpenActivity: F.noop, onViewAllActivity: F.noop,
  };
}

// ---------------------------------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------------------------------
const STATES: State[] = ["populated", "empty", "unavailable", "archived", "not-ready", "restricted"];
const SIZES: HomeTileSize[] = ["small", "medium", "large", "two-thirds", "wide", "wide-tall"];

export function TileCatalog() {
  const all = useMemo(() => productEntries(), []);
  const legacy = useMemo(() => legacyEntries(), []);
  const families = useMemo(() => [...new Set(all.map((e) => e.family))], [all]);
  const [family, setFamily] = useState("all");
  const [size, setSize] = useState("all");
  const [surface, setSurface] = useState("all");
  const [state, setState] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  // Search matches the tile's family, caption (name, items), size, appearance and state.
  const matchesQuery = (e: Entry) => !q || `${e.family} ${e.caption} ${e.size} ${SIZE_LABEL[e.size]} ${e.surface} ${e.state} ${e.type}`.toLowerCase().includes(q);
  const match = (e: Entry) => (family === "all" || e.family === family) && (size === "all" || e.size === size) && (surface === "all" || e.surface === surface) && (state === "all" || e.state === state) && matchesQuery(e);
  const shown = all.filter(match);
  const filtered = family !== "all" || size !== "all" || surface !== "all" || state !== "all" || q !== "";
  const clear = () => { setFamily("all"); setSize("all"); setSurface("all"); setState("all"); setQuery(""); };
  const select = (label: string, value: string, set: (v: string) => void, options: string[]) => (
    <label className="flex flex-col gap-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)} className="rounded-[8px] border px-2 py-1.5 luxia-type-body-small" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)", color: "var(--luxia-text-primary)" }}>
        <option value="all">All</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
  const anchor = (name: string) => `fam-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  const visibleFamilies = families.filter((f) => shown.some((e) => e.family === f));
  return (
    // The app's global styles keep html and body from scrolling, so the catalog scrolls inside its own areas.
    <div className="flex overflow-hidden" style={{ height: "100vh", background: "var(--luxia-surface-background)" }}>
      <aside className="flex w-[260px] shrink-0 flex-col gap-4 border-r p-4" style={{ height: "100vh", overflowY: "auto", background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)" }}>
        <div>
          <p className="luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>Development only</p>
          <h1 className="luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }}>Luxia tile catalog</h1>
          <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Real components, demo data, product sizes. {shown.length} tiles shown.</p>
        </div>
        <label className="flex flex-col gap-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, family, size, appearance, state"
            className="rounded-[8px] border px-2.5 py-1.5 luxia-type-body-small outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)", color: "var(--luxia-text-primary)" }}
            data-catalog-search=""
          />
        </label>
        {select("Family", family, setFamily, families)}
        {select("Size", size, setSize, SIZES.map(String))}
        {select("Appearance", surface, setSurface, SURFACES)}
        {select("State", state, setState, STATES)}
        <button type="button" onClick={clear} disabled={!filtered} className="self-start rounded-[8px] border px-3 py-1.5 luxia-type-body-small disabled:opacity-40" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-primary)" }} data-catalog-clear="">
          Clear filters
        </button>
        <nav className="flex flex-col gap-0.5" aria-label="Sections">
          <p className="mt-2 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>Product tiles</p>
          {visibleFamilies.map((f) => <a key={f} href={`#${anchor(f)}`} className="rounded px-2 py-1 luxia-type-body-small hover:bg-[var(--luxia-opacity-brand-secondary-08)]" style={{ color: "var(--luxia-text-primary)" }}>{f}</a>)}
          {filtered ? <p className="mt-3 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Customization mode, Project Overview and Legacy appear when filters are cleared.</p> : null}
          {!filtered ? <>
          <p className="mt-3 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>Contexts</p>
          <a href="#edit-mode" className="rounded px-2 py-1 luxia-type-body-small" style={{ color: "var(--luxia-text-primary)" }}>Customization mode</a>
          <a href="#overview" className="rounded px-2 py-1 luxia-type-body-small" style={{ color: "var(--luxia-text-primary)" }}>Project Overview</a>
          <p className="mt-3 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>Not in the product</p>
          <a href="#legacy" className="rounded px-2 py-1 luxia-type-body-small" style={{ color: "var(--luxia-text-primary)" }}>Legacy components</a>
          </> : null}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-6" style={{ height: "100vh", overflowY: "auto" }} data-catalog-scroll="">
        <div className="mx-auto w-full max-w-[1100px] space-y-14">
          {visibleFamilies.length === 0 ? (
            <div className="rounded-[12px] border p-6 text-center" style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)" }} data-catalog-no-results="">
              <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>No tiles match these filters</p>
              <p className="mt-1 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>Try another search term, or widen the family, size, appearance or state.</p>
              <button type="button" onClick={clear} className="mt-3 rounded-[8px] border px-3 py-1.5 luxia-type-body-small" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-primary)" }}>Clear filters</button>
            </div>
          ) : null}
          {visibleFamilies.map((f) => {
            const entries = shown.filter((e) => e.family === f);
            const note = FAMILY_NOTES[f];
            return (
              <section key={f} id={anchor(f)} className="scroll-mt-6">
                <h2 className="luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }}>{f}</h2>
                {note ? <div className="mt-2 mb-5 rounded-[10px] border p-3 luxia-type-body-small" style={{ background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}>{note}</div> : <div className="mb-5" />}
                {SIZES.filter((s) => entries.some((e) => e.size === s)).map((s) => (
                  <div key={s} className="mb-8">
                    <p className="mb-2 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>{SIZE_LABEL[s]}</p>
                    <Grid entries={entries.filter((e) => e.size === s)} />
                  </div>
                ))}
              </section>
            );
          })}

          {/* Fixed contexts can't be filtered: shown only when no search or filter is active. */}
          {!filtered ? (<>
          <section id="edit-mode" className="scroll-mt-6">
            <h2 className="luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }}>Customization mode (real tile controls)</h2>
            <p className="mt-1 mb-5 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>Same grid with editing on: drag handle, Change, ⋯ (size, move, appearance), ×, resize edges. Changes stay in this page's memory only.</p>
            <Grid editing entries={[
              all.find((e) => e.family === "Chat" && e.size === "medium" && e.state === "populated")!,
              all.find((e) => e.family === "Projects" && e.size === "two-thirds" && e.caption === "4 items")!,
              all.find((e) => e.family === "Galaxy" && e.size === "medium" && e.state === "populated")!,
              all.find((e) => e.family === "Tools" && e.size === "two-thirds")!,
              all.find((e) => e.family === "Dashboards" && e.size === "small" && e.caption === "2 items")!,
            ].filter(Boolean)} />
          </section>

          <section id="overview" className="scroll-mt-6 space-y-10">
            <div>
              <h2 className="luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }}>Project Overview (fixed composition)</h2>
              <p className="mt-1 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>The real ProjectOverviewTiles. Not ready · ready with outputs only · ready with outputs, activity and Vidgets.</p>
            </div>
            {(["not-ready", "one", "three"] as const).map((k) => (
              <div key={k}>
                <p className="mb-3 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>{k === "not-ready" ? "Not ready (no usable Constellation)" : k === "one" ? "Ready · one family with content" : "Ready · three families with content"}</p>
                <ProjectOverviewTiles {...overviewProps(k)} />
              </div>
            ))}
          </section>

          <section id="legacy" className="scroll-mt-6">
            <h2 className="luxia-type-title-section" style={{ color: "var(--luxia-text-primary)" }}>Legacy components (not used in the product)</h2>
            <p className="mt-1 mb-5 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>Kept behind feature flags for rollback. Other unused components (FocusHomeTile, WhatsNewHomeTile, GetStartedHomeTile, HiddenGuideBar, EntityHomeTile and the other Legacy* tiles) need removed data or contexts and are listed, not rendered.</p>
            <Grid entries={legacy} />
          </section>
          </>) : null}
        </div>
      </main>
    </div>
  );
}
