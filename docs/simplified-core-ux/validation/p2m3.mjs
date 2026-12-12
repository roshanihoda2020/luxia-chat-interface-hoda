// P2-M3 · Sidebar visual quality and rail (preview variant e): one weight rule (idle 600, current and
// its parents 700), one icon set (normalised Luxia artwork, lucide at the same line weight), 2 px between
// rows, a short rail (Recent, More and Organization as menus) with design-system tooltips on hover and
// focus, and a rail that follows the window across 1280 px until the user chooses.
// Usage: node p2m3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9815, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); };

// 1 · Weights: idle rows 600; the current row and its parents 700.
await b.go("/chats/chat-01" + E, 2500);
const weights = await b.ev(`(() => {
  const rows = [...document.querySelectorAll("${S} [data-sidebar-row] .luxia-type-nav-sidebar")];
  const of = (el) => Number(getComputedStyle(el).fontWeight);
  const current = document.querySelector("${S} [aria-current=page] .luxia-type-nav-sidebar");
  const project = document.querySelector("${S} [data-sidebar-active-project] .luxia-type-nav-sidebar");
  const idle = rows.filter((el) => !el.closest("[data-selected]") && el.style.color !== "white");
  return { current: current ? of(current) : null, project: project ? of(project) : null, idle: [...new Set(idle.map(of))] };
})()`);
b.ok(weights.current === 700 && weights.project === 700, "current row and its Project: 700", weights);
b.ok(weights.idle.length === 1 && weights.idle[0] === 600, "idle rows: 600 (lighter than the current path)", weights);

// 2 · One icon system: Luxia icons from the sidebar set; lucide icons at one stroke.
const icons = await b.ev(`(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const masks = [...document.querySelectorAll("${S} [data-sidebar-row] span[style*='mask']")].filter(vis).map((e) => decodeURIComponent(e.style.maskImage || e.style.webkitMaskImage));
  const strokes = [...document.querySelectorAll("${S} [data-sidebar-row] > button:not([data-sidebar-disclosure]):not([data-sidebar-browse]) svg.lucide")].filter(vis).map((e) => e.getAttribute("stroke-width"));
  const boxes = [...document.querySelectorAll("${S} [data-sidebar-row] > button > span[aria-hidden]:first-child")].filter(vis).map((e) => Math.round(e.getBoundingClientRect().width));
  return { masks: masks.length, sidebarSet: masks.filter((m) => /stroke-width=.(1.85|1.7)./.test(m) || m.includes("/sidebar/")).length, strokes: [...new Set(strokes)], boxes: [...new Set(boxes)] };
})()`);
b.ok(icons.masks > 0 && icons.sidebarSet === icons.masks, "Luxia icons come from the normalised sidebar set", icons);
b.ok(icons.strokes.length > 0 && icons.strokes.every((s) => s === "1.9"), "lucide navigation icons share one stroke (1.9; chevron controls excluded)", icons.strokes);
b.ok(icons.boxes.length === 1 && icons.boxes[0] === 16, "every row icon sits in the same 16 px box", icons.boxes);

// 3 · 2 px between rows.
const gaps = await b.ev(`(() => { const rows = [...document.querySelectorAll("${S} [data-guide='sidebar-chats'] [data-sidebar-row]")].filter((r) => r.offsetParent); const g = []; for (let i = 1; i < rows.length; i++) g.push(Math.round(rows[i].getBoundingClientRect().top - rows[i - 1].getBoundingClientRect().bottom)); return [...new Set(g)]; })()`);
b.ok(gaps.length === 1 && gaps[0] === 2, "rows are 2 px apart", gaps);
await shot("full-1440-chat");

// 4 · Rail at 1100 (no stored choice): the window decides; the rail is short.
await b.viewport(1100, 800); await sleep(900);
const rail = await b.ev(`(() => { const r = document.querySelector("[data-unified-sidebar=rail]"); return r ? { buttons: r.querySelectorAll(":scope > [data-sidebar-row], :scope > button, :scope > span > button").length, menus: [...r.querySelectorAll("[data-sidebar-rail-menu]")].map((e) => e.getAttribute("data-sidebar-rail-menu")) } : null; })()`);
b.ok(rail !== null, "below 1280 with no stored choice: the rail is shown", rail);
const railRows = await b.ev(`document.querySelectorAll("[data-unified-sidebar=rail] [data-sidebar-row]").length`);
b.ok(railRows <= 15, "the rail has at most 15 icons inside a Project (was 18)", railRows);
b.ok(rail && ["Recent chats", "More", "Organization"].every((m) => rail.menus.includes(m)), "Recent chats, More and Organization are rail menus", rail?.menus);
await shot("rail-1100");
b.ok((await b.ev(`document.querySelectorAll("[data-unified-sidebar=rail] [data-selected]").length`)) === 1, "rail: exactly one highlighted icon (Recent is not highlighted on a chat page)");
b.ok((await b.ev(`document.querySelectorAll("[data-unified-sidebar=rail] [data-rail-menu-caret]").length`)) >= 3, "rail: menu icons carry a caret");

// 5 · Tooltips on keyboard focus (design-system tooltip, not a native title).
await b.ev(`document.querySelector("[data-unified-sidebar=rail] button[aria-label='Home']").focus()`);
await key("Tab", "Tab", 9); await sleep(700);
const tip = await b.ev(`[...document.querySelectorAll("[data-slot=tooltip-content]")].map((t) => t.innerText.trim())`);
b.ok(tip.some((t) => /Switch Project$/.test(t)), "rail: keyboard focus on the Project tile shows its tooltip (the Project name)", tip); // P3-N7: Home, then the Project tile
b.ok(!(await b.ev(`!!document.querySelector("[data-unified-sidebar=rail] button[title]")`)), "rail: no native title tooltips");
await shot("rail-tooltip");

// 6 · Recent menu: lists conversations and All conversations; choosing one opens it.
await b.click("[data-unified-sidebar=rail] [data-sidebar-rail-menu='Recent chats']"); await sleep(700);
const recent = await b.ev(`[...document.querySelectorAll("[data-sidebar-rail-menu-content='Recent chats'] [role=menuitem]")].map((i) => i.innerText.trim().split("\\n")[0])`);
b.ok(recent.length >= 2 && recent[recent.length - 1] === "All conversations", "Recent menu: recent conversations, then All conversations", recent);
await shot("rail-recent-menu");
await b.ev(`[...document.querySelectorAll("[data-sidebar-rail-menu-content='Recent chats'] [role=menuitem]")].find((i) => /Chat name 02/.test(i.innerText))?.click()`); await sleep(1400);
b.ok(/chat-02/.test(await b.ev("location.pathname")), "Recent menu: choosing a chat opens it", await b.ev("location.pathname"));

// 7 · Organization menu.
await b.click("[data-unified-sidebar=rail] [data-sidebar-rail-menu=Organization]"); await sleep(600);
const org = await b.ev(`[...document.querySelectorAll("[data-sidebar-rail-menu-content=Organization] [role=menuitem]")].map((i) => i.innerText.trim())`);
b.ok(org.includes("Users") && org.includes("Access Levels"), "Organization menu: Users and Access Levels", org);
await key("Escape", "Escape", 27); await sleep(400);

// 8 · P3-N7: the rail's Project tile opens the same Find a Project finder.
await b.click("[data-unified-sidebar=rail] [data-sidebar-find-project] button"); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[data-find-project-finder] [data-finder-item]")`), "rail: the Project tile opens Find a Project");
await key("Escape", "Escape", 27); await sleep(400);

// 9 · D21: back above 1280 the full sidebar returns (no choice stored); after a manual choice the window no longer decides.
await b.viewport(1440, 900); await sleep(900);
b.ok(await b.ev(`!!document.querySelector("[data-unified-sidebar='']")`), "above 1280 again: the full sidebar returns");
b.ok(await b.ev(`localStorage.getItem("luxia-left-nav-collapsed") === null`), "no choice was stored by the automatic change");
await b.click("[aria-label='Collapse sidebar'], [aria-label='Collapse navigation'], [data-sidebar-collapse-toggle]"); await sleep(700);
const afterManual = await b.ev(`!!document.querySelector("[data-unified-sidebar=rail]")`);
await b.viewport(1500, 900); await sleep(700);
const stillRail = await b.ev(`!!document.querySelector("[data-unified-sidebar=rail]")`);
b.ok(afterManual && stillRail, "after the user collapses it, resizing keeps the user's choice", { afterManual, stillRail });

// 10 · First-time user in the rail: the same model as the expanded sidebar (no empty Find, no empty Recent).
const f = await openBrowser({ port: 9819, outDir: out, user: "user-06", width: 1100, height: 800 });
await f.go("/" + E, 3000);
await f.ev(`[...document.querySelectorAll("button")].find((x)=>/Explore on my own/.test(x.innerText))?.click()`); await sleep(600);
const ft = await f.ev(`(() => { const r = document.querySelector("[data-unified-sidebar=rail]"); return r ? { find: !!r.querySelector("[data-sidebar-find-project]"), create: !!r.querySelector("[data-sidebar-create-first-project]"), recent: !!r.querySelector("[data-sidebar-rail-menu='Recent chats']") } : null; })()`);
b.ok(ft && !ft.find && ft.create && !ft.recent, "first-time rail: Create your first Project; no empty Find or Recent", ft);
await f.shot("p2m3-first-time-rail");
f.done();

process.exit(b.done() ? 1 : 0);
