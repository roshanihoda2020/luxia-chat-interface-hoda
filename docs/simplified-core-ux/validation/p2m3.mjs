// P2-M3 · Sidebar visual quality and rail (preview variant e), updated for v3.1 (approved visual system):
// one weight rule (idle rows 500, the current row and its parents 600), one icon set (normalised Luxia
// artwork, lucide at the same 1.9 line weight) in one 18 px box, 2 px between rows, a rail with the same
// places as the expanded sidebar (no Recent or More menus; Organization is a menu) with design-system
// tooltips on hover and focus, and a rail that follows the window across 1280 px until the user chooses.
// First-time users keep the expanded sidebar at 1024–1279 (v3.1).
// Usage: node p2m3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9815, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); };

// 1 · Weights: idle rows 500; the current row and its parents (the PROJECT header) 600.
// (A Project page: in a chat at ≥1200 px the original default layout shows the rail.)
await b.go("/projects/project-01/dashboard" + E, 2500);
const weights = await b.ev(`(() => {
  const rows = [...document.querySelectorAll("${S} [data-sidebar-row] .luxia-type-nav-item")];
  const of = (el) => Number(getComputedStyle(el).fontWeight);
  const current = document.querySelector("${S} [aria-current=page] .luxia-type-nav-item");
  const project = document.querySelector("${S} [data-sidebar-switcher-name]");
  // New chat is an action, emphasised on purpose (contextual sidebar); it is not an idle destination row.
  const idle = rows.filter((el) => !el.closest("[data-selected]") && !el.closest("[data-guide=sidebar-new-chat]") && el.style.color !== "white" && !/0\.95/.test(el.style.color));
  return { current: current ? of(current) : null, currentLabel: current?.innerText, project: project ? of(project) : null, idle: [...new Set(idle.map(of))] };
})()`);
b.ok(weights.current === 600 && weights.currentLabel === "Dashboards" && weights.project === 600, "current row and its Project: 600", weights);
b.ok(weights.idle.length === 1 && weights.idle[0] === 500, "idle rows: 500 (lighter than the current path)", weights);

// 2 · One icon system: Luxia icons from the sidebar set; lucide icons at one stroke.
const icons = await b.ev(`(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const masks = [...document.querySelectorAll("${S} [data-sidebar-row] span[style*='mask']")].filter(vis).map((e) => decodeURIComponent(e.style.maskImage || e.style.webkitMaskImage));
  const strokes = [...document.querySelectorAll("${S} [data-sidebar-row] > button:not([data-sidebar-disclosure]):not([data-sidebar-browse]):not([data-sidebar-panel-toggle]) svg.lucide")].filter(vis).filter((e) => !e.closest("[data-sidebar-panel-mark]")).map((e) => e.getAttribute("stroke-width"));
  const boxes = [...document.querySelectorAll("${S} [data-sidebar-row] > button > span[aria-hidden]:first-child, ${S} [data-sidebar-row] > button > span.relative:first-child")].filter(vis).map((e) => Math.round(e.getBoundingClientRect().width));
  return { masks: masks.length, sidebarSet: masks.filter((m) => /stroke-width=.(1.85|1.7)./.test(m) || m.includes("/sidebar/")).length, strokes: [...new Set(strokes)], boxes: [...new Set(boxes)] };
})()`);
b.ok(icons.masks > 0 && icons.sidebarSet === icons.masks, "Luxia icons come from the normalised sidebar set", icons);
b.ok(icons.strokes.length > 0 && icons.strokes.every((s) => s === "1.9"), "lucide navigation icons share one stroke (1.9; chevron controls excluded)", icons.strokes);
b.ok(icons.boxes.length === 1 && icons.boxes[0] === 18, "every row icon sits in the same 18 px box", icons.boxes);

// 3 · 2 px between rows.
const gaps = await b.ev(`(() => { const rows = [...document.querySelectorAll("${S} [data-sidebar-project-pages] [data-sidebar-row]")].filter((r) => r.offsetParent); const g = []; for (let i = 1; i < rows.length; i++) g.push(Math.round(rows[i].getBoundingClientRect().top - rows[i - 1].getBoundingClientRect().bottom)); return [...new Set(g)]; })()`);
b.ok(gaps.length === 1 && gaps[0] === 2, "rows are 2 px apart", gaps);
await shot("full-1440-project");

// 4 · Rail at 1100 (no stored choice): the window decides; the rail carries the same places.
await b.go("/chats/chat-01" + E, 2500);
await b.viewport(1100, 800); await sleep(900);
const rail = await b.ev(`(() => { const r = document.querySelector("[data-unified-sidebar=rail]"); return r ? { buttons: r.querySelectorAll(":scope > [data-sidebar-row], :scope > button, :scope > span > button").length, menus: [...r.querySelectorAll("[data-sidebar-rail-menu]")].map((e) => e.getAttribute("data-sidebar-rail-menu")) } : null; })()`);
b.ok(rail !== null, "below 1280 with no stored choice: the rail is shown", rail);
const railRows = await b.ev(`document.querySelectorAll("[data-unified-sidebar=rail] [data-sidebar-row]").length`);
b.ok(railRows <= 16, "the rail has at most 16 icons inside a Project (3 top, 8 pages, Data Sources, Tools, Explore, Organization)", railRows);
b.ok(rail && rail.menus.length === 0 && await b.ev(`!!document.querySelector("[data-unified-sidebar=rail] [data-sidebar-organization]")`), "no rail menus: Organization is a rail icon that opens its panel (owner, 13 Dec 2026)", rail?.menus);
await shot("rail-1100");
// One highlighted row across the rail and its open panel (the Chats panel opened in the chat at 1440 stays open).
const hi = await b.ev(`[...document.querySelectorAll("[data-unified-sidebar=rail] [data-selected], [role=navigation][id$='-rail'] [data-selected]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute("aria-label") || e.innerText.split("\\n")[0])`);
b.ok(hi.length === 1, "rail: exactly one highlighted row on a chat page (rail and panel together)", hi);
b.ok(await b.ev(`(() => { const r = document.querySelector("[data-unified-sidebar=rail] [data-sidebar-organization] > button") ?? document.querySelector("[data-unified-sidebar=rail] button[data-sidebar-organization]"); return r?.getAttribute("aria-expanded") === "false" && Boolean(r?.getAttribute("aria-controls")); })()`), "rail: Organization declares the panel it opens (aria-expanded, aria-controls)");

// 5 · Tooltips on keyboard focus (design-system tooltip, not a native title).
// Contextual sidebar: Home, New chat, Search, then the Project identity.
await b.ev(`document.querySelector("[data-unified-sidebar=rail] [data-sidebar-search]").focus()`);
await key("Tab", "Tab", 9); await sleep(700);
const tip = await b.ev(`[...document.querySelectorAll("[data-slot=tooltip-content]")].map((t) => t.innerText.trim())`);
b.ok(tip.some((t) => /Switch Project$/.test(t)), "rail: keyboard focus on the Project tile shows its tooltip (the Project name)", tip);
b.ok(!(await b.ev(`!!document.querySelector("[data-unified-sidebar=rail] button[title]")`)), "rail: no native title tooltips");
await shot("rail-tooltip");

// 6 · Recent conversations from the rail: Search lists them newest first, then the All chats page; choosing one
// opens it. (Contextual sidebar: Search is the rail's conversation list.)
await b.click("[data-unified-sidebar=rail] [data-sidebar-search]"); await sleep(700);
const recent = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label='Search'] [data-find-chat-row], [role=navigation][aria-label='Search'] [data-find-chat-all]")].map((i) => i.innerText.trim().split("\\n")[0])`);
b.ok(recent.length >= 2 && /^(See|View) all chats$/.test(recent[recent.length - 1]), "rail Search: recent conversations, then All chats", recent.slice(-3));
await shot("rail-search");
await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label='Search'] [data-find-chat-row]")].find((i) => /^Chat name 02\\n/.test(i.innerText))?.click()`); await sleep(1400);
b.ok(/chat-02/.test(await b.ev("location.pathname")), "rail Search: choosing a chat opens it", await b.ev("location.pathname"));

// 7 · Organization panel from the rail.
await b.ev(`(document.querySelector("[data-unified-sidebar=rail] [data-sidebar-organization] > button") ?? document.querySelector("[data-unified-sidebar=rail] button[data-sidebar-organization]")).click()`); await sleep(700);
const org = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Organization] [data-organization-row]")].map((i) => i.innerText.trim())`);
b.ok(org.includes("Users") && org.includes("Access Levels"), "Organization panel from the rail: Users and Access Levels", org);
await key("Escape", "Escape", 27); await sleep(400);

// 8 · The rail's Project tile opens the same Projects panel as the CURRENT PROJECT identity.
await b.click("[data-unified-sidebar=rail] [data-sidebar-switcher]"); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[role=navigation][aria-label='Projects'] [data-switcher-row]")`), "rail: the Project tile opens the Projects panel");
await key("Escape", "Escape", 27); await sleep(400);

// 9 · D21: back above 1280 the full sidebar returns (no choice stored); after a manual choice the window no longer decides.
// (On a Project page: in a chat the original default layout keeps the rail at ≥1200 px.)
await b.go("/projects/project-01" + E, 2500);
await b.viewport(1440, 900); await sleep(900);
b.ok(await b.ev(`!!document.querySelector("[data-unified-sidebar='']")`), "above 1280 again: the full sidebar returns");
b.ok(await b.ev(`localStorage.getItem("luxia-left-nav-collapsed") === null`), "no choice was stored by the automatic change");
await b.click("[aria-label='Collapse sidebar'], [aria-label='Collapse navigation'], [data-sidebar-collapse-toggle]"); await sleep(700);
const afterManual = await b.ev(`!!document.querySelector("[data-unified-sidebar=rail]")`);
await b.viewport(1500, 900); await sleep(700);
const stillRail = await b.ev(`!!document.querySelector("[data-unified-sidebar=rail]")`);
b.ok(afterManual && stillRail, "after the user collapses it, resizing keeps the user's choice", { afterManual, stillRail });

// 10 · First-time user at 1100: v3.1 keeps the expanded sidebar (its labels teach the places), with
// Create your first Project and no empty Project header or Recent chats.
const f = await openBrowser({ port: 9819, outDir: out, user: "user-06", width: 1100, height: 800 });
await f.go("/" + E, 3000);
await f.ev(`[...document.querySelectorAll("button")].find((x)=>/Explore on my own/.test(x.innerText))?.click()`); await sleep(600);
const ft = await f.ev(`(() => { const r = document.querySelector("[data-unified-sidebar='']"); return r ? { rail: !!document.querySelector("[data-unified-sidebar=rail]"), find: !!r.querySelector("[data-sidebar-find-project]"), create: !!r.querySelector("[data-sidebar-create-first-project]"), recent: !!r.querySelector("[data-sidebar-recent]") } : null; })()`);
b.ok(ft && !ft.rail && !ft.find && ft.create && !ft.recent, "first-time at 1100: expanded sidebar with Create your first Project; no empty header or Recent", ft);
await f.shot("p2m3-first-time-1100");
f.done();

process.exit(b.done() ? 1 : 0);
