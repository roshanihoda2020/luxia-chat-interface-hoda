// P3-N3 · Finding a Project and a chat (preview variant e), updated for v3.1. The guarantees are unchanged:
// labelled entry points; a titled surface with a scope line; complete results with a count; keyboard
// selection; dismissal that never activates the page; Find a chat reaches conversations never opened before,
// can be scoped to the current Project and leads to All conversations; phones get a full-height surface.
// v3.1 surfaces (approved design, owner decision: one Secondary Sidebar language, no light popover): the
// original Projects panel and the dark quick switch for Projects, the Find a chat panel for conversations.
// Usage: node p3n3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9823, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PP = "[role=navigation][aria-label='Projects']", CF = "[role=navigation][aria-label='Find a chat']", Q = "[data-quick-project-switch]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(350); };
const typeIn = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i?.focus(); if (i) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); } })()`); await sleep(120); await b.send("Input.insertText", { text }); await sleep(450); };
const info = (sel, rowSel) => b.ev(`(() => { const p = document.querySelector(${JSON.stringify(sel)}); if (!p) return null; return {
  title: p.getAttribute("aria-label"), heading: p.querySelector("p")?.innerText.split("·")[0].trim(), scope: p.querySelector("[data-panel-scope]")?.innerText,
  groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.textContent.trim()), items: p.querySelectorAll(${JSON.stringify(rowSel)}).length,
  status: p.querySelector("[data-secondary-status]")?.innerText ?? null, focusInInput: document.activeElement === p.querySelector("input[type=search]"),
  left: Math.round(p.getBoundingClientRect().left) }; })()`);
const press = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(60); } await sleep(900); };

// 1 · Labelled entry points.
await b.go("/" + E, 2600);
const labels = await b.ev(`({ chat: document.querySelector("${S} [data-sidebar-find-chat] button")?.getAttribute("aria-label"), all: document.querySelector("${S} [data-sidebar-all-projects] > button")?.getAttribute("aria-label"), toggle: document.querySelector("${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]")?.getAttribute("aria-label") })`);
b.ok(labels.chat === "Find a chat", "Find a chat is a labelled sidebar row", labels);
b.ok(/^All Projects, \d+$/.test(labels.all ?? "") && labels.toggle === "Show Projects panel", "All Projects is labelled with its count and its › says what it opens", labels);

// 2 · Find a Project (the Projects panel): complete, grouped, focus in the search field.
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(700);
let p = await info(PP, "[data-switcher-row]");
b.ok(p && p.heading === "Projects" && p.scope === "Projects you're a member of", "Find a Project: a titled panel with its scope", p);
b.ok(p && p.groups.some((g) => /All Projects/i.test(g)) && p.items >= 48, "Find a Project: every accessible Project is listed", p);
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
b.ok(/^\/projects\/project-23/.test(await b.ev("location.pathname")) && !(await info(PP, "x")), "Find a Project: Enter opens the match and closes the panel", await b.ev("location.pathname"));
b.ok(await b.ev(`document.activeElement && document.activeElement !== document.body`), "Find a Project: focus is not left on <body>");

// 3 · Dismissal: Escape returns focus to the trigger; an outside press never reaches the page.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
await key("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${Q}")`)) && (await b.ev(`document.activeElement?.closest("[data-sidebar-find-project]") !== null`)), "Escape closes the quick switch and returns focus to the PROJECT header");
const linkUnder = await b.ev(`/Chat name 01/.test(document.elementFromPoint(1000, 380)?.closest("li,a,button,[role=button]")?.innerText || "")`);
for (const [label, sel, open] of [["Find a Project (quick switch)", Q, `${S} [data-sidebar-switcher]`], ["Find a chat", CF, `${S} [data-sidebar-find-chat] button`]]) {
  await b.click(open, { scroll: false }); await sleep(600);
  await press(1000, 380);
  b.ok(linkUnder && !(await b.ev(`!!document.querySelector(${JSON.stringify(sel)})`)) && (await b.ev("location.pathname")) === "/projects/project-01", `${label}: an outside press on a Chat link only closes it`, await b.ev("location.pathname"));
}
await press(1000, 380);
b.ok(/chat-01/.test(await b.ev("location.pathname")), "after closing, the next press on the link works", await b.ev("location.pathname"));

// 4 · Find a chat: complete (never-opened chats), scoped, Ask Luxia included, opens at the Project route.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(700);
let c = await info(CF, "[data-find-chat-row]");
b.ok(c && c.heading === "Find a chat" && c.scope === "Every conversation you can open" && /^(TODAY|PREVIOUS 7 DAYS|OLDER|Today|Previous 7 days|Older)$/.test(c.groups[0] ?? "") && c.focusInInput, "Find a chat: titled, scoped, newest first, focus in search", c);
b.ok(await b.ev(`document.querySelector("${CF} [data-find-scope=all]")?.getAttribute("aria-checked") === "true" && /Project name 01/.test(document.querySelector("${CF} [data-find-scope=project]")?.innerText || "")`), "Find a chat: scope All Projects by default; This Project available");
await shot("find-chat-open");
await typeIn(`${CF} input[type=search]`, "Chat name 11");
c = await info(CF, "[data-find-chat-row]");
const first = await b.ev(`document.querySelector("${CF} [data-find-chat-row]")?.innerText.replace(/\\n/g, " | ")`);
b.ok(c && c.items >= 1 && /Chat name 11 \| .*Project name 04/.test(first ?? ""), "Find a chat: a never-opened chat in another Project is found", { c, first });
await shot("find-chat-other-project");
await key("ArrowDown", "ArrowDown", 40);
await key("Enter", "Enter", 13); await sleep(1500);
b.ok(/^\/projects\/project-04\/.*chat/.test(await b.ev("location.pathname")), "Find a chat: opens at its own Project route", await b.ev("location.pathname"));
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(600);
await b.ev(`document.querySelector("${CF} [data-find-scope=project]")?.click()`); await sleep(400);
const scoped = await b.ev(`[...document.querySelectorAll("${CF} [data-find-chat-row]")].map((e) => e.innerText)`);
b.ok(scoped.length > 0 && scoped.every((t) => /Project name 01/.test(t)), "Find a chat: This Project shows only this Project's conversations", scoped.slice(0, 4));
await b.ev(`document.querySelector("${CF} [data-find-scope=all]")?.click()`); await sleep(300);
await typeIn(`${CF} input[type=search]`, "zzzz-none");
b.ok(/No matching conversations/.test(await b.ev(`document.querySelector("${CF}")?.innerText`)), "Find a chat: no match is stated");
await b.ev(`document.querySelector("${CF} [data-find-chat-all]")?.click()`); await sleep(1400);
b.ok(/All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && !(await info(CF, "x")), "Find a chat: the end link opens All conversations");

// 5 · Phone: Find a chat covers the drawer (full height); choosing closes the drawer.
await b.viewport(390, 844); await b.go("/" + E, 2600);
await b.click("[data-luxia-nav-opener]"); await sleep(900);
await b.ev(`document.querySelector("${S} [data-sidebar-find-chat] button")?.click()`); await sleep(800);
const sheet = await b.ev(`(() => { const p = document.querySelector("${CF}"); if (!p) return null; const r = p.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top), close: !!p.querySelector("button[aria-label='Close Find a chat']") }; })()`);
b.ok(sheet && sheet.h >= 844 - 120 && sheet.close, "phone: Find a chat covers the drawer at full height with a close control", sheet);
await shot("phone-find-chat-sheet");
await typeIn(`${CF} input[type=search]`, "Chat name 06");
await key("ArrowDown", "ArrowDown", 40);
await key("Enter", "Enter", 13); await sleep(1500);
const drawerOpen = await b.ev(`(document.querySelector("${S}")?.getBoundingClientRect().left ?? -1) >= 0 && !!document.querySelector("[role=dialog][aria-modal=true] ${S}")`);
b.ok(/chat/.test(await b.ev("location.pathname")) && !(await info(CF, "x")) && !drawerOpen, "phone: choosing opens the chat and closes the panel and the drawer", await b.ev("location.pathname"));
await shot("phone-chat-opened");
process.exit(b.done() ? 1 : 0);
