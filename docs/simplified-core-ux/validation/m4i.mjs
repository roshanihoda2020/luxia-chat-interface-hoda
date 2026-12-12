// M4i · The declared guided journey, end to end, for one knowledge type (TYPE=PDF|CSV|Database).
// From "Restart First-Time Demo": four stages (Explore Luxia, Project, Add knowledge, first
// question); every card states the way forward (Next, or the highlighted real control); forms and
// dialogs are framed whole; tutorial Back/Next never change the product; the form's own Previous
// step keeps entries; close + resume in place; the clear hand-over at the end.
// Usage: TYPE=PDF VIEWPORT=1440x1000 node m4i.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
import path from "node:path";
const out = process.argv[2];
const TYPE = process.env.TYPE || "PDF";
const tag = TYPE.toLowerCase();
const [W, H] = (process.env.VIEWPORT || "1440x1000").split("x").map(Number);
const port = { pdf: 9491, csv: 9492, database: 9493 }[tag] + (W < 600 ? 10 : W < 1400 ? 20 : 0);
const b = await openBrowser({ port, outDir: out, user: "user-05", width: W, height: H });
let n = 0; const shot = (name) => b.shot(`m4i-${tag}-${W}-${String(++n).padStart(2, "0")}-${name}`);
const card = () => b.ev(`(()=>{const c=[...document.querySelectorAll("[data-core-ux-guide-card]")].pop();return c?c.innerText.replace(/\\s+/g," ").slice(0,400):null})()`);
const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep")??null`);
const hint = () => b.ev(`document.querySelector("[data-core-ux-guide-hint]")?.innerText.trim()??null`);
const target = () => b.ev(`(()=>{const t=document.querySelector("[data-core-ux-guide-target]");return t?(t.getAttribute("data-guide")||t.getAttribute("data-guide-dialog")||(t.getAttribute("data-guide-create-step")&&"form:"+t.getAttribute("data-guide-create-step"))||((t.hasAttribute("data-core-ux-add-constellation")||t.querySelector("[data-core-ux-add-constellation]"))&&"add-constellation")||(t.hasAttribute("data-core-ux-start-chat")&&"start-chat")||t.tagName):null})()`);
const primary = () => b.ev(`document.querySelector("[data-core-ux-guide-primary]")?.innerText.trim()??null`);
const reading = () => b.ev(`!!document.querySelector("[data-core-ux-guide-review]")`);
const inView = () => b.ev(`(()=>{const c=[...document.querySelectorAll("[data-core-ux-guide-card]")].pop();if(!c)return null;const r=c.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1})()`);
const clickPrimary = async () => { await b.click("[data-core-ux-guide-primary]"); await sleep(700); };
const fileInput = async (file) => {
  const doc = await b.send("DOM.getDocument", {});
  const q = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "input[type=file]" });
  await b.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [file] }); await sleep(1000);
};
// Expert layout and onboarding corrections are in variants d and e (default e); b is the earlier state.
const EXPERT = ["d", "e"].includes(process.env.UX || "e");

// R-O: the page under the guide is identical with the card on screen and with it hidden.
const layoutUnchanged = (selector) => b.ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(selector)})];const m=()=>els.map((e)=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.left),Math.round(r.width),Math.round(r.height)].join()}).join("|");const before=m();const cards=[...document.querySelectorAll("[data-core-ux-guide-card]")].map((c)=>c.closest("[data-radix-popper-content-wrapper]")||c);cards.forEach((c)=>c.style.setProperty("display","none"));const after=m();cards.forEach((c)=>c.style.removeProperty("display"));return els.length>0&&before===after})()`);
const cardClearOf = (selector) => b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]");if(!c)return false;const r=c.getBoundingClientRect();return [...document.querySelectorAll(${JSON.stringify(selector)})].every((e)=>{const t=e.getBoundingClientRect();return !(r.left<t.right&&t.left<r.right&&r.top<t.bottom&&t.top<r.bottom)})})()`);
// The rule the journey is built on: a live card always shows the way forward (or, for an inline
// strip inside a target, the target's own primary action is that way forward).
const forward = async (label) => {
  const ok = await b.ev(`!!document.querySelector("[data-core-ux-guide-primary],[data-core-ux-guide-hint]") || (!!document.querySelector('[data-core-ux-guide-card][data-placement="inline"]') && !!document.querySelector("[data-core-ux-guide-target] [data-core-ux-add-constellation]"))`);
  b.ok(ok, `${label}: a way forward is visible`, await card());
  b.ok(await inView(), `${label}: card on screen`, await b.ev(`(()=>{const c=[...document.querySelectorAll("[data-core-ux-guide-card]")].pop();if(!c)return null;const r=c.getBoundingClientRect();return {r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],vw:innerWidth,vh:innerHeight,placement:c.getAttribute("data-placement")}})()`));
};
const state = () => b.ev(`JSON.stringify({path:location.pathname,progress:Object.entries(localStorage).filter(([k])=>k.includes("core-ux-setup")).map(([,v])=>JSON.parse(v)).map(({status,activeStep,viewing})=>({status,activeStep,viewing}))[0],dialogs:[...document.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]')].map((d)=>(d.getAttribute("aria-label")||d.className||"").slice(0,50))})`);
// R-O at every stage (refined variants): the page is identical with the guide on and off, and the
// floating card covers neither its target, the navigation nor the Chat Tabs.
const PAGE = "h1, [data-guide-create-step], [data-guide-create-target], [data-overview-preset], [data-core-ux-setup-panel], [data-home-start-panel], textarea, [role=tab], [data-unified-sidebar], [role=dialog] input";
let roShot = 0;
const roCheck = async (label) => {
  if (!EXPERT || !(await b.ev(`!!document.querySelector("[data-core-ux-guide-card]")`))) return;
  b.ok(await layoutUnchanged(PAGE), `R-O ${label}: layout identical with the guide on and off`);
  if (process.env.RO_SHOTS) {
    // Review evidence: the same page with the guide on, then off.
    const name = `ro-${String(++roShot).padStart(2, "0")}-${label.replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}`;
    const cards = `[...document.querySelectorAll("[data-core-ux-guide-card]")].map((c)=>c.closest("[data-radix-popper-content-wrapper]")||c)`;
    await sleep(700); // let the card finish fading in
    await b.shot(`${name}-on`);
    // visibility (not display): the card keeps its size, so its placement is not recomputed.
    await b.ev(`${cards}.forEach((c)=>c.style.setProperty("visibility","hidden"))`); await b.shot(`${name}-off`);
    await b.ev(`${cards}.forEach((c)=>c.style.removeProperty("visibility"))`);
  }
  const narrow = await b.ev("innerWidth < 640");
  const detail = await b.ev(`(()=>{const R=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};return {card:R(document.querySelector("[data-core-ux-guide-card]")),target:R(document.querySelector("[data-core-ux-guide-target]")),targetTag:document.querySelector("[data-core-ux-guide-target]")?.outerHTML.slice(0,120),sidebar:R(document.querySelector("[data-unified-sidebar]")),tabs:[...document.querySelectorAll("[role=tab]")].slice(0,3).map(R)}})()`);
  // The same hard no-cover list the product uses (GuidedSetup GUIDE_NO_GO_HARD).
  const HARD = `[role="tablist"], [role="tab"], [data-chat-tab-bar], input:not([type=hidden]):not([type=search]):not([aria-label^="Search"]), select:not([data-core-ux-variant]), [data-guide-create-step] textarea, [data-guide-create-target], button[aria-label="Open navigation"], nav[aria-label*="readcrumb"]`;
  b.ok(await cardClearOf(`[data-core-ux-guide-target]${narrow ? "" : ", [data-unified-sidebar]"}, ${HARD}`), `R-O ${label}: the card covers neither its target${narrow ? "" : ", the navigation"}, tabs, fields nor primary actions`, detail);
};
const at = async (id, label) => { const s = await substep(); b.ok(s === id, label, { substep: s, card: await card(), state: s === id ? undefined : await state() }); await roCheck(label); await forward(label); };

// 1 · First-Time Home: the setup journey leads (above Ask Luxia), one primary action, no profile stage
await b.go("/?core-ux=preview");
await b.click("[data-core-ux-restart-demo]"); await sleep(2000);
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-welcome]")`)), "no separate welcome modal");
const stages = await b.ev(`[...document.querySelectorAll('[data-core-ux-setup-stages] li')].map(l=>l.getAttribute("data-core-ux-stage-state")+":"+l.innerText.replace(/\\s+/g," ").trim())`);
b.ok(stages?.length === 4 && /Explore Luxia/.test(stages[0]) && /Create a Project/.test(stages[1]) && /Add knowledge/.test(stages[2]) && /Ask your first question/.test(stages[3]), "four stages in one journey", stages);
b.ok(/^current/.test(stages[0]) && /^upcoming/.test(stages[2]) && /^unavailable/.test(stages[3]), "current, upcoming and unavailable are distinct", stages);
b.ok(!(await b.ev(`/profile/i.test(document.querySelector("[data-core-ux-setup-panel]").innerText)`)), "no profile stage");
b.ok(await b.ev(`(()=>{const p=document.querySelector("[data-core-ux-setup-panel]").getBoundingClientRect(),a=document.querySelector("[data-home-start-panel]").getBoundingClientRect();return p.top<a.top})()`), "setup leads, above Ask Luxia");
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-start-setup]")&&!!document.querySelector("[data-core-ux-explore-alone]")&&!document.querySelector("[data-core-ux-resume-setup]")`), "Start guided setup + Explore on my own; no Resume before starting");
b.ok((await b.ev(`document.querySelectorAll("[data-core-ux-setup-panel] .luxia-button--primary").length`)) <= 1, "at most one primary action");
await shot("first-time-home");
await b.click("[data-core-ux-start-setup]"); await sleep(900);

// 2 · Explore Luxia: information, Next / Back
await at("orientation:navigation", "tour 1");
b.ok(/Step 1 of 4/.test((await card()) || ""), "Step 1 of 4", await card());
b.ok((await primary()) === "Next" && !(await b.ev(`!!document.querySelector("[data-core-ux-guide-back]")`)), "first card: Next, no Back");
await shot("tour-navigation");
await clickPrimary();
await at("orientation:ask", "tour 2");
await b.click("[data-core-ux-guide-back]"); await sleep(500);
b.ok((await substep()) === "orientation:navigation", "tutorial Back");
await clickPrimary();
b.ok((await substep()) === "orientation:ask" && !(await reading()), "Next returns to the live card");
// The expert tour has a third tip only where there is something to show (sidebar section or tiles).
if (!EXPERT || (await primary()) !== "Done") { await clickPrimary(); await at("orientation:workspace", "tour 3"); }
if (EXPERT) b.ok(/Tip \d of \d/.test((await card()) || ""), "tip counting inside the tour", await card());
b.ok((await primary()) === "Done", "last tour card: Done");
await clickPrimary();

// 3 · Project: the real New Project, then the whole dialog
await at("project:start", "project action");
b.ok(/Step 2 of 4/.test((await card()) || ""), "Step 2 of 4", await card());
b.ok((await target()) === "new-project", "spotlight on the real New Project", await target());
b.ok(/^Select New Project (above|below|on the left|on the right|\(highlighted\))\.$/.test((await hint()) || ""), "hint names the control and where it is", await hint());
b.ok((await primary()) === null, "no duplicate action in the card");
await shot("project-action");
await b.click('[data-guide="new-project"]'); await sleep(900);
if (EXPERT) {
  // A one-field dialog explains itself: framed by the spotlight, no card on top of it.
  b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-guide-card]")`)) && (await target()) === "new-project", "New Project dialog framed, no card", await target());
  await shot("project-form");
} else {
await at("project:name", "project form");
b.ok((await target()) === "new-project", "spotlight frames the whole New Project dialog", await target());
b.ok(/Enter a name, then select Create Project/.test((await hint()) || ""), "form hint names the dialog's own button", await hint());
b.ok(await b.ev(`(()=>{const d=document.querySelector('[data-guide-dialog="new-project"]');const bt=[...d.querySelectorAll("button")].find(x=>x.innerText.trim()==="Create Project");const r=bt.getBoundingClientRect();const c=[...document.querySelectorAll("[data-core-ux-guide-card]")].pop().getBoundingClientRect();return !(c.left<r.right&&r.left<c.right&&c.top<r.bottom&&r.top<c.bottom)})()`), "Create Project is not covered");
await shot("project-form");
await b.type('[data-guide-dialog="new-project"] input', `Onboarding ${TYPE}`); await sleep(300);
// Phones: with no room beside the dialog the bar folds to one line; expanding it brings Back.
if (await b.ev(`!!document.querySelector("[data-core-ux-guide-card][data-collapsed]")`)) { await b.click("[data-core-ux-guide-expand]"); await sleep(400); }
await b.click("[data-core-ux-guide-back]"); await sleep(500);
b.ok((await substep()) === "project:start" && (await reading()), "tutorial Back shows the earlier card, read-only");
b.ok(await b.ev(`document.querySelector('[data-guide-dialog="new-project"] input')?.value`) === `Onboarding ${TYPE}`, "tutorial Back keeps the dialog and the name");
await clickPrimary();
b.ok((await substep()) === "project:name" && !(await reading()), "Back to current step returns to the form");
}
// Cancel: the journey returns to the real action, nothing lost elsewhere.
await b.clickText('[data-guide-dialog="new-project"] button', "Cancel"); await sleep(800);
b.ok((await substep()) === "project:start", "cancelling the dialog returns to New Project");
await b.click('[data-guide="new-project"]'); await sleep(800);
await b.type('[data-guide-dialog="new-project"] input', `Onboarding ${TYPE}`); await sleep(300);
await b.clickText('[data-guide-dialog="new-project"] button', "Create Project"); await sleep(1800);

// 4 · Knowledge: where it lives (Project Overview), then the three real form stages
await at("knowledge:find", "knowledge action");
b.ok(/Step 3 of 4/.test((await card()) || ""), "Step 3 of 4", await card());
b.ok((await target()) === "add-constellation", "spotlight on the Constellations empty state", await target());
if (EXPERT) {
  b.ok(await layoutUnchanged("[data-overview-preset], [data-project-overview-later]"), "R-O: the Overview layout is identical with the guide on and off");
  b.ok(await cardClearOf("[data-core-ux-add-constellation]"), "R-O: the floating card does not cover its target");
  b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-guide-card]")?.closest("[data-project-overview-tiles]")`)), "R-O: the card is not part of any tile");
} else {
  b.ok((EXPERT ? /Select Add documents or data/ : /Select Add Constellation/).test((await hint()) || ""), "hint names the add action", await hint());
}
b.ok(/Add knowledge later/.test((await card()) || ""), "defer offered");
await shot("knowledge-find");
await b.click("[data-core-ux-add-constellation]"); await sleep(1500);

await at("knowledge:basics", "basics");
b.ok((await target()) === "form:basics", "the whole Basics form is framed, with its Continue", await target());
b.ok(/Choose a type and enter a name/.test((await hint()) || ""), "basics hint", await hint());
const inline = await b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]");const r=c.getBoundingClientRect();const f=document.querySelector("[data-guide-create-step]").getBoundingClientRect();return {placement:c.getAttribute("data-placement"),clear:r.bottom<=f.top+1}})()`);
if (EXPERT) {
  b.ok(inline.placement !== "inline", "R-O: form guidance floats (not in the page flow)", inline);
  b.ok(await layoutUnchanged("[data-guide-create-step], [data-guide-create-target]"), "R-O: the form layout is identical with the guide on and off");
  b.ok(await cardClearOf('[data-guide-create-target="primary"], #constellation-name'), "R-O: the card covers neither the form's field nor its Continue");
} else b.ok(inline.placement === "inline" && inline.clear, "form guidance sits in the page above the form, never over it", inline);
await shot("basics");
await b.clickText('[data-guide-create-step] [role=radio]', TYPE); await sleep(600);
b.ok(/^Enter a name, then select Continue/.test((await hint()) || ""), "hint follows the form", await hint());
await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
b.ok(/name/i.test((await hint()) || "") && (await substep()) === "knowledge:basics", "validation shown in the hint", await hint());
await shot("basics-error");
await b.type("#constellation-name", `${TYPE} knowledge`); await sleep(500);
b.ok(/Select Continue to add your data/.test((await hint()) || ""), "ready to continue", await hint());
// In a form the way back is the form's own Previous step: the guide offers no competing Back that
// would show an instruction for another screen.
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-guide-back]")`)), "no tutorial Back inside the form");
await b.click('[data-guide-create-target="primary"]'); await sleep(1000);

const dsId = tag === "database" ? "ds-name-db" : `ds-name-${tag}`;
await at("knowledge:data", "add data");
b.ok((await target()) === "form:data", "the whole Add Data form is framed", await target());
b.ok(/Data Source/.test((await card()) || ""), "Data Source introduced at this stage", await card());
// Refined R: the floating card's no-cover check (fields, primary actions) runs in roCheck at every stage.
if (!EXPERT) b.ok(await b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]").getBoundingClientRect();const f=document.querySelector("[data-guide-create-step]").getBoundingClientRect();return c.bottom<=f.top+1})()`), "Add Data guidance never covers the form");
b.ok(/^Name the Data Source/.test((await hint()) || ""), "data hint lists what is needed", await hint());
await shot("data");
await b.type(`#${dsId}`, `${TYPE} source`); await sleep(500);
// The form's own Previous step: the guide follows, entries are kept both ways.
await b.clickText('[data-guide-create-step] button', "Previous step"); await sleep(800);
b.ok((await substep()) === "knowledge:basics" && (await b.ev(`document.querySelector("#constellation-name").value`)) === `${TYPE} knowledge`, "form Previous step: guide follows, name kept");
await b.click('[data-guide-create-target="primary"]'); await sleep(900);
b.ok((await substep()) === "knowledge:data" && (await b.ev(`document.querySelector("#${dsId}")?.value`)) === `${TYPE} source`, "back on Add Data: Data Source name kept");
if (tag === "database") {
  b.ok(/^Select at least one table, then select Continue/.test((await hint()) || ""), "database: tables next", await hint());
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
  await shot("data-error");
  await b.click('[data-guide-create-target="tables"] [role=checkbox]'); await sleep(600);
} else {
  b.ok(new RegExp(tag === "pdf" ? "^Upload your PDFs" : "^Upload a CSV file").test((await hint()) || ""), `${tag}: upload next`, await hint());
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
  b.ok(/Then select Continue/.test((await hint()) || ""), "validation shown in the hint", await hint());
  await shot("data-error");
  await fileInput(path.resolve(path.dirname(new URL(import.meta.url).pathname), tag === "pdf" ? "sample.pdf" : "sample.csv"));
}
b.ok(/Select Continue to review/.test((await hint()) || ""), "data complete", await hint());

// Close mid-form; continue alone; resume in place from the account menu.
await b.click("[data-core-ux-guide-close]"); await sleep(600);
b.ok((await card()) === null && !(await b.ev(`!!document.querySelector("[data-core-ux-spotlight]")`)), "× removes guide and spotlight");
b.ok(await b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].some((t)=>/Resume setup/.test(t.innerText))`), "notice with Resume setup");
await b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`); await sleep(400);
await b.click('[data-guide-create-target="primary"]'); await sleep(1000);
b.ok((await card()) === null, "closed guide stays closed while the user works");
await b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`); await sleep(500);
// Phones: the preview-only banner overlaps the drawer button at the very top, so it is pressed directly.
if (W < 600) { await b.ev(`document.querySelector("[data-luxia-nav-opener]").click()`); await sleep(900); }
await b.click('[aria-label^="Account menu"]'); await sleep(600);
await b.click("[data-core-ux-resume-setup-menu]"); await sleep(900);
await at("knowledge:review", "resumed at Review");
b.ok(/Select Create Constellation/.test((await hint()) || ""), "review hint", await hint());
await shot("review");
await b.click('[data-guide-create-target="primary"]'); await sleep(2200);

// 5 · First question
await at("question:start", "knowledge ready");
// Phase 2 terminology (expert layout): "Your first Constellation is ready"; other variants keep "Your knowledge is ready".
b.ok((EXPERT ? /Your first Constellation is ready/ : /knowledge is ready/).test((await card()) || "") && (await primary()) === "Start a chat", "ready card with Start a chat", await card());
b.ok(/Step 4 of 4/.test((await card()) || ""), "Step 4 of 4", await card());
await shot("ready");
await clickPrimary(); await sleep(1000);
// Refined R: the Capsule tip is skipped when the Capsule is not on screen (narrow windows, phones).
if (EXPERT && (await substep()) === "question:ask") b.ok(await b.ev(`(()=>{const a=document.querySelector("[data-luxia-inspector-heading]")?.closest("aside");if(!a)return true;const r=a.getBoundingClientRect();return r.width<40||r.right<=0||r.left>=innerWidth})()`), "capsule tip skipped because the Capsule is not on screen");
else { await at("question:capsule", "capsule"); await clickPrimary(); }
await at("question:ask", "composer");
b.ok(/Type a question, then press Send/.test((await hint()) || ""), "composer hint", await hint());
b.ok(await b.ev(`(()=>{const t=document.querySelector('textarea[placeholder="Ask something"]');if(!t)return false;const r=t.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&(e===t||t.contains(e))})()`), "the composer is not covered");
await shot("ask");
await b.type('textarea[placeholder="Ask something"]', "What are the main points in this knowledge?");
await b.enter('textarea[placeholder="Ask something"]'); await sleep(2500);
b.ok(await b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]").getBoundingClientRect();const over=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&c.left<r.right&&r.left<c.right&&c.top<r.bottom&&r.top<c.bottom};return !over(document.querySelector('textarea[placeholder="Ask something"]'))&&(innerWidth<600||!over(document.querySelector("[data-luxia-inspector-heading]")?.closest("aside")))})()`), "completion covers neither the composer nor the Capsule");
if (W >= 600 && H >= 900) b.ok(await b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]").getBoundingClientRect();return ![...document.querySelectorAll("button")].some((x)=>{if(x.closest("[data-core-ux-guide-card]"))return false;const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&c.left<r.right&&r.left<c.right&&c.top<r.bottom&&r.top<c.bottom})})()`), "completion covers no other button (answer actions included)");
b.ok(/You['’]re set up/.test((await card()) || "") && (await b.ev(`(()=>{const t=[...document.querySelectorAll("[data-core-ux-guide-card] button")].map(x=>x.innerText.trim());return t.includes("Continue chatting")&&t.includes("Back to Home")})()`)), "hand-over: Continue chatting / Back to Home", await card());
await shot("complete");
await clickPrimary();
b.ok((await card()) === null, "guide ends; the user continues on their own");
process.exit(b.done() ? 1 : 0);
