export type LuxiaToolStatus = "beta" | "available";

export type LuxiaToolId = "writing-assistant" | "verifai";

/**
 * Ways a tool is used. A tool may have several: VerifAI has its own workspace and also runs embedded in
 * a Project Chat. Interaction says nothing about who may see, run or configure a tool.
 * - workspace: a dedicated page the user opens directly.
 * - embedded: an interface inside another surface (a Chat or a dialog).
 * - background: works without a user-facing interface.
 */
export type LuxiaToolInteraction = "workspace" | "embedded" | "background";

export type LuxiaToolDefinition = {
  id: LuxiaToolId;
  name: string;
  description: string;
  status?: LuxiaToolStatus;
  /** Two or three short capabilities the tool has today, shown as chips on its cards. */
  highlights?: readonly string[];
  href: string;
  /** How the tool is used (one or more). */
  interactions: readonly LuxiaToolInteraction[];
  /**
   * Whether Home may offer this tool as a shortcut. Explicit for every tool: a tool never appears on
   * Home just because it exists in the catalog. Only tools with a workspace can be Home shortcuts.
   */
  homeEligible: boolean;
};
