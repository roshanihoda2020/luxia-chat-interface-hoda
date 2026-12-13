// P3-N3 · Finding a Project and a chat (preview variant e), updated for the contextual sidebar. The guarantees are
// unchanged: labelled entry points; a titled surface with its scope; complete results with a count; keyboard
// selection; dismissal that never activates the page; Search reaches conversations never opened before and leads
// to the full All chats page; a Project's own Chats panel is scoped to that Project; phones get a full-height
// surface. Contextual sidebar surfaces: the Projects panel (Projects row, CURRENT PROJECT identity), Search (the
// global chat search: Search row and ⌘K) and a Project's Chats panel. Rewritten (see HANDOFF, "Rewritten tests").
// Usage: node p3n3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9823, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PP = "[role=navigation][aria-label='Projects']", SR = "[role=navigation][aria-label='Search']", PC = "[role=navigation][aria-label='Chats']";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(350); };
const typeIn = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i?.focus(); if (i) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); } })()`); await sleep(120); await b.send("Input.insertText", { text }); await sleep(450); };
const info = (sel, rowSel) => b.ev(`(() => { const p = document.querySelector(${JSON.stringify(sel)}); if (!p) return null; return {
  title: p.getAttribute("aria-label"), scope: p.querySelector("[data-panel-scope]")?.innerText,
  groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.textContent.trim()), items: p.querySelectorAll(${JSON.stringify(rowSel)}).length,
  status: p.querySelector("[data-secondary-status]")?.innerText ?? null, focusInInput: document.activeElement === p.querySelector("input[type=search]"),
  left: Math.round(p.getBoundingClientRect().left) }; })()`);
const press = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(60); } await sleep(900); };

// 1 · Labelled entry points.
await b.go("/" + E, 2600);
const labels = await b.ev(`({ search: document.querySelector("${S} [data-sidebar-search] > button")?.getAttribute("aria-label"), keys: document.querySelector("${S} [data-sidebar-search] > button")?.getAttribute("aria-keyshortcuts"), projects: document.querySelector("${S} [data-sidebar-projects] > button")?.getAttribute("aria-label"), projectsControls: document.querySelector("${S} [data-sidebar-projects] > button")?.getAttribute("aria-controls"), chats: document.querySelector("${S} [data-sidebar-chats] > button")?.getAttribute("aria-label") })`);
b.ok(labels.search === "Search" && labels.keys === "Meta+K Control+K", "Search is a labelled sidebar row with its shortcut", labels);
b.ok(labels.projects === "Projects" && Boolean(labels.projectsControls) && labels.chats === "Chats", "Projects and Chats are labelled rows that control their panels", labels);

// 2 · The Projects panel: complete, grouped, focus in the search field.
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(700);
let p = await info(PP, "[data-switcher-row]");
b.ok(p && p.title === "Projects", "Find a Project: a titled panel", p);
const unique = await b.ev(`new Set([...document.querySelectorAll("${PP} [data-switcher-row]")].map((e) => e.getAttribute("aria-label").split(",")[0])).size`);
b.ok(unique >= 48, "Find a Project: every accessible Project is listed", unique);
b.ok(p && p.focusInInput && p.left >= 262, "Find a Project: beside the sidebar, focus in search", p);
await shot("find-project-open");
await typeIn(`${PP} input[type=search]`, "Project name 3");
p = await info(PP, "[data-switcher-row]");
b.ok(p && p.status === `${p.items} Projects match` && p.items >= 10, "Find a Project: every match with a count line", p);
await typeIn(`${PP} input[type=search]`, "zzzz");
b.ok(/No matching Projects/.test(await b.ev(`document.querySelector("${PP}")?.innerText`)), "Find a Project: no match is stated");
await typeIn(`${PP} input[type=search]`, "Project name 23");
await key("ArrowDown", "ArrowDown", 40);
await key("Enter", "Enter", 13); await sleep(1300);
b.ok(/^\/projects\/project-23$/.test(await b.ev("location.pathname")) && !(await info(PP, "x")), "Find a Project: Enter opens the match's Overview and closes the panel", await b.ev("location.pathname"));
b.ok(await b.ev(`document.activeElement && document.activeElement !== document.body`), "Find a Project: focus is not left on <body>");

// 3 · Dismissal: Escape returns focus to the trigger; an outside press on Search never reaches the page.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
await key("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${PP}")`)) && (await b.ev(`document.activeElement?.hasAttribute("data-sidebar-switcher")`)), "Escape closes the Projects panel and returns focus to the Project identity");
const linkUnder = await b.ev(`/Chat name 01/.test(document.elementFromPoint(1000, 380)?.closest("li,a,button,[role=button]")?.innerText || "")`);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(600);
await press(1000, 380);
b.ok(linkUnder && !(await b.ev(`!!document.querySelector("${SR}")`)) && (await b.ev("location.pathname")) === "/projects/project-01", "Search: an outside press on a Chat link only closes it", await b.ev("location.pathname"));
await press(1000, 380);
b.ok(/chat-01/.test(await b.ev("location.pathname")), "after closing, the next press on the link works", await b.ev("location.pathname"));

// 4 · Search: global, complete (never-opened chats), Ask Luxia included, opens at the chat's Project route.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(700);
let c = await info(SR, "[data-find-chat-row]");
b.ok(c && c.title === "Search" && !c.scope && /^(Pinned|PINNED)$/.test(c.groups[0] ?? "") && /^(Today|TODAY|Previous 7 days|PREVIOUS 7 DAYS|Older|OLDER)$/.test(c.groups[1] ?? "") && c.focusInInput, "Search: titled, global scope, Pinned then newest first, focus in search", c);
await shot("search-open");
await typeIn(`${SR} input[type=search]`, "Chat name 11");
c = await info(SR, "[data-find-chat-row]");
const first = await b.ev(`document.querySelector("${SR} [data-find-chat-row]")?.innerText.replace(/\\n/g, " | ")`);
b.ok(c && c.items >= 1 && /^Chat name 11 \| Project name 04/.test(first ?? ""), "Search: a never-opened chat in another Project is found, named with its Project", { c, first });
await shot("search-other-project");
await key("ArrowDown", "ArrowDown", 40);
await key("Enter", "Enter", 13); await sleep(1500);
b.ok(/^\/projects\/project-04\/.*chat/.test(await b.ev("location.pathname")), "Search: opens at its own Project route", await b.ev("location.pathname"));
// A Project's own Chats panel is scoped to that Project.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-section=chats] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(600);
const pcInfo = await info(PC, "[data-luxia-chat-row]");
b.ok(pcInfo && pcInfo.scope === "Project name 01" && pcInfo.items > 0, "a Project's Chats panel names its scope once", pcInfo);
await b.ev(`document.querySelector("${S} [data-sidebar-section=chats] [data-sidebar-panel-toggle]")?.click()`); await sleep(400);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(600);
await typeIn(`${SR} input[type=search]`, "zzzz-none");
b.ok(/No results/.test(await b.ev(`document.querySelector("${SR}")?.innerText`)), "Search: no match is stated");
b.ok(!(await b.ev(`!!document.querySelector("${SR} [data-find-chat-all]")`)), "Search: a typed search ends at its results (no See all chats link)");
await typeIn(`${SR} input[type=search]`, "");
await b.ev(`document.querySelector("${SR} [data-find-chat-all]")?.click()`); await sleep(1400);
b.ok(/All chats/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && !(await info(SR, "x")), "Search: the end link opens the All chats page");

// 5 · Phone: Search covers the drawer (full height); choosing closes the drawer.
await b.viewport(390, 844); await b.go("/" + E, 2600);
await b.click("[data-luxia-nav-opener]"); await sleep(900);
await b.ev(`document.querySelector("${S} [data-sidebar-search] > button")?.click()`); await sleep(800);
const sheet = await b.ev(`(() => { const p = document.querySelector("${SR}"); if (!p) return null; const r = p.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top), close: !!p.querySelector("button[aria-label='Close Search']") }; })()`);
b.ok(sheet && sheet.h >= 844 - 120 && sheet.close, "phone: Search covers the drawer at full height with a close control", sheet);
await shot("phone-search-sheet");
await typeIn(`${SR} input[type=search]`, "Chat name 06");
await key("ArrowDown", "ArrowDown", 40);
await key("Enter", "Enter", 13); await sleep(1500);
const drawerOpen = await b.ev(`(document.querySelector("${S}")?.getBoundingClientRect().left ?? -1) >= 0 && !!document.querySelector("[role=dialog][aria-modal=true] ${S}")`);
b.ok(/chat/.test(await b.ev("location.pathname")) && !(await info(SR, "x")) && !drawerOpen, "phone: choosing opens the chat and closes the panel and the drawer", await b.ev("location.pathname"));
await shot("phone-chat-opened");
process.exit(b.done() ? 1 : 0);
