import { getVerifaiToolPath, getWritingAssistantPath } from "@/app/features/project/projectPaths";
import type { LuxiaToolDefinition } from "./types";

export const LUXIA_TOOLS: LuxiaToolDefinition[] = [
  {
    id: "writing-assistant",
    name: "Writing Assistant",
    description: "Write, edit, and refine documents with AI.",
    highlights: ["Rewrite", "Summarize", "Translate"],
    href: getWritingAssistantPath(),
    interactions: ["workspace"],
    homeEligible: true,
  },
  {
    id: "verifai",
    name: "VerifAI",
    description: "Verify documents against checklists with AI.",
    highlights: ["Checklist", "Findings", "Export"],
    href: getVerifaiToolPath(),
    // Its own workspace, and @verifai inside a Project Chat.
    interactions: ["workspace", "embedded"],
    homeEligible: true,
  },
];

export function getLuxiaToolById(id: string): LuxiaToolDefinition | undefined {
  return LUXIA_TOOLS.find((tool) => tool.id === id);
}

/**
 * Tools Home may offer as shortcuts: explicitly Home eligible and opened directly (a workspace).
 * Embedded-only and background tools live where they are used (a Chat, Galaxy or Constellation
 * settings). Visibility only: whether this user can run the tool is a separate check.
 */
export function isHomeLaunchableTool(tool: LuxiaToolDefinition): boolean {
  return tool.homeEligible === true && tool.interactions.includes("workspace");
}

/** The tools Home and its Tile Library offer while ENABLE_HOME_TOOL_AVAILABILITY is on. */
export const HOME_LAUNCHABLE_TOOLS: readonly LuxiaToolDefinition[] = LUXIA_TOOLS.filter(isHomeLaunchableTool);
