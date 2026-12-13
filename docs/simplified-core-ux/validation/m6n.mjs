// M6n · Refined R unified sidebar (preview variants c and e), updated for v3.1. One navigation model:
// rows navigate, a right chevron (›) only opens a panel, exactly one current row, one Project selector
// (the PROJECT header), Recent reachable inside a Project, the quick switch, context-aware New chat,
// Organization group, rail, phone drawer, bulk delete kept in the Chats page and panel, keyboard.
// Usage: node m6n.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9790, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m6n-${String(++n).padStart(2, "0")}-${name}`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const path = () => b.ev("location.pathname");
const current = () => b.ev(`[...document.querySelectorAll('[data-guide="navigation"] [aria-current="page"]')].map((x)=>x.getAttribute("aria-label"))`);
const vp = (w, h) => b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
const P = (route, ux = "e") => `${route}${route.includes("?") ? "&" : "?"}core-ux=preview&ux=${ux}`;

// 1 · Gating
await b.go(P("/", "b"), 2500);
b.ok(!(await has("[data-unified-sidebar]")), "variant b: original sidebar");
await b.go("/?core-ux=original", 2500);
b.ok(!(await has("[data-unified-sidebar]")), "original experience: original sidebar");
await b.go(P("/", "c"), 2500);
b.ok(await has("[data-unified-sidebar]"), "variant c: unified sidebar");
await b.go(P("/"), 2500);
b.ok(await has("[data-unified-sidebar]"), "variant e: unified sidebar");
b.ok((await current()).length === 1 && (await current())[0] !== null, "Home: exactly one current row", await current());
await shot("home");

// 2 · One model inside a Project
await b.go(P("/projects/project-05"), 2500);
// v3.1: the PROJECT header is the one Project selector; each collection's › is a labelled panel toggle.
b.ok((await has('[data-sidebar-switcher][aria-label^="Current Project: Project name 05"]')) && (await b.ev(`document.querySelectorAll('[data-unified-sidebar] [data-sidebar-switcher]').length`)) === 1, "one Project selector (the PROJECT header)");
b.ok(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-panel-toggle]')].every((x)=>/^Show .* panel$/.test(x.getAttribute("aria-label")||"") && x.getAttribute("aria-expanded")==="false")`), "each › is a labelled panel toggle that reports its state");
b.ok(JSON.stringify(await current()) === JSON.stringify(["Overview of Project name 05"]), "Overview: the Overview row is the one current row", await current());
b.ok((await b.ev(`document.querySelectorAll('[data-unified-sidebar] [data-sidebar-disclosure]').length`)) === 0, "no expand chevrons: the Project pages are always shown");
b.ok(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-panel-toggle]')].every((t)=>{const r=t.closest('[data-sidebar-row]').getBoundingClientRect();return t.getBoundingClientRect().left>r.left+r.width/2})`), "the › chevrons sit on the right");
const heights = await b.ev(`[...new Set([...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-row]')].map((x)=>Math.round(x.getBoundingClientRect().height)).filter((h)=>h>0))]`);
b.ok(JSON.stringify(heights) === "[36]", "every row is 36 px", heights);
// Contextual sidebar: inside a Project the global Recent Activity gives way to the Project; Search and the
// Project's Chats row are in view at 1440×900.
const inView = (sel) => b.ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)});if(!r)return false;const x=r.getBoundingClientRect();return x.top>=0&&x.bottom<=innerHeight})()`);
b.ok(!(await has("[data-sidebar-recent-activity]")) && (await inView("[data-sidebar-search]")) && (await inView('[data-sidebar-section="chats"]')), "inside a Project: no global Recent Activity; Search and the Project's Chats are in view");
await shot("project-05");

// 3 · Page rows only navigate; a › opens its panel by keyboard without navigating
const before = await path();
await b.ev(`document.querySelector('[data-sidebar-panel-toggle="Vidgets"]').focus()`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400);
b.ok((await b.ev(`document.querySelector('[data-sidebar-panel-toggle="Vidgets"]').getAttribute("aria-expanded")`)) === "true" && (await path()) === before, "keyboard Enter opens a panel without navigating");
await b.click('[data-sidebar-panel-toggle="Vidgets"]'); await sleep(300);
await b.click('[data-sidebar-section="galaxy"] button'); await sleep(1500);
b.ok(/galaxy/.test(await path()), "Galaxy row navigates", await path());
// The Galaxy page at 1440 shows the rail and the Chats panel (original layout): count both.
const galaxyCurrent = await b.ev(`[...document.querySelectorAll('[data-guide="navigation"] [aria-current="page"], [role=navigation][id$="-rail"] [aria-current="page"]')].map((x)=>x.getAttribute("aria-label")||x.innerText.split("\\n")[0])`);
b.ok(galaxyCurrent.length === 1 && /Galaxy/.test(galaxyCurrent[0]), "Galaxy page: exactly one current row (sidebar and panel together)", galaxyCurrent);

// 3b · More group, recency order, All conversations
await b.go(P("/projects/project-05"), 2500);
b.ok(JSON.stringify(await b.ev(`[...document.querySelectorAll('[data-sidebar-section]')].map((e)=>e.getAttribute('data-sidebar-section'))`)) === JSON.stringify(["overview","galaxy","constellations","chats","dashboard","vidgets","pipelines","members"]) && !(await has("[data-sidebar-more]")), "Vidgets, Pipelines and Members are visible pages (no More group in v3.1)");
await b.click('[data-sidebar-section="vidgets"] button'); await sleep(1500);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Vidgets"]), "the Vidgets page is the one current row", await current());
// Recent use lives in the Projects panel (Recently opened), never as a moving list among the Project's pages.
await b.go(P("/projects/project-07"), 2200); await b.go(P("/projects/project-05"), 2400);
await b.click("[data-sidebar-switcher]", { scroll: false }); await sleep(600);
const recentGroup = await b.ev(`(()=>{const g=[...document.querySelectorAll("[role=navigation][aria-label=Projects] [role=group]")].find((x)=>x.getAttribute("aria-label")==="Recently opened");return g?[...g.querySelectorAll("[data-switcher-row]")].map((e)=>e.getAttribute("aria-label")):null})()`);
b.ok(Array.isArray(recentGroup) && /^Project name 05, .*current Project$/.test(recentGroup[0]) && /^Project name 07,/.test(recentGroup[1]), "Projects follow recent use (Projects panel: Recently opened, current first with ✓)", recentGroup);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
await b.go(P("/"), 2400);
await b.click("[data-sidebar-chats] > button", { scroll: false }); await sleep(700);
await b.click("[data-find-chat-all]"); await sleep(1500);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Chats"]) && (await path()) === "/conversations", "All chats: Chats is the current row", await current());

// 4 · 1280×720 inside a Project: the CURRENT PROJECT identity and all eight pages fit; anything more is marked by
// the scroll cue.
await vp(1280, 720); await b.go(P("/projects/project-05"), 2500);
if (await has('[data-unified-sidebar="rail"]')) { await b.click('[aria-label="Expand sidebar"]'); await sleep(600); }
const at720 = await b.ev(`(()=>{const m=document.querySelector('[data-sidebar-middle]');const mr=m.getBoundingClientRect();const fits=[...document.querySelectorAll('[data-sidebar-switcher], [data-sidebar-section]')].every((e)=>{const r=e.getBoundingClientRect();return r.top>=mr.top-0.5&&r.bottom<=mr.bottom+0.5});const overflow=m.scrollHeight>m.clientHeight+1;return {fits,overflow,cue:!!document.querySelector('[data-sidebar-scroll-cue]')}})()`);
b.ok(at720.fits && (!at720.overflow || at720.cue), "1280×720: the Project's identity and all eight pages fit", at720);
await shot("project-05-1280");
await vp(1440, 900);

// 5 · Switching (48 Projects): the CURRENT PROJECT identity opens the Projects panel with search.
await b.go(P("/projects/project-05"), 2500);
b.ok((await b.ev(`document.querySelector("[data-sidebar-switcher]").getAttribute("aria-expanded")`)) === "false", "the Project identity announces a closed Projects panel");
await b.click("[data-sidebar-switcher]"); await sleep(600);
b.ok(await has('[role=navigation][aria-label=Projects] input[type=search]'), "the identity opens the Projects panel with search");
b.ok((await b.ev(`document.activeElement?.getAttribute("placeholder")`)) === "Search Projects", "focus moves to the panel's search");
b.ok((await b.ev(`document.querySelector("[data-sidebar-switcher]").getAttribute("aria-expanded")`)) === "true", "the identity announces the open panel");
await b.send("Input.insertText", { text: "name 07" }); await sleep(450);
const results = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]")].map((x) => x.getAttribute("aria-label").split(",")[0])`);
b.ok(results.length >= 1 && results.every((r) => /07/.test(r)), "search filters the Projects", results);
await b.ev(`document.querySelector("[role=navigation][aria-label=Projects] [data-switcher-row]").click()`); await sleep(1800);
b.ok((await path()) === "/projects/project-07", "picking a result opens that Project's Overview (M1)", await path());
b.ok(await b.ev(`!!document.querySelector('[data-sidebar-active-project]')&&document.querySelector('[data-sidebar-active-project]').innerText.includes("07")`), "the picked Project becomes the open Project in the sidebar");

// 6 · P3-N5: the Chats page keeps search and bulk delete (the sidebar Chats panel is retired)
await b.go(P("/projects/project-06/chats"), 2500);
b.ok(await has('input[aria-label="Search Chats"], input[placeholder="Search Chats"]'), "the Chats page has its search");
b.ok(await has("[data-chats-select-mode]"), "bulk-delete Select is still available (Chats page)");
await shot("chats-page");

// 7 · New chat follows context
await b.go(P("/projects/project-05"), 2500);
b.ok((await b.ev(`document.querySelector('[data-guide="sidebar-new-chat"]').getAttribute("aria-label")`)) === "New chat in Project name 05", "New chat names the Project");
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1800);
b.ok((await path()) !== "/" && /project|chat|constellation/.test(await path()), "New chat inside a Project stays in the Project", await path());
await b.go(P("/"), 2500);
b.ok((await b.ev(`document.querySelector('[data-guide="sidebar-new-chat"]').getAttribute("aria-label")`)) === "New chat with Ask Luxia", "on Home New chat is Ask Luxia");
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1500);
b.ok((await path()) === "/" && (await b.ev(`!!document.activeElement?.closest("[data-home-ask-composer]")`)), "Home New chat focuses the Ask Luxia box");

// 8 · The Organization panel respects real permissions (no permission change)
const orgRows = async (br) => { await br.ev(`(document.querySelector("nav[data-unified-sidebar] [data-sidebar-organization] > button") ?? document.querySelector("nav[data-unified-sidebar] button[data-sidebar-organization]")).click()`); await sleep(700); return br.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Organization] [data-organization-row]")].map((x) => x.innerText.trim())`); };
b.ok((await orgRows(b)).includes("Pipeline Admin"), "Org Admin: Pipeline Admin in Organization");
const b4 = await openBrowser({ port: 9791, outDir: out, user: "user-04", width: 1440, height: 900 });
await b4.go(P("/"), 2500);
b.ok((await b4.ev(`(document.querySelector("nav[data-unified-sidebar] [data-sidebar-organization] > button") ?? document.querySelector("nav[data-unified-sidebar] button[data-sidebar-organization]"))?.getAttribute("aria-expanded")`)) === "false", "Organization starts closed");
const memberRows = await orgRows(b4);
b.ok(memberRows.includes("Users") && memberRows.includes("Access Levels"), "Member: Users and Access Levels kept (they are readable)", memberRows);
b.ok(!memberRows.includes("Pipeline Admin"), "Member: no Pipeline Admin");

// 9 · Rail
await b.go(P("/projects/project-05"), 2500);
await b.click('[aria-label="Collapse sidebar"]'); await sleep(600);
b.ok(await has('[data-unified-sidebar="rail"]'), "collapsed: the rail shows the same destinations");
b.ok(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar="rail"] button')].every((x)=>x.getAttribute("aria-label"))`), "every rail icon has a name");
b.ok((await b.ev(`document.querySelectorAll('[data-unified-sidebar="rail"] [aria-current="page"]').length`)) === 1, "rail: one current row");
await shot("rail");
await b.go(P("/chats/chat-13"), 2500);
// In a chat at 1440 the Chats panel opens beside the rail; the one current row is the chat in the panel.
const railChat = await b.ev(`[...document.querySelectorAll('[data-unified-sidebar="rail"] [aria-current="page"], [role=navigation][id$="-rail"] [aria-current="page"]')].map((x)=>x.getAttribute("aria-label")||x.innerText.split("\\n")[0])`);
b.ok(railChat.length === 1, "rail in a chat: one current row (rail and panel together)", railChat);
await b.click('[aria-label="Expand sidebar"]'); await sleep(600);

// 10 · Phone drawer
await vp(390, 844); await b.go(P("/projects/project-05"), 2500);
await b.click('[aria-label="Open navigation"]'); await sleep(700);
const touch = await b.ev(`[...new Set([...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-row]')].map((x)=>Math.round(x.getBoundingClientRect().height)).filter((h)=>h>0))]`);
b.ok(JSON.stringify(touch) === "[44]", "drawer rows are 44 px", touch);
b.ok(await b.ev(`!!document.querySelector('[role="dialog"][aria-modal="true"] [data-unified-sidebar]')`), "the drawer is a modal dialog");
b.ok(await b.ev(`!!document.activeElement?.closest("[data-unified-sidebar]")`), "focus moves into the drawer");
b.ok(await b.ev(`(()=>{const t=[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-panel-toggle]')];return t.length===5&&t.every((x)=>getComputedStyle(x).opacity==="1"&&Math.round(x.getBoundingClientRect().width)>=44)})()`), "panel toggles visible on touch, 44 px wide");
await shot("drawer");

b4.done();
process.exit(b.done() ? 1 : 0);
