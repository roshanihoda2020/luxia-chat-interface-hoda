import { CORE_UX_PREVIEW_BUILD, isCoreUxPreview } from "@/app/features/core-ux/previewMode";

/**
 * Presentation dataset (review M6). A curated, fictional demo dataset for presentations and UX reviews, kept
 * separate from the default test dataset (48 Projects, placeholder names) that the validation suite, scale checks
 * and Original mode rely on.
 *
 * Activation (development builds only, never customer builds): `?dataset=presentation` once per tab (kept in
 * sessionStorage; `?dataset=test` turns it off), and only while the Simplified Core UX preview is on when the page
 * loads. Original mode therefore always uses the test dataset.
 *
 * The presentation dataset keeps every ID (`project-NN`, `conN`, `chat-NN`, `user-0N`, …) so routes, permissions and
 * relationships are unchanged; it replaces names, descriptions and chat content, limits the catalog to 8 purposeful
 * Projects and keeps its browser storage in its own namespace (`luxia-pres:`), so it never touches the saved state
 * of the test dataset.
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

/** The presentation dataset's storage namespace (everything except sign-in and demo identity). */
const STORAGE_PREFIX = "luxia-pres:";
const SHARED_KEYS = /^luxia\.prototype-/;
if (PRESENTATION_DATASET && typeof window !== "undefined") {
  const local = window.localStorage;
  const scoped = (key: string) => (key.startsWith("luxia") && !SHARED_KEYS.test(key) ? STORAGE_PREFIX + key : key);
  const proto = Storage.prototype;
  const getItem = proto.getItem, setItem = proto.setItem, removeItem = proto.removeItem;
  proto.getItem = function (this: Storage, key: string) { return getItem.call(this, this === local ? scoped(key) : key); };
  proto.setItem = function (this: Storage, key: string, value: string) { return setItem.call(this, this === local ? scoped(key) : key, value); };
  proto.removeItem = function (this: Storage, key: string) { return removeItem.call(this, this === local ? scoped(key) : key); };
}

/** Number of Projects in the presentation catalog (the test dataset has 48). */
export const PRESENTATION_PROJECT_TOTAL = 8;

const NAMES: Record<string, Record<string, string>> = {
  Project: {
    "01": "Supplier Risk Review — EMEA", "02": "Customer Support Insights", "03": "Policy Library Refresh",
    "04": "Market Research Q3 2026", "05": "Market Research Q4 2026", "06": "Field Service Knowledge Base",
    "07": "Customer Feedback 2026", "08": "Vendor Onboarding 2027",
  },
  Constellation: {
    "01": "Supplier Master Data", "02": "Supplier Contracts", "03": "Delivery Performance", "04": "Audit Findings",
    "05": "Supplier Risk Policies", "06": "Support Tickets", "07": "Satisfaction Surveys", "08": "Help Center Articles",
    "09": "Policy Register", "10": "Regulatory Updates", "11": "Q3 Market Survey", "12": "Q3 Sales Pipeline",
    "13": "Q3 Competitor Pricing", "14": "Q3 Analyst Reports", "15": "Q4 Competitor Pricing", "16": "Q4 Analyst Reports",
    "17": "Equipment Register", "18": "Repair Logs", "19": "Service Manuals", "20": "Spare Parts Inventory",
    "21": "Warranty Claims", "22": "Safety Procedures", "23": "Customer Sites", "24": "Technician Notes",
    "25": "Training Material", "26": "Maintenance Schedules",
  },
  Chat: {
    "01": "Which suppliers are rated high risk?", "02": "Summarise renewal risks in our supplier contracts",
    "03": "Compare on-time delivery by region", "04": "Open audit findings by supplier",
    "05": "What do our policies require for critical suppliers?", "06": "Top reasons for support escalations last month",
    "07": "How has customer satisfaction changed since June?", "08": "Which help articles resolve the most tickets?",
    "09": "Which policies are due for review this year?", "10": "Summarise the new data-retention rules",
    "11": "Key findings from the Q3 market survey", "12": "What do analysts expect for Q3 demand?",
    "13": "How did competitor prices move in Q4?", "14": "Which equipment is past its service interval?",
    "15": "Most frequent repairs in the last 90 days", "16": "How do I reset the pump controller after an error?",
    "17": "Which spare parts are low in stock?", "18": "Summarise open warranty claims",
    "19": "Safety steps before a boiler inspection", "20": "Which customer sites have overdue maintenance?",
    "21": "Common issues reported for model X200", "22": "Training topics for new technicians",
    "23": "Next month's maintenance schedule",
  },
  Galaxy: {
    "01": "Supplier Risk Galaxy", "02": "Customer Support Galaxy", "03": "Policy Library Galaxy",
    "04": "Market Research Q3 Galaxy", "05": "Market Research Q4 Galaxy", "06": "Field Service Galaxy",
  },
  "Data source": {
    "01": "Supplier master database", "02": "Supplier contracts 2026", "03": "Delivery performance export",
    "04": "Audit findings register", "05": "Supplier risk policy", "06": "Customer satisfaction survey",
    "07": "Support ticket system", "08": "Policy register", "09": "Market survey responses", "10": "Equipment register",
    "11": "Service manuals", "12": "Repair logs export", "13": "Warranty claims export",
  },
  Output: {
    "01": "Key findings summary", "02": "Trend by month", "03": "Top issues by volume", "04": "Regional comparison",
    "05": "Open actions list", "06": "Status breakdown", "07": "Exceptions to review", "08": "Owner follow-ups",
  },
  Dashboard: { "01": "Overview", "02": "Weekly review", "03": "Leadership summary" },
  Vidget: {
    "01": "Supplier Helpdesk", "02": "Market Insights Assistant", "03": "Field Service Assistant",
    "04": "Customer Answers Assistant", "05": "Policy Q&A Assistant",
  },
  Pipeline: {
    "01": "Nightly document refresh", "02": "Weekly data import", "03": "Survey results ingestion",
    "04": "Monthly report export", "05": "Source quality check", "06": "Organization backup",
    "07": "User directory sync", "08": "Usage report export", "09": "Search index maintenance",
    "10": "Archive old conversations",
  },
  User: {
    "01": "Maya Lindqvist", "02": "Daniel Okafor", "03": "Sofia Marchetti", "04": "Tomás Rivera", "05": "Elena Novak",
    "06": "Priya Raman",
  },
};

export const PRESENTATION_PROJECT_DESCRIPTIONS: Record<string, string> = {
  "project-01": "Supplier performance, contracts and audit findings across Europe, the Middle East and Africa.",
  "project-02": "Support tickets, satisfaction surveys and help articles, turned into answers about customer experience.",
  "project-03": "Keeps internal policies current with new regulations.",
  "project-04": "Survey results, pricing and analyst views for the third quarter.",
  "project-05": "Pricing and analyst views for the fourth quarter.",
  "project-06": "Manuals, repair history, parts and schedules for field technicians.",
  "project-07": "Feedback from customer interviews. Add the interview notes to start asking questions.",
  "project-08": "New Project for next year's vendor onboarding. Nothing has been added yet.",
};

export const PRESENTATION_CONSTELLATION_DESCRIPTIONS: Record<string, string> = {
  con1: "Supplier records with ratings, regions and owners.", con2: "Signed supplier contracts and renewal terms.",
  con3: "Monthly on-time delivery figures per supplier and region.", con4: "Findings from supplier audits and their status.",
  con5: "Internal rules for selecting and monitoring critical suppliers.", con6: "Support tickets with category, priority and resolution.",
  con7: "Monthly customer satisfaction survey results.", con8: "Published help center articles.",
  con9: "All internal policies with owners and review dates.", con10: "Summaries of new and changed regulations.",
  con11: "Responses to the Q3 customer market survey.", con12: "Open opportunities and forecast for Q3.",
  con13: "Competitor list prices collected in Q3.", con14: "External analyst reports for Q3.",
  con15: "Competitor list prices collected in Q4.", con16: "External analyst reports for Q4.",
  con17: "Installed equipment with models and service intervals.", con18: "Repair history logged by technicians.",
  con19: "Manufacturer service manuals.", con20: "Spare parts stock per warehouse.", con21: "Open and closed warranty claims.",
  con22: "Safety procedures for site work.", con23: "Customer sites with contacts and equipment.",
  con24: "Field notes written by technicians.", con25: "Training material for new technicians.",
  con26: "Planned maintenance visits per site.",
};

/** Replaces the placeholder names ("Project name 01", "Chat name 06", "User name 05", …) with presentation names. */
export function presentText(text: string): string {
  if (!PRESENTATION_DATASET) return text;
  return text
    .replace(/\b(Project|Constellation|Chat|Galaxy|Data source|Output|Dashboard|Vidget|Pipeline|User) name (\d{2})\b/g,
      (match, kind: string, n: string) => NAMES[kind]?.[n] ?? match)
    .replace(/\bUser name was\b/g, "A new member was")
    .replace(/\bProject (0[1-8])\b/g, (match, n: string) => NAMES.Project[n] ?? match);
}

/** Returns the seed with every placeholder name replaced (identity when the presentation dataset is off). */
export function presentSeed<T>(seed: T): T {
  if (!PRESENTATION_DATASET) return seed;
  const visit = (value: unknown): unknown => {
    if (typeof value === "string") return presentText(value);
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, visit(v)]));
    }
    return value;
  };
  return visit(seed) as T;
}

/** A realistic answer for a seeded chat (presentation dataset), by its question and response state. */
export function presentationAnswer(chatLabel: string, state: "normal" | "warning" | "error" | "block"): string {
  if (state === "warning") return "Two of the connected sources give different dates for this. The answer below uses the most recent one; please check the source before sharing it.";
  if (state === "error") return "I found only part of the information you asked for. The connected sources cover the last two months; older records are not available here.";
  if (state === "block") return "The connected sources don't contain this information, so I can't answer it reliably. Adding the relevant documents to this Constellation would help.";
  return `Here is what the connected sources say about "${chatLabel.replace(/\?$/, "")}". The main points are summarised below, with the documents they come from.`;
}
