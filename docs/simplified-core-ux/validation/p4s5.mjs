// P4-S5 · v3.1 rail, phone drawer and keyboard (preview variant e). The skip link is the first stop; ↑/↓
// move between sidebar rows, → opens a row's panel, Shift+F10 opens a row's ⋯ menu; tooltips on hover and
// keyboard focus on the rail; one rail state rule (an open panel makes its icon the unfilled parent); the
// phone drawer is a labelled modal with 44 px targets, panels cover it and close back to it.
// Usage: node p4s5.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9855, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s5-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(400); };
const focused = () => b.ev(`(() => { const a = document.activeElement; return a ? (a.getAttribute("aria-label") || a.innerText || "").split("\\n")[0].trim() : null; })()`);
const panels = () => b.ev(`[...document.querySelectorAll("[role=navigation][id$='-rail']")].map((p) => p.getAttribute("aria-label"))`);

// 1 · Skip link first; it moves focus to the page heading.
await b.go("/projects/project-01" + E, 2600);
// Start the Tab sequence at the top of the document (a temporary focusable placed first in <body>).
await b.ev(`(() => { const s = document.createElement("button"); s.id = "tab-start"; document.body.prepend(s); s.focus(); })()`);
await key("Tab", "Tab", 9);
await b.ev(`document.getElementById("tab-start")?.remove()`);
b.ok((await focused()) === "Skip to content", "the skip link is the first Tab stop", await focused());
await key("Enter", "Enter", 13);
b.ok(await b.ev(`document.activeElement?.tagName === "H1"`), "the skip link moves focus to the page heading", await focused());
b.ok(await b.ev(`document.querySelector("${S}")?.tagName === "NAV" && document.querySelector("${S}").getAttribute("aria-label") === "Main"`), "the sidebar is a labelled navigation region");

// 2 · Keyboard model in the expanded sidebar.
await b.ev(`document.querySelector("${S} [data-sidebar-section=overview] > button").focus()`);
await key("ArrowDown", "ArrowDown", 40);
b.ok(/^Galaxy/.test(await focused()), "↓ moves to the next row", await focused());
await key("ArrowDown", "ArrowDown", 40);
b.ok((await focused()) === "Constellations", "↓ again: Constellations", await focused());
await key("ArrowUp", "ArrowUp", 38);
b.ok(/^Galaxy/.test(await focused()), "↑ moves back", await focused());
await key("ArrowDown", "ArrowDown", 40);
const pathBefore = await b.ev("location.pathname");
await key("ArrowRight", "ArrowRight", 39);
b.ok((await panels())[0] === "Constellations" && (await b.ev("location.pathname")) === pathBefore, "→ opens the row's panel without navigating", await panels());
await key("Escape", "Escape", 27);
b.ok((await panels()).length === 0, "Esc closes it");
// Shift+F10 on a Recent chat row opens its ⋯ menu.
const recentBtn = await b.ev(`!!document.querySelector("${S} [data-sidebar-conversation] > button")`);
if (recentBtn) {
  await b.ev(`document.querySelector("${S} [data-sidebar-conversation] > button").focus()`);
  await key("F10", "F10", 121, 8);
  b.ok(await b.ev(`!!document.querySelector("[data-sidebar-row-menu]")`), "Shift+F10 opens a Recent chat's ⋯ menu");
  await key("Escape", "Escape", 27);
} else b.ok(await b.ev(`!!document.querySelector("${S} [data-sidebar-recent-collapsed]")`), "Recent chats collapsed to one row at this height");

// 3 · Rail at 1100 (returning user): tooltips on hover and focus; one rail state rule.
await b.viewport(1100, 800); await b.go("/projects/project-01" + E, 2600);
b.ok(await b.ev(`document.querySelector("${S}")?.getAttribute("data-unified-sidebar") === "rail"`), "1100: a returning user gets the rail");
await b.ev(`document.querySelector("${S} button[aria-label='Home']").focus()`);
await key("Tab", "Tab", 9); await sleep(500);
b.ok(/Project name 01 · Analyst — Switch Project/.test(await b.ev(`document.querySelector("[data-sidebar-tooltip]")?.innerText ?? ""`)), "rail: keyboard focus on the Project tile shows name, role and Switch Project");
b.ok(await b.ev(`[...document.querySelectorAll("${S} button")].every((e) => e.getAttribute("aria-label"))`), "rail: every icon has an accessible name");
await b.click(`${S} [data-sidebar-section=chats]`, { scroll: false }); await sleep(600);
const chatsIcon = await b.ev(`(() => { const e = document.querySelector("${S} [data-sidebar-section=chats]"); return { expanded: e.getAttribute("aria-expanded"), selected: e.hasAttribute("data-selected"), panels: [...document.querySelectorAll("[role=navigation][id$='-rail']")].map((p) => p.getAttribute("aria-label")) }; })()`);
b.ok(chatsIcon.expanded === "true" && !chatsIcon.selected && chatsIcon.panels[0] === "Chats", "rail: Chats opens its panel; the icon is the unfilled active parent", chatsIcon);
await shot("rail-chats-panel");
await b.ev(`document.querySelector("${S} [data-sidebar-section=overview]").focus()`);
await key("ArrowDown", "ArrowDown", 40);
b.ok(/^Galaxy/.test(await focused()), "rail: ↓ moves between icons", await focused());

// 4 · First-time user at 1100: the expanded sidebar (labels teach the places).
const f = await openBrowser({ port: 9856, outDir: out, user: "user-06", width: 1100, height: 800 });
await f.go("/" + E, 3000);
await f.ev(`[...document.querySelectorAll("button")].find((x) => /Explore on my own/.test(x.innerText))?.click()`); await sleep(600);
b.ok(await f.ev(`document.querySelector("[data-unified-sidebar]")?.getAttribute("data-unified-sidebar") === ""`), "1100: a first-time user keeps the expanded sidebar");
f.done();

// 5 · Phone drawer: labelled modal, 44 px targets, panels cover it and × returns to it.
await b.viewport(390, 844); await b.go("/projects/project-01" + E, 2600);
await b.click("[data-luxia-nav-opener]"); await sleep(800);
b.ok(await b.ev(`!!document.querySelector("[role=dialog][aria-modal=true][aria-label=Navigation] ${S}")`), "phone: the drawer is a labelled modal dialog");
b.ok(await b.ev(`!!document.activeElement?.closest("${S}")`), "phone: focus moves into the drawer");
const small = await b.ev(`[...document.querySelectorAll("${S} button")].filter((e) => e.offsetParent !== null && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44)).map((e) => e.getAttribute("aria-label") || e.innerText)`);
b.ok(small.length === 0, "phone: every control is at least 44 × 44 px", small);
await b.click(`${S} [data-sidebar-panel-toggle="Chats"]`); await sleep(700);
// The panel covers the drawer's navigation (the account footer stays below it, as in the original).
const cover = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Chats]"); const d = document.querySelector("[role=dialog][aria-label=Navigation]"); const nav = document.querySelector("${S}"); if (!p || !d || !nav) return null; const r = p.getBoundingClientRect(), q = d.getBoundingClientRect(), v = nav.getBoundingClientRect(); return { covers: Math.abs(r.left - q.left) < 2 && Math.abs(r.width - q.width) < 2 && r.top <= v.top + 1 && r.bottom >= v.bottom - 1 }; })()`);
b.ok(cover && cover.covers, "phone: the Chats panel covers the drawer's navigation", cover);
await shot("phone-chats-panel");
await b.click(`[aria-label="Close Chats navigation"]`); await sleep(600);
b.ok((await panels()).length === 0 && (await b.ev(`!!document.querySelector("[role=dialog][aria-label=Navigation] ${S}")`)), "phone: closing the panel returns to the drawer");

// 6 · Review M5: on the rail a selected collection is named by its place (with aria-current and its panel state);
// the Find a chat hint names the platform's shortcut and the row exposes aria-keyshortcuts.
await b.viewport(1100, 800); await b.go("/projects/project-01/constellations" + E, 2600);
const railSel = await b.ev(`(() => { const e = document.querySelector("${S}[data-unified-sidebar=rail] [data-sidebar-section=constellations]"); return e ? { name: e.getAttribute("aria-label"), current: e.getAttribute("aria-current"), expanded: e.getAttribute("aria-expanded") } : null; })()`);
b.ok(railSel && railSel.name === "Constellations" && railSel.current === "page" && railSel.expanded === "false", "rail: the selected collection is named by its place and announced as the current page", railSel);
await b.viewport(1440, 900); await b.go("/" + E, 2600);
const mac = await b.ev(`({ hint: document.querySelector("${S} [data-sidebar-find-chat]")?.innerText.replace(/\\s+/g, " ").trim(), keys: document.querySelector("${S} [data-sidebar-find-chat] > button")?.getAttribute("aria-keyshortcuts") })`);
b.ok(/⌘K$/.test(mac.hint) && mac.keys === "Meta+K Control+K", "Find a chat: ⌘K on macOS, aria-keyshortcuts set", mac);
await b.send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", platform: "Win32" });
await b.go("/" + E, 2600);
b.ok(/Ctrl K$/.test(await b.ev(`document.querySelector("${S} [data-sidebar-find-chat]")?.innerText.replace(/\\s+/g, " ").trim()`)), "Find a chat: Ctrl K on Windows");
process.exit(b.done() ? 1 : 0);
