import { CORE_UX_PREVIEW_BUILD, isCoreUxPreview } from "@/app/features/core-ux/previewMode";

/**
 * Presentation dataset. A small, neutral dataset for presenting the design to developers, kept separate from the
 * default test dataset (48 Projects, placeholder names) that the validation suite, scale checks and Original mode use.
 *
 * Names are generic and numbered by resource type ("Project Name 01", "Chat Name 01", "Constellation Name 01",
 * "Dashboard Name 01", …) so every UI element shows which resource it represents. Sample content is short standard
 * placeholder text (Lorem ipsum descriptions, "Sample user message 01.", "Sample assistant response 01."). Functional
 * copy (instructions, warnings, onboarding guidance, permissions, labels) is never replaced.
 *
 * Activation (development builds only, never customer builds): `?dataset=presentation` once per tab (kept in
 * sessionStorage; `?dataset=test` turns it off), and only while the Simplified Core UX preview is on when the page
 * loads. Original mode therefore always uses the test dataset.
 *
 * Every ID (`project-NN`, `conN`, `chat-NN`, `user-0N`, …) is kept, so routes, permissions and relationships are
 * unchanged. The catalog is limited to four Projects with distinct states, each with only a few resources, and the
 * browser storage uses its own namespace (`luxia-pres:v2:`), so the test dataset's saved state is never touched.
 */
const SESSION_KEY = "luxia-demo-dataset";
const AVAILABLE = import.meta.env.DEV || import.meta.env.VITE_DEMO_DATASET === "presentation";

function readActive(): boolean {
  if (!AVAILABLE || typeof window === "undefined") return false;
  try {
    const param = new URLSearchParams(window.location.search).get("dataset");
    if (param === "presentation") window.sessionStorage.setItem(SESSION_KEY, "presentation");
    else if (param === "test" || param === "off") window.sessionStorage.removeItem(SESSION_KEY);
    return window.sessionStorage.getItem(SESSION_KEY) === "presentation" && CORE_UX_PREVIEW_BUILD && isCoreUxPreview();
  } catch {
    return false;
  }
}

export const PRESENTATION_DATASET = readActive();

/**
 * The presentation dataset's storage namespace (everything except sign-in and demo identity). v2 holds the generic
 * names. On first use it takes over the earlier namespace (`luxia-pres:`), validating every value on the way:
 * references to sample resources that are no longer in the catalog (pins, Recent Activity, visits, tabs, layouts) are
 * dropped, seeded Dashboards get their generic names back, and user-created content is kept as it is. The earlier
 * namespace is left untouched (nothing is deleted).
 */
const STORAGE_PREFIX = "luxia-pres:v2:";
const PREVIOUS_PREFIX = "luxia-pres:";
const MIGRATED_MARK = "luxia-pres:v2:migrated";
const SHARED_KEYS = /^luxia\.prototype-/;

/**
 * Four Projects, each showing one state:
 * Project Name 01 complete (Galaxy, 3 Constellations, chats, Dashboards, Vidget, Pipelines) · Project Name 02 pinned,
 * 2 Constellations · Project Name 03 small, 2 Constellations · Project Name 04 new and empty (no knowledge yet).
 */
export const PRESENTATION_PROJECT_TOTAL = 4;
/** Projects that keep their resources; Project Name 04 is listed but starts empty. */
const PROJECTS_WITH_CONTENT = new Set(["project-01", "project-02", "project-03"]);
export const PRESENTATION_EMPTY_PROJECTS = new Set(["project-04"]);
/** Constellations kept: three in Project Name 01, two each in Project Name 02 and 03. */
const KEPT_CONSTELLATIONS = new Set(["con1", "con2", "con3", "con6", "con7", "con9", "con10"]);
/** Seeded chats kept (those of the kept Constellations) and the Galaxy chats of Projects 01–03. */
const KEPT_CHATS = new Set(["chat-01", "chat-02", "chat-03", "chat-06", "chat-07", "chat-09", "chat-10", "galaxy-01", "galaxy-02", "galaxy-03"]);

/** True for an ID (optionally prefixed "project:", "chat:", "galaxy:") of a seeded resource outside the catalog. */
function isRemovedSampleId(value: string): boolean {
  const id = value.replace(/^(project|chat|galaxy|constellation):/, "");
  const project = /^project-(\d+)$/.exec(id);
  if (project) return Number(project[1]) > PRESENTATION_PROJECT_TOTAL;
  if (/^con\d+$/.test(id)) return !KEPT_CONSTELLATIONS.has(id);
  if (/^(chat-\d{2}|galaxy-\d{2})$/.test(id)) return !KEPT_CHATS.has(id);
  return false;
}

const REFERENCE_FIELDS = ["id", "projectId", "constellationId", "chatId", "conversationId", "entityId", "galaxyId"];
const DROP = Symbol("drop");

/** Removes every reference to a removed sample resource from a stored value (lists, records and keyed maps). */
function withoutRemovedReferences(value: unknown): unknown {
  if (typeof value === "string") return isRemovedSampleId(value) ? DROP : value;
  if (Array.isArray(value)) return value.map(withoutRemovedReferences).filter((item) => item !== DROP);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (REFERENCE_FIELDS.some((field) => typeof record[field] === "string" && isRemovedSampleId(record[field] as string))) return DROP;
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(record)) {
      if (isRemovedSampleId(key)) continue;
      const cleaned = withoutRemovedReferences(item);
      if (cleaned !== DROP) next[key] = cleaned;
    }
    return next;
  }
  return value;
}

/** Seeded Dashboards were cached with the earlier names; they get their generic names back (user ones are kept). */
const EARLIER_DASHBOARD_NAMES = new Set(["Overview", "Weekly review", "Leadership summary"]);
function withGenericDashboardNames(value: unknown): unknown {
  const snapshot = value as { dashboards?: { id?: string; name?: string }[] };
  if (!snapshot || !Array.isArray(snapshot.dashboards)) return value;
  return {
    ...snapshot,
    dashboards: snapshot.dashboards.map((dashboard) => {
      const seeded = /^project-\d+-dashboard-(\d{2})$/.exec(dashboard.id ?? "");
      return seeded && EARLIER_DASHBOARD_NAMES.has(dashboard.name ?? "") ? { ...dashboard, name: `Dashboard Name ${seeded[1]}` } : dashboard;
    }),
  };
}

function migratedValue(key: string, raw: string): string | null {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return isRemovedSampleId(raw) ? null : raw; }
  let cleaned = withoutRemovedReferences(parsed);
  if (cleaned === DROP) return null;
  if (key.startsWith("luxia.project-dashboards.")) cleaned = withGenericDashboardNames(cleaned);
  return JSON.stringify(cleaned);
}

if (PRESENTATION_DATASET && typeof window !== "undefined") {
  const local = window.localStorage;
  try {
    if (local.getItem(MIGRATED_MARK) === null) {
      const previous = Array.from({ length: local.length }, (_, i) => local.key(i));
      for (const key of previous) {
        if (!key || !key.startsWith(PREVIOUS_PREFIX) || key.startsWith(STORAGE_PREFIX)) continue;
        const base = key.slice(PREVIOUS_PREFIX.length);
        const raw = local.getItem(key);
        if (raw === null || local.getItem(STORAGE_PREFIX + base) !== null) continue;
        const value = migratedValue(base, raw);
        if (value !== null) local.setItem(STORAGE_PREFIX + base, value);
      }
      local.setItem(MIGRATED_MARK, "1");
    }
  } catch {
    // Storage unavailable: the presentation still runs on its seeds.
  }
  const scoped = (key: string) => (key.startsWith("luxia") && !SHARED_KEYS.test(key) ? STORAGE_PREFIX + key : key);
  const proto = Storage.prototype;
  const getItem = proto.getItem, setItem = proto.setItem, removeItem = proto.removeItem;
  proto.getItem = function (this: Storage, key: string) { return getItem.call(this, this === local ? scoped(key) : key); };
  proto.setItem = function (this: Storage, key: string, value: string) { return setItem.call(this, this === local ? scoped(key) : key, value); };
  proto.removeItem = function (this: Storage, key: string) { return removeItem.call(this, this === local ? scoped(key) : key); };
}

/** The standard placeholder description. */
export const PRESENTATION_DESCRIPTION = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";

const KIND_LABEL: Record<string, string> = { "Data source": "Data Source" };

/** Generic name for a resource type and number: "Project Name 01". */
export function presentationName(kind: string, n: number | string): string {
  return `${kind} Name ${String(n).padStart(2, "0")}`;
}

/** Replaces the test dataset's names ("Project name 01", "Data source name 03", …) with "Project Name 01", "Data Source Name 03", … */
export function presentText(text: string): string {
  if (!PRESENTATION_DATASET) return text;
  return text
    .replace(/\b(Project|Constellation|Chat|Galaxy|Data source|Output|Dashboard|Vidget|Pipeline|User|Tool|Document|Organization) name (\d{2})\b/g,
      (_match, kind: string, n: string) => presentationName(KIND_LABEL[kind] ?? kind, n))
    .replace(/\bUser name was\b/g, "A new member was")
    .replace(/\bProject (\d{2})\b/g, (_match, n: string) => presentationName("Project", n));
}

/** False for a seed record that belongs to a Project or Constellation outside the presentation catalog. */
function keepsRecord(value: Record<string, unknown>): boolean {
  const id = typeof value.id === "string" ? value.id : "";
  const projectMatch = /^project-(\d+)$/.exec(id);
  if (projectMatch && Number(projectMatch[1]) > PRESENTATION_PROJECT_TOTAL) return false;
  if (/^con\d+$/.test(id) && !KEPT_CONSTELLATIONS.has(id)) return false;
  if (typeof value.projectId === "string" && /^project-\d+$/.test(value.projectId) && !PROJECTS_WITH_CONTENT.has(value.projectId)) return false;
  if (typeof value.constellationId === "string" && /^con\d+$/.test(value.constellationId) && !KEPT_CONSTELLATIONS.has(value.constellationId)) return false;
  return true;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;

/**
 * Returns the seed with every placeholder name replaced and, in lists, only the records of the presentation catalog
 * (identity when the presentation dataset is off, so the test dataset is unchanged).
 */
export function presentSeed<T>(seed: T): T {
  if (!PRESENTATION_DATASET) return seed;
  const visit = (value: unknown): unknown => {
    if (typeof value === "string") return presentText(value);
    if (Array.isArray(value)) return value.filter((item) => !isPlainObject(item) || keepsRecord(item)).map(visit);
    if (isPlainObject(value)) {
      // Sample descriptions are standard placeholder text.
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === "description" && typeof v === "string" && v ? PRESENTATION_DESCRIPTION : visit(v)]));
    }
    return value;
  };
  return visit(seed) as T;
}

/** Standard sample questions (suggested prompts). */
export const PRESENTATION_SAMPLE_QUESTIONS = ["Sample question 01.", "Sample question 02.", "Sample question 03."] as const;

/** Standard sample messages for a seeded chat: "Sample user message 01." / "Sample assistant response 01." */
export function presentationUserMessage(turn: number): string {
  return `Sample user message ${String(turn).padStart(2, "0")}.`;
}
export function presentationAnswer(turn: number): string {
  return `Sample assistant response ${String(turn).padStart(2, "0")}.`;
}
