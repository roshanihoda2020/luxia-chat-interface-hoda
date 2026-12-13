// P2-M2 · Finding and switching Projects (preview variant e), updated for the contextual sidebar. The guarantees
// are unchanged: every Project is reachable with the keyboard and a result count, the surface closes without side
// effects and returns focus, Recently opened follows the visit order across a reload, one current row, and phones
// get a full-height surface. Contextual sidebar: the Projects panel is the one Project collection and switcher
// (the Projects row on global pages, the CURRENT PROJECT identity inside a Project). Rewritten in the contextual
// sidebar milestone; each former check is kept and mapped (see HANDOFF, "Rewritten tests").
// Usage: node p2m2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9813, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m2-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PANEL = "[role=navigation][aria-label='Projects']";
const TOTAL = 48; // the test dataset's Projects for user-05
const h1 = () => b.ev(`document.querySelector("h1")?.innerText ?? ""`);
const currentRows = () => b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label") || e.innerText.trim())`);
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, tag: a?.tagName, text: (a?.innerText || a?.getAttribute("aria-label") || "").slice(0, 60) }; })()`);
const keyPress = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const typeInto = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150); await b.send("Input.insertText", { text }); await sleep(450); };
const openPanel = async () => { await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(700); };
const openSwitcher = async () => { await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700); };
const panelProjects = () => b.ev(`[...document.querySelectorAll("${PANEL} [data-switcher-row]")].map((e) => e.getAttribute("aria-label").split(",")[0])`);

// 1 · Home: no Project list in the Primary Sidebar; the Projects row opens the complete collection.
await b.go("/" + E, 2500);
b.ok((await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project], ${S} [data-sidebar-pinned-project], ${S} [data-sidebar-all-projects]").length`)) === 0, "Home: no Project list or shortlist in the Primary Sidebar");
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-projects] > button")?.getAttribute("aria-controls")?.length > 0`), "Home: the Projects row opens the Projects panel (aria-controls)");
await shot("home");

// 2 · The Projects panel: complete (each Project once), keyboard, named for assistive technology.
await openPanel();
const listed = await panelProjects();
b.ok(listed.length === TOTAL && new Set(listed).size === TOTAL, "Find: every Project is listed exactly once (no silent cap, no duplicates)", { listed: listed.length, unique: new Set(listed).size });
b.ok(await b.ev(`document.activeElement === document.querySelector("${PANEL} input[type=search]")`), "Find: focus starts in the search field");
b.ok(await b.ev(`document.querySelector("${PANEL}")?.getAttribute("role") === "navigation" && document.querySelector("${PANEL}")?.getAttribute("aria-label") === "Projects"`), "Find: a named region for assistive technology");
await shot("find-open");
await typeInto(`${PANEL} input[type=search]`, "Project");
const search = await b.ev(`({ status: document.querySelector("${PANEL} [data-secondary-status]")?.innerText, rows: document.querySelectorAll("${PANEL} [data-switcher-row]").length })`);
b.ok(search.rows === TOTAL && search.status === `${search.rows} Projects match`, "Find: all matches with a count line (no 12-result cap)", search);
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
b.ok(!(await b.ev(`!!document.querySelector("${PANEL}")`)) && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-projects]")`)), "Find: Escape closes and returns focus to its trigger", await focusInfo());

// 3 · Switching inside a Project: the CURRENT PROJECT identity opens the same panel (no floating switcher); the
// current Project is marked once; the panel is a resource panel and stays beside the page while the user works;
// Escape returns focus to the identity.
await b.go("/projects/project-01" + E, 2500);
await openSwitcher();
const sw = await b.ev(`({ open: !!document.querySelector("${PANEL}"), floating: document.querySelectorAll("[data-quick-project-switch]").length, current: [...document.querySelectorAll("${PANEL} [data-switcher-row]")].filter((e) => /current Project/.test(e.getAttribute("aria-label"))).length, expanded: document.querySelector("${S} [data-sidebar-switcher]")?.getAttribute("aria-expanded") })`);
b.ok(sw.open && sw.floating === 0 && sw.current === 1 && sw.expanded === "true", "switching: the identity opens the Projects panel, current Project marked once, no floating switcher", sw);
await b.ev(`document.querySelector("h1")?.click()`); await sleep(600);
b.ok(await b.ev(`!!document.querySelector("${PANEL}")`), "switching: the Projects panel stays open beside the page (resource-panel rule)");
await keyPress("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${PANEL}")`)) && (await b.ev(`document.activeElement?.hasAttribute("data-sidebar-switcher")`)), "switching: Escape closes and returns focus to the Project identity", await focusInfo());

// 4 · The Galaxy page marks the Project's Galaxy row (one rule for every Project page).
await b.go("/projects/project-01/galaxy" + E, 2500);
const gcur = await currentRows();
b.ok(gcur.length <= 1 && (gcur.length === 0 || await b.ev(`!!document.querySelector("${S} [data-sidebar-section=galaxy][aria-current=page], ${S} [data-sidebar-section=galaxy] [aria-current=page]")`)), "Galaxy page: at most one current row in the sidebar, and it is the Galaxy", gcur);
b.ok(await b.ev(`document.querySelectorAll("${S} [data-sidebar-browse]").length === 0`), "no section search buttons in the sidebar");

// 5 · Back/Forward: the identity follows the page; no Project rows are inserted.
await b.go("/" + E, 2500);
await openPanel(); await typeInto(`${PANEL} input[type=search]`, "Project name 41"); await keyPress("ArrowDown", "ArrowDown", 40); await keyPress("Enter", "Enter", 13); await sleep(1300);
await b.ev("history.back()"); await sleep(1500);
await b.ev("history.forward()"); await sleep(1500);
b.ok((await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project], ${S} [data-sidebar-pinned-project]").length`)) === 0 && /Project name 41/.test(await b.ev(`document.querySelector("${S} [data-sidebar-switcher-name]")?.innerText ?? ""`)), "Back/Forward: the identity names the page's Project; no rows inserted");

// 6 · Recently opened (Projects panel) follows the visit order across a reload; Recent Activity lists it too.
await b.go("/projects/project-02" + E, 2500);
await openSwitcher();
const groupNames = (label) => b.ev(`[...([...document.querySelectorAll("${PANEL} [role=group]")].find((g) => g.getAttribute("aria-label") === ${JSON.stringify(label)})?.querySelectorAll("[data-switcher-row]") ?? [])].map((e) => e.getAttribute("aria-label").split(",")[0])`);
const recentGroup = await groupNames("Recently opened");
const pinned = await groupNames("Pinned");
await keyPress("Escape", "Escape", 27);
const expected = ["Project name 02", "Project name 41"].filter((name) => !pinned.includes(name));
b.ok(JSON.stringify(recentGroup.slice(0, expected.length)) === JSON.stringify(expected), "Recently opened: the visit order, persisted across a reload (pinned Projects stay in Pinned)", { recentGroup, expected });
await b.go("/" + E, 2500);
b.ok((await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].map((e) => e.getAttribute("data-sidebar-activity"))`)).includes("project:project-41"), "Recent Activity includes the recently opened Project");

// 7 · Phone drawer: the Projects panel covers the drawer (full height) with the same groups, from the Projects row
// and from the Project identity.
await b.viewport(390, 844); await sleep(800);
await b.go("/" + E, 2500);
await b.click("[data-luxia-nav-opener]"); await sleep(700);
await b.click(`${S} [data-sidebar-projects] > button`); await sleep(700);
const sheetInfo = () => b.ev(`(() => { const p = document.querySelector("${PANEL}"); if (!p) return null; const r = p.getBoundingClientRect(); const d = document.querySelector("${S}")?.closest("aside")?.getBoundingClientRect(); return { h: Math.round(r.height), drawerW: Math.round(d?.width ?? 0), w: Math.round(r.width), groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.textContent.trim()) }; })()`);
const sheet = await sheetInfo();
b.ok(sheet && sheet.groups.some((g) => /^Pinned$/i.test(g)) && sheet.h >= 844 - 120 && sheet.w >= sheet.drawerW - 2, "phone: the Projects panel covers the drawer with the same groups", sheet);
await shot("phone-find");
await b.go("/projects/project-01" + E, 2500);
await b.click("[data-luxia-nav-opener]"); await sleep(700);
await b.click(`${S} [data-sidebar-switcher]`); await sleep(700);
const sheet2 = await sheetInfo();
b.ok(sheet2 && sheet2.h >= 844 - 120 && sheet2.w >= sheet2.drawerW - 2, "phone: the Project identity opens the same full-height Projects panel", sheet2);
await shot("phone-switch");

process.exit(b.done() ? 1 : 0);
