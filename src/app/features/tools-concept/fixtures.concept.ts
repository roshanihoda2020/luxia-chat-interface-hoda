import type { ToolCapability, ToolInputSpec, ToolOperation } from "@/app/features/tools/scope";
import type { ConceptBehaviour, ConceptOperationBehaviour, ConceptRecipe } from "./behaviour";

/**
 * Tools Concept Demo library (loaded only in the demo).
 *
 * The seven custom Tools are grounded in definitions observed in the internal Luxia Admin Panel
 * (development): their names and command counts are real; their availability, customer
 * assignments and scopes are NOT confirmed, so scopes are marked "proposed" and every operation
 * that isn't a known command is marked illustrative. Booking and HubSpot Lead Sync are existing
 * built-in / background capabilities. Every result is mock data; nothing connects to a real system.
 */

const ADMIN_EVIDENCE = "Example observed in the internal Luxia Admin Panel (development). Availability and scope not confirmed.";

const q = (id: string, label: string, placeholder?: string, required = true): ToolInputSpec => ({ id, label, kind: "text", required, placeholder });
const choice = (id: string, label: string, options: readonly string[], required = true): ToolInputSpec => ({ id, label, kind: "select", required, options });

function op(entry: ToolOperation): ToolOperation {
  return entry;
}

export const CONCEPT_TOOLS: readonly ToolCapability[] = [
  {
    id: "chart-maker",
    name: "Chart maker",
    summary: "Turns numbers from the conversation into a clear chart.",
    capabilities: ["Bar and line charts", "Uses results of other Tools", "Chart output"],
    origin: "customer",
    originKind: "custom-api",
    kind: "automatic",
    supportedScopes: ["organization", "chat"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Any conversation where it is on"],
    requiresConfiguration: false,
    connection: "none",
    usageGuidance: "When a question asks to show, plot or visualise numbers.",
    whenUseful: "Show a trend or a comparison at a glance.",
    operations: [
      op({ id: "create-chart", label: "Create chart", purpose: "Draws a chart from a series of values.", effect: "creates", result: "chart", inputs: [choice("chartType", "Chart type", ["Bar", "Line"])] }),
      op({ id: "chart-code", label: "Chart code", purpose: "Writes the code that draws a chart, to reuse elsewhere.", effect: "creates", illustrative: true, result: "file" }),
    ],
    limitations: ["Charts are created in the conversation only."],
    evidence: ADMIN_EVIDENCE,
    glyph: "chart",
    concept: true,
  },
  {
    id: "eu-vat-check",
    name: "EU VAT check (VIES)",
    summary: "Checks whether an EU VAT number is valid and who it belongs to.",
    capabilities: ["Validates a VAT number", "Returns the registered name", "Read-only"],
    origin: "customer",
    originKind: "custom-api",
    kind: "automatic",
    supportedScopes: ["project", "chat"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Chats in Projects where it is on", "Added to a single conversation"],
    requiresConfiguration: false,
    connection: "none",
    usageGuidance: "When a VAT number needs checking.",
    whenUseful: "Before onboarding a supplier or a customer.",
    operations: [
      op({ id: "validate", label: "Validate VAT number", purpose: "Looks the number up in the EU VIES service.", effect: "reads", result: "table", inputs: [q("vat", "VAT number", "e.g. IT01234567890")] }),
    ],
    limitations: ["The public service is sometimes unavailable; Luxia then says so."],
    evidence: ADMIN_EVIDENCE,
    glyph: "shield",
    concept: true,
  },
  {
    id: "exchange-rates",
    name: "Exchange rates (ECB)",
    summary: "Euro reference exchange rates, today's and historical.",
    capabilities: ["Latest rates", "Historical rates", "Table output"],
    origin: "customer",
    originKind: "custom-api",
    kind: "automatic",
    supportedScopes: ["organization", "chat"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Any conversation where it is on"],
    requiresConfiguration: false,
    connection: "none",
    usageGuidance: "When a question mentions currencies or exchange rates.",
    whenUseful: "Convert amounts or follow a currency over time.",
    operations: [
      op({ id: "latest", label: "Latest rates", purpose: "Today's euro reference rates.", effect: "reads", result: "table" }),
      op({ id: "history", label: "Historical rates", purpose: "Rates for a past period.", effect: "reads", result: "table", inputs: [choice("period", "Period", ["Last 30 days", "Last 12 months", "Last 5 years"])] }),
    ],
    evidence: ADMIN_EVIDENCE,
    glyph: "currency",
    concept: true,
  },
  {
    id: "hubspot-crm",
    name: "HubSpot CRM",
    summary: "Finds contacts and companies in your CRM.",
    capabilities: ["Search contacts", "Company details", "Read-only"],
    origin: "customer",
    originKind: "integration",
    kind: "automatic",
    supportedScopes: ["constellation"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Chats on Constellations where it is on"],
    requiresConfiguration: true,
    connection: "needs-connection",
    usageGuidance: "When a question is about a customer, a contact or a deal.",
    whenUseful: "Prepare a call or check the history with a customer.",
    operations: [
      op({ id: "search-contacts", label: "Search contacts", purpose: "Finds contacts by name or company. Only reads: searching changes nothing in the CRM.", effect: "reads", result: "table", inputs: [q("company", "Company")] }),
      op({ id: "company", label: "Company details", purpose: "Owner, stage and last activity of a company.", effect: "reads", result: "table", inputs: [q("company", "Company")] }),
    ],
    limitations: ["Needs a connection to your CRM, set up by Luxia.", "Different from HubSpot Lead Sync, which sends Vidget leads to the CRM."],
    evidence: ADMIN_EVIDENCE,
    glyph: "crm",
    concept: true,
  },
  {
    id: "italian-company-data",
    name: "Italian company data (Openapi)",
    summary: "Official registry data about Italian companies.",
    capabilities: ["Company profile", "Company search", "Read-only"],
    origin: "customer",
    originKind: "custom-api",
    kind: "automatic",
    supportedScopes: ["project", "chat"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Chats in Projects where it is on", "Added to a single conversation"],
    requiresConfiguration: false,
    connection: "luxia-managed",
    usageGuidance: "When a question is about an Italian company.",
    whenUseful: "Check a company's legal details before working with it.",
    operations: [
      op({ id: "profile", label: "Company profile", purpose: "Legal name, address, activity and status.", effect: "reads", result: "table", inputs: [q("company", "Company name or VAT number")] }),
      op({ id: "search", label: "Search companies", purpose: "Companies matching a name.", effect: "reads", result: "table", inputs: [q("query", "Name")] }),
    ],
    evidence: ADMIN_EVIDENCE,
    glyph: "building",
    concept: true,
  },
  {
    id: "online-shop",
    name: "Online shop",
    summary: "Products and orders of a customer's online shop.",
    capabilities: ["Products and stock", "Orders", "Creates and cancels orders"],
    origin: "customer",
    originKind: "customer-specific",
    kind: "interactive",
    supportedScopes: ["constellation"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Chats on Constellations where it is on"],
    requiresConfiguration: false,
    connection: "luxia-managed",
    usageGuidance: "When a question is about products, stock or orders.",
    whenUseful: "Answer customer questions and handle simple orders from chat.",
    // 11 commands observed; the names below are illustrative (not the real command list).
    operations: [
      op({ id: "products", label: "Products", purpose: "Product operations.", effect: "reads", illustrative: true }),
      op({ id: "list-products", parent: "products", label: "List products", purpose: "Products in the catalog.", effect: "reads", illustrative: true, result: "table" }),
      op({ id: "search-products", parent: "products", label: "Search products", purpose: "Products matching a name.", effect: "reads", illustrative: true, result: "table" }),
      op({ id: "stock", parent: "products", label: "Check stock", purpose: "Units in stock per product.", effect: "reads", illustrative: true, result: "table" }),
      op({ id: "update-price", parent: "products", label: "Update price", purpose: "Changes a product's price.", effect: "changes", consequential: true, illustrative: true }),
      op({ id: "delete-product", parent: "products", label: "Delete product", purpose: "Removes a product from the shop.", effect: "deletes", consequential: true, illustrative: true }),
      op({ id: "orders", label: "Orders", purpose: "Order operations.", effect: "reads", illustrative: true }),
      op({ id: "list-orders", parent: "orders", label: "List orders", purpose: "Recent orders.", effect: "reads", illustrative: true, result: "table" }),
      op({ id: "order-status", parent: "orders", label: "Order status", purpose: "Where an order is.", effect: "reads", illustrative: true, result: "status" }),
      op({
        id: "create-order", parent: "orders", label: "Create order", purpose: "Places an order in the shop.", effect: "creates", consequential: true, illustrative: true, result: "status",
        inputs: [q("product", "Product"), q("quantity", "Quantity", "e.g. 2"), q("reference", "Customer reference", "e.g. REF-2041")],
      }),
      op({ id: "cancel-order", parent: "orders", label: "Cancel order", purpose: "Cancels an order. Can't be undone.", effect: "deletes", consequential: true, illustrative: true, result: "status", inputs: [q("order", "Order number", "e.g. 10482")] }),
    ],
    limitations: ["Operation names in this demo are illustrative.", "Asks before every change to the shop."],
    evidence: "Customer-specific Tool observed in the internal Luxia Admin Panel (11 commands). Operation names here are illustrative.",
    glyph: "shop",
    concept: true,
  },
  {
    id: "world-bank",
    name: "World Bank country data",
    summary: "Economic indicators for every country.",
    capabilities: ["GDP, inflation, population", "Several years", "Table output"],
    origin: "customer",
    originKind: "custom-api",
    kind: "automatic",
    supportedScopes: ["organization", "chat"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Any conversation where it is on"],
    requiresConfiguration: false,
    connection: "none",
    usageGuidance: "When a question asks about a country's economy.",
    whenUseful: "Market research and country comparisons.",
    operations: [
      op({ id: "indicator", label: "Country indicator", purpose: "An indicator for a country over several years.", effect: "reads", result: "table", inputs: [q("country", "Country"), choice("indicator", "Indicator", ["GDP growth", "Inflation", "Population"])] }),
    ],
    evidence: ADMIN_EVIDENCE,
    glyph: "globe",
    concept: true,
  },
  {
    id: "booking",
    name: "Booking",
    summary: "Books appointments through a guided dialogue.",
    capabilities: ["Checks availability", "Books after confirmation", "Cancels bookings"],
    origin: "customer",
    originKind: "customer-specific",
    kind: "interactive",
    catalog: "restricted",
    supportedScopes: ["constellation"],
    scopeStatus: "proposed",
    interactionModes: ["embedded"],
    whereItWorks: ["Chats on the Constellation it is set up for"],
    requiresConfiguration: false,
    connection: "luxia-managed",
    usageGuidance: "When someone wants to book, move or cancel an appointment.",
    operations: [
      op({ id: "availability", label: "Check availability", purpose: "Free slots on a day.", effect: "reads", result: "table" }),
      op({ id: "book", label: "Book appointment", purpose: "Books a slot.", effect: "creates", consequential: true, result: "status", inputs: [{ id: "date", label: "Day", kind: "date", required: true }, choice("slot", "Time", ["09:30", "11:00", "14:30", "16:00"])] }),
      op({ id: "cancel", label: "Cancel booking", purpose: "Cancels a booking.", effect: "deletes", consequential: true, result: "status" }),
    ],
    limitations: ["Built for one customer; not offered in the Tools catalog."],
    evidence: "Existing built-in capability, restricted to a specific customer.",
    glyph: "calendar",
    concept: true,
  },
  {
    id: "hubspot-lead-sync",
    name: "HubSpot Lead Sync",
    summary: "Sends leads from Vidget conversations to your CRM, automatically.",
    capabilities: ["Runs after Vidget conversations", "Creates or updates leads", "No chat interaction"],
    origin: "customer",
    originKind: "integration",
    kind: "background",
    supportedScopes: ["organization"],
    scopeStatus: "proposed",
    interactionModes: ["background"],
    whereItWorks: ["In the background, on guest conversations of your Vidgets"],
    requiresConfiguration: false,
    connection: "luxia-managed",
    operations: [
      op({ id: "sync", label: "Sync lead", purpose: "Creates or updates the lead in the CRM.", effect: "sends", result: "status" }),
    ],
    limitations: ["Not available in chat: it works on its own.", "Different from HubSpot CRM, which reads CRM data in chat."],
    evidence: "Existing background integration of the product.",
    glyph: "sync",
    concept: true,
  },
];

// ── Mock data (fictional companies, simulated values) ─────────────────────────────────────────

const COUNTRY_WORDS = ["Italy", "Germany", "France", "Spain", "Netherlands", "Poland"];
const findCountry = (text: string) => COUNTRY_WORDS.find((country) => text.toLowerCase().includes(country.toLowerCase()));
const findVat = (text: string) => text.match(/\b(?:IT|DE|FR|ES)?\s?\d{9,11}\b/i)?.[0]?.replace(/\s/g, "").toUpperCase();
const findCompany = (text: string) => {
  const known = ["Aurora Componenti", "Nordlicht Logistik", "Brightline Retail", "Fiordaliso Foods"];
  return known.find((name) => text.toLowerCase().includes(name.toLowerCase().split(" ")[0]));
};
const findOrder = (text: string) => text.match(/\b\d{5}\b/)?.[0];

function gdpSeries(country: string, withLatest: boolean) {
  const base: Record<string, number[]> = {
    Italy: [0.5, -9.0, 8.3, 4.0, 0.7, 0.8],
    Germany: [1.1, -3.8, 3.2, 1.8, -0.3, 0.2],
    France: [1.8, -7.5, 6.4, 2.5, 0.9, 1.1],
    Spain: [2.0, -11.2, 6.4, 5.8, 2.5, 2.7],
  };
  const values = base[country] ?? base.Italy;
  return ["2019", "2020", "2021", "2022", "2023", "2024"].map((label, index) => ({
    label,
    value: values[index],
    missing: !withLatest && index === values.length - 1,
  }));
}

const operations: ConceptOperationBehaviour[] = [
  {
    toolId: "exchange-rates", opId: "latest",
    triggers: ["exchange rate", "exchange rates", "currency", "currencies", "euro", "fx", "usd", "dollar"],
    steps: [{ id: "fetch", label: "Getting today's reference rates" }],
    result: () => ({
      text: "Today's euro reference rates (simulated values, not ECB data):",
      table: { columns: ["Currency", "1 EUR =", "Change"], rows: [["US dollar", "1.0842", "+0.3%"], ["British pound", "0.8571", "−0.1%"], ["Swiss franc", "0.9473", "+0.2%"], ["Japanese yen", "163.21", "+0.6%"]] },
    }),
  },
  {
    toolId: "exchange-rates", opId: "history",
    triggers: ["historical rate", "rates over", "trend of the euro", "last year rates", "rate history"],
    prefill: (text) => (text.includes("year") ? { period: "Last 12 months" } : text.includes("month") ? { period: "Last 30 days" } : {}),
    steps: [{ id: "fetch", label: "Getting historical rates" }],
    result: (values) => ({
      text: `Euro to US dollar, ${values.period?.toLowerCase() ?? "last 12 months"} (simulated).`,
      table: { columns: ["Period", "EUR → USD"], rows: [["Q1", "1.0791"], ["Q2", "1.0812"], ["Q3", "1.0957"], ["Q4", "1.0842"]] },
      artifact: { title: "Euro to US dollar history", type: "Table", summary: `${values.period ?? "Last 12 months"} · 4 rows` },
    }),
  },
  {
    toolId: "world-bank", opId: "indicator",
    triggers: ["gdp", "inflation", "population", "economy", "economic"],
    prefill: (text) => ({
      ...(findCountry(text) ? { country: findCountry(text)! } : {}),
      ...(/inflation/i.test(text) ? { indicator: "Inflation" } : /population/i.test(text) ? { indicator: "Population" } : /gdp|economy|growth/i.test(text) ? { indicator: "GDP growth" } : {}),
    }),
    steps: [{ id: "fetch", label: "Getting the indicator" }],
    result: (values) => ({
      text: `${values.indicator ?? "GDP growth"} for ${values.country ?? "Italy"}, 2019–2024 (simulated values).`,
      table: { columns: ["Year", "GDP growth %"], rows: gdpSeries(values.country ?? "Italy", true).map((point) => [point.label, point.value.toFixed(1)]) },
    }),
  },
  {
    toolId: "chart-maker", opId: "create-chart",
    triggers: ["chart", "plot", "graph", "visualise", "visualize"],
    prefill: (text) => (/line/i.test(text) ? { chartType: "Line" } : /bar/i.test(text) ? { chartType: "Bar" } : {}),
    steps: [{ id: "draw", label: "Drawing the chart" }],
    result: (values) => ({
      text: "Here is the chart (simulated data).",
      chart: { title: "Sales by quarter", kind: values.chartType === "Line" ? "line" : "bar", unit: "k€", points: [{ label: "Q1", value: 42 }, { label: "Q2", value: 51 }, { label: "Q3", value: 47 }, { label: "Q4", value: 63 }] },
      artifact: { title: "Sales by quarter", type: "Chart", summary: `${values.chartType ?? "Bar"} chart, 4 values` },
    }),
  },
  {
    toolId: "chart-maker", opId: "chart-code",
    triggers: ["chart code", "code for the chart", "python", "script for"],
    steps: [{ id: "draw", label: "Writing the chart code" }],
    result: () => ({
      text: "Here is the code that draws the chart (simulated, not run).",
      artifact: {
        title: "sales_by_quarter.py",
        type: "Code",
        summary: "Python · 9 lines",
        code: {
          language: "Python",
          source: [
            "import matplotlib.pyplot as plt",
            "",
            "quarters = [\"Q1\", \"Q2\", \"Q3\", \"Q4\"]",
            "sales_k_eur = [42, 51, 47, 63]",
            "",
            "plt.bar(quarters, sales_k_eur, color=\"#6b4fd8\")",
            "plt.title(\"Sales by quarter (k€)\")",
            "plt.tight_layout()",
            "plt.savefig(\"sales_by_quarter.png\")",
          ].join("\n"),
        },
      },
    }),
  },
  {
    toolId: "eu-vat-check", opId: "validate",
    triggers: ["vat", "vies", "tax number"],
    prefill: (text) => (findVat(text) ? { vat: findVat(text)! } : {}),
    steps: [{ id: "lookup", label: "Checking with VIES", failOnAttempts: [1], failMessage: "The VIES service didn't answer in time." }],
    result: (values) => ({
      text: `${values.vat ?? "The number"} is valid (simulated check).`,
      table: { columns: ["Field", "Value"], rows: [["VAT number", values.vat ?? "IT01234567890"], ["Status", "Valid"], ["Registered name", "Aurora Componenti S.r.l."], ["Country", "Italy"]] },
    }),
  },
  {
    toolId: "italian-company-data", opId: "profile",
    triggers: ["company profile", "registry", "company data", "about the company", "legal details", "s.r.l", "srl", "spa"],
    prefill: (text) => (findCompany(text) ? { company: findCompany(text)! } : {}),
    steps: [{ id: "lookup", label: "Reading the business registry" }],
    result: (values) => ({
      text: `${values.company ?? "The company"}: registry profile (fictional data).`,
      table: { columns: ["Field", "Value"], rows: [["Legal name", `${values.company ?? "Aurora Componenti"} S.r.l.`], ["VAT number", "IT01234567890"], ["Activity", "Manufacture of electronic components"], ["Status", "Active"], ["Founded", "2011"]] },
    }),
  },
  {
    toolId: "hubspot-crm", opId: "search-contacts",
    triggers: ["contact", "contacts", "crm", "customer history", "deal", "account owner"],
    prefill: (text) => (findCompany(text) ? { company: findCompany(text)! } : {}),
    steps: [{ id: "search", label: "Searching the CRM (read-only)" }],
    result: (values) => ({
      text: `Contacts at ${values.company ?? "the company"} (fictional data, read-only search).`,
      table: { columns: ["Contact", "Role", "Last activity"], rows: [["Contact 1", "Purchasing lead", "3 days ago"], ["Contact 2", "Finance", "2 weeks ago"]] },
    }),
  },
  {
    toolId: "online-shop", opId: "create-order",
    triggers: ["order", "buy", "purchase", "place an order"],
    prefill: (text) => {
      const quantity = text.match(/\b(\d{1,3})\s*(?:x|units?|pcs|pieces)?\b/i)?.[1];
      return quantity ? { quantity } : {};
    },
    steps: [{
      id: "place", label: "Placing the order in the shop",
      unknownOnAttempts: [1],
      unknownMessage: "The shop didn't confirm in time. The order may or may not have been created.",
      checkFinding: "Order 10517 exists: it was created once. Nothing was sent twice.",
    }],
    result: (values) => ({
      text: `Order 10517 created for ${values.quantity ?? "1"} × ${values.product ?? "the product"} (simulated: no real shop was changed).`,
    }),
  },
  {
    toolId: "online-shop", opId: "cancel-order",
    triggers: ["cancel order", "cancel the order", "refund"],
    prefill: (text) => (findOrder(text) ? { order: findOrder(text)! } : {}),
    steps: [{ id: "cancel", label: "Cancelling the order" }],
    result: (values) => ({ text: `Order ${values.order ?? ""} cancelled (simulated: no real shop was changed).` }),
  },
  {
    toolId: "online-shop", opId: "stock",
    triggers: ["stock", "inventory", "in stock", "products"],
    steps: [{ id: "read", label: "Reading stock levels" }],
    result: () => ({
      text: "Stock levels (fictional catalog):",
      table: { columns: ["Product", "In stock", "Price"], rows: [["Desk lamp", "38", "€49"], ["Ergonomic chair", "6", "€289"], ["Monitor arm", "0", "€79"], ["Cable kit", "112", "€19"]] },
    }),
  },
  {
    toolId: "booking", opId: "book",
    triggers: ["book", "appointment", "reserve", "booking"],
    steps: [{ id: "book", label: "Booking the slot" }],
    result: (values) => ({ text: `Booked ${values.date ?? "the day"} at ${values.slot ?? "the chosen time"} (simulated: no real calendar was changed).` }),
  },
  {
    toolId: "verifai", opId: "review",
    triggers: ["review", "check this document", "contract", "checklist"],
    steps: [
      { id: "read", label: "Reading the document" },
      { id: "check", label: "Checking each clause against the checklist" },
    ],
    result: (values) => ({
      text: `Review of ${values.document || "the document"} (simulated): 2 points need attention.`,
      table: { columns: ["Check", "Finding"], rows: [["Payment terms", "60 days; policy says 30"], ["Liability cap", "Missing"], ["Governing law", "OK"]] },
      artifact: {
        title: "Contract review",
        type: "Report",
        summary: "3 checks · 2 to follow up",
        sections: [
          { heading: "Summary", text: "Two clauses differ from the Project's contract checklist; one clause matches." },
          { heading: "Payment terms", text: "The contract sets 60 days. The checklist asks for 30 days. Suggest renegotiating." },
          { heading: "Liability cap", text: "No cap is stated. The checklist requires one. Add a cap before signing." },
          { heading: "Governing law", text: "Italian law, as required." },
        ],
      },
    }),
  },
];

const recipes: ConceptRecipe[] = [
  {
    id: "market-brief",
    title: "Market brief",
    triggers: ["market brief", "market overview", "market research", "country brief", "economic outlook"],
    prefill: (text) => ({ country: findCountry(text) ?? "Italy" }),
    parts: [
      { id: "wb", toolId: "world-bank", opId: "indicator", label: "Get GDP growth" },
      { id: "fx", toolId: "exchange-rates", opId: "latest", label: "Get exchange rates" },
      { id: "chart", toolId: "chart-maker", opId: "create-chart", label: "Chart the growth", usesPrevious: "wb" },
    ],
    loop: { max: 3, evaluateLabel: "Checking the chart covers every year", gap: "2024 is missing from the first result", refineLabel: "Getting 2024 and redrawing", done: "Every year is covered" },
    result: (values) => {
      const country = values.country ?? "Italy";
      return {
        text: `${country}: growth recovered after 2020 and has been steady since 2023; the euro is stable against the dollar (simulated values).`,
        chart: { title: `GDP growth, ${country} 2019–2024`, kind: "bar", unit: "%", points: gdpSeries(country, true) },
        artifact: {
          title: `Market brief — ${country}`,
          type: "Presentation",
          summary: "4 slides · growth chart and exchange rates",
          slides: [
            { title: `Market brief — ${country}`, points: ["Economic outlook, 2019–2024", "Simulated values for review"] },
            { title: "Growth", points: ["Contraction in 2020", "Recovery in 2021–2022", "Steady since 2023"] },
            { title: "Currency", points: ["Euro stable against the dollar", "Low volatility in the last quarter"] },
            { title: "What it means", points: ["Demand outlook: stable", "Pricing in euro: low currency risk"] },
          ],
        },
      };
    },
  },
  {
    id: "company-check",
    title: "Company verification",
    triggers: ["verify", "verification", "due diligence", "check the company", "check company", "onboard"],
    prefill: (text) => ({ company: findCompany(text) ?? "Aurora Componenti" }),
    parts: [
      { id: "profile", toolId: "italian-company-data", opId: "profile", label: "Read the registry profile" },
      { id: "vat", toolId: "eu-vat-check", opId: "validate", label: "Validate its VAT number", usesPrevious: "profile" },
    ],
    result: (values) => ({
      text: `${values.company ?? "The company"} is active and its VAT number is valid. Ready to onboard (fictional data).`,
      table: { columns: ["Check", "Result"], rows: [["Registry status", "Active"], ["VAT number", "IT01234567890 · valid"], ["Registered name matches", "Yes"]] },
      artifact: {
        title: `Verification — ${values.company ?? "company"}`,
        type: "Document",
        format: "PDF",
        summary: "PDF · 2 pages · registry and VAT checks",
        sections: [
          { heading: "Company", text: `${values.company ?? "The company"} — registered and active (fictional data).` },
          { heading: "VAT number", text: "IT01234567890 — valid in VIES on the day of the check." },
          { heading: "Outcome", text: "No blocking findings. Ready to onboard." },
        ],
      },
    }),
  },
];

export const CONCEPT_BEHAVIOUR: ConceptBehaviour = {
  publishedFacets: {
    "writing-assistant": { kind: "workspace", originKind: "luxia", connection: "none", scopeStatus: "verified", whenUseful: "Draft, rewrite and polish documents.", glyph: "write" },
    verifai: {
      kind: "interactive", originKind: "luxia", connection: "none", glyph: "verify",
      supportedScopes: ["constellation", "chat"], scopeStatus: "proposed",
      whenUseful: "Check a document against a checklist before you sign or send it.",
      operations: [{ id: "review", label: "Review a document", purpose: "Checks each item of a checklist and cites evidence.", effect: "reads", result: "table", inputs: [{ id: "document", label: "Document", kind: "file", required: true, accept: ".pdf,.docx", help: "PDF or Word. The file stays in this browser (concept)." }] }],
    },
  },
  operations,
  recipes,
  savedConfigurations: [
    {
      id: "market-research", ownerUserId: "user-05", name: "Market Research",
      description: "Country briefs with growth, currency and a chart.",
      character: "orbit", accent: "violet", createdFrom: "template",
      instructions: "Start with the headline, then the numbers. Always say which years the data covers.",
      tools: [
        { toolId: "world-bank", guidance: "Use for growth, inflation and population." },
        { toolId: "exchange-rates", guidance: "Add euro rates when the brief is for a non-euro market." },
        { toolId: "chart-maker", guidance: "Chart every series of more than three values." },
      ],
      starters: ["Market brief for Italy", "Compare inflation in Spain and France"],
    },
    {
      id: "company-verification", ownerUserId: "user-05", name: "Company Verification",
      description: "Registry and VAT checks before onboarding a supplier.",
      character: "prism", accent: "ocean", createdFrom: "project",
      contextRef: { projectId: "project-05", kind: "galaxy", id: "project-05", label: "Project name 05 Galaxy" },
      instructions: "Check the registry first, then the VAT number. Flag anything that doesn't match.",
      tools: [
        { toolId: "italian-company-data", guidance: "Use the legal name from the registry in the summary." },
        { toolId: "eu-vat-check", guidance: "If VIES is down, say so and suggest trying later." },
      ],
      starters: ["Verify Aurora Componenti before we onboard them", "Is IT01234567890 a valid VAT number?"],
    },
    {
      id: "financial-data", ownerUserId: "user-05", name: "Financial Data",
      description: "Rates and quick charts for finance questions.",
      character: "comet", accent: "sunlit", createdFrom: "ask-luxia",
      instructions: "Answer with numbers first. Round rates to four decimals.",
      tools: [
        { toolId: "exchange-rates", guidance: "Use the latest rates unless a period is asked." },
        { toolId: "chart-maker", guidance: "Use a line chart for trends." },
      ],
      starters: ["What's the euro to dollar rate today?", "Chart our sales by quarter as a line"],
    },
    {
      id: "document-review", ownerUserId: "user-05", name: "Document Review",
      description: "Checks contracts against your review checklist.",
      character: "bloom", accent: "lavender", createdFrom: "constellation",
      contextRef: { projectId: "project-05", kind: "constellation", id: "con16", label: "Constellation name 16" },
      instructions: "Quote the clause for every finding. List what's missing last.",
      tools: [{ toolId: "verifai", guidance: "Use the Project's contract checklist." }],
      starters: ["Review this contract"],
    },
    {
      id: "weekly-fx", ownerUserId: "user-04", name: "Weekly FX brief",
      description: "A short Monday summary of euro rates.",
      character: "spark", accent: "sky", createdFrom: "ask-luxia",
      instructions: "Three lines at most.",
      tools: [{ toolId: "exchange-rates", guidance: "Latest rates only." }],
      starters: ["Exchange rates for this week"],
    },
  ],
  constellationShortcuts: [
    {
      constellationId: "con15", projectId: "project-05", name: "Sales Intelligence",
      description: "Account research from the Project's data and company registries.",
      character: "beacon", accent: "midnight",
      starters: ["Prepare a brief on Aurora Componenti", "Show their contacts in the CRM"],
    },
    {
      constellationId: "con16", projectId: "project-05", name: "E-commerce Assistant",
      description: "Stock, orders and appointments for the online shop.",
      character: "spark", accent: "sky",
      starters: ["Which products are in stock?", "Order 2 desk lamps for REF-2041", "Book an appointment on Friday"],
    },
  ],
  templates: [
    {
      id: "tpl-market", name: "Market data research", character: "orbit", accent: "violet",
      purpose: "Country and market briefs with charts.",
      instructions: "Start with the headline, then the numbers. Say which years the data covers.",
      tools: [
        { toolId: "world-bank", guidance: "Economic indicators." },
        { toolId: "exchange-rates", guidance: "Currency context." },
        { toolId: "chart-maker", guidance: "Chart series of more than three values." },
      ],
      requiredContext: "None: works in Ask Luxia.",
      configuration: "No setup needed.",
    },
    {
      id: "tpl-company", name: "Company verification", character: "prism", accent: "ocean",
      purpose: "Check a company before you work with it.",
      instructions: "Registry first, then VAT. Flag mismatches.",
      tools: [
        { toolId: "italian-company-data", guidance: "Registry profile." },
        { toolId: "eu-vat-check", guidance: "VAT validation." },
      ],
      requiredContext: "Optional: a Project, for its own documents.",
      configuration: "No setup needed.",
    },
    {
      id: "tpl-sales", name: "Sales research", character: "beacon", accent: "midnight",
      purpose: "Prepare customer calls with CRM and registry data.",
      instructions: "Summarise the account in five lines, then the open deals.",
      tools: [
        { toolId: "hubspot-crm", guidance: "Contacts and last activity." },
        { toolId: "italian-company-data", guidance: "Company facts." },
      ],
      requiredContext: "A Constellation where HubSpot CRM is on.",
      configuration: "HubSpot CRM needs a connection set up by Luxia.",
    },
  ],
  seed: {
    acquisition: {
      "chart-maker": "acquired",
      "eu-vat-check": "acquired",
      "exchange-rates": "acquired",
      "hubspot-crm": "requested",
      "italian-company-data": "acquired",
      "online-shop": "acquired",
      "world-bank": "acquired",
      booking: "acquired",
      "hubspot-lead-sync": "acquired",
      verifai: "acquired",
      "writing-assistant": "acquired",
    },
    readiness: { "hubspot-crm": "needs-configuration" },
    activation: {
      organization: ["exchange-rates", "world-bank", "chart-maker", "hubspot-lead-sync"],
      project: { "project-05": ["italian-company-data", "eu-vat-check"] },
      constellation: { con16: ["online-shop", "booking", "verifai"] },
    },
    constellationGuidance: {
      con16: {
        "online-shop": "Confirm product and quantity before creating an order. Never cancel orders older than 30 days.",
        booking: "Offer the two earliest free slots first.",
      },
      con15: {
        "italian-company-data": "Use the registry profile at the top of every account brief.",
      },
    },
    galaxyExecution: { "project-05": "parallel" },
  },
  homeSeed: {
    "user-05": [
      { type: "chat-shortcut", entityId: "personal:market-research", size: "large", surface: "featured", x: 0, y: 0 },
      { type: "chat-shortcuts-collection", size: "large", surface: "soft", x: 6, y: 0 },
      { type: "chat-shortcut", entityId: "constellation:con16", projectId: "project-05", size: "medium", surface: "default", x: 0, y: 4 },
      { type: "chat-shortcut", entityId: "constellation:con15", projectId: "project-05", size: "medium", surface: "soft", x: 4, y: 4 },
      { type: "chat-shortcut", entityId: "personal:company-verification", size: "medium", surface: "default", x: 8, y: 4 },
    ],
    "user-04": [
      { type: "chat-shortcuts-collection", size: "large", surface: "soft", x: 0, y: 0 },
      { type: "chat-shortcut", entityId: "personal:weekly-fx", size: "large", surface: "featured", x: 6, y: 0 },
    ],
    default: [
      { type: "chat-shortcuts-collection", size: "large", surface: "soft", x: 0, y: 0 },
    ],
  },
  prompts: {
    "exchange-rates": "What's the euro to dollar rate today?",
    "world-bank": "What was Italy's GDP growth?",
    "chart-maker": "Chart our sales by quarter",
    "eu-vat-check": "Is IT01234567890 a valid VAT number?",
    "italian-company-data": "Company profile of Aurora Componenti",
    "hubspot-crm": "Show contacts at Aurora Componenti",
    "online-shop": "Which products are in stock?",
    booking: "Book an appointment on Friday",
    verifai: "Review this contract",
  },
};
