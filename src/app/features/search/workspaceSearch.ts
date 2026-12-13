/**
 * One search over what this user can already open: chats (Ask Luxia, Constellation and Galaxy chats), Projects and
 * Constellations. The caller passes lists that are already filtered by membership and access, so the engine never
 * widens visibility. Home Search and the sidebar Search panel both use it, so the same query returns the same results.
 *
 * Matching: every word of the query must appear in the item's fields (name first, then context). Within a group,
 * names equal to, starting with or containing the whole query rank first; ties keep the order the caller passed.
 * There is no message-content search (that needs a server index).
 */

/** Opens the sidebar Search panel with a query (Home's "See all results"). `detail: { query: string }`. */
export const OPEN_WORKSPACE_SEARCH_EVENT = "luxia:open-workspace-search";

export interface SearchableChat {
  key: string;
  id: string;
  title: string;
  kind: "ask" | "constellation" | "galaxy";
  projectName?: string;
  /** The Constellation the chat answers from. */
  detail?: string;
}

export interface SearchableProject {
  id: string;
  name: string;
}

export interface SearchableConstellation {
  id: string;
  label: string;
  projectId: string;
  projectName?: string;
}

export interface WorkspaceSearchSources<C extends SearchableChat, P extends SearchableProject, K extends SearchableConstellation> {
  chats: readonly C[];
  projects: readonly P[];
  constellations: readonly K[];
}

export type WorkspaceSearchGroup = "chats" | "projects" | "constellations";

export type WorkspaceSearchHit<C, P, K> =
  | { group: "chats"; item: C; rank: number }
  | { group: "projects"; item: P; rank: number }
  | { group: "constellations"; item: K; rank: number };

export interface WorkspaceSearchResults<C, P, K> {
  chats: C[];
  projects: P[];
  constellations: K[];
  total: number;
  /** Groups ordered by their best name match (ties: Chats, Projects, Constellations). */
  order: WorkspaceSearchGroup[];
  /** One list across groups: best name matches first (exact, starts with, contains, other fields). */
  flat: WorkspaceSearchHit<C, P, K>[];
}

export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

function matchesAllWords(query: string, fields: readonly string[]): boolean {
  const haystack = fields.join(" ").toLowerCase();
  return query.split(/\s+/).every((part) => haystack.includes(part));
}

function nameRank(query: string, name: string): number {
  const value = name.toLowerCase();
  if (value === query) return 0;
  if (value.startsWith(query)) return 1;
  if (value.includes(query)) return 2;
  return 3;
}

function rankedWithScores<T>(query: string, items: readonly T[], name: (item: T) => string, fields: (item: T) => string[]): { item: T; rank: number }[] {
  return items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => matchesAllWords(query, fields(item)))
    .map((entry) => ({ ...entry, rank: nameRank(query, name(entry.item)) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item, rank }) => ({ item, rank }));
}

function ranked<T>(query: string, items: readonly T[], name: (item: T) => string, fields: (item: T) => string[]): T[] {
  return rankedWithScores(query, items, name, fields).map(({ item }) => item);
}

export function chatSearchFields(chat: SearchableChat): string[] {
  return [chat.title, chat.projectName ?? "", chat.detail ?? "", chat.kind === "ask" ? "Ask Luxia" : "", chat.kind === "galaxy" ? "Galaxy" : ""];
}

/** Chats only (the Chats panel filter); same matching and ranking as the full search. */
export function searchChats<C extends SearchableChat>(query: string, chats: readonly C[]): C[] {
  const q = normalizeQuery(query);
  return q ? ranked(q, chats, (chat) => chat.title, chatSearchFields) : [...chats];
}

export function searchWorkspace<C extends SearchableChat, P extends SearchableProject, K extends SearchableConstellation>(
  query: string,
  sources: WorkspaceSearchSources<C, P, K>,
): WorkspaceSearchResults<C, P, K> {
  const q = normalizeQuery(query);
  if (!q) return { chats: [], projects: [], constellations: [], total: 0, order: ["chats", "projects", "constellations"], flat: [] };
  const chats = rankedWithScores(q, sources.chats, (chat) => chat.title, chatSearchFields);
  const projects = rankedWithScores(q, sources.projects, (project) => project.name, (project) => [project.name]);
  const constellations = rankedWithScores(q, sources.constellations, (item) => item.label, (item) => [item.label, item.projectName ?? ""]);
  const best = (list: { rank: number }[]) => (list.length ? list[0].rank : Number.POSITIVE_INFINITY);
  const groupIndex: Record<WorkspaceSearchGroup, number> = { chats: 0, projects: 1, constellations: 2 };
  const order = (["chats", "projects", "constellations"] as const)
    .slice()
    .sort((a, b) => best({ chats, projects, constellations }[a]) - best({ chats, projects, constellations }[b]) || groupIndex[a] - groupIndex[b]);
  const flat: WorkspaceSearchHit<C, P, K>[] = [
    ...chats.map(({ item, rank }) => ({ group: "chats" as const, item, rank })),
    ...projects.map(({ item, rank }) => ({ group: "projects" as const, item, rank })),
    ...constellations.map(({ item, rank }) => ({ group: "constellations" as const, item, rank })),
  ].map((hit, index) => ({ hit, index }))
    .sort((a, b) => a.hit.rank - b.hit.rank || groupIndex[a.hit.group] - groupIndex[b.hit.group] || a.index - b.index)
    .map(({ hit }) => hit);
  return {
    chats: chats.map(({ item }) => item),
    projects: projects.map(({ item }) => item),
    constellations: constellations.map(({ item }) => item),
    total: chats.length + projects.length + constellations.length,
    order,
    flat,
  };
}
