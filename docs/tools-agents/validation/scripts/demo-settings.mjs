// Tool management surfaces (Tools Concept Demo): Organization management list (setup request
// lifecycle, background pause, removal impact, member read-only), Galaxy Settings → Helios & Tools,
// Constellation Settings → Tools with guidance, Capsule details, unified Catalog with filters, the
// one details view everywhere, and Constellation execution in the Galaxy panel.
// Usage: node demo-settings.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/settings";
const b = await openBrowser({ port: 9805, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();
const conceptState = () => b.ev(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith("luxia-tools-concept:")&&k.endsWith(":state"))||"null"))`);
const groups = () => b.ev(`[...document.querySelectorAll("[data-tool-group]")].map(e=>e.getAttribute("data-tool-group")+":"+e.querySelectorAll("li").length)`);
const drawerOpen = () => b.ev(`!!document.querySelector("[data-tool-detail]")`);
const closeDrawer = async () => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400); };

// ── Organization Settings → Tools (Org Admin) ──
await b.go("/settings/organization?tools-demo=concept", 3000);
await b.clickText("[role=dialog] button", "Tools"); await sleep(600);
const org = await groups();
b.ok(["in-org", "background", "restricted", "requested"].every((g) => org.some((x) => x.startsWith(g + ":"))), "org groups", org);
await b.shot("01-org-tools-admin");
b.ok(await b.click('[data-org-tool-acquire="hubspot-crm"]'), "make requested Tool available");
b.ok(await b.ev(`!!document.querySelector('[data-tool-group="setup"] [data-org-tool="hubspot-crm"]')`), "made available → Needs setup group");
b.ok(await b.click('[data-org-tool-request-setup="hubspot-crm"]'), "request setup");
b.ok((await conceptState())?.readiness?.["hubspot-crm"] === "setup-requested", "setup requested state");
await b.shot("02-org-setup-requested");
b.ok(await b.click('[data-org-tool-mark-ready="hubspot-crm"]'), "simulate Luxia completed setup");
b.ok(await b.ev(`!!document.querySelector('[data-tool-group="in-org"] [data-org-tool="hubspot-crm"]')`), "now ready in Organization");
b.ok(await b.click('[data-org-tool-pause="hubspot-lead-sync"]'), "pause background integration");
b.ok((await conceptState())?.backgroundPaused?.["hubspot-lead-sync"] === true, "paused");
b.ok(await b.click('[data-org-tool-remove="chart-maker"]'), "remove opens impact");
const impact = await b.ev(`document.querySelector("[data-org-tool-impact]")?.innerText`);
b.ok(/whole Organization/.test(impact || "") && /Illustrative/.test(impact || ""), "impact preview", impact);
await b.shot("03-org-removal-impact");
await b.clickText("button", "Cancel"); await sleep(300);
b.ok(await b.click('[data-tool-details="online-shop"]'), "org details");
b.ok(await drawerOpen(), "shared details drawer (org)");
const ops = await b.ev(`document.querySelector("[data-tool-detail-operations]")?.innerText`);
b.ok(/Deletes · asks first/.test(ops || "") && /illustrative/.test(ops || ""), "operations with effects", ops);
await b.shot("04-tool-details");
await closeDrawer();

// ── Catalog ──
await b.go("/tools?tools-demo=concept", 2500);
const cards = await b.ev(`[...document.querySelectorAll("[data-concept-tool-card]")].map(e=>e.getAttribute("data-concept-tool-card"))`);
b.ok(cards.includes("verifai") && cards.includes("exchange-rates") && !cards.includes("booking"), "one catalog: published + concept, no customer-specific", cards);
b.ok(!(await b.ev(`!!document.querySelector("[data-tools-grid]")`)), "no second card system in the demo");
await b.shot("05-catalog", true);
b.ok(await b.click('[data-catalog-filter="background"]'), "filter background");
const bg = await b.ev(`[...document.querySelectorAll("[data-concept-tool-card]")].map(e=>e.getAttribute("data-concept-tool-card"))`);
b.ok(bg.length === 1 && bg[0] === "hubspot-lead-sync", "background filter", bg);
await b.shot("06-catalog-filtered");
await b.click('[data-catalog-filter="all"]');
b.ok(await b.click('[data-concept-tool-details="exchange-rates"]'), "catalog details");
b.ok(await drawerOpen(), "shared details drawer (catalog)");
await closeDrawer();

// ── Galaxy Settings → Helios & Tools ──
await b.go("/projects/project-05/galaxy/settings?tab=helios-tools&tools-demo=concept", 3000);
const gx = await groups();
b.ok(["project", "organization", "delegated"].every((g) => gx.some((x) => x.startsWith(g + ":"))), "Helios & Tools hierarchy", gx);
b.ok(await b.ev(`!!document.querySelector("[data-project-tools-execution-note]")`), "execution mode pointer");
await b.shot("07-galaxy-helios-tools", true);

// ── Constellation Settings → Tools ──
await b.go("/projects/project-05/constellations/con16/settings?tools-demo=concept", 3000);
await b.clickText("[role=tab]", "Tools"); await sleep(600);
const cs = await groups();
b.ok(["own", "inherited"].every((g) => cs.some((x) => x.startsWith(g + ":"))), "Constellation Tools groups", cs);
const guidance = await b.ev(`document.querySelector('[data-tool-guidance="Online Shop"]')?.value ?? [...document.querySelectorAll("[data-tool-guidance]")].map(e=>e.value).join("|")`);
b.ok(/Confirm product/.test(guidance || ""), "seeded guidance shown", guidance);
await b.shot("08-constellation-tools", true);

// ── Capsule details use the same drawer ──
await b.go("/projects/project-05/galaxy?tools-demo=concept");
await b.clickText("button,a", "Chat name 13"); await sleep(1500);
await b.click("[data-inspector-tools-toggle]"); await sleep(300);
b.ok(await b.click("[data-inspector-tool-details]"), "capsule Tool details");
b.ok(await drawerOpen(), "shared details drawer (capsule)");
await b.shot("09-capsule-details");
await closeDrawer();

// ── Galaxy panel: Constellation execution under Routing ──
await b.go("/projects/project-05/galaxy?tools-demo=concept", 3000);
if (!(await b.ev(`!!document.querySelector("[data-galaxy-concept-execution]")`))) { await b.clickText("button", "Galaxy Insights"); await sleep(500); }
b.ok(await b.ev(`!!document.querySelector("[data-galaxy-concept-execution]")`), "execution control in Galaxy panel");
b.ok(await b.click('[data-galaxy-execution-option="sequential"]'), "choose Sequential");
const exec = await conceptState();
b.ok(Object.values(exec?.galaxyExecution ?? {}).includes("sequential"), "execution stored per Galaxy conversation", exec?.galaxyExecution);
await b.shot("10-galaxy-execution");

await b.go("/");
b.ok(before === (await b.realKeys()), "real (non-concept) storage unchanged");
await b.ev("sessionStorage.clear()");
await b.go("/tools");
b.ok(!(await b.ev(`!!document.querySelector("[data-concept-tools-catalog]")`)) && (await b.ev(`!!document.querySelector("[data-tools-grid]")`)), "normal mode: original Tools page");
await b.go("/projects/project-05/galaxy", 3000);
if (!(await b.ev(`!!document.querySelector("[aria-label='Routing mode']")`))) { await b.clickText("button", "Galaxy Insights"); await sleep(500); }
b.ok(!(await b.ev(`!!document.querySelector("[data-galaxy-concept-execution]")`)), "normal mode: no execution control");
const adminFails = b.done();

// ── Organization member: read-only ──
const m = await openBrowser({ port: 9806, outDir: OUT, user: "user-01" });
await m.go("/settings/organization?tools-demo=concept", 3000);
await m.clickText("[role=dialog] button", "Tools"); await sleep(600);
m.ok(await m.ev(`!!document.querySelector("[data-org-tools-readonly]")`), "member: read-only note");
m.ok(!(await m.ev(`!!document.querySelector("[data-org-tool-remove],[data-org-tool-request-setup],[data-org-tool-pause],[data-org-tool-acquire]")`)), "member: no management actions");
m.ok(await m.ev(`[...document.querySelectorAll("[data-org-tool-active]")].every(e=>e.disabled || e.getAttribute("data-disabled")!==null || e.getAttribute("aria-disabled")==="true")`), "member: switches disabled");
await m.shot("11-org-tools-member");
process.exit(adminFails || m.done() ? 1 : 0);
