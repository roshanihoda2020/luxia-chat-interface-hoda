// P4-S4 · v3.1 Find a chat and the sidebar routes (preview variant e). Find a chat is an original Secondary
// Sidebar panel (no dialog): the top row or ⌘K/Ctrl+K opens it with focus in search; it lists every
// conversation the user can open (also never-opened ones in other Projects), newest first with time-first
// captions, a count, ↑↓/Enter, an All Projects / current Project radiogroup, and "See all in All
// conversations". A pick opens the chat at its own Project route. Esc closes it and restores the panel that
// was open before, with focus. Routes: /projects and /conversations open the existing pages (Back/Forward
// work); Original mode routing is unchanged.
// Usage: node p4s4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9854, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s4-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const F = "[role=navigation][aria-label='Find a chat']";
const path = () => b.ev("location.pathname");
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(450); };
const typeIn = async (sel, text) => { await b.ev(`document.querySelector(${JSON.stringify(sel)})?.focus()`); await b.send("Input.insertText", { text }); await sleep(450); };
const clear = (sel) => b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
const panels = () => b.ev(`[...document.querySelectorAll("[role=navigation][id$='-rail']")].map((p) => p.getAttribute("aria-label"))`);
const info = () => b.ev(`(() => { const p = document.querySelector("${F}"); if (!p) return null; return {
  scope: p.querySelector("[data-panel-scope]")?.innerText, groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.innerText.trim()),
  rows: p.querySelectorAll("[data-find-chat-row]").length, firstMeta: p.querySelector("[data-find-chat-row]")?.innerText.split("\\n")[1] ?? "",
  status: p.querySelector("[data-secondary-status]")?.innerText, focusInSearch: document.activeElement === p.querySelector("input[type=search]"),
  dialog: !!p.closest("[role=dialog]") }; })()`);

// 1 · Opening from the top row: a panel, focus in search, newest first, time-first captions, a count.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button, ${S} [data-sidebar-find-chat]`, { scroll: false }); await sleep(700);
let i = await info();
b.ok(i && !i.dialog && i.focusInSearch && i.scope === "Every conversation you can open", "Find a chat opens as a Secondary Sidebar panel with focus in search", i);
b.ok(i && i.groups.length >= 1 && /^(TODAY|PREVIOUS 7 DAYS|OLDER|Today|Previous 7 days|Older)$/.test(i.groups[0]), "conversations are grouped by time", i?.groups);
b.ok(i && /^(Just now|\d+ (min|h|d|mo|y)|Yesterday|\d|[A-Z][a-z]{2} \d)/.test(i.firstMeta), "captions start with the time", i?.firstMeta);
b.ok(i && /^\d+ conversations?$/.test(i.status ?? ""), "the panel states its count", i?.status);
b.ok(await b.ev(`document.querySelector("${F} [data-find-scope=all]")?.getAttribute("aria-checked") === "true" && document.querySelector("${F} [data-find-scope=project]")?.innerText === "Project name 01"`), "scope radiogroup: All Projects by default, the current Project offered");
await shot("find-chat");
// Review M4: newest first inside the Today group (captions "now", "Nm", "Nh" never decrease in age).
const todayAges = await b.ev(`(() => { const g = [...document.querySelectorAll("${F} [role=group]")].find((x) => /today/i.test(x.getAttribute("aria-label") || "")); if (!g) return null;
  return [...g.querySelectorAll("[data-find-chat-row]")].map((r) => { const t = (r.innerText.split("\\n")[1] || "").split(" · ")[0].trim(); const m = t.match(/^(\\d+)(m|h)$/); return t === "now" ? 0 : m ? +m[1] * (m[2] === "h" ? 60 : 1) : null; }); })()`);
b.ok(Array.isArray(todayAges) && todayAges.length >= 2 && todayAges.every((v, i) => v !== null && (i === 0 || v >= todayAges[i - 1])), "Find a chat lists newest first within Today", todayAges);

// 2 · Never-opened chats in other Projects are found and open at their own route.
await typeIn(`${F} input[type=search]`, "Chat name 11");
i = await info();
const first = await b.ev(`document.querySelector("${F} [data-find-chat-row]")?.innerText.replace(/\\n/g, " | ")`);
b.ok(i && i.rows >= 1 && /Chat name 11/.test(first ?? "") && /Project name 04/.test(first ?? "") && /match/.test(i.status ?? ""), "a never-opened chat in another Project is found with a match count", { i, first });
await key("ArrowDown", "ArrowDown", 40);
b.ok(await b.ev(`document.activeElement?.hasAttribute("data-find-chat-row")`), "↓ moves from search into the results");
await key("Enter", "Enter", 13); await sleep(1300);
b.ok(/^\/projects\/project-04\/.*chat/.test(await path()), "Enter opens the chat at its own Project route", await path());

// 3 · Scope: the current Project only.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button, ${S} [data-sidebar-find-chat]`, { scroll: false }); await sleep(600);
await b.ev(`document.querySelector("${F} [data-find-scope=project]")?.click()`); await sleep(400);
const scoped = await b.ev(`[...document.querySelectorAll("${F} [data-find-chat-row]")].map((e) => e.innerText)`);
b.ok(scoped.length > 0 && scoped.every((t) => /Project name 01/.test(t)), "This Project shows only this Project's conversations", scoped.slice(0, 4));
await b.ev(`document.querySelector("${F} [data-find-scope=project]")?.focus()`);
await key("ArrowLeft", "ArrowLeft", 37);
b.ok(await b.ev(`document.querySelector("${F} [data-find-scope=all]")?.getAttribute("aria-checked") === "true" && document.activeElement?.getAttribute("data-find-scope") === "all"`), "arrow keys move the scope selection");
await typeIn(`${F} input[type=search]`, "zzzz-none");
b.ok(/No matching conversations/.test(await b.ev(`document.querySelector("${F}")?.innerText`)), "no match is stated");
await b.click(`${F} [data-find-chat-all]`, { scroll: false }); await sleep(1300);
b.ok((await path()) === "/conversations" && /All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)) && (await panels()).length === 0, "See all opens All conversations at /conversations", await path());

// 4 · ⌘K / Ctrl+K and Esc restoring the previous panel.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-panel-toggle="Dashboards"]`, { scroll: false }); await sleep(600);
await key("k", "KeyK", 75, 4);
b.ok((await panels())[0] === "Find a chat" && (await info())?.focusInSearch, "⌘K opens Find a chat in place of the open panel, focus in search", await panels());
await key("Escape", "Escape", 27);
b.ok((await panels())[0] === "Dashboards", "Esc restores the panel that was open before", await panels());
await key("Escape", "Escape", 27);
await key("k", "KeyK", 75, 2);
b.ok((await panels())[0] === "Find a chat", "Ctrl+K also opens Find a chat", await panels());
await key("Escape", "Escape", 27);
b.ok((await panels()).length === 0 && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-find-chat]")`)), "Esc with no previous panel closes and returns focus to Find a chat");

// 4b · In a chat (rail + auto-opened Chats panel): ⌘K keeps one filled row; Esc brings the Chats panel back
// without moving focus into it (focus returns to Find a chat), and it stays the auto-opened panel.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3200);
await key("k", "KeyK", 75, 4);
const filledFind = await b.ev(`[...document.querySelectorAll("${S} [data-selected], [role=navigation][id$='-rail'] [data-selected]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => (e.getAttribute("aria-label") || e.innerText).split("\\n")[0])`);
b.ok((await panels())[0] === "Find a chat" && filledFind.length === 1, "⌘K in a chat: exactly one filled row (the chat in Find a chat)", filledFind);
await key("Escape", "Escape", 27);
b.ok((await panels())[0] === "Chats" && !(await b.ev(`!!document.activeElement?.closest("[role=navigation][aria-label=Chats]")`)) && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-find-chat]") || document.activeElement?.hasAttribute("data-sidebar-find-chat")`)), "Esc restores the auto-opened Chats panel; focus returns to Find a chat, not into the panel", await b.ev(`document.activeElement?.getAttribute("aria-label")`));

// 5 · Routes.
await b.go("/conversations" + E, 2600);
b.ok((await path()) === "/conversations" && /All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "/conversations loads All conversations");
await b.click(`${S} [data-sidebar-all-projects] > button, ${S} [data-sidebar-all-projects]`, { scroll: false }); await sleep(900);
b.ok((await path()) === "/projects", "All Projects pushes /projects", await path());
await b.ev("history.back()"); await sleep(1200);
b.ok((await path()) === "/conversations" && /All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "Back returns to All conversations", await path());
await b.ev("history.forward()"); await sleep(1200);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "Forward returns to the Projects page", await path());
await b.click(`${S} [aria-label="Home"], ${S} [data-sidebar-row][aria-label^="Home"]`, { scroll: false }); await sleep(900);
b.ok((await path()) === "/", "Home returns to /", await path());
await b.go("/projects/project-02" + E, 2600);
b.ok((await path()) === "/projects/project-02" && (await b.ev(`document.querySelector("${S} [data-sidebar-switcher-name]")?.innerText`)) === "Project name 02", "/projects/:id still opens the Project");
await b.go("/conversations?core-ux=original", 2600);
b.ok(!(await b.ev(`!!document.querySelector("[data-unified-sidebar]")`)) && !(await b.ev(`/All conversations/.test(document.querySelector("h1")?.innerText || "")`)), "Original mode: /conversations is not a route (unchanged routing)", await path());

process.exit(b.done() ? 1 : 0);
