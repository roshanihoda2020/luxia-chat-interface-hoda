// P4-S2 · Project selection (preview variant e), updated for the contextual sidebar: the Projects row opens the
// Projects panel inline (pushes the content, no overlay), the panel is complete (each Project once: Pinned,
// Recently opened, the others A–Z, one ✓ on the current Project), searchable with a count, closes on Esc with focus
// returned, leads to the existing Projects page (the Projects row is then the selected row), and a pick opens the
// Project's Overview (M1). Inside a Project the CURRENT PROJECT identity opens the same panel (the floating quick
// switch is retired). Rewritten for the contextual sidebar (see HANDOFF, "Rewritten tests").
// Usage: node p4s2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9852, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s2-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PANEL = "[role=navigation][aria-label='Projects']";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(350); };
const typeIn = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i?.focus(); if (i) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); } })()`); await b.send("Input.insertText", { text }); await sleep(450); };
const path = () => b.ev("location.pathname");
const panel = () => b.ev(`(() => { const p = document.querySelector("${PANEL}"); if (!p) return null; const r = p.getBoundingClientRect(); const main = document.querySelector("h1")?.getBoundingClientRect();
  const names = [...p.querySelectorAll("[data-switcher-row]")].map((e) => e.getAttribute("aria-label"));
  return { left: Math.round(r.left), width: Math.round(r.width), mainLeft: main ? Math.round(main.left) : null, title: p.getAttribute("aria-label"),
    groups: [...p.querySelectorAll("[role=group]")].map((g) => g.getAttribute("aria-label") + ":" + g.querySelectorAll("[data-switcher-row]").length),
    rows: names.length, unique: new Set(names.map((x) => x.split(",")[0])).size, checks: names.filter((x) => /current Project/.test(x)).length,
    status: p.querySelector("[data-secondary-status]")?.innerText, focusInSearch: document.activeElement === p.querySelector("input[type=search]"),
    page: !!p.querySelector("[data-projects-page]"), newProject: !!p.querySelector("[data-panel-new-project]") }; })()`);
const TOTAL = 48;

// 1 · Home: the Projects row opens the Projects panel inline; the panel is complete.
await b.go("/" + E, 2600);
b.ok((await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project], ${S} [data-sidebar-all-projects]").length`)) === 0, "no shortlist or All Projects row: one Projects row");
const mainBefore = await b.ev(`Math.round(document.querySelector("h1").getBoundingClientRect().left)`);
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(800);
let p = await panel();
b.ok(p && p.left >= 262 && p.mainLeft > mainBefore, "Projects panel opens beside the sidebar and pushes the content (no overlay)", { p, mainBefore });
b.ok(p && p.title === "Projects" && p.focusInSearch, "Projects panel: titled, focus in search", p);
b.ok(p && p.rows === TOTAL && p.unique === TOTAL, "Projects panel lists every Project exactly once", p);
b.ok(p && p.page && p.newProject, "Projects panel: New Project and the full Projects page are offered", p);
b.ok((await b.ev(`document.querySelector("${S} [data-sidebar-projects] > button").getAttribute("aria-expanded")`)) === "true", "the Projects row reports the open panel");
await shot("projects-panel");
await typeIn(`${PANEL} input[type=search]`, "Project name 4");
p = await panel();
b.ok(p && p.rows >= 2 && p.status === `${p.rows} Projects match`, "Projects panel search: every match with a count", p);
await typeIn(`${PANEL} input[type=search]`, "zzz");
b.ok(/No matching Projects/.test(await b.ev(`document.querySelector("${PANEL}").innerText`)), "Projects panel: no match is stated");
await key("Escape", "Escape", 27);
b.ok(!(await panel()) && (await b.ev(`!!document.activeElement?.closest("${S} [data-sidebar-projects]")`)), "Esc closes the panel and returns focus to its trigger");

// 2 · A pick opens the Overview (not the last place) and closes the panel.
await b.go("/projects/project-03/dashboard" + E, 2600);
await b.go("/" + E, 2400);
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(600);
await typeIn(`${PANEL} input[type=search]`, "Project name 03"); await key("ArrowDown", "ArrowDown", 40); await key("Enter", "Enter", 13); await sleep(1400);
b.ok((await path()) === "/projects/project-03" && !(await panel()), "a Projects panel pick opens the Overview (not the last place) and closes the panel", { now: await path() });

// 3 · The full Projects page: from the panel; the Projects row is then the selected row.
await b.go("/" + E, 2400);
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(600);
await b.click(`[data-projects-page]`); await sleep(1300);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "Open Projects page opens the existing Projects page at /projects", await path());
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-projects][data-selected]") !== null`), "the Projects row is the selected row on the Projects page");
await b.go("/projects" + E, 2600);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "/projects loads the Projects page directly");

// 4 · Inside a Project: the identity opens the same panel (no floating quick switch), one ✓, no repeats.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700);
p = await panel();
b.ok(p && p.checks === 1 && (await b.ev(`document.querySelectorAll("[data-quick-project-switch]").length`)) === 0, "the Project identity opens the Projects panel: one ✓, no floating quick switch", p);
b.ok(p && p.rows === p.unique && p.unique === TOTAL, "Projects panel: no repeats across Pinned, Recently opened and the other Projects; every Project once", p);
await shot("identity-panel");
await typeIn(`${PANEL} input[type=search]`, "Project name 04"); await key("ArrowDown", "ArrowDown", 40); await key("Enter", "Enter", 13); await sleep(1400);
b.ok((await path()) === "/projects/project-04" && /Project name 04/.test(await b.ev(`document.querySelector("${S} [data-sidebar-switcher-name]")?.innerText || ""`)), "Enter switches the Project; the identity names it", await path());
process.exit(b.done() ? 1 : 0);
