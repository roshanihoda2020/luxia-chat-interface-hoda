import type { ReactNode } from "react";
import { Bot, History, ListChecks, Megaphone, Pin, Sparkles } from "lucide-react";
import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaProjectsIcon,
  LuxiaToolsGalleryIcon,
  LuxiaVirtualAssistantIcon,
  LuxiaWritingAssistantIcon,
} from "@/assets/icons";
import { ENABLE_REFINED_HOME_TOOL_TILES, ENABLE_REFINED_HOME_VIDGET_TILES } from "../homeAskLuxiaFlags";
import { LUXIA_TOOLS } from "@/app/features/tools/data";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import { HS } from "../homeSurfaces";
import type { HomeTileSection } from "./HomeTileSectionHeader";
import { HOME_PROJECTS_VIEW_COPY, getHomeProjectsView } from "./collections";
import { homeTileUsesContentHeight } from "./registry";
import type { HomeProjectsView, HomeTile, HomeTileType } from "./types";

const ICON_SIZE = 22;
/** Individual tiles: the family icon beside the family label (title-section). */
const ITEM_ICON_SIZE = 18;

/**
 * Outer section heading per Home Tile type: label, icon and short helper text.
 * Collections use the plural category ("Chats") with a subtitle; Individual tiles
 * a family label with their family name ("Chat"), since the card itself names the item.
 * Your focus reuses the exact title, icon and colour of its Home section.
 */
export const HOME_TILE_SECTIONS: Record<HomeTileType, HomeTileSection> = {
  "projects-collection": {
    title: "Projects",
    subtitle: "Projects you can access.",
    icon: <LuxiaProjectsIcon size={ICON_SIZE} color="currentColor" />,
  },
  "chats-collection": {
    title: "Recent chats",
    subtitle: "Your Chats, most recently opened first.",
    shortSubtitle: "Most recently opened first.",
    icon: <LuxiaChatIcon size={ICON_SIZE} color="currentColor" />,
  },
  "galaxies-collection": {
    title: "Galaxies",
    subtitle: "Each Project's Galaxy, latest activity first.",
    shortSubtitle: "Latest activity first.",
    icon: <LuxiaGalaxyIcon size={ICON_SIZE} color="currentColor" />,
  },
  "constellations-collection": {
    title: "Constellations",
    subtitle: "Constellations you can use.",
    shortSubtitle: "You can use these.",
    icon: <LuxiaConstellationIcon size={ICON_SIZE} color="currentColor" />,
  },
  "data-sources-collection": {
    title: "Data sources",
    subtitle: "Data Sources you can access.",
    shortSubtitle: "You can access these.",
    icon: <LuxiaDatasourceIcon size={ICON_SIZE} color="currentColor" />,
  },
  "dashboards-collection": {
    title: "Dashboards",
    subtitle: "From your Projects, recently updated first.",
    shortSubtitle: "Recently updated first.",
    icon: <LuxiaDashboardIcon size={ICON_SIZE} color="currentColor" />,
  },
  "vidgets-collection": {
    title: "Vidgets",
    // Home shows Vidgets to the Project roles that manage or review them (Owner, Manager, Analyst).
    subtitle: ENABLE_REFINED_HOME_VIDGET_TILES
      ? "Customer-facing assistants in Projects where you manage or review them."
      : "Customer-facing assistants in the Projects you manage.",
    shortSubtitle: "Your customer assistants.",
    icon: ENABLE_REFINED_HOME_VIDGET_TILES
      ? <LuxiaVirtualAssistantIcon size={ICON_SIZE} color="currentColor" />
      : <Bot size={ICON_SIZE} strokeWidth={1.75} />,
  },
  "tools-collection": {
    title: "Tools",
    subtitle: ENABLE_REFINED_HOME_TOOL_TILES ? "The Luxia tools you open directly." : "Start writing or verifying with a Luxia tool.",
    shortSubtitle: "Luxia tools.",
    icon: <LuxiaToolsGalleryIcon size={ICON_SIZE} color="currentColor" />,
  },
  vidget: {
    title: "Vidget",
    icon: <LuxiaVirtualAssistantIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  "whats-new": {
    title: "What's New",
    subtitle: "Product updates and Luxia news.",
    shortSubtitle: "Product updates.",
    icon: <Megaphone size={ICON_SIZE} strokeWidth={1.75} />,
  },
  "your-focus": {
    title: "Your focus",
    subtitle: "Pick up where you left off.",
    icon: <History size={ICON_SIZE} strokeWidth={1.75} />,
    iconColor: HS.sectionIconContinue,
  },
  project: {
    title: "Project",
    icon: <LuxiaProjectsIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  galaxy: {
    title: "Galaxy",
    icon: <LuxiaGalaxyIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  chat: {
    title: "Chat",
    icon: <LuxiaChatIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  constellation: {
    title: "Constellation",
    icon: <LuxiaConstellationIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  "data-source": {
    title: "Data source",
    icon: <LuxiaDatasourceIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  dashboard: {
    title: "Dashboard",
    icon: <LuxiaDashboardIcon size={ITEM_ICON_SIZE} color="currentColor" />,
    individual: true,
  },
  tool: {
    title: "Tools",
    subtitle: "Luxia tools and workspaces.",
    shortSubtitle: "Luxia tools.",
    icon: <LuxiaToolsGalleryIcon size={ICON_SIZE} color="currentColor" />,
  },
  "get-started": {
    title: "Get started with Luxia",
    subtitle: "A few short steps. Hide them whenever you like and bring them back any time.",
    shortSubtitle: "A few short steps.",
    icon: <ListChecks size={ICON_SIZE} strokeWidth={1.75} />,
  },
  "try-example": {
    title: "Discover what Luxia can do",
    // Used only when the full title doesn't fit beside the section's ⋯ menu (phones).
    shortTitle: "Discover",
    subtitle: "Explore what you can do with Luxia.",
    icon: <Sparkles size={ICON_SIZE} strokeWidth={1.75} />,
  },
};

const PROJECTS_VIEW_SHORT_SUBTITLES: Record<HomeProjectsView, string> = {
  pinned: "Your pins.",
  updated: "Latest activity first.",
  name: "A–Z.",
};

/** The Projects collection's heading follows its view (Pinned / Recently updated / All). */
const PROJECTS_VIEW_ICONS: Record<HomeProjectsView, ReactNode> = {
  pinned: <Pin size={ICON_SIZE} strokeWidth={1.75} />,
  updated: <History size={ICON_SIZE} strokeWidth={1.75} />,
  name: <LuxiaProjectsIcon size={ICON_SIZE} color="currentColor" />,
};

/** Per-tool caption icon for Individual Tool tiles. */
const TOOL_SECTIONS: Record<string, Pick<HomeTileSection, "icon">> = {
  "writing-assistant": { icon: <LuxiaWritingAssistantIcon size={ITEM_ICON_SIZE} color="currentColor" /> },
  verifai: { icon: <LuxiaToolIcon toolId="verifai" size={ITEM_ICON_SIZE} /> },
};

/**
 * Section heading shown above a tile, or null when the tile already renders
 * its own Home section heading (Your focus / Projects collection at Full width).
 */
export function getHomeTileSection(tile: HomeTile): HomeTileSection | null {
  if (homeTileUsesContentHeight(tile)) return null;
  return getHomeTileHeading(tile);
}

/** The tile's heading at any size (used where a Full-width tile must draw its own). */
export function getHomeTileHeading(tile: HomeTile): HomeTileSection {
  if (tile.type === "projects-collection") {
    const view = getHomeProjectsView(tile);
    const copy = HOME_PROJECTS_VIEW_COPY[view];
    return {
      title: copy.title,
      // "Recently updated projects" can't fit a Small tile; the subtitle still says they're Projects.
      ...(view === "updated" ? { shortTitle: "Recently updated" } : {}),
      subtitle: copy.subtitle,
      shortSubtitle: PROJECTS_VIEW_SHORT_SUBTITLES[view],
      icon: PROJECTS_VIEW_ICONS[view],
    };
  }
  if (tile.type === "tool" && tile.target) {
    const tool = LUXIA_TOOLS.find((entry) => entry.id === tile.target?.entityId);
    const override = tool ? TOOL_SECTIONS[tool.id] : undefined;
    // Like every Individual tile, the caption names the family; the card itself names the tool.
    if (tool && override) return { title: "Tool", icon: override.icon, individual: true };
  }
  return HOME_TILE_SECTIONS[tile.type];
}
