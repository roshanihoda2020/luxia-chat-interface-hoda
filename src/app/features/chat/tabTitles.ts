/**
 * [connected-tabs experiment · final polish] Display-only compact tab titles.
 *
 * Never changes a saved Chat name: these strings are only shown in a tab when its full title does not
 * fit (the full name stays in the accessible name and the hover preview).
 *
 *   "New chat (17)"  → "Chat 17"     (auto-numbered chats keep their number)
 *   "Chat name 05"   → "Chat 05"     (first word + trailing number of a 3+ word name)
 *   anything else    → no compact form (graceful ellipsis on the full title)
 *
 * A compact title is dropped when it would be ambiguous: if two different chats share it, or it equals
 * another open chat's full title.
 */
export function compactTabTitle(label: string): string | null {
  const title = label.trim();
  const numbered = /^new chat\s*\((\d+)\)$/i.exec(title);
  if (numbered) return `Chat ${numbered[1]}`;
  const words = title.split(/\s+/);
  if (words.length >= 3 && /^\d+$/.test(words[words.length - 1])) {
    const compact = `${words[0]} ${words[words.length - 1]}`;
    return compact.length < title.length ? compact : null;
  }
  return null;
}

/** Compact titles for a set of open tabs (id → compact title), without ambiguous or duplicate labels. */
export function compactTabTitles(tabs: ReadonlyArray<{ id: string; title: string }>): Map<string, string> {
  const candidates = tabs.map((tab) => ({ ...tab, compact: compactTabTitle(tab.title) }));
  const fullTitles = new Set(tabs.map((tab) => tab.title.trim().toLowerCase()));
  const owners = new Map<string, Set<string>>();
  for (const { title, compact } of candidates) {
    if (!compact) continue;
    const key = compact.toLowerCase();
    if (!owners.has(key)) owners.set(key, new Set());
    owners.get(key)!.add(title.trim().toLowerCase());
  }
  const result = new Map<string, string>();
  for (const { id, compact } of candidates) {
    if (!compact) continue;
    const key = compact.toLowerCase();
    if (fullTitles.has(key) || owners.get(key)!.size > 1) continue;
    result.set(id, compact);
  }
  return result;
}
