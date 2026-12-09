// Outputs (Tools Concept Demo): output types with progressive preview, Save output / Not now in a
// Project chat (simulated Project outputs), optional Add to a Dashboard for compatible types, the
// "Saved in this demo" group on the Project Dashboards page, Ask Luxia preview-only, normal mode
// unchanged and real storage untouched.
// Usage: node demo-outputs.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/outputs";
const b = await openBrowser({ port: 9808, outDir: OUT });
const STATE = `JSON.parse(localStorage.getItem("luxia-tools-concept:v2:org-default:state")||"{}")`;
const before = await (async () => { await b.go("/"); return b.realKeys(); })();

const lastRunStatus = () => b.ev(`(()=>{const r=[...document.querySelectorAll("[data-tool-run]")].pop(); return r?r.getAttribute("data-tool-run-status"):null})()`);
async function ask(selector, text, type) {
  const count = await b.ev(`document.querySelectorAll('[data-output-type="${type}"]').length`);
  await b.type(selector, text);
  await b.enter(selector);
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const status = await lastRunStatus();
    if (status === "failed") { await b.ev(`[...document.querySelectorAll("[data-tool-run-retry]")].pop()?.click()`); continue; }
    if (status === "waiting-input") {
      const field = await b.ev(`(()=>{const r=[...document.querySelectorAll("[data-tool-run]")].pop(); const c=r.querySelector("[data-tool-choice]"); if(c){c.click(); return "choice"} const f=r.querySelector("input[data-tool-field]"); if(f){f.setAttribute("data-test-fill","1"); return "text"} return null})()`);
      if (field === "text") { await b.type("[data-test-fill]", "IT01234567890"); await sleep(150); await b.ev(`[...document.querySelectorAll("[data-tool-run-continue]")].pop()?.click()`); }
      continue;
    }
    if ((await b.ev(`document.querySelectorAll('[data-output-type="${type}"]').length`)) > count) break;
  }
  await sleep(400);
  return b.ev(`(()=>{const o=[...document.querySelectorAll('[data-tool-run] [data-output-type="${type}"]')].pop(); if(!o) return null; o.scrollIntoView({block:"center"}); return {state:o.getAttribute("data-output-state"), preview:o.querySelector("[data-output-preview]")?.getAttribute("data-output-preview")??null, slides:o.querySelectorAll("[data-output-preview=slides] figure").length}})()`);
}
const inLast = (type, sel) => `[...document.querySelectorAll('[data-tool-run] [data-output-type="${type}"]')].pop()?.querySelector(${JSON.stringify(sel)})`;

// 1. Constellation chat in project-05 (Owner: may save outputs).
await b.go("/projects/project-05/galaxy?tools-demo=concept");
await b.clickText("button,a", "Chat name 13"); await sleep(1500);
const CHAT = ".luxia-chat-composer__input";

let o = await ask(CHAT, "Prepare a market brief for Germany", "Presentation");
b.ok(o && o.state === "offer" && o.preview === "slides" && o.slides === 1, "presentation: offer + compact preview (1 slide)", o);
await b.ev(`${inLast("Presentation", "[data-output-expand]")}?.click()`); await sleep(400);
const slides = await b.ev(`${inLast("Presentation", "[data-output-preview=slides]")}?.querySelectorAll("figure").length`);
b.ok(slides === 4, "presentation expands inline to every slide (no modal)", slides);
b.ok(!(await b.ev(`!!document.querySelector('[role="dialog"]')`)), "no modal opened by the output");
await b.shot("01-presentation-expanded");
await b.ev(`${inLast("Presentation", "[data-output-not-now]")}?.click()`); await sleep(400);
o = await b.ev(`(()=>{const o=[...document.querySelectorAll('[data-output-type="Presentation"]')].pop(); return o?{state:o.getAttribute("data-output-state"), kept:!!o.querySelector("[data-output-kept]"), save:!!o.querySelector("[data-output-save]")}:null})()`);
b.ok(o && o.state === "dismissed" && o.kept && o.save, "Not now keeps the output in the chat; Save stays available", o);
b.ok((await b.ev(`${STATE}.outputs?.length ?? 0`)) === 0, "Not now saves nothing");

o = await ask(CHAT, "Write the chart code in python", "Code");
b.ok(o && o.state === "offer" && o.preview === "code", "code: offer + code preview", o);
b.ok(await b.ev(`!!${inLast("Code", "[data-output-copy]")}`), "code: Copy action");
await b.ev(`${inLast("Code", "[data-output-save]")}?.click()`); await sleep(500);
o = await b.ev(`(()=>{const o=[...document.querySelectorAll('[data-output-type="Code"]')].pop(); return {state:o.getAttribute("data-output-state"), dash:!!o.querySelector("[data-output-add-dashboard]"), text:o.querySelector("[data-output-saved]")?.innerText}})()`);
b.ok(o.state === "saved" && /Saved to .* outputs/.test(o.text || ""), "code saved to the Project outputs (simulated)", o);
b.ok(!o.dash, "code is not offered for a Dashboard (not a Dashboard output type)");
await b.shot("02-code-saved");

o = await ask(CHAT, "Show the rate history over the last year", "Table");
b.ok(o && o.state === "offer", "table: offer", o);
await b.ev(`${inLast("Table", "[data-output-save]")}?.click()`); await sleep(500);
b.ok(await b.ev(`!!${inLast("Table", "[data-output-add-dashboard]")}`), "table: Add to a Dashboard offered (compatible type)");
await b.ev(`${inLast("Table", "[data-output-add-dashboard]")}?.click()`); await sleep(500);
b.ok(await b.ev(`!!document.querySelector("[data-output-dashboard-dialog]")`), "Add to a Dashboard dialog (optional step)");
await b.shot("03-add-to-dashboard");
if (await b.ev(`!!document.querySelector("[data-output-dashboard-new]")`)) await b.type("[data-output-dashboard-new]", "Market watch");
await b.click("[data-output-dashboard-confirm]"); await sleep(500);
const onDash = await b.ev(`${inLast("Table", "[data-output-saved]")}?.innerText`);
b.ok(/on “/.test(onDash || ""), "table shows its Dashboard", onDash);

o = await ask(CHAT, "Verify Aurora Componenti", "Document");
b.ok(o && o.preview === "document", "document (PDF): paper preview", o);
await b.shot("04-document");

const saved = await b.ev(`${STATE}.outputs.map(o=>({type:o.type, kind:o.destination.kind, project:o.destination.projectId, dash:o.dashboardName||null}))`);
b.ok(saved.length === 2 && saved.every((x) => x.kind === "project-outputs" && x.project === "project-05"), "concept state holds 2 saved outputs for project-05", saved);

// 2. Project Dashboards page: "Saved in this demo".
await b.ev(`${inLast("Table", "[data-output-view-saved]")}?.click()`); await sleep(2500);
const page = await b.ev(`({path:location.pathname, items:document.querySelectorAll("[data-concept-project-outputs] [data-concept-output]").length, dash:!!document.querySelector("[data-concept-output-dashboard]")})`);
b.ok(/\/projects\/project-05\/dashboard/.test(page.path) && page.items === 2 && page.dash, "View opens the Project Dashboards page with the demo outputs", page);
await b.ev(`document.querySelector("[data-concept-project-outputs] [data-concept-output-preview]")?.click()`); await sleep(400);
await b.ev(`document.querySelector("[data-concept-project-outputs]")?.scrollIntoView({block:"start"})`); await sleep(300);
await b.shot("05-project-outputs");

// 3. Ask Luxia: preview and supported actions only.
await b.go("/?tools-demo=concept");
b.ok(await b.click('[data-agent-key="personal:market-research"] [data-agent-start]'), "start Market Research in Ask Luxia");
await sleep(800);
o = await ask("#home-ask-input", "Write the chart code in python", "Code");
const ask1 = await b.ev(`(()=>{const o=[...document.querySelectorAll('[data-concept-run-for-answer] [data-output-type]')].pop(); return o?{state:o.getAttribute("data-output-state"), save:!!o.querySelector("[data-output-save]"), copy:!!o.querySelector("[data-output-copy]"), download:!!o.querySelector("[data-output-download]")}:null})()`);
b.ok(ask1 && ask1.state === "ask-luxia" && !ask1.save && ask1.copy && ask1.download, "Ask Luxia: preview + Copy/Download, no Save and no Project required", ask1);
await b.shot("06-ask-luxia-output");

// 4. Mobile width: the output block fits.
await b.viewport(390, 844); await sleep(600);
const overflow = await b.ev(`(()=>{const o=[...document.querySelectorAll("[data-tool-run-output]")].pop(); if(!o) return null; o.scrollIntoView({block:"center"}); const r=o.getBoundingClientRect(); return {right:Math.round(r.right), docW:document.documentElement.scrollWidth}})()`);
b.ok(overflow && overflow.right <= 390 && overflow.docW <= 390, "390 px: output block without horizontal overflow", overflow);
await b.shot("07-ask-luxia-output-390");
await b.viewport(1440, 1000);

// 5. Exit → normal Dashboards page has no demo group; real storage untouched.
await b.click("[data-tools-concept-exit]"); await sleep(4000);
await b.go("/projects/project-05/dashboard");
b.ok(!(await b.ev(`!!document.querySelector("[data-concept-project-outputs]")`)), "normal mode: no demo outputs group");
const after = await b.realKeys();
b.ok(before === after, "real storage unchanged by the demo session", { before: before?.length, after: after?.length });
process.exitCode = b.done();
