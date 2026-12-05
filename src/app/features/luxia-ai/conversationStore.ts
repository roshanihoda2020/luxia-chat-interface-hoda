import { useSyncExternalStore } from "react";
import {
  answerLuxiaAssistant,
  LUXIA_ASSISTANT_ACTION_LABELS,
  type LuxiaAssistantAbilities,
  type LuxiaAssistantMessage,
} from "@/app/features/home/luxiaAssistant";
import { LUXIA_AI_WORKSPACE_AVAILABLE } from "./availability";

/**
 * Luxia AI conversations: the standalone assistant's own history, per prototype user.
 *
 * Separate from Project, Galaxy and Constellation Chats (which belong to a Project) and from tool
 * histories (Writing Assistant documents, VerifAI reviews). Kept in this browser's localStorage,
 * like every other per-user prototype state. Answers are the demo answers of `luxiaAssistant.ts`.
 *
 * Home and the Luxia AI workspace read the same store, so a conversation continued in one place
 * is the same conversation in the other.
 */

export interface LuxiaAiConversation {
  id: string;
  title: string;
  /** True once the user renamed it; the title then no longer follows the first question. */
  titleEdited?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: LuxiaAssistantMessage[];
  /**
   * Compact conversation (simulated): summaries of earlier messages, oldest first. Messages are
   * never removed; each summary covers the messages after the previous one up to `upToMessageId`.
   * Optional, so conversations saved before this field existed load unchanged.
   */
  compactions?: LuxiaAiCompaction[];
}

export interface LuxiaAiCompaction {
  id: string;
  at: number;
  /** The last message this summary covers. */
  upToMessageId: string;
  summary: string[];
  /** Prototype summary built from the messages, not by a language model. */
  simulated: true;
}

export type LuxiaAiCompactResult =
  | { ok: true; compactionId: string }
  | { ok: false; reason: "insufficient" | "pending" | "save-failed" | "missing" };

export interface LuxiaAiConversationsSnapshot {
  /** Most recently updated first. */
  conversations: readonly LuxiaAiConversation[];
  /** The conversation open in the Home Ask Luxia box this browser session (null = a fresh box). */
  homeConversationId: string | null;
  /** Conversations waiting for an answer. */
  pendingIds: ReadonlySet<string>;
}

const STORAGE_PREFIX = "luxia-ai-conversations:v1:";
/** How long a demo answer takes to appear, so the exchange reads as a conversation. */
export const LUXIA_AI_ANSWER_DELAY_MS = 600;
const TITLE_MAX = 60;
const MAX_CONVERSATIONS = 100;

export function getLuxiaAiStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

const listeners = new Set<() => void>();
const snapshots = new Map<string, LuxiaAiConversationsSnapshot>();
const cache = new Map<string, LuxiaAiConversation[]>();
/** Session-only: which conversation each user's Home box shows. A new page load starts with a fresh box. */
const homeConversation = new Map<string, string | null>();
const pending = new Map<string, Set<string>>();
const timers = new Map<string, number>();

function isMessage(value: unknown): value is LuxiaAssistantMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<LuxiaAssistantMessage>;
  return typeof message.id === "string"
    && (message.role === "user" || message.role === "assistant")
    && typeof message.text === "string";
}

function isConversation(value: unknown): value is LuxiaAiConversation {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<LuxiaAiConversation>;
  return typeof entry.id === "string"
    && typeof entry.title === "string"
    && typeof entry.createdAt === "number"
    && typeof entry.updatedAt === "number"
    && Array.isArray(entry.messages)
    && entry.messages.every(isMessage)
    && (entry.compactions === undefined || Array.isArray(entry.compactions));
}

function isCompaction(value: unknown): value is LuxiaAiCompaction {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<LuxiaAiCompaction>;
  return typeof entry.id === "string"
    && typeof entry.at === "number"
    && typeof entry.upToMessageId === "string"
    && Array.isArray(entry.summary)
    && entry.summary.every((line) => typeof line === "string");
}

/** Drops malformed or orphaned summaries (their message is gone) instead of the whole conversation. */
function sanitize(conversation: LuxiaAiConversation): LuxiaAiConversation {
  if (!conversation.compactions) return conversation;
  const ids = new Set(conversation.messages.map((message) => message.id));
  const compactions = conversation.compactions
    .filter(isCompaction)
    .filter((entry) => ids.has(entry.upToMessageId))
    .map((entry) => ({ ...entry, simulated: true as const }));
  return { ...conversation, compactions: compactions.length > 0 ? compactions : undefined };
}

function load(userId: string): LuxiaAiConversation[] {
  const cached = cache.get(userId);
  if (cached) return cached;
  let loaded: LuxiaAiConversation[] = [];
  try {
    const raw = window.localStorage.getItem(getLuxiaAiStorageKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) loaded = parsed.filter(isConversation).map(sanitize);
  } catch {
    loaded = [];
  }
  loaded.sort((a, b) => b.updatedAt - a.updatedAt);
  cache.set(userId, loaded);
  return loaded;
}

function emit(userId: string) {
  snapshots.delete(userId);
  listeners.forEach((listener) => listener());
}

function sortForSave(conversations: LuxiaAiConversation[]): LuxiaAiConversation[] {
  return [...conversations].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CONVERSATIONS);
}

/**
 * Atomic save: writes first and only then changes the in-memory state. Returns false (and changes
 * nothing) when storage refuses the write.
 */
function saveStrict(userId: string, conversations: LuxiaAiConversation[]): boolean {
  const sorted = sortForSave(conversations);
  try {
    if (sorted.length === 0) window.localStorage.removeItem(getLuxiaAiStorageKey(userId));
    else window.localStorage.setItem(getLuxiaAiStorageKey(userId), JSON.stringify(sorted));
  } catch {
    return false;
  }
  cache.set(userId, sorted);
  emit(userId);
  return true;
}

function save(userId: string, conversations: LuxiaAiConversation[]) {
  const sorted = sortForSave(conversations);
  cache.set(userId, sorted);
  try {
    if (sorted.length === 0) window.localStorage.removeItem(getLuxiaAiStorageKey(userId));
    else window.localStorage.setItem(getLuxiaAiStorageKey(userId), JSON.stringify(sorted));
  } catch {
    // Storage unavailable (private window, quota): the conversation still works for this page.
  }
  emit(userId);
}

function readSnapshot(userId: string): LuxiaAiConversationsSnapshot {
  const existing = snapshots.get(userId);
  if (existing) return existing;
  const all = load(userId);
  const homeId = homeConversation.get(userId) ?? null;
  const snapshot: LuxiaAiConversationsSnapshot = {
    // A conversation without messages (never asked) is not listed anywhere.
    conversations: all.filter((entry) => entry.messages.length > 0),
    homeConversationId: homeId && all.some((entry) => entry.id === homeId) ? homeId : null,
    pendingIds: new Set(pending.get(userId) ?? []),
  };
  snapshots.set(userId, snapshot);
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Another tab changed this browser's storage: drop the cache so the next read reloads it. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (!event.key?.startsWith(STORAGE_PREFIX)) return;
    const userId = event.key.slice(STORAGE_PREFIX.length);
    cache.delete(userId);
    emit(userId);
  });
}

export function useLuxiaAiConversations(userId: string): LuxiaAiConversationsSnapshot {
  return useSyncExternalStore(subscribe, () => readSnapshot(userId), () => readSnapshot(userId));
}

export function getLuxiaAiConversation(userId: string, conversationId: string): LuxiaAiConversation | undefined {
  return load(userId).find((entry) => entry.id === conversationId);
}

/** A title from the first question: one line, trimmed to a readable length. */
export function titleFromQuestion(question: string): string {
  const line = question.replace(/\s+/g, " ").trim();
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1).trimEnd()}…` : line || "New conversation";
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Sends a question. Without a conversation id a new conversation starts with this question as its
 * title. Returns the conversation id. `forHome` makes it the conversation of the Home box.
 */
export function askLuxiaAi(
  userId: string,
  conversationId: string | null,
  question: string,
  abilities: LuxiaAssistantAbilities,
  options: { forHome?: boolean } = {},
): string | null {
  const text = question.trim();
  if (!text) return null;
  if (conversationId && pending.get(userId)?.has(conversationId)) return conversationId;
  const now = Date.now();
  const asked: LuxiaAssistantMessage = { id: newId("u"), role: "user", text };
  const conversations = load(userId);
  const existing = conversationId ? conversations.find((entry) => entry.id === conversationId) : undefined;
  const conversation: LuxiaAiConversation = existing
    ? {
      ...existing,
      // An empty conversation takes its title from this first question (unless the user renamed it).
      ...(existing.messages.length === 0 && !existing.titleEdited ? { title: titleFromQuestion(text) } : {}),
      updatedAt: now,
      messages: [...existing.messages, asked],
    }
    : { id: newId("lxai"), title: titleFromQuestion(text), createdAt: now, updatedAt: now, messages: [asked] };
  if (options.forHome) homeConversation.set(userId, conversation.id);
  const ids = pending.get(userId) ?? new Set<string>();
  ids.add(conversation.id);
  pending.set(userId, ids);
  save(userId, [conversation, ...conversations.filter((entry) => entry.id !== conversation.id)]);

  const timer = window.setTimeout(() => {
    timers.delete(conversation.id);
    pending.get(userId)?.delete(conversation.id);
    const current = load(userId);
    const target = current.find((entry) => entry.id === conversation.id);
    if (!target) {
      emit(userId);
      return;
    }
    const answer: LuxiaAssistantMessage = { id: newId("a"), role: "assistant", ...answerLuxiaAssistant(text, abilities) };
    save(userId, current.map((entry) =>
      entry.id === target.id ? { ...entry, updatedAt: Date.now(), messages: [...entry.messages, answer] } : entry));
  }, LUXIA_AI_ANSWER_DELAY_MS);
  timers.set(conversation.id, timer);
  return conversation.id;
}

/** Which conversation the Home box shows (null = a fresh box; the previous one stays in history). */
export function setHomeLuxiaAiConversation(userId: string, conversationId: string | null) {
  homeConversation.set(userId, conversationId);
  emit(userId);
}

export function renameLuxiaAiConversation(userId: string, conversationId: string, title: string) {
  const next = title.replace(/\s+/g, " ").trim();
  if (!next) return;
  const conversations = load(userId);
  if (!conversations.some((entry) => entry.id === conversationId)) return;
  save(userId, conversations.map((entry) =>
    entry.id === conversationId ? { ...entry, title: next.slice(0, 120), titleEdited: true } : entry));
}

/** Messages kept in full below a new summary: the last two exchanges. */
const COMPACT_KEEP_MESSAGES = 4;
/** A summary needs at least three exchanges that no earlier summary covers. */
const COMPACT_MIN_MESSAGES = 6;
const COMPACT_TOPIC_LABELS: Record<string, string> = {
  galaxy: "Galaxies",
  constellation: "Constellations",
  "data source": "Data Sources",
  project: "Projects",
  "writing assistant": "Writing Assistant",
  verifai: "VerifAI",
  tool: "Tools",
  agent: "Agents",
  llm: "Language models",
  "context engineering": "Context engineering",
  dashboard: "Dashboards",
  vidget: "Vidgets",
  customiz: "Customizing Home",
  "get started": "Getting started",
  chat: "Chats",
  "what can luxia": "What Luxia can do",
  "what's new": "What's new",
};

/** Messages that no summary covers yet (after the last summary's message). */
function unsummarizedStart(conversation: LuxiaAiConversation): number {
  const last = conversation.compactions?.[conversation.compactions.length - 1];
  if (!last) return 0;
  const index = conversation.messages.findIndex((message) => message.id === last.upToMessageId);
  return index + 1;
}

/** The range a new summary would cover, or null when there isn't enough to summarize. */
function compactableRange(conversation: LuxiaAiConversation): { from: number; to: number } | null {
  const from = unsummarizedStart(conversation);
  const available = conversation.messages.length - from;
  if (available < COMPACT_MIN_MESSAGES) return null;
  // Never end a summary on a question: its answer belongs with it.
  let to = conversation.messages.length - COMPACT_KEEP_MESSAGES;
  while (to > from && conversation.messages[to - 1].role !== "assistant") to -= 1;
  return to > from ? { from, to } : null;
}

export function canCompactLuxiaAiConversation(conversation: LuxiaAiConversation): boolean {
  return compactableRange(conversation) !== null;
}

function listPhrase(items: string[], max: number, separator = ", "): string {
  const shown = items.slice(0, max);
  return items.length > max ? `${shown.join(separator)} and ${items.length - max} more` : shown.join(separator);
}

/**
 * Deterministic summary of a message range: topics asked, actions offered, and suggested follow-ups
 * not asked anywhere in the conversation (`all`).
 */
function summarize(messages: readonly LuxiaAssistantMessage[], all: readonly LuxiaAssistantMessage[]): string[] {
  const questions = messages.filter((message) => message.role === "user").map((message) => message.text.toLowerCase());
  const topics: string[] = [];
  for (const question of questions) {
    for (const [key, label] of Object.entries(COMPACT_TOPIC_LABELS)) {
      if (question.includes(key) && !topics.includes(label)) topics.push(label);
    }
  }
  const asked = new Set(all.filter((message) => message.role === "user").map((message) => message.text.trim().toLowerCase()));
  const suggested: string[] = [];
  const actions: string[] = [];
  for (const message of messages) {
    if (message.role !== "assistant") continue;
    for (const followUp of message.followUps ?? []) {
      if (!asked.has(followUp.trim().toLowerCase()) && !suggested.includes(followUp)) suggested.push(followUp);
    }
    for (const action of message.actions ?? []) {
      // Only actions the user can actually open (the workspace may be switched off).
      if (action === "luxia-ai-workspace" && !LUXIA_AI_WORKSPACE_AVAILABLE) continue;
      const label = LUXIA_ASSISTANT_ACTION_LABELS[action];
      if (label && !actions.includes(label)) actions.push(label);
    }
  }
  const lines: string[] = [];
  const exchanges = questions.length;
  lines.push(topics.length > 0
    ? `Asked about: ${listPhrase(topics, 4)}`
    : `${exchanges} ${exchanges === 1 ? "question" : "questions"} about using Luxia`);
  // Follow-ups are questions: " · " keeps "?," out of the list.
  if (suggested.length > 0) lines.push(`Suggested next: ${listPhrase(suggested, 2, " · ")}`);
  if (actions.length > 0) lines.push(`Actions offered: ${listPhrase(actions, 3)}`);
  return lines.slice(0, 4);
}

/**
 * Compact conversation (simulated, non-destructive): adds a summary of the older messages, keeping
 * the last two exchanges in full. Messages, the id and every other conversation stay as they are.
 * Saved atomically: when storage refuses the write nothing changes.
 */
export function compactLuxiaAiConversation(userId: string, conversationId: string): LuxiaAiCompactResult {
  const conversations = load(userId);
  const conversation = conversations.find((entry) => entry.id === conversationId);
  if (!conversation) return { ok: false, reason: "missing" };
  if (pending.get(userId)?.has(conversationId)) return { ok: false, reason: "pending" };
  const range = compactableRange(conversation);
  if (!range) return { ok: false, reason: "insufficient" };
  const covered = conversation.messages.slice(range.from, range.to);
  const compaction: LuxiaAiCompaction = {
    id: newId("cmp"),
    at: Date.now(),
    upToMessageId: covered[covered.length - 1].id,
    summary: summarize(covered, conversation.messages),
    simulated: true,
  };
  // updatedAt is unchanged: compacting is not new activity, so the History order stays the same.
  const next = { ...conversation, compactions: [...(conversation.compactions ?? []), compaction] };
  const saved = saveStrict(userId, conversations.map((entry) => (entry.id === conversationId ? next : entry)));
  return saved ? { ok: true, compactionId: compaction.id } : { ok: false, reason: "save-failed" };
}

/**
 * Undo (one summary) / Remove summary (all of them): drops summaries only. The messages were never
 * touched, so they simply show in full again.
 */
export function removeLuxiaAiCompaction(userId: string, conversationId: string, compactionIds: string | readonly string[]): boolean {
  const ids = new Set(typeof compactionIds === "string" ? [compactionIds] : compactionIds);
  const conversations = load(userId);
  const conversation = conversations.find((entry) => entry.id === conversationId);
  if (!conversation?.compactions?.some((entry) => ids.has(entry.id))) return false;
  const compactions = conversation.compactions.filter((entry) => !ids.has(entry.id));
  const next = { ...conversation, compactions: compactions.length > 0 ? compactions : undefined };
  return saveStrict(userId, conversations.map((entry) => (entry.id === conversationId ? next : entry)));
}

/**
 * Deletes exactly these conversations in one save (Home bulk delete). Same rules as the single
 * delete: pending answers are cancelled and the Home box is cleared if it showed one of them.
 */
export function deleteLuxiaAiConversations(userId: string, conversationIds: readonly string[]) {
  const ids = new Set(conversationIds);
  if (ids.size === 0) return;
  for (const id of ids) {
    const timer = timers.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.delete(id);
    pending.get(userId)?.delete(id);
  }
  const homeId = homeConversation.get(userId);
  if (homeId && ids.has(homeId)) homeConversation.set(userId, null);
  save(userId, load(userId).filter((entry) => !ids.has(entry.id)));
}

export function deleteLuxiaAiConversation(userId: string, conversationId: string) {
  const timer = timers.get(conversationId);
  if (timer !== undefined) window.clearTimeout(timer);
  timers.delete(conversationId);
  pending.get(userId)?.delete(conversationId);
  if (homeConversation.get(userId) === conversationId) homeConversation.set(userId, null);
  save(userId, load(userId).filter((entry) => entry.id !== conversationId));
}

/** Search over titles and message text. */
export function matchesLuxiaAiConversation(conversation: LuxiaAiConversation, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (conversation.title.toLowerCase().includes(q)) return true;
  return conversation.messages.some((message) => message.text.toLowerCase().includes(q));
}

export function lastLuxiaAiMessagePreview(conversation: LuxiaAiConversation): string {
  const last = conversation.messages[conversation.messages.length - 1];
  return last ? last.text.replace(/\s+/g, " ").trim() : "";
}
