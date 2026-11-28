/**
 * Project Chats sidebar: multi-selection + bulk delete (the Home History selection pattern, on the dark
 * sidebar). "Select" beside Search Chats → checkboxes replace chat icons (only Chats the user may
 * delete: never the Galaxy) → [☐ N selected] … [Delete] [✕] → one confirmation → the app's own delete
 * rules for each selected id (open tabs close, the active Chat falls back as for a single delete).
 *
 * Disable: set ENABLE_CHATS_BULK_DELETE to false (the Chats panel returns to its single-delete rows).
 * Remove: delete this file and SelectionCheckbox.tsx, and the lines marked `[chats bulk delete]` in
 * features/navigation/LeftNav.tsx and App.tsx.
 */
export const ENABLE_CHATS_BULK_DELETE = true;
