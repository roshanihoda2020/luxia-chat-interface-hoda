/**
 * Home Ask Luxia: independently reversible refinements (internal flags, no visible toggle).
 * Each flag only changes presentation on Home; conversation data, the shared store and History
 * behaviour are the same either way.
 *
 * ENABLE_HOME_ASK_TOOLS
 *   The composer "+" Tools menu (Attach file, VerifAI, Writing Assistant) also in Ask Luxia mode.
 *   false → Tools only in Chat in a Project (previous behaviour).
 *
 * ENABLE_REFINED_HOME_CHAT_CARD
 *   The structured chat card: header / scrollable messages / composer box (typing field on top,
 *   Tools + mode pills + round Send on one row), assistant icon beside answers.
 *   false → the previous card (inline header row, Send beside the input).
 *
 * ENABLE_PERSISTENT_ASK_HEADING
 *   Active conversation: a compact "Ask Luxia" heading stays above the card, and the card header shows
 *   the conversation's saved title instead of repeating "Ask Luxia · Demo".
 *   false → the hero heading steps aside once a conversation shows (previous behaviour).
 *
 * ENABLE_UNIFIED_HOME_HISTORY
 *   One "Conversations" list (all saved conversations, newest activity first) with Search + Select
 *   always available. false → the previous Recent (5) / All conversations views with View all.
 */
export const ENABLE_HOME_ASK_TOOLS = true;
export const ENABLE_REFINED_HOME_CHAT_CARD = true;
export const ENABLE_PERSISTENT_ASK_HEADING = true;
export const ENABLE_UNIFIED_HOME_HISTORY = true;
