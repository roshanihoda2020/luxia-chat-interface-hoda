/**
 * The standalone Ask Luxia page (`/luxia-ai`, `/luxia-ai/:id`).
 *
 * Off for now: Home's Ask Luxia is the one place for these conversations (history, search, rename,
 * delete, bulk delete all live there). The page itself stays in the code, inactive, so it can be
 * restored by setting this to `true`. While off:
 * - no button, link or answer action opens it;
 * - opening an Ask Luxia conversation from anywhere resumes it in the Home chat;
 * - old `/luxia-ai` links redirect to Home (a conversation id in the link opens that conversation).
 */
export const LUXIA_AI_WORKSPACE_AVAILABLE = false;
