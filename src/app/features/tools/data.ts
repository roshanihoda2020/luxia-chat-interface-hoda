import { getVerifaiToolPath, getWritingAssistantPath } from "@/app/features/project/projectPaths";
import type { LuxiaToolDefinition } from "./types";

export const LUXIA_TOOLS: LuxiaToolDefinition[] = [
  {
    id: "writing-assistant",
    name: "Writing Assistant",
    description: "Write, edit, and refine documents with AI.",
    highlights: ["Rewrite", "Summarize", "Translate"],
    href: getWritingAssistantPath(),
  },
  {
    id: "verifai",
    name: "VerifAI",
    description: "Verify documents against checklists with AI.",
    highlights: ["Checklist", "Findings", "Export"],
    href: getVerifaiToolPath(),
  },
];

export function getLuxiaToolById(id: string): LuxiaToolDefinition | undefined {
  return LUXIA_TOOLS.find((tool) => tool.id === id);
}

/**
 * Tools Home may show: tools the user opens directly (workspace kind) that are eligible for Home.
 * Embedded and background tools live in their own context (Chat, Galaxy or Constellation settings).
 */
export function isHomeLaunchableTool(tool: LuxiaToolDefinition): boolean {
  return (tool.kind ?? "workspace") === "workspace" && tool.homeEligible !== false;
}
