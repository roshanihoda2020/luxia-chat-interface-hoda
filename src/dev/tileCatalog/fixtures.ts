// Neutral demo items for the development-only tile catalog. Shaped like the real tile item types; every
// handler is a no-op, and nothing here reads or writes browser storage.
import type { HomeChatTileItem } from "@/app/features/home/homeBuilder/ChatHomeTiles";
import type { HomeGalaxyTileItem } from "@/app/features/home/homeBuilder/GalaxyHomeTiles";
import type { HomeConstellationTileItem, HomeDataSourceTileItem } from "@/app/features/home/homeBuilder/KnowledgeHomeTiles";
import type { HomeDashboardTileItem } from "@/app/features/home/homeBuilder/DashboardHomeTiles";
import type { HomeVidgetTileItem } from "@/app/features/home/homeBuilder/ToolHomeTile";
import type { HomeCollectionItem } from "@/app/features/home/homeBuilder/CollectionHomeTile";
import type { HomeProjectCard } from "@/app/features/project/types";
import { HOME_PROJECTS } from "@/app/features/project/data";
import { LUXIA_TOOLS } from "@/app/features/tools/data";

export const noop = () => console.info("[tile catalog] action (no-op)");
const nn = (i: number) => String(i + 1).padStart(2, "0");
const kinds = ["database", "pdf", "csv"] as const;
const kindLabel = { database: "Database", pdf: "PDF", csv: "CSV" } as const;
const times = ["Opened just now", "Opened 2h ago", "Opened yesterday", "Opened Mon", "Opened 3 days ago", "Opened last week", "Opened 14 Nov", "Opened 2 Nov", "Opened 20 Oct"];

export const projects: HomeProjectCard[] = HOME_PROJECTS.slice(0, 9);
export const archivedProject: HomeProjectCard = { ...HOME_PROJECTS[0], status: "archived" } as HomeProjectCard;

export const chats = (n: number): HomeChatTileItem[] => Array.from({ length: n }, (_, i) => ({
  id: `chat-${nn(i)}`,
  title: `Chat name ${nn(i)}`,
  projectName: `Project name ${nn(i % 3)}`,
  constellationName: `Constellation name ${nn(i)}`,
  constellationType: kindLabel[kinds[i % 3]],
  activity: { short: times[i].replace("Opened ", ""), long: times[i] },
  pinned: i === 0,
  openLabel: `Open Chat name ${nn(i)}`,
  onOpen: noop,
  openProject: { ariaLabel: "Open Project", onClick: noop },
  openConstellation: { ariaLabel: "Open Constellation", onClick: noop },
}));

export const galaxies = (n: number): HomeGalaxyTileItem[] => Array.from({ length: n }, (_, i) => ({
  id: `project-${nn(i)}`,
  title: `Project name ${nn(i)} Galaxy`,
  galaxyName: `Galaxy name ${nn(i)}`,
  projectName: `Project name ${nn(i)}`,
  constellationCount: 3 + (i % 3),
  sourceCount: 2 + (i % 4),
  projectUpdatedAt: ["2h ago", "5h ago", "yesterday", "Mon", "3 days ago"][i % 5],
  constellations: Array.from({ length: 3 + (i % 3) }, (_, c) => ({ id: `con-${i}-${c}`, label: `Constellation name ${nn(c)}`, typeLabel: kindLabel[kinds[c % 3]] })),
  lastOpened: i < 2 ? { short: "2h", long: "Opened 2h ago" } : undefined,
  openLabel: `Open Galaxy name ${nn(i)}`,
  onOpen: noop,
  settings: { mode: i % 2 === 0 ? "edit" : "view", onOpen: noop },
}));

export const constellations = (n: number): HomeConstellationTileItem[] => Array.from({ length: n }, (_, i) => ({
  id: `con-${nn(i)}`,
  title: `Constellation name ${nn(i)}`,
  kind: kinds[i % 3],
  typeLabel: kindLabel[kinds[i % 3]],
  projectId: `project-${nn(i % 3)}`,
  projectName: `Project name ${nn(i % 3)}`,
  openLabel: `Open Constellation name ${nn(i)}`,
  onOpen: noop,
}));

export const dataSources = (n: number): HomeDataSourceTileItem[] => Array.from({ length: n }, (_, i) => {
  const category = (["database", "csv", "file"] as const)[i % 3];
  return {
    id: `ds-${nn(i)}`,
    name: `Data source name ${nn(i)}`,
    kind: category === "database" ? "database" : category === "csv" ? "csv" : "pdf",
    category,
    typeDetail: category === "database" ? "PostgreSQL" : category === "csv" ? "CSV" : "File",
    isPrivate: i % 4 === 3,
    myAccess: "Manage",
    statusLabel: category === "database" ? "Connected" : "Ready",
    usedBy: 1 + (i % 5),
    contentDetail: category === "file" ? "12 documents" : "8 tables",
    contents: [{ label: category === "file" ? "Documents" : "Tables", value: category === "file" ? "12" : "8" }],
    openLabel: `Open Data source name ${nn(i)}`,
    onOpen: noop,
  };
});

export const dashboards = (n: number): HomeDashboardTileItem[] => Array.from({ length: n }, (_, i) => ({
  id: `dash-${nn(i)}`,
  title: `Dashboard name ${nn(i)}`,
  projectId: `project-${nn(i % 3)}`,
  projectName: `Project name ${nn(i % 3)}`,
  outputs: Array.from({ length: 2 + (i % 3) }, (_, o) => ({ id: `out-${i}-${o}`, name: `Output name ${nn(o)}`, type: (o % 2 === 0 ? "chart" : "table") as never, updatedAt: "2h ago", source: o % 2 === 0 ? "galaxy" : "constellation-chat" })),
  updatedAt: ["2h ago", "yesterday", "Mon", "3 days ago"][i % 4],
  openLabel: `Open Dashboard name ${nn(i)}`,
  onOpen: noop,
  onOpenProject: noop,
}));

export const vidgets = (n: number): HomeVidgetTileItem[] => Array.from({ length: n }, (_, i) => ({
  id: `vidget-${nn(i)}`,
  name: `Vidget name ${nn(i)}`,
  projectId: `project-${nn(i % 3)}`,
  projectName: `Project name ${nn(i % 3)}`,
  channel: ["Website", "WhatsApp", "Landing page"][i % 3],
  status: ["Live", "Draft", "Paused"][i % 3],
  source: i % 2 === 0 ? `Galaxy name ${nn(i % 3)}` : `Constellation name ${nn(i)}`,
  sourceKind: i % 2 === 0 ? "Galaxy" : "Constellation",
  updatedAt: ["2h", "1d", "Mon", "3d"][i % 4],
  actionLabel: "Open Vidget",
  openLabel: `Open Vidget name ${nn(i)}`,
  onOpen: noop,
  onOpenProject: noop,
}));

export const tools = LUXIA_TOOLS;

export const genericItems = (n: number, kind: "rows" | "cards"): HomeCollectionItem[] => Array.from({ length: n }, (_, i) => ({
  id: `item-${nn(i)}`,
  title: kind === "cards" ? `Output name ${nn(i)}` : `Chat name ${nn(i)} was created`,
  meta: kind === "cards" ? "Chart · Galaxy" : `Constellation name ${nn(i)}`,
  aside: kind === "rows" ? ["2h", "5h", "1d", "Mon"][i % 4] : undefined,
  detail: kind === "cards" ? "Updated 2h ago" : undefined,
  openLabel: `Open item ${nn(i)}`,
  onOpen: noop,
}));
