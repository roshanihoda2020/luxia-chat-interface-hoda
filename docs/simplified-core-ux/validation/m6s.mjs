// M6s · Refined R honest states and readiness (preview variant e). A first-time user who explores on
// their own and creates a Project: Get started points at the next required step (not the optional
// tour), Ask Luxia keeps its introduction and starters, the auto-created Chat is neither listed nor
// counted (sidebar, Overview), Ask Navigator is not offered without knowledge. An experienced user
// (asked questions already) gets the compact Ask Luxia. Variant b keeps its checkpoint behaviour.
// Usage: node m6s.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9792, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m6s-${String(++n).padStart(2, "0")}-${name}`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const dismiss = () => b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`).then(() => sleep(300));
const currentStage = () => b.ev(`document.querySelector('[data-core-ux-setup-stages] li[data-core-ux-stage-state="current"]')?.innerText.replace(/\s+/g," ").trim() ?? null`);

// Experienced user: compact Ask Luxia (they have asked questions).
await b.go("/?core-ux=preview&ux=e", 2500);
b.ok(!(await has("[data-home-hero-description]")) && (await b.ev(`document.querySelectorAll("[data-home-ai-starter]").length`)) === 0, "experienced user: compact Ask Luxia");

// First-time user, no guide.
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);
b.ok(await has("[data-home-hero-description]"), "first-time: Ask Luxia introduction shown");
await b.click("[data-core-ux-explore-alone]"); await sleep(900); await dismiss();
b.ok(await has("[data-home-hero-description]") && (await b.ev(`document.querySelectorAll("[data-home-ai-starter]").length`)) > 0, "after Explore on my own: introduction and starters stay");
await b.click("[data-sidebar-create-first-project]"); await sleep(800); // v3.1: the first-time row (the + beside PROJECT is retired)
await b.type('[role=dialog] input', "Market Research"); await sleep(200);
await b.clickText("[role=dialog] button", "Create Project"); await sleep(2200); await dismiss();
b.ok(/^\/projects\//.test(await b.ev("location.pathname")), "the new Project opens");
// P3-N5: the sidebar has no counts; the Overview states the Project has no Chats (the unused one is not counted).
const sidebarChats = await b.ev(`/No Chats yet|\\b0 Chats\\b/.test(document.body.innerText) && !document.querySelector('[data-sidebar-conversation*="Market Research"]')`);
b.ok(sidebarChats, "the unused Chat is not counted", sidebarChats);
const overviewChats = await b.ev(`document.querySelector('[data-project-overview-tile="chats"]')?.innerText ?? ""`);
b.ok(overviewChats.length > 0 && !/Not started|waits for knowledge|1 Chat/.test(overviewChats), "Overview: the unused Chat is neither listed nor counted", overviewChats.slice(0, 200));
b.ok(!(await has('[aria-label="Ask Navigator"]')), "no Ask Navigator without knowledge");
b.ok(!(await b.ev(`[...document.querySelectorAll('[data-guide="navigation"] [aria-current="page"]')].length !== 1`)), "sidebar: one current row in the new Project");
await shot("empty-project");

// Back on Home: the next step is the required one, and Ask Luxia still introduces itself.
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(1500); await dismiss();
// Corrected (Phase 1 correction, P1-5): after "Explore on my own" Home shows no Get started panel, so the
// earlier "tour is not the current step" check passed without finding one. That rule (S3) is checked on
// the guided path in m4b ("skipped tour: optional, offered again"). Here the real behaviour is asserted.
b.ok((await currentStage()) === null && !(await has("[data-core-ux-setup-panel]")), "after Explore on my own: Home shows no Get started panel (the choice is kept)");
b.ok(await has("[data-home-hero-description]") && (await b.ev(`document.querySelectorAll("[data-home-ai-starter]").length`)) > 0, "with a Project but no question asked: introduction and starters stay");
await shot("home-after-project");

// Variant b keeps its checkpoint behaviour (the unused Chat is still listed there).
await b.go("/?core-ux=preview&ux=b", 2500);
b.ok(!(await has("[data-unified-sidebar]")), "variant b: unchanged sidebar");
process.exit(b.done() ? 1 : 0);
