// P4-S2 · v3.1 Project selection (preview variant e): the Your Projects shortlist, All Projects (label opens
// the existing Projects page at /projects, › opens the original Projects panel inline), the dark quick switch
// under the PROJECT header (searches every Project, top matches, "See all N matches" hands the query to the
// panel, Browse all Projects, ✓ on the current Project, Esc returns focus, an outside press is consumed), and
// a pick from the panel opens the Project's Overview.
// Usage: node p4s2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9852, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s2-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const Q = "[data-quick-project-switch]";
const PANEL = "[role=navigation][aria-label='Projects']";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(350); };
const typeIn = async (sel, text) => { await b.ev(`document.querySelector(${JSON.stringify(sel)})?.focus()`); await b.send("Input.insertText", { text }); await sleep(450); };
const press = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(60); } await sleep(900); };
const path = () => b.ev("location.pathname");
const panel = () => b.ev(`(() => { const p = document.querySelector("${PANEL}"); if (!p) return null; const r = p.getBoundingClientRect(); const main = document.querySelector("h1")?.getBoundingClientRect();
  return { left: Math.round(r.left), width: Math.round(r.width), mainLeft: main ? Math.round(main.left) : null, count: p.querySelector("[data-panel-count]")?.innerText, scope: p.querySelector("[data-panel-scope]")?.innerText,
    groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.innerText.trim()), rows: p.querySelectorAll("[data-switcher-row]").length,
    query: p.querySelector("input[type=search]")?.value, status: p.querySelector("[data-secondary-status]")?.innerText, focusInSearch: document.activeElement === p.querySelector("input[type=search]") }; })()`);
const total = await (async () => 48)();

// 1 · Home: shortlist and All Projects.
await b.go("/" + E, 2600);
const short = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-shortlist-project]")].map((e) => e.getAttribute("data-sidebar-shortlist-project"))`);
b.ok(short.length >= 1 && short.length <= 5 && new Set(short).size === short.length, "Your Projects: up to five distinct Projects", short);
await b.click(`${S} [data-sidebar-shortlist-project="${short[0]}"] button, ${S} [data-sidebar-shortlist-project="${short[0]}"]`, { scroll: false }); await sleep(900);
b.ok((await path()).startsWith(`/projects/${short[0]}`), "a shortlist row opens its Project", await path());
await b.go("/" + E, 2600);
await b.click(`${S} [data-sidebar-all-projects] > button, ${S} [data-sidebar-all-projects]`, { scroll: false }); await sleep(900);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "All Projects (label) opens the existing Projects page at /projects", await path());
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-all-projects] [data-selected], ${S} [data-sidebar-all-projects][data-selected]") !== null`), "All Projects is the selected row on the Projects page");
await b.go("/projects" + E, 2600);
b.ok((await path()) === "/projects" && /Projects/.test(await b.ev(`document.querySelector("h1")?.innerText || ""`)), "/projects loads the Projects page directly");

// 2 · All Projects › opens the original Projects panel inline.
await b.go("/" + E, 2600);
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(800);
let p = await panel();
b.ok(p && p.width === 280 && p.mainLeft !== null && p.mainLeft >= p.left + p.width - 1, "Projects panel opens beside the sidebar and pushes the content (no overlay)", p);
b.ok(p && p.count === `· ${total}` && /member/.test(p.scope ?? "") && p.focusInSearch, "Projects panel: title, count, scope line, focus in search", p);
b.ok(p && p.groups.some((g) => /All Projects/i.test(g)) && p.rows >= total, "Projects panel lists every Project (A–Z group)", p);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]")?.getAttribute("aria-expanded") === "true"`), "the › toggle reports the open panel");
await shot("projects-panel");
await typeIn(`${PANEL} input[type=search]`, "Project name 3");
p = await panel();
b.ok(p && p.rows >= 10 && p.status === `${p.rows} Projects match`, "Projects panel search: every match with a count", p);
await typeIn(`${PANEL} input[type=search]`, "zzzz");
b.ok(/No matching Projects/.test(await b.ev(`document.querySelector("${PANEL}")?.innerText`)), "Projects panel: no match is stated");
await key("Escape", "Escape", 27);
b.ok(!(await panel()) && (await b.ev(`!!document.activeElement?.closest("[data-sidebar-all-projects]")`)), "Esc closes the panel and returns focus to its trigger");

// 3 · A pick from the Projects panel opens that Project's Overview (owner decision 13 Dec: never the last place).
await b.go("/projects/project-03" + E, 2600);
await b.click(`${S} [data-sidebar-section=dashboard] > button, ${S} [data-sidebar-section=dashboard]`, { scroll: false }); await sleep(900);
const left = await path();
await b.go("/" + E, 2600);
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(700);
await typeIn(`${PANEL} input[type=search]`, "Project name 03");
await b.click(`${PANEL} [data-switcher-row]`, { scroll: false }); await sleep(1200);
b.ok(/dashboard/.test(left) && (await path()) === "/projects/project-03" && !(await panel()), "a Projects panel pick opens the Overview (not the last place) and closes the panel", { left, now: await path() });

// 4 · Quick switch under the PROJECT header.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700);
const q = await b.ev(`(() => { const p = document.querySelector("${Q}"); if (!p) return null; const r = p.getBoundingClientRect(); const s = getComputedStyle(p);
  return { width: Math.round(r.width), left: Math.round(r.left), bg: s.backgroundImage, groups: [...p.querySelectorAll("[cmdk-group-heading]")].map((g) => g.textContent.trim()),
    items: p.querySelectorAll("[data-finder-item]").length, current: [...p.querySelectorAll("[data-finder-item][aria-current]")].map((e) => e.innerText.split("\\n")[0]),
    footers: [...p.querySelectorAll("[data-finder-footer]")].map((e) => e.innerText.replace(/\\n/g, " ").trim()), focus: document.activeElement?.hasAttribute("data-finder-input") }; })()`);
b.ok(q && q.width === 264 && q.left < 280 && /#110B24|rgb\(17, 11, 36\)|gradient/.test(q.bg), "quick switch: dark, 264 px, inside the sidebar width", q);
b.ok(q && q.focus && q.groups.includes("Recently opened") && q.items <= 8, "quick switch: focus in search, Recently opened, never longer than 8 rows", q);
b.ok(q && q.current.includes("Project name 01"), "quick switch: ✓ on the current Project", q?.current);
b.ok(q && q.footers.some((f) => f === `Browse all Projects ${total}`), "quick switch: Browse all Projects with the count", q?.footers);
await shot("quick-switch");
await typeIn(`${Q} [data-finder-input]`, "Project name 2");
const res = await b.ev(`({ heading: document.querySelector("${Q} [cmdk-group-heading]")?.textContent.trim(), items: document.querySelectorAll("${Q} [data-finder-item]").length, all: document.querySelector("${Q} [data-finder-footer=all]")?.innerText.trim(), status: document.querySelector("${Q} [data-finder-status]")?.innerText })`);
const m = Number((res.status ?? "").match(/^(\d+)/)?.[1] ?? 0);
b.ok(m > 8 && res.items === 8 && res.heading === `Top matches · ${m}` && res.all === `See all ${m} matches`, "quick switch searches every Project: top 8 then See all N matches", res);
await b.ev(`document.querySelector("${Q} [data-finder-footer=all]")?.click()`); await sleep(900);
p = await panel();
b.ok(!(await b.ev(`!!document.querySelector("${Q}")`)) && p && p.query === "Project name 2" && p.rows === m, "See all hands the query to the Projects panel", p);
await shot("see-all-in-panel");
await key("Escape", "Escape", 27);

// 5 · Dismissal: Esc returns focus to the header; an outside press never activates the page.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
await key("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${Q}")`)) && (await b.ev(`document.activeElement?.hasAttribute("data-sidebar-switcher")`)), "Esc closes the quick switch and returns focus to the PROJECT header");
const link = await b.ev(`(() => { const a = [...document.querySelectorAll("a, button")].filter((e) => !e.closest("aside")).find((e) => /Chat name 01/.test(e.innerText)); if (!a) return null; const r = a.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
if (link) await press(link.x, link.y);
b.ok(link && !(await b.ev(`!!document.querySelector("${Q}")`)) && (await path()) === "/projects/project-01", "an outside press on a page link only closes the quick switch", { link, path: await path() });
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
await typeIn(`${Q} [data-finder-input]`, "Project name 07");
await key("Enter", "Enter", 13); await sleep(1300);
b.ok((await path()).startsWith("/projects/project-07") && (await b.ev(`document.querySelector("${S} [data-sidebar-switcher-name]")?.innerText`)) === "Project name 07", "Enter switches the Project; the header names it", await path());
b.ok(await b.ev(`document.activeElement && document.activeElement !== document.body`), "focus is not left on <body> after a switch");

// 6 · Review M2: inside Project 02 (pinned and recently opened) the Projects panel lists it once in the short
// groups, with one ✓; All Projects A–Z stays complete.
await b.go("/projects/project-02" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(500);
await b.ev(`document.querySelector("${Q} [data-finder-footer=all]")?.click()`); await sleep(800);
const r2 = await b.ev(`(() => { const groups = [...document.querySelectorAll("${PANEL} [role=group]")].map((g) => ({ label: g.getAttribute("aria-label"), rows: [...g.querySelectorAll("[data-switcher-row]")].map((r) => r.innerText.split("\\n")[0]) }));
  const short = groups.filter((g) => !/All Projects/i.test(g.label)).flatMap((g) => g.rows);
  return { groups: groups.map((g) => g.label + ":" + g.rows.length), dupes: short.filter((x, i) => short.indexOf(x) !== i), checks: document.querySelectorAll("${PANEL} [data-switcher-row] svg.lucide-check").length,
    current: document.querySelectorAll("${PANEL} [data-switcher-row][aria-current]").length, az: groups.find((g) => /All Projects/i.test(g.label))?.rows.length }; })()`);
b.ok(r2.dupes.length === 0 && r2.checks === 1 && r2.az === total, "Projects panel: no repeats in the short groups, one ✓, A–Z complete", r2);
await b.ev(`document.querySelector("[aria-label='Close Projects navigation']")?.click()`); await sleep(300);
process.exit(b.done() ? 1 : 0);
