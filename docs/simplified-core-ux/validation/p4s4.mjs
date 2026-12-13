// P4-S4 · Search and the sidebar routes (preview variant e), updated for the contextual sidebar. Search is an
// original Secondary Sidebar panel (no dialog): the Search row or ⌘K/Ctrl+K opens it with focus in search from every
// context; it lists every chat the user can open (also never-opened ones in other Projects): Pinned first, then
// newest first by time, each row naming its Project or Ask Luxia with the time at the right; a count, ↑↓/Enter, and
// "See all chats" (the All chats page). A pick opens the chat at its own Project route. Esc closes it and restores
// the panel that was open before, with focus. A Project's own Chats panel is the Project-scoped list. Routes:
// /projects and /conversations open the existing pages (Back/Forward work); Original mode routing is unchanged.
// Usage: node p4s4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9854, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s4-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const F = "[role=navigation][aria-label='Search']";
const path = () => b.ev("location.pathname");
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(450); };
const typeIn = async (sel, text) => { await b.ev(`document.querySelector(${JSON.stringify(sel)})?.focus()`); await b.send("Input.insertText", { text }); await sleep(450); };
const panels = () => b.ev(`[...document.querySelectorAll("[role=navigation][id$='-rail']")].map((p) => p.getAttribute("aria-label"))`);
const info = () => b.ev(`(() => { const p = document.querySelector("${F}"); if (!p) return null; const lines = (p.querySelector("[data-find-chat-row]")?.innerText || "").split("\\n").map((x) => x.trim()).filter(Boolean); return {
  scope: p.querySelector("[data-panel-scope]")?.innerText, groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.innerText.trim()),
  rows: p.querySelectorAll("[data-find-chat-row]").length, firstLines: lines,
  status: p.querySelector("[data-secondary-status]")?.innerText, focusInSearch: document.activeElement === p.querySelector("input[type=search]"),
  dialog: !!p.closest("[role=dialog]") }; })()`);
const TIME = /^(now|\d+[mh]|Mon|Tue|Wed|Thu|Fri|Sat|Sun|\d{1,2} [A-Z][a-z]{2})$/;

// 1 · Opening from the Search row: a panel, focus in search, Pinned then newest first, context and time, a count.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(700);
let i = await info();
b.ok(i && !i.dialog && i.focusInSearch && await b.ev(`document.querySelector("${F} input[type=search]")?.placeholder`) === "Search chats, Projects and Constellations", "Search opens as a Secondary Sidebar panel with focus in search and a global scope", i);
b.ok(i && /^pinned$/i.test(i.groups[0] ?? "") && i.groups.slice(1).every((g) => /^(today|previous 7 days|older)$/i.test(g)), "chats are grouped: Pinned, then by time", i?.groups);
b.ok(i && i.firstLines.length >= 3 && /^(Project name \d+|Ask Luxia)/.test(i.firstLines[1]) && TIME.test(i.firstLines[i.firstLines.length - 1]), "each row: the title, its Project or Ask Luxia, and the time at the right", i?.firstLines);
b.ok(i && !i.status, "empty Search has no count line (a count is announced only for results)", i?.status);
await shot("search");
// Review M4: newest first inside the Today group (times "now", "Nm", "Nh" never decrease in age).
const todayAges = await b.ev(`(() => { const g = [...document.querySelectorAll("${F} [role=group]")].find((x) => /today/i.test(x.getAttribute("aria-label") || "")); if (!g) return null;
  return [...g.querySelectorAll("[data-find-chat-row]")].map((r) => { const ls = r.innerText.split("\\n").map((x) => x.trim()).filter(Boolean); const t = ls[ls.length - 1]; const m = t.match(/^(\\d+)(m|h)$/); return t === "now" ? 0 : m ? +m[1] * (m[2] === "h" ? 60 : 1) : null; }); })()`);
b.ok(Array.isArray(todayAges) && todayAges.length >= 2 && todayAges.every((v, i) => v !== null && (i === 0 || v >= todayAges[i - 1])), "Search lists newest first within Today", todayAges);

// 2 · Never-opened chats in other Projects are found and open at their own route.
await typeIn(`${F} input[type=search]`, "Chat name 11");
i = await info();
const first = await b.ev(`document.querySelector("${F} [data-find-chat-row]")?.innerText.replace(/\\n/g, " | ")`);
b.ok(i && i.rows >= 1 && /Chat name 11/.test(first ?? "") && /Project name 04/.test(first ?? "") && /match|result/.test(i.status ?? ""), "a never-opened chat in another Project is found with a match count", { i, first });
await key("ArrowDown", "ArrowDown", 40);
b.ok(await b.ev(`document.activeElement?.hasAttribute("data-find-chat-row")`), "↓ moves from search into the results");
await key("Enter", "Enter", 13); await sleep(1300);
b.ok(/^\/projects\/project-04\/.*chat/.test(await path()), "Enter opens the chat at its own Project route", await path());

// 3 · Scope: Search is global; the Project's own Chats panel is the Project-scoped list.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-section=chats] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(600);
const scoped = await b.ev(`({ scope: document.querySelector("[role=navigation][aria-label=Chats] [data-panel-scope]")?.innerText, rows: document.querySelectorAll("[role=navigation][aria-label=Chats] [data-luxia-chat-row]").length })`);
b.ok(scoped.scope === "Project name 01" && scoped.rows > 0, "a Project's Chats panel shows only this Project's chats (its scope named once)", scoped);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(600);
const globalRows = await b.ev(`[...document.querySelectorAll("${F} [data-find-chat-row]")].map((e) => e.innerText.split("\\n")[1] || "")`);
b.ok(globalRows.some((t) => /Project name 0[2-9]|Ask Luxia/.test(t)), "Search from inside a Project still lists other Projects and Ask Luxia", globalRows.slice(0, 6));
await typeIn(`${F} input[type=search]`, "zzzz-none");
b.ok(/No results/.test(await b.ev(`document.querySelector("${F}")?.innerText`)), "no match is stated");
b.ok(!(await b.ev(`!!document.querySelector("${F} [data-find-chat-all]")`)), "a typed search ends at its results (no See all chats link)");
await b.ev(`(() => { const i = document.querySelector("${F} input[type=search]"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(400);
await b.ev(`document.querySelector("${F} [data-find-chat-all]")?.click()`); await sleep(1300);
b.ok((await path()) === "/conversations" && /All chats/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)) && (await panels()).length === 0, "See all chats opens the All chats page at /conversations", await path());

// 4 · ⌘K / Ctrl+K and Esc restoring the previous panel.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-panel-toggle="Dashboards"]`, { scroll: false }); await sleep(600);
await key("k", "KeyK", 75, 4);
b.ok((await panels())[0] === "Search" && (await info())?.focusInSearch, "⌘K opens Search in place of the open panel, focus in search", await panels());
await key("Escape", "Escape", 27);
b.ok((await panels())[0] === "Dashboards", "Esc restores the panel that was open before", await panels());
await key("Escape", "Escape", 27);
await key("k", "KeyK", 75, 2);
b.ok((await panels())[0] === "Search", "Ctrl+K also opens Search", await panels());
await key("Escape", "Escape", 27);
b.ok((await panels()).length === 0 && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-search]")`)), "Esc with no previous panel closes and returns focus to Search");

// 4b · In a chat (rail + auto-opened Chats panel): ⌘K keeps one filled row; Esc brings the Chats panel back without
// moving focus into it (focus returns to Search), and it stays the auto-opened panel.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3200);
await key("k", "KeyK", 75, 4);
const filledFind = await b.ev(`[...document.querySelectorAll("${S} [data-selected], [role=navigation][id$='-rail'] [data-selected]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => (e.getAttribute("aria-label") || e.innerText).split("\\n")[0])`);
b.ok((await panels())[0] === "Search" && filledFind.length === 1, "⌘K in a chat: exactly one filled row (the chat in Search)", filledFind);
await key("Escape", "Escape", 27);
b.ok((await panels())[0] === "Chats" && !(await b.ev(`!!document.activeElement?.closest("[role=navigation][aria-label=Chats]")`)) && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-search]") || document.activeElement?.hasAttribute("data-sidebar-search")`)), "Esc restores the auto-opened Chats panel; focus returns to Search, not into the panel", await b.ev(`document.activeElement?.getAttribute("aria-label")`));

// 5 · Routes.
await b.go("/conversations" + E, 2600);
b.ok((await path()) === "/conversations" && /All chats/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "/conversations loads All chats");
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(600);
await b.click(`[data-projects-page]`); await sleep(900);
b.ok((await path()) === "/projects", "Open Projects page pushes /projects", await path());
await b.ev("history.back()"); await sleep(1200);
b.ok((await path()) === "/conversations" && /All chats/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "Back returns to All chats", await path());
await b.ev("history.forward()"); await sleep(1200);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "Forward returns to the Projects page", await path());
await b.click(`${S} [aria-label="Home"], ${S} [data-sidebar-row][aria-label^="Home"]`, { scroll: false }); await sleep(900);
b.ok((await path()) === "/", "Home returns to /", await path());
await b.go("/projects/project-02" + E, 2600);
b.ok((await path()) === "/projects/project-02" && (await b.ev(`document.querySelector("${S} [data-sidebar-switcher-name]")?.innerText`)) === "Project name 02", "/projects/:id still opens the Project");
await b.go("/conversations?core-ux=original", 2600);
b.ok(!(await b.ev(`!!document.querySelector("[data-unified-sidebar]")`)) && !(await b.ev(`/All (conversations|chats)/.test(document.querySelector("h1")?.innerText || "")`)), "Original mode: /conversations is not a route (unchanged routing)", await path());

process.exit(b.done() ? 1 : 0);
