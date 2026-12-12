// M9k · Guided first-time journey by keyboard only (P1-2). Preview variant e. Every step is done with
// real key events (Tab, Shift+Tab, Enter, Space, Escape, arrows, typing): the highlighted control of each
// action step is reachable from the floating card, Escape and completion return focus to the page
// (never to <body>), and pause / resume works from the keyboard. The one exception is choosing a file:
// the operating system's file dialog cannot be driven here, so the file is set on the focused input.
// Usage: VIEWPORT=1440x900 node m9k.mjs <outDir>
import path from "node:path";
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const [W, H] = (process.env.VIEWPORT || "1440x900").split("x").map(Number);
const port = 9520 + (W < 600 ? 2 : W < 1300 ? 1 : 0);
const b = await openBrowser({ port, outDir: out, user: "user-05", width: W, height: H });
let n = 0; const shot = (name) => b.shot(`m9k-${W}-${String(++n).padStart(2, "0")}-${name}`);
// The page behaves as the focused window even when several headless browsers run at once.
await b.send("Emulation.setFocusEmulationEnabled", { enabled: true });

const KEYS = { Tab: 9, Enter: 13, Escape: 27, " ": 32, ArrowDown: 40, ArrowRight: 39 };
const press = async (key, { shift = false } = {}) => {
  const base = { key, code: key === " " ? "Space" : key, windowsVirtualKeyCode: KEYS[key], nativeVirtualKeyCode: KEYS[key], modifiers: shift ? 8 : 0 };
  const text = key === "Enter" ? "\r" : key === " " ? " " : undefined;
  await b.send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...base, ...(text ? { text, unmodifiedText: text } : {}) });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  await sleep(key === "Tab" ? 90 : 500);
};
const typeText = async (text) => { await b.send("Input.insertText", { text }); await sleep(300); };
const active = () => b.ev(`(()=>{const a=document.activeElement;if(!a||a===document.body)return {tag:"BODY"};return {tag:a.tagName,text:(a.innerText||a.value||a.getAttribute("aria-label")||"").trim().slice(0,60),inCard:!!a.closest("[data-core-ux-guide-card]"),attrs:[...a.attributes].map(x=>x.name).filter(x=>x.startsWith("data-")).join(" ")}})()`);
const is = (js) => b.ev(`(()=>{const a=document.activeElement;if(!a||a===document.body)return false;return (${js})(a)})()`);
/** Tabs (or Shift+Tabs) until the focused element matches; returns the number of presses or -1. */
const tabTo = async (js, max = 40, shift = false) => { for (let i = 1; i <= max; i++) { await press("Tab", { shift }); if (await is(js)) return i; } return -1; };
/** Like tabTo, but 0 presses when focus is already there. */
const reach = async (js, max = 40, shift = false) => ((await is(js)) ? 0 : tabTo(js, max, shift));
const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep")??null`);
const waitStep = async (id, ms = 4000) => { for (let t = 0; t < ms; t += 250) { if ((await substep()) === id) return true; await sleep(250); } return false; };
const inCard = `(a)=>!!a.closest("[data-core-ux-guide-card]")`;
const cardText = () => b.ev(`document.querySelector("[data-core-ux-guide-card]")?.innerText ?? ""`);
/** Waits (under load too) until the guide has taken focus for the current step. */
const settle = async (ms = 2500) => { for (let t = 0; t < ms; t += 100) { if (await is(inCard)) return true; await sleep(100); } return false; };
const primaryInCard = `(a)=>a.hasAttribute("data-core-ux-guide-primary")`;

// Start: the first-time Home (the preview's "Restart First-Time Demo" sets up a new demo user).
await b.go("/?core-ux=preview&ux=e", 2500);
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);

// 1 · Start guided setup by keyboard.
let k = await tabTo(`(a)=>a.hasAttribute("data-core-ux-start-setup")`, 80);
b.ok(k > 0, "Tab reaches Start guided setup", { presses: k, active: await active() });
await press("Enter");
b.ok(await waitStep("orientation:navigation"), "Enter starts the guide", await substep());
await settle();

// 2 · Skip the tour by keyboard.
// The guide focuses its primary button (Next); Skip tour comes just before it.
b.ok(await is(inCard), "Start: focus moves to the guide card", await active());
k = await reach(`(a)=>/Skip tour/.test(a.innerText||"")`, 4, true);
if (k > 0) await press("Enter");
b.ok(await waitStep("project:start"), "the tour can be skipped by keyboard", { substep: await substep(), skipFound: k > 0 });
await settle();
await shot("project-step");

// 3 · Project step: from the card, Tab and Shift+Tab both reach the highlighted New Project.
const newProject = `(a)=>!!a.closest('[data-guide="new-project"]')||a.getAttribute("data-guide")==="new-project"`;
b.ok(await is(inCard), "when the step appears, focus moves to the floating card", await active());
k = await tabTo(newProject, 8);
b.ok(k > 0, "Tab moves from the card to the highlighted New Project", { presses: k, active: await active() });
k = await tabTo(inCard, 40);
if (W >= 600) {
  k = await tabTo(newProject, 8, true);
  b.ok(k > 0, "Shift+Tab also reaches New Project (no loop inside the card)", { presses: k, active: await active() });
} else {
  // Phones: the guide is a bottom sheet in the normal Tab order (no focus scope): Shift+Tab leaves it.
  await reach(`(a)=>a===[...a.closest("[data-core-ux-guide-card]")?.querySelectorAll("button")??[]][0]`, 6);
  await press("Tab", { shift: true });
  b.ok(!(await is(inCard)), "Shift+Tab leaves the phone guide sheet (no loop)", await active());
}

// 4 · Escape pauses the guide and keeps focus on the page; resume from the account menu by keyboard.
await tabTo(inCard, 40);
await press("Escape"); await sleep(300);
b.ok((await substep()) === null, "Escape closes the guide", await substep());
const afterEscape = await active();
b.ok(afterEscape.tag !== "BODY", "after Escape focus is on the page, not lost", afterEscape);
b.ok(await is(newProject), "after Escape focus is on the control the guide pointed at", afterEscape);
if (W >= 600) {
  k = await tabTo(`(a)=>/^Account menu/.test(a.getAttribute("aria-label")||"")`, 120, true);
  b.ok(k > 0, "the account menu is reachable by keyboard", { presses: k });
  await press("Enter"); await sleep(500);
  for (let i = 0; i < 12 && !(await is(`(a)=>a.hasAttribute("data-core-ux-resume-setup-menu")`)); i++) await press("ArrowDown");
  b.ok(await is(`(a)=>a.hasAttribute("data-core-ux-resume-setup-menu")`), "Resume setup is reachable in the account menu by arrow keys", await active());
} else {
  // Phones: the account menu is inside the navigation drawer; Home's own Resume setup is used.
  k = await tabTo(`(a)=>a.hasAttribute("data-core-ux-resume-setup")`, 60);
  b.ok(k > 0, "Resume setup on Home is reachable by Tab", { presses: k, active: await active() });
}
await press("Enter");
b.ok(await waitStep("project:start"), "resume returns to the same step", await substep());

// 5 · Create the Project by keyboard (Space on the highlighted control, then the dialog).
await settle();
b.ok(await is(inCard), "after resume, focus is in the guide again", await active());
await tabTo(newProject, 8);
await press(" ");
b.ok(await b.ev(`!!document.querySelector("[role=dialog] input")`), "Space activates New Project");
if (!(await is(`(a)=>a.tagName==="INPUT"`))) await tabTo(`(a)=>a.tagName==="INPUT"`, 10);
await typeText("Keyboard Project");
k = await tabTo(`(a)=>/^Create Project$/.test((a.innerText||"").trim())`, 10);
b.ok(k > 0, "Create Project is reachable by Tab", { presses: k });
await press("Enter"); await sleep(1500);
b.ok(await waitStep("knowledge:find"), "the Project is created and the guide moves to knowledge", await substep());
b.ok(/Add your documents or data/.test(await cardText()), "Phase 2 terminology: the knowledge step says Add your documents or data", await cardText());

// 6 · Knowledge: from the card to "Add documents or data", then the whole form by keyboard.
await settle();
b.ok(await is(inCard), "on the knowledge step, focus is in the guide", await active());
const addKnowledge = `(a)=>a.hasAttribute("data-core-ux-add-constellation")||!!a.closest("[data-core-ux-add-constellation]")`;
k = await tabTo(addKnowledge, 8);
b.ok(k > 0, "Tab moves from the card to the highlighted Add documents or data", { presses: k, active: await active() });
await shot("knowledge-step-focus");
await press("Enter"); await sleep(1200);
b.ok(await waitStep("knowledge:basics"), "Enter opens the knowledge form", await substep());
{ const t = await cardText(); b.ok(!/A Constellation is a set of knowledge in your Project that Luxia answers from/.test(t) && (/Each set of documents or data you add is a Constellation\./.test(t) || !/Constellation/.test(t)), "Phase 2 terminology: at most one short definition in the form card", t); }
// The type options are separate Tab stops (existing form behaviour; arrow keys are not wired there).
k = await tabTo(`(a)=>a.getAttribute("role")==="radio"&&/PDF/.test(a.innerText||"")`, 30);
b.ok(k > 0, "the PDF type option is reachable by Tab", { presses: k });
await press(" ");
b.ok(await b.ev(`!![...document.querySelectorAll('[data-guide-create-step] [role=radio]')].find((r)=>r.getAttribute("aria-checked")==="true"&&/PDF/.test(r.innerText))`), "PDF chosen with Space");
k = await tabTo(`(a)=>a.id==="constellation-name"`, 15);
b.ok(k > 0, "the name field is reachable by Tab", { presses: k });
await typeText("Keyboard knowledge");
k = await tabTo(`(a)=>a.getAttribute("data-guide-create-target")==="primary"`, 25);
await press("Enter"); await sleep(1000);
b.ok(await waitStep("knowledge:data"), "Continue by keyboard reaches Add data", { substep: await substep(), presses: k });
k = await tabTo(`(a)=>a.id==="ds-name-pdf"`, 25);
b.ok(k > 0, "the Data Source name is reachable by Tab", { presses: k });
await typeText("Keyboard source");
k = await tabTo(`(a)=>a.type==="file"||/upload|browse|choose/i.test(a.innerText||a.getAttribute("aria-label")||"")`, 25);
b.ok(k > 0, "the file picker control is reachable by Tab", { presses: k, active: await active() });
const doc = await b.send("DOM.getDocument", {});
const q = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "input[type=file]" });
await b.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [path.resolve(path.dirname(new URL(import.meta.url).pathname), "sample.pdf")] }); await sleep(1000);
k = await tabTo(`(a)=>a.getAttribute("data-guide-create-target")==="primary"`, 40);
await press("Enter"); await sleep(1000);
b.ok(await waitStep("knowledge:review"), "Continue by keyboard reaches Review", { substep: await substep(), presses: k });
k = await tabTo(`(a)=>a.getAttribute("data-guide-create-target")==="primary"`, 40);
await press("Enter"); await sleep(2200);
b.ok(await waitStep("question:start"), "Create Constellation by keyboard; the guide moves to the first question", await substep());
b.ok(/Your first Constellation is ready/.test(await cardText()), "Phase 2 terminology: success names the first Constellation", await cardText());
b.ok(!/Constellation created/.test(await b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.innerText).join(" ")`)), "Phase 2: no duplicate toast while the guide announces it");

// 7 · First question: Start a chat (card), the Capsule tip if shown, then the composer from the card.
await settle();
b.ok(await is(inCard), "after creating knowledge, focus is in the guide", await active());
k = await reach(primaryInCard, 8);
if (k >= 0) await press("Enter");
await sleep(1200);
if ((await substep()) === "question:capsule") { await settle(); if ((await reach(primaryInCard, 8)) >= 0) await press("Enter"); await sleep(600); }
b.ok(await waitStep("question:ask"), "Start a chat by keyboard reaches the composer step", await substep());
b.ok(/Luxia answers from Keyboard knowledge/.test(await b.ev(`document.body.innerText`)), "Phase 2 terminology: the first chat names its Constellation");
await settle();
const composer = `(a)=>a.tagName==="TEXTAREA"&&/Ask something/i.test(a.placeholder||"")`;
k = await tabTo(composer, 12);
b.ok(k > 0, "Tab moves from the guide to the highlighted composer", { presses: k, active: await active() });
await shot("composer-focus");
await typeText("What does this document cover?");
await press("Enter"); await sleep(3500);

// 8 · Completion: the guide finishes, and focus returns to the composer (not <body>).
const done = await b.ev(`!!document.querySelector('[data-core-ux-guide-substep="complete"]')`);
b.ok(done, "the first answer completes the guided journey");
if (done) {
  // The completion note is a status message: focus stays where the user is typing.
  b.ok(await is(composer), "after the first answer, focus is still in the composer", await active());
  await press("Escape"); await sleep(600);
  b.ok(!(await b.ev(`!!document.querySelector('[data-core-ux-guide-substep="complete"]')`)) && await is(composer), "Escape closes the completion note; focus stays in the composer", await active());
}
await shot("completed");
process.exit(b.done() ? 1 : 0);
