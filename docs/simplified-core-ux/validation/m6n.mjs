// M6n · Refined R unified sidebar (preview variants c and e). One navigation model: rows navigate,
// a right chevron only expands, exactly one current row, no Project selector or flyout triggers,
// Recent in view inside a Project, Find a Project, context-aware New chat, Organization group,
// rail, phone drawer, bulk delete kept in the Chats browse panel, keyboard.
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
b.ok(!(await has('[aria-label^="Current Project"]')) && !(await b.ev(`[...document.querySelectorAll('[data-guide="navigation"] button')].some((x)=>/^Open .* panel$/.test(x.getAttribute("aria-label")||""))`)), "no Project selector and no flyout chevrons");
b.ok(JSON.stringify(await current()) === JSON.stringify(["Project name 05, Project overview"]), "Overview: the Project row is the one current row", await current());
// Phase 2: the Chats row also has a chevron (latest chats); among Project rows only the open one does.
b.ok((await b.ev(`document.querySelectorAll('[data-guide="navigation"] [data-guide-project-id] > [data-sidebar-row] [data-sidebar-disclosure]').length`)) === 1, "only the open Project has a chevron");
b.ok(await b.ev(`(()=>{const c=document.querySelector('[data-sidebar-disclosure] svg');const row=c.closest("[data-sidebar-row]").getBoundingClientRect();return c.getBoundingClientRect().left>row.left+row.width/2})()`), "the chevron sits on the right");
const heights = await b.ev(`[...new Set([...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-row]')].map((x)=>Math.round(x.getBoundingClientRect().height)).filter((h)=>h>0))]`);
b.ok(JSON.stringify(heights) === "[36]", "every row is 36 px", heights);
b.ok((await b.ev(`Math.round(document.querySelector('[data-guide="sidebar-chats"]').getBoundingClientRect().top)`)) < 760, "Recent starts above the fold at 1440×900");
await shot("project-05");

// 3 · The chevron only expands; the label navigates
const before = await path();
await b.click("[data-sidebar-disclosure]"); await sleep(300);
b.ok((await b.ev(`document.querySelector("[data-sidebar-disclosure]").getAttribute("aria-expanded")`)) === "false" && (await path()) === before, "chevron collapses without navigating");
b.ok(await b.ev(`document.getElementById(document.querySelector("[data-sidebar-disclosure]").getAttribute("aria-controls")).hidden`), "the Project pages are hidden");
await b.ev(`document.querySelector("[data-sidebar-disclosure]").focus()`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(300);
b.ok((await b.ev(`document.querySelector("[data-sidebar-disclosure]").getAttribute("aria-expanded")`)) === "true", "keyboard Enter expands again");
await b.click('[data-sidebar-section="galaxy"] button'); await sleep(1500);
b.ok(/galaxy/.test(await path()), "Galaxy row navigates", await path());
b.ok((await current()).length === 1, "Galaxy page: exactly one current row", await current());

// 3b · More group, recency order, All conversations
await b.go(P("/projects/project-05"), 2500);
b.ok(await b.ev(`document.querySelector("[data-sidebar-more] [data-sidebar-group-toggle]").getAttribute("aria-expanded")==="false"&&document.getElementById(document.querySelector("[data-sidebar-more] [data-sidebar-group-toggle]").getAttribute("aria-controls")).hidden`), "Vidgets, Pipelines and Members wait under More");
await b.click("[data-sidebar-more] [data-sidebar-group-toggle]"); await sleep(300);
await b.click('[data-sidebar-section="vidgets"] button'); await sleep(1500);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Vidgets"]) && (await b.ev(`document.querySelector("[data-sidebar-more] [data-sidebar-group-toggle]").getAttribute("aria-expanded")`)) === "true", "a More page is current and More stays open", await current());
const firstRecentProject = await b.ev(`(()=>{const r=document.querySelector('[data-guide="sidebar-chats"] [data-sidebar-row] button');return r?r.getAttribute("aria-label").split(", in ")[1]:null})()`);
const firstOther = await b.ev(`[...document.querySelectorAll("[data-guide-project-id]")][1]?.innerText.trim()`);
b.ok(Boolean(firstRecentProject) && (firstOther === firstRecentProject || firstRecentProject === "Project name 05"), "the other Projects follow recent use", { firstRecentProject, firstOther });
await b.click("[data-sidebar-all-chats] button"); await sleep(1500);
b.ok(JSON.stringify(await current()) === JSON.stringify(["All conversations"]), "All conversations is the current row", await current());

// 4 · Recent stays in view at 1280×720 inside a Project
await vp(1280, 720); await b.go(P("/projects/project-05"), 2500);
// Default state: More closed (the earlier step opened it and that choice is remembered).
if ((await b.ev(`document.querySelector("[data-sidebar-more] [data-sidebar-group-toggle]").getAttribute("aria-expanded")`)) === "true") { await b.click("[data-sidebar-more] [data-sidebar-group-toggle]"); await sleep(300); }
b.ok((await b.ev(`Math.round(document.querySelector('[data-guide="sidebar-chats"]').getBoundingClientRect().top)`)) < 620, "Recent starts above the fold at 1280×720", await b.ev(`Math.round(document.querySelector('[data-guide="sidebar-chats"]').getBoundingClientRect().top)`));
await shot("project-05-1280");
await vp(1440, 900);

// 5 · Find a Project (48 Projects)
await b.go(P("/projects/project-05"), 2500);
b.ok((await b.ev(`document.querySelector("[data-sidebar-find-project] button").getAttribute("aria-expanded")`)) === "false", "Find a Project announces a closed panel");
await b.click("[data-sidebar-find-project] button"); await sleep(600);
b.ok(await has('input[placeholder="Search Projects"]'), "Find a Project opens the browse panel with search");
b.ok((await b.ev(`document.activeElement?.getAttribute("placeholder")`)) === "Search Projects", "focus moves to the panel's search");
b.ok((await b.ev(`document.querySelector("[data-sidebar-find-project] button").getAttribute("aria-expanded")`)) === "true", "Find a Project announces the open panel");
// P3-N3: Find a Project is the shared finder (the old browse panel is retired for the full sidebar).
await b.ev(`document.querySelector("[data-find-project-finder] [data-finder-input]")?.focus()`); await b.send("Input.insertText", { text: "name 07" }); await sleep(450);
const results = await b.ev(`[...document.querySelectorAll("[data-find-project-finder] [data-finder-item]")].map((x) => x.innerText.split("\\n")[0])`);
b.ok(results.length >= 1 && results.every((r) => /07/.test(r)), "search filters the Projects", results);
await b.ev(`document.querySelector("[data-find-project-finder] [data-finder-item]").click()`); await sleep(1800);
b.ok((await path()) === "/projects/project-07", "picking a result opens that Project", await path());
b.ok(await b.ev(`!!document.querySelector('[data-sidebar-active-project]')&&document.querySelector('[data-sidebar-active-project]').innerText.includes("07")`), "the picked Project becomes the open Project in the sidebar");

// 6 · Chats browse panel keeps search and bulk delete
await b.go(P("/projects/project-06"), 2500);
await b.ev(`document.querySelector('[data-sidebar-section="chats"] [data-sidebar-browse]').click()`); await sleep(600);
b.ok(await has('input[placeholder="Search Chats"]'), "Search Chats opens the Chats browse panel");
b.ok(await b.ev(`[...document.querySelectorAll("button")].some((x)=>/^Select/.test(x.innerText.trim()))`), "bulk-delete Select is still available");
await shot("chats-panel");
await b.ev(`document.querySelector('[aria-label="Close Chats navigation"]').click()`); await sleep(300);

// 7 · New chat follows context
await b.go(P("/projects/project-05"), 2500);
b.ok((await b.ev(`document.querySelector('[data-guide="sidebar-new-chat"]').getAttribute("aria-label")`)) === "New chat in Project name 05", "New chat names the Project");
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1800);
b.ok((await path()) !== "/" && /project|chat|constellation/.test(await path()), "New chat inside a Project stays in the Project", await path());
await b.go(P("/"), 2500);
b.ok((await b.ev(`document.querySelector('[data-guide="sidebar-new-chat"]').getAttribute("aria-label")`)) === "New chat with Ask Luxia", "on Home New chat is Ask Luxia");
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1500);
b.ok((await path()) === "/" && (await b.ev(`!!document.activeElement?.closest("[data-home-ask-composer]")`)), "Home New chat focuses the Ask Luxia box");

// 8 · Organization group respects real permissions (no permission change)
b.ok(await b.ev(`[...document.querySelectorAll('[data-sidebar-organization] button')].some((x)=>/Pipeline Admin/.test(x.innerText))`), "Org Admin: Pipeline Admin in Organization");
const b4 = await openBrowser({ port: 9791, outDir: out, user: "user-04", width: 1440, height: 900 });
await b4.go(P("/"), 2500);
b.ok(await b4.ev(`!!document.querySelector('[data-sidebar-organization]')&&[...document.querySelectorAll('[data-sidebar-organization] button')].some((x)=>/Users/.test(x.innerText))`), "Member: Users and Access Levels kept (they are readable)");
b.ok(!(await b4.ev(`[...document.querySelectorAll('[data-sidebar-organization] button')].some((x)=>/Pipeline Admin/.test(x.innerText))`)), "Member: no Pipeline Admin");
b.ok((await b4.ev(`document.querySelector('[data-sidebar-organization] > button').getAttribute("aria-expanded")`)) === "false", "Organization starts closed");

// 9 · Rail
await b.go(P("/projects/project-05"), 2500);
await b.click('[aria-label="Collapse sidebar"]'); await sleep(600);
b.ok(await has('[data-unified-sidebar="rail"]'), "collapsed: the rail shows the same destinations");
b.ok(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar="rail"] button')].every((x)=>x.getAttribute("aria-label"))`), "every rail icon has a name");
b.ok((await b.ev(`document.querySelectorAll('[data-unified-sidebar="rail"] [aria-current="page"]').length`)) === 1, "rail: one current row");
await shot("rail");
await b.go(P("/chats/chat-13"), 2500);
b.ok((await b.ev(`[...document.querySelectorAll('[data-unified-sidebar="rail"] [aria-current="page"]')].map((x)=>x.getAttribute("aria-label"))`)).length === 1, "rail in a chat: one current row");
await b.click('[aria-label="Expand sidebar"]'); await sleep(600);

// 10 · Phone drawer
await vp(390, 844); await b.go(P("/projects/project-05"), 2500);
await b.click('[aria-label="Open navigation"]'); await sleep(700);
const touch = await b.ev(`[...new Set([...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-row]')].map((x)=>Math.round(x.getBoundingClientRect().height)).filter((h)=>h>0))]`);
b.ok(JSON.stringify(touch) === "[44]", "drawer rows are 44 px", touch);
b.ok(await b.ev(`!!document.querySelector('[role="dialog"][aria-modal="true"] [data-unified-sidebar]')`), "the drawer is a modal dialog");
b.ok(await b.ev(`!!document.activeElement?.closest("[data-unified-sidebar]")`), "focus moves into the drawer");
b.ok(await b.ev(`[...document.querySelectorAll('[data-unified-sidebar] [data-sidebar-browse]')].every((x)=>getComputedStyle(x).opacity==="1")`), "search buttons visible on touch");
await shot("drawer");

b4.done();
process.exit(b.done() ? 1 : 0);
