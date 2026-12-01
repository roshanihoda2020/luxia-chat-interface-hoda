export type LuxiaToolStatus = "beta" | "available";

export type LuxiaToolId = "writing-assistant" | "verifai";

/**
 * How a tool is used. Only "workspace" tools are opened directly (their own page); embedded tools run
 * inside a Chat or dialog, background tools have no user-facing surface. Optional: undefined means
 * "workspace", the model of every tool available today.
 */
export type LuxiaToolKind = "workspace" | "embedded" | "background";

export type LuxiaToolDefinition = {
  id: LuxiaToolId;
  name: string;
  description: string;
  status?: LuxiaToolStatus;
  /** Two or three short capabilities the tool has today, shown as chips on its cards. */
  highlights?: readonly string[];
  href: string;
  /** Interaction model (default "workspace"). */
  kind?: LuxiaToolKind;
  /** Whether Home may offer the tool as a tile (default true; only workspace tools can be). */
  homeEligible?: boolean;
};
