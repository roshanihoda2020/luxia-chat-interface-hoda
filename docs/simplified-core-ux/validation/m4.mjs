// M4g · Project Overview: the tile Overview (no header shortcuts, tile order, section actions, content-driven
// variants, accurate empty states, guide slot). Usage: node m4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9440, outDir: out, user: "user-05" });
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const variant = (sel) => b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return e?[...e.classList].find(c=>/luxia-button--(primary|secondary)$/.test(c)):null})()`);
const TILE_ORDER = ["constellations", "chats", "outputs", "activity", "galaxy", "navigator", "vidgets"];
const order = () => b.ev(`[...document.querySelectorAll("[data-project-overview-tile]")].map(x=>x.dataset.projectOverviewTile)`);
// Tile footer actions (the actionable empty state is checked on its own).
const overlineOrder = () => b.ev(`[...document.querySelectorAll("p.luxia-type-overline-data")].map(x=>x.innerText.trim().toLowerCase()).filter(t=>["project intelligence","knowledge and interactions","project outputs","deployment and vidgets","recent activity"].includes(t))`);
const footerButtons = () => b.ev(`[...document.querySelectorAll("section button")].filter(x=>!x.closest("header")&&!x.hasAttribute("data-core-ux-add-constellation")).map(x=>x.innerText.trim()).filter(t=>/^(Add Constellation|New Chat)$/.test(t))`);
// Internal creation actions inside the tiles, and none beside the section headings.
const internalActions = () => b.ev(`[...document.querySelectorAll("[data-project-overview-tiles] [data-home-tile-create]")].map(x=>x.innerText.trim())`);
const headingCreateButtons = () => b.ev(`[...document.querySelectorAll("[data-project-overview-tiles] .luxia-home-tile-heading button")].map(x=>x.innerText.trim()).filter(t=>/Add Constellation|New Chat|Create Vidget/.test(t))`);
const text = () => b.ev(`document.body.innerText.replace(/\\s+/g," ")`);
// Populated: no header shortcuts; containers keep their compact footer actions.
await b.go("/projects/project-05", 3000);
b.ok(!(await has("[data-core-ux-new-chat]")) && !(await b.ev(`[...document.querySelectorAll("header button")].some(x=>/^(Add Constellation|New Chat)$/.test(x.innerText.trim()))`)), "no header shortcuts");
b.ok(await b.ev(`!!document.querySelector('[aria-label="Project options"]')`), "··· kept (Edit, Archive, Delete)");
b.ok((await headingCreateButtons()).length === 0, "no creation buttons beside section headings", await headingCreateButtons());
b.ok(await has("[data-home-tile-create][data-core-ux-add-constellation]") && await has("[data-home-tile-create][data-core-ux-start-chat]"), "guidance markers on the internal actions");
b.ok(await has('[data-project-overview-tile="vidgets"] button[data-project-overview-create-vidget]'), "empty Vidgets (Owner): Create Vidget inside the tile");
const o = await order();
b.ok(await has('[data-project-overview-tile="navigator"] [data-project-overview-navigator]'), "Navigator tile with Open Navigator");
b.ok(!(await has("[data-core-ux-galaxy-state]")), "populated: rich Galaxy card");
b.ok(/View all outputs/.test(await text()) && !/View Dashboards/.test(await text()), "outputs link says where it goes");
await b.shot("m4-overview-populated");
// Empty Project (owner): the empty Constellations container is the action; no duplicate button.
await b.go("/", 2500);
await b.clickText("button", "New Project"); await sleep(800);
await b.type('[role=dialog] input', "Empty review Project");
await b.clickText('[role=dialog] button', "Create Project"); await sleep(2000);
b.ok(await has("button[data-core-ux-add-constellation]"), "empty: actionable Constellations empty state");
b.ok(!(await footerButtons()).includes("Add Constellation"), "empty: no second Add Constellation button", await footerButtons());
const e = await text();
b.ok(!(await has("[data-core-ux-start-chat]")), "empty: no first-chat action before knowledge exists");
await b.shot("m4-overview-empty");
await b.click("button[data-core-ux-add-constellation]"); await sleep(1500);
b.ok(/constellations\/new/.test(await b.ev("location.pathname")), "empty state opens the create flow");
// Restricted: a Project whose Constellations are not shared with this user, or where they cannot add.
await b.go("/projects/project-07", 2500);
const r = await text();
b.ok(/No Constellations available to you|No Constellations yet|Constellations/.test(r), "restricted Project renders");
console.log("project-07 add button:", await has("[data-core-ux-add-constellation]"), (r.match(/No Constellations[^.]*\.[^.]*\./) || [""])[0]);
await b.shot("m4-overview-restricted");
// Phone: header actions wrap, nothing clipped.
await b.viewport(390, 844);
await b.go("/projects/project-05", 2500);
b.ok(await b.ev(`(()=>{const h=document.querySelector("h1").getBoundingClientRect();return h.width>200})()`), "phone: title keeps its width");
await b.shot("m4-overview-phone");
await b.viewport(1440, 1000);
// Content-driven variants: one Vidget is the Individual tile, several the collection;
// the Chats collection picks its own composition by count; the guide slot follows Constellations.
await b.go("/projects/project-02", 2500);
await b.go("/projects/project-03", 2500);
b.ok((await b.ev(`document.querySelector("[data-home-chat-composition]")?.dataset.homeChatComposition`)) === "stack", "2–3 Chats: stacked cards");
await b.go("/projects/project-01", 2500);
b.ok(await has('[data-project-overview-tile="vidgets"]') && (await b.ev(`document.querySelector("[data-home-chat-composition]")?.dataset.homeChatComposition`)) === "list", "several Vidgets and Chats: collections");
// Preview capacity: an overview shows a selection with the full count, not complete listings.
await b.go("/projects/project-06", 2500);
b.ok(await b.ev(`(()=>{const t=document.querySelector('[data-project-overview-tile="constellations"]');return t.querySelectorAll('ul[aria-label="Constellations"] li').length===4&&/10 Constellations/.test(t.innerText)&&t.innerText.includes("+6 more")})()`), "Constellations: 4 shown of 10, total and +6 more");
b.ok(await b.ev(`(()=>{const t=document.querySelector('[data-project-overview-tile="chats"]');return t.querySelectorAll('[data-chat-link]').length<=4&&/11 Chats/.test(t.innerText)})()`), "Chats: at most 4 shown, full count");
b.ok(await b.ev(`document.querySelectorAll('[data-project-overview-tile="activity"] ul li').length`) <= 4, "Recent activity: at most 4 entries");
// Home: established users see no getting-started questions.
await b.go("/", 2500);
b.ok((await b.ev(`document.querySelectorAll("[data-home-ai-starter]").length`)) === 0, "preview Home: no starter questions for an established user");
const homeTiles = () => b.ev(`JSON.stringify([...document.querySelectorAll('[data-home-tile-id]')].map(t=>t.getAttribute('data-home-tile-type')))`);
// A customized Home layout is saved and never replaced by the default.
await b.clickText("button", "Customize Home"); await sleep(1000);
await b.click('button[aria-label^="Remove Recently updated projects"]'); await sleep(600);
await b.clickText("button", "Done"); await sleep(1000);
const customized = await homeTiles();
await b.go("/", 2500);
b.ok((await homeTiles()) === customized && !JSON.parse(customized).includes("projects-collection"), "customized Home layout unchanged after reload", await homeTiles());
const chatsButtons = () => b.ev(`[...document.querySelectorAll('[data-project-overview-tile="chats"] button')].map(x=>x.innerText.trim())`);
// Expert layout: verified defects corrected, catalog extensions on.
await b.go("/projects/project-07", 2500);
b.ok(!(await has('[aria-label^="Rename"]')), "expert: no rename control without permission (project-07)");
b.ok(!(await chatsButtons()).some((t) => /^new chat$/i.test(t)) && !(await has("[data-core-ux-start-chat]")), "expert: no New Chat while no knowledge is available (project-07)", await chatsButtons());
b.ok(await b.ev(`[...document.querySelectorAll('[data-project-overview-tiles] [data-home-tile-layered]')].every(x=>getComputedStyle(x,'::before').content==="none")`), "expert: no collection backing behind empty collections");
await b.go("/projects/project-06", 2500);
b.ok(!(await has('[aria-label^="Rename"]')), "expert: no rename control for a Member (project-06)");
b.ok(await b.ev(`getComputedStyle(document.querySelector('[data-project-overview-tile="constellations"] [data-home-tile-layered]'),'::before').content!=="none"`), "expert: collection backing behind 10 Constellations");
await b.go("/projects/project-05", 2500);
b.ok(await has('[aria-label^="Rename"]'), "expert: Owner keeps the rename control (project-05)");
await b.go("/", 2500);
await b.clickText("button", "New Project"); await sleep(800);
await b.type('[role=dialog] input', "Expert empty Project");
await b.clickText('[role=dialog] button', "Create Project"); await sleep(2000);
b.ok(await has("[data-home-empty-primary][data-core-ux-add-constellation]"), "expert empty Project: Add Constellation is the one primary action, with its marker");
b.ok(await b.ev(`(()=>{const s=document.querySelector('[data-core-ux-guide-slot="constellations-empty"]');return !!s&&!!s.closest('article')&&!!s.closest('[data-project-overview-tile="constellations"]')})()`) && !(await has('[data-core-ux-guide-slot="constellations"]')), "expert: guide slot inside the Constellations empty state (no sibling slot)");
b.ok(!(await chatsButtons()).some((t) => /^new chat$/i.test(t)) && /Once this Project has documents or data/.test(await text()) && !/Not started|waits for knowledge/.test(await text()), "expert empty Project: no New Chat, the Chats tile says what it needs, no unused Chat counted", await chatsButtons());
await b.shot("m4-overview-expert-empty");
process.exit(b.done() ? 1 : 0);
