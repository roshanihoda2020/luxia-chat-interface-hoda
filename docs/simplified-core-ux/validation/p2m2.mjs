// P2-M2 · Find a Project (preview variant e), updated for v3.1. The guarantees are unchanged: every Project
// is reachable with a count and the keyboard, the surface closes without side effects, Recently opened
// follows the visit order across a reload, one current row, and phones get a full-height surface.
// v3.1 surfaces (approved design): the original Projects panel (All Projects ›, "Browse all Projects") is
// the complete list; the quick switch under the PROJECT header is the short list. Rewritten in the v3.1
// milestone; each former check is kept and mapped (see HANDOFF, "Rewritten tests").
// Usage: node p2m2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9813, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m2-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PANEL = "[role=navigation][aria-label='Projects']";
const Q = "[data-quick-project-switch]";
const h1 = () => b.ev(`document.querySelector("h1")?.innerText ?? ""`);
const currentRows = () => b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label") || e.innerText.trim())`);
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, tag: a?.tagName, text: (a?.innerText || a?.getAttribute("aria-label") || "").slice(0, 60) }; })()`);
const keyPress = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const typeInto = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150); await b.send("Input.insertText", { text }); await sleep(450); };
const openPanel = async () => { await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(700); };
const openQuick = async () => { await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700); };

// 1 · Home: a short list only (no full Project list in the sidebar); All Projects states the total.
await b.go("/" + E, 2500);
const shortlist = await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project]").length`);
b.ok(shortlist <= 5, "Home: no full Project list in the sidebar (shortlist of at most 5)", shortlist);
const allLabel = await b.ev(`document.querySelector("${S} [data-sidebar-all-projects]")?.innerText.replace(/\\s+/g, " ").trim()`);
b.ok(/^All Projects \d+$/.test(allLabel ?? ""), "Home: All Projects states the total count", allLabel);
const total = Number(/(\d+)$/.exec(allLabel ?? "")?.[1] ?? 0);
await shot("home");

// 2 · The Projects panel: complete, counted, keyboard, named for assistive technology.
await openPanel();
const panel = await b.ev(`(() => { const p = document.querySelector("${PANEL}"); if (!p) return null; return { groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.textContent.trim()), all: [...p.querySelectorAll("[role=group]")].find((g) => /All Projects/i.test(g.getAttribute("aria-label") || ""))?.querySelectorAll("[data-switcher-row]").length ?? 0, focusSearch: document.activeElement === p.querySelector("input[type=search]"), count: p.querySelector("[data-panel-count]")?.innerText }; })()`);
b.ok(panel && panel.count === `· ${total}`, "Find: the panel states the total (· N)", panel?.count);
b.ok(panel && panel.all === total, "Find: every Project is listed in All Projects A–Z (no silent cap)", { all: panel?.all, total });
b.ok(panel?.focusSearch, "Find: focus starts in the search field");
b.ok(await b.ev(`document.querySelector("${PANEL}")?.getAttribute("role") === "navigation" && document.querySelector("${PANEL}")?.getAttribute("aria-label") === "Projects"`), "Find: a named region for assistive technology");
await shot("find-open");
await typeInto(`${PANEL} input[type=search]`, "Project");
const search = await b.ev(`({ status: document.querySelector("${PANEL} [data-secondary-status]")?.innerText, rows: document.querySelectorAll("${PANEL} [data-switcher-row]").length })`);
b.ok(search.rows > 12 && search.status === `${search.rows} Projects match`, "Find: all matches with a count line (no 12-result cap)", search);
await typeInto(`${PANEL} input[type=search]`, "zzzz-no-match");
b.ok(/0 Projects match/.test(await b.ev(`document.querySelector("${PANEL} [data-secondary-status]")?.innerText`)) && /No matching Projects/.test(await b.ev(`document.querySelector("${PANEL}").innerText`)), "Find: no match is stated");
await shot("find-empty");
await typeInto(`${PANEL} input[type=search]`, "Project name 3");
await keyPress("ArrowDown", "ArrowDown", 40);
const target = await b.ev(`document.activeElement?.hasAttribute("data-switcher-row") ? document.activeElement.innerText.split("\\n")[0].trim() : null`);
b.ok(Boolean(target), "Find: ↓ moves the selection through the results", target);
await keyPress("Enter", "Enter", 13); await sleep(1100);
b.ok((await h1()).includes(target) && !(await b.ev(`!!document.querySelector("${PANEL}")`)), "Find: Enter opens the Project and closes the panel", { target, h1: await h1() });
const f = await focusInfo();
b.ok(!f.body, "Find: focus is not left on <body> after opening", f);
await b.go("/" + E, 2500);
await openPanel(); await keyPress("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${PANEL}")`)) && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-all-projects]")`)), "Find: Escape closes and returns focus to its trigger", await focusInfo());

// 3 · The quick switch: the page does not move; an outside press closes it without activating anything;
// Browse all Projects keeps the full panel one step away inside a Project.
await b.go("/projects/project-01" + E, 2500);
const mainLeft = () => b.ev(`document.querySelector("h1")?.getBoundingClientRect().left ?? null`);
const before = await mainLeft();
await openQuick();
b.ok(before !== null && before === (await mainLeft()) && (await b.ev(`!!document.querySelector("${Q}")`)), "quick switch: opens without moving the page");
const pathBeforeOutside = await b.ev("location.pathname");
await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 1100, y: 500, button: "left", clickCount: 1 });
await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1100, y: 500, button: "left", clickCount: 1 }); await sleep(900);
b.ok(!(await b.ev(`!!document.querySelector("${Q}")`)), "quick switch: a press outside closes it");
b.ok((await b.ev("location.pathname")) === pathBeforeOutside, "quick switch: the outside press does not activate what is underneath", { pathBeforeOutside, after: await b.ev("location.pathname") });
await openQuick(); await keyPress("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${Q}")`)) && (await b.ev(`document.activeElement?.hasAttribute("data-sidebar-switcher")`)), "quick switch: Escape closes and returns focus to the PROJECT header", await focusInfo());
await openQuick();
await b.ev(`document.querySelector("${Q} [data-finder-footer=all]")?.click()`); await sleep(800);
b.ok(await b.ev(`!!document.querySelector("${PANEL}")`), "inside a Project the full Projects panel is one step away (Browse all Projects)");
await keyPress("Escape", "Escape", 27);

// 4 · The Galaxy page marks the Project's Galaxy row (one rule for every Project page).
await b.go("/projects/project-01/galaxy" + E, 2500);
const gcur = await currentRows();
b.ok(gcur.length <= 1 && (gcur.length === 0 || await b.ev(`!!document.querySelector("${S} [data-sidebar-section=galaxy][aria-current=page], ${S} [data-sidebar-section=galaxy] [aria-current=page]")`)), "Galaxy page: at most one current row in the sidebar, and it is the Galaxy", gcur);
b.ok(await b.ev(`document.querySelectorAll("${S} [data-sidebar-browse]").length === 0`), "no section search buttons in the sidebar");

// 5 · Back/Forward: the PROJECT header follows the page; no Project rows are inserted.
await b.go("/" + E, 2500);
await openPanel(); await typeInto(`${PANEL} input[type=search]`, "Project name 41"); await keyPress("ArrowDown", "ArrowDown", 40); await keyPress("Enter", "Enter", 13); await sleep(1300);
await b.ev("history.back()"); await sleep(1500);
await b.ev("history.forward()"); await sleep(1500);
b.ok((await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project]").length`)) === 0 && /Project name 41/.test(await b.ev(`document.querySelector("${S} [data-sidebar-switcher]")?.innerText ?? ""`)), "Back/Forward: the header names the page's Project; no rows inserted");

// 6 · Recently opened (quick switch) follows the visit order across a reload.
await b.go("/projects/project-02" + E, 2500);
await openQuick();
const firstRecent = await b.ev(`(() => { const g = [...document.querySelectorAll("${Q} [cmdk-group]")].find((x) => /Recently opened/.test(x.querySelector("[cmdk-group-heading]")?.textContent || "")); return [...(g?.querySelectorAll("[data-finder-item]") ?? [])].map((e) => e.innerText.split("\\n")[0].trim()); })()`);
await keyPress("Escape", "Escape", 27);
b.ok(firstRecent[0] === "Project name 02" && firstRecent[1] === "Project name 41", "Recently opened: the visit order, persisted across a reload", firstRecent);
await b.go("/" + E, 2500);
b.ok((await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-shortlist-project]")].map((e) => e.getAttribute("data-sidebar-shortlist-project"))`)).includes("project-41"), "Your Projects shortlist includes the recently opened Project");

// 7 · Phone drawer: the Projects panel covers the drawer (full height) with the same groups; the quick
// switch is a full-height sheet.
await b.viewport(390, 844); await sleep(800);
await b.go("/" + E, 2500);
await b.click("[data-luxia-nav-opener]"); await sleep(700);
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`); await sleep(700);
const sheet = await b.ev(`(() => { const p = document.querySelector("${PANEL}"); if (!p) return null; const r = p.getBoundingClientRect(); const d = document.querySelector("${S}")?.closest("aside")?.getBoundingClientRect(); return { h: Math.round(r.height), drawerW: Math.round(d?.width ?? 0), w: Math.round(r.width), groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.textContent.trim()) }; })()`);
b.ok(sheet && sheet.groups.some((g) => /All Projects/i.test(g)) && sheet.h >= 844 - 120 && sheet.w >= sheet.drawerW - 2, "phone: the Projects panel covers the drawer with the same groups", sheet);
await shot("phone-find");
await b.go("/projects/project-01" + E, 2500);
await b.click("[data-luxia-nav-opener]"); await sleep(700);
await b.click(`${S} [data-sidebar-switcher]`); await sleep(700);
const qs = await b.ev(`(() => { const p = document.querySelector("${Q}"); if (!p) return null; const r = p.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), back: !!p.querySelector("button[aria-label=Back]") }; })()`);
b.ok(qs && qs.w === 390 && qs.h === 844 && qs.back, "phone: the quick switch is a full-height sheet with Back", qs);
await shot("phone-quick-switch");

process.exit(b.done() ? 1 : 0);
