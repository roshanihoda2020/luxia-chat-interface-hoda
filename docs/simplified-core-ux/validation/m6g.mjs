// M6g · Galaxy readiness (preview variant e). A completely new user creates a Project and adds no
// knowledge: no entry point opens a Galaxy (or any Project) conversation; each one leads to the Project
// Overview, whose empty state shows how to add documents or data. The Galaxy itself still exists.
// After a Constellation is added, Galaxy and Project chats open. Personal Ask Luxia is unaffected.
// Usage: node m6g.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
import path from "node:path";
const out = process.argv[2];
const b = await openBrowser({ port: 9794, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m6g-${String(++n).padStart(2, "0")}-${name}`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const pathname = () => b.ev("location.pathname");
const inChat = async () => /\/chats\/|\/galaxy/.test(await pathname()) && await has('textarea[placeholder="Ask something"]');
const toastText = () => b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].map((t)=>t.innerText).join(" | ")`);
const dismiss = () => b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`).then(() => sleep(300));
const file = (name) => path.resolve(path.dirname(new URL(import.meta.url).pathname), name);

// A completely new user, no guide, creates a Project.
await b.go("/?core-ux=preview&ux=e", 2500);
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);
await b.click("[data-core-ux-explore-alone]"); await sleep(800); await dismiss();
await b.click("[data-sidebar-create-first-project]"); await sleep(800); // v3.1: the first-time row (the + beside PROJECT is retired)
await b.type("[role=dialog] input", "Market Research"); await sleep(200);
await b.clickText("[role=dialog] button", "Create Project"); await sleep(2200); await dismiss();
const projectPath = await pathname();
b.ok(/^\/projects\//.test(projectPath), "the new Project opens", projectPath);
b.ok(await has('[data-sidebar-section="galaxy"][data-sidebar-not-ready]'), "sidebar: Galaxy is marked Not ready (it exists, it is not ready)");
await shot("new-project");

// 1 · Sidebar Galaxy row
await b.click('[data-sidebar-section="galaxy"] > button, button[data-sidebar-section="galaxy"]'); await sleep(1500);
b.ok(!(await inChat()) && (await pathname()) === projectPath, "sidebar Galaxy: no conversation; stays on the Overview", await pathname());
b.ok(/documents or data/.test(await toastText()), "sidebar Galaxy: says what is needed", await toastText());
await dismiss();

// 2 · Sidebar New chat
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1500);
b.ok(!(await inChat()), "sidebar New chat: no conversation without knowledge", await pathname());
b.ok(/documents or data/.test(await toastText()), "sidebar New chat: says what is needed", await toastText());
await dismiss();

// 3 · The Chats page (the auto-created Galaxy chat exists as a resource)
await b.click('[data-sidebar-section="chats"] button'); await sleep(1500);
const opened = await b.ev(`(()=>{const a=[...document.querySelectorAll("main a[href*='/chats/'], main button")].find((x)=>/Market Research|Galaxy/.test(x.innerText)&&!x.closest("[data-unified-sidebar]"));if(!a)return false;a.click();return true})()`);
await sleep(1500);
b.ok(opened === false, "Chats page: the unstarted Galaxy chat is not listed, so there is nothing to open", { opened });
b.ok(!(await inChat()), "Chats page: no conversation is shown", { path: await pathname() });
await dismiss();

// 3b · Home Ask Luxia composer with this Project chosen as the context
const projectId = projectPath.split("/")[2];
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(1500); await dismiss();
await b.clickText("[data-home-ask-composer] button", "Luxia help"); await sleep(600);
await b.click(`[data-home-ask-context-option="${projectId}"]`); await sleep(600);
b.ok(!(await b.ev(`!![...document.querySelectorAll("[data-home-ask-picker-knowledge] [data-home-ask-context-option]")].find((x)=>/Galaxy/.test(x.innerText))`)), "Home context picker: Galaxy is not offered for a Project without knowledge");
b.ok(/No knowledge available/.test(await b.ev(`document.querySelector("[data-home-ask-picker-knowledge]")?.innerText ?? ""`)), "Home context picker: says no knowledge is available yet");
await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))`); await sleep(400);
await b.type("[data-home-ask-composer] textarea", "What is in my documents?");
await b.enter("[data-home-ask-composer] textarea"); await sleep(1500);
b.ok(await b.ev(`!!document.querySelector("[data-unified-sidebar]")`) && !(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-conversation] > button')].some((x)=>/in Market Research/.test(x.getAttribute("aria-label") || ""))`)), "Home: no Project conversation is created without knowledge");
// A Project without knowledge is not taken as the context, so personal Ask Luxia answers instead.
b.ok(await b.ev(`[...document.querySelectorAll("[data-home-ask-composer] button")].some((x)=>/Luxia help/.test(x.innerText))`) && (await b.ev(`document.querySelectorAll("[data-luxia-ai-message], [data-home-ai-message]").length`)) >= 2, "Home: personal Ask Luxia answers the question instead");
await dismiss();

// 4 · Overview: no ask action is offered
// Contextual sidebar: Home shows the Projects collection (no Project pages); open the Project from the Projects
// panel, then its Overview row (expanded sidebar: > button; rail: the row is the button).
if (!(await has(`[data-unified-sidebar] [data-sidebar-project-pages="${projectId}"]`))) {
  await b.ev(`(document.querySelector("[data-unified-sidebar] [data-sidebar-projects] > button") || document.querySelector("[data-unified-sidebar] [data-sidebar-projects]"))?.click()`); await sleep(800);
  await b.ev(`document.querySelector('[role=navigation][aria-label=Projects] a[href="/projects/${projectId}"]')?.click()`); await sleep(1500);
}
await b.click(`[data-unified-sidebar] [data-sidebar-project-pages="${projectId}"] [data-sidebar-section=overview] > button, [data-unified-sidebar] [data-sidebar-project-pages="${projectId}"] button[data-sidebar-section=overview]`); await sleep(1500);
b.ok(!(await has("[data-core-ux-start-chat]")) && !(await has('[aria-label="Ask Navigator"]')) && !(await b.ev(`[...document.querySelectorAll("[data-project-overview-tiles] button")].some((x)=>/^(Open Galaxy|New Chat)$/i.test(x.innerText.trim()))`)), "Overview: no Galaxy, Navigator or New Chat action before knowledge");
b.ok(await has("[data-home-empty-primary][data-core-ux-add-constellation]"), "Overview: the one next step is adding documents or data");
await shot("overview-not-ready");

// 5 · Add a Constellation; Galaxy becomes available
await b.click("[data-core-ux-add-constellation]"); await sleep(1400);
await b.clickText("[data-guide-create-step] [role=radio]", "PDF"); await sleep(400);
await b.type("#constellation-name", "Policies"); await sleep(300);
await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(900);
await b.type("#ds-name-pdf", "Policies source"); await sleep(300);
const doc = await b.send("DOM.getDocument", {});
const q = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "input[type=file]" });
await b.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [file("sample.pdf")] }); await sleep(1000);
await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(900);
await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(2400); await dismiss();
b.ok(!(await has('[data-sidebar-section="galaxy"][data-sidebar-not-ready]')), "after knowledge: Galaxy is no longer marked Not ready");
await b.click('[data-sidebar-section="galaxy"] > button, button[data-sidebar-section="galaxy"]'); await sleep(1800);
b.ok(await inChat(), "after knowledge: the Galaxy conversation opens", await pathname());
await shot("galaxy-ready");

// 6 · Personal Ask Luxia is unaffected
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(1500); await dismiss();
// Back to personal Ask Luxia (the composer remembers the last context the user chose).
await b.ev(`[...document.querySelectorAll("[data-home-ask-composer] button")].find((x)=>/Market Research|Luxia help|Policies|Galaxy/.test(x.innerText))?.click()`); await sleep(600);
if (await has("[data-home-ask-picker-back]")) { await b.click("[data-home-ask-picker-back]"); await sleep(400); }
await b.click('[data-home-ask-context-option="general"]'); await sleep(600);
await b.type("[data-home-ask-composer] textarea", "What can Luxia do?");
await b.enter("[data-home-ask-composer] textarea"); await sleep(2600);
b.ok(await b.ev(`/What can Luxia do/.test(document.querySelector("[data-home-start-panel]")?.innerText ?? "")&&[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-activity] > button')].some((x)=>/, chat, Ask Luxia$/.test(x.getAttribute("aria-label")))`), "personal Ask Luxia still answers and is listed (Recent Activity)");
process.exit(b.done() ? 1 : 0);
