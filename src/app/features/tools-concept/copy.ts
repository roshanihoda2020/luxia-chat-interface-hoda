/**
 * Customer-facing wording for reusable chat configurations (Tools Concept Demo only).
 *
 * "Agent" stays the internal architectural term (types, stores, ids). Customers see outcome
 * wording instead, kept here so terminology can be revised without touching the architecture.
 */
export const REUSE_COPY = {
  /** Action that saves a chat's context, instructions and Tools (never its messages). */
  saveForReuse: "Save for reuse…",
  saveForReuseTitle: "Save for reuse",
  /** The private saved object, singular / plural. */
  savedConfiguration: "Saved configuration",
  savedConfigurations: "Saved configurations",
  yourSavedConfigurations: "Your saved configurations",
  newConfiguration: "New configuration",
  editConfiguration: "Edit configuration",
  deleteConfiguration: "Delete configuration",
  saveConfiguration: "Save configuration",
  /** Luxia-provided examples. */
  readyToUse: "Ready to use",
  startFromReadyToUse: "Start from a ready-to-use example",
  /** Home: shortcuts that start a fresh chat (saved configurations and Constellations). */
  chatShortcut: "Chat shortcut",
  chatShortcuts: "Chat shortcuts",
  chatShortcutHint: "Start a fresh chat with one of your saved configurations or a Constellation.",
  startChat: "Start chat",
  startChatWith: (name: string) => `Start chat: ${name}`,
  addToHome: "Add to Home",
  onHome: "On Home",
  removeFromHome: "Remove from Home",
  viewAll: (count: number) => `View all (${count})`,
  /** Source lines on shortcuts. */
  sourcePersonal: "Your saved configuration",
  sourceConstellation: (projectAndConstellation: string) => projectAndConstellation,
  sharedConstellations: "Constellations you can use",
  /** Chat. */
  chatInstructions: "Chat instructions…",
  chatInstructionsOn: "Instructions",
  startedFrom: (name: string) => `From ${name}`,
  keepInThisChat: "Keep in this chat",
  updateSharedConstellation: "Update the shared Constellation…",
  /** What is and isn't saved. */
  savesWhat: "Saves the context, instructions and Tools (with their guidance). Messages, results and files are never saved.",
  browserOnly: "Concept demo: saved in this browser only.",
} as const;
