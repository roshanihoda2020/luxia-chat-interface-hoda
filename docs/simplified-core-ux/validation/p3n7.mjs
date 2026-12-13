// P3-N7 · Rail and phone parity (preview variant e), updated for the contextual sidebar: the collapsed rail
// (< 1280 px) and the phone drawer show the same places in the same order as the full sidebar (Home, New chat,
// Search, the Project, its eight pages, then Data Sources, Tools, Explore Luxia, Organization). The rail's Project
// tile names the Project (tooltip, accessible name) and opens the same Projects panel; switching moves nothing.
// Usage: node p3n7.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9831, outDir: out, user: "user-05", width: 1024, height: 768 });
const shot = (name) => b.shot(`p3n7-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
// Places in order: a row's › toggle ("Show X panel") is the same place as its row; Recent rows and View all
// are content, not places (the rail has none).
const order = () => b.ev(`(() => { const out = []; for (const e of document.querySelectorAll("${S} button")) { if (e.offsetParent === null || e.closest("[data-sidebar-conversation], [data-sidebar-recent], [data-sidebar-recent-collapsed]") || /^Actions for/.test(e.getAttribute("aria-label") || "")) continue;
  const k = (e.getAttribute("aria-label") || e.innerText).replace(/ (of|in) Project name \\d+/, "").replace(/^(Current|Last) Project: .*/, "SWITCHER").replace(/^New chat .*/, "New chat").replace(/^(Show|Hide) (.*) panel$/, "$2").split(",")[0].trim();
  if (out[out.length - 1] !== k) out.push(k); } return out; })()`);
const tops = () => b.ev(`[...document.querySelectorAll("${S} button")].filter((e) => e.offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().top))`);
const EXPECTED = ["Home", "New chat", "Search all chats", "SWITCHER", "Overview", "Galaxy", "Constellations", "Chats", "Dashboards", "Vidgets", "Pipelines", "Members & Roles", "Data Sources", "Tools", "Explore Luxia", "Organization"];

// 1 · Rail at 1024: same places, same order; one current row.
await b.go("/projects/project-01" + E, 2600);
b.ok(await b.ev(`document.querySelector("${S}")?.getAttribute("data-unified-sidebar") === "rail"`), "1024: the rail is shown");
const railOrder = await order();
b.ok(JSON.stringify(railOrder) === JSON.stringify(EXPECTED), "rail: Home, New chat, Search, Project tile, the eight pages, then the library and Organization last", railOrder);
const tile = await b.ev(`document.querySelector("${S} [data-sidebar-switcher]")?.getAttribute("aria-label")`);
b.ok(/^Current Project: Project name 01, Analyst\. Switch Project$/.test(tile ?? ""), "rail: the Project tile names the Project and role and says it switches", tile);
const railCur = await b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label"))`);
b.ok(railCur.length === 1 && /^Overview of Project name 01$/.test(railCur[0]), "rail: Overview (named with its Project) is the one current row", railCur);
const deco = await b.ev(`getComputedStyle(document.querySelector("${S} [data-selected]")).boxShadow`);
b.ok(deco === "none", "rail: the selected row has no edge accent", deco);
// Tooltip names the Project.
const t = await b.ev(`(() => { const r = document.querySelector("${S} [data-sidebar-switcher]").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: t.x, y: t.y }); await sleep(900);
b.ok(/Project name 01/.test(await b.ev(`document.querySelector("[data-sidebar-tooltip]")?.innerText ?? ""`)), "rail: hovering the tile shows the Project's name");
await shot("rail-project01");

// 2 · The tile opens the Projects panel beside the rail; switching moves nothing.
const before = await tops();
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700);
const pop = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label='Projects']"); return p ? { left: Math.round(p.getBoundingClientRect().left), focus: document.activeElement === p.querySelector("input[type=search]") } : null; })()`);
b.ok(pop && pop.left >= 60 && pop.focus, "rail: the Projects panel opens beside the rail with focus in search", pop);
await shot("rail-projects-panel");
await b.send("Input.insertText", { text: "Project name 04" }); await sleep(400); await key("ArrowDown", "ArrowDown", 40); await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(1500);
b.ok(/^\/projects\/project-04/.test(await b.ev("location.pathname")) && JSON.stringify(await tops()) === JSON.stringify(before), "rail: switching to Project 04 moves no control", { before, after: await tops() });

// 3 · Search from the rail: the same panel, recent conversations first, ending in All chats.
await b.click(`${S} [data-sidebar-search]`, { scroll: false }); await sleep(700);
const fc = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label='Search']"); if (!p) return null; const rows = [...p.querySelectorAll("[data-find-chat-row], [data-find-chat-all]")].map((e) => e.innerText.split("\\n")[0]); return { rows: rows.length, last: rows[rows.length - 1], left: Math.round(p.getBoundingClientRect().left) }; })()`);
b.ok(fc && fc.rows >= 3 && /^(See|View) all chats$/.test(fc.last) && fc.left >= 60, "rail: Search opens the same panel beside the rail, ending in All chats", fc);
await shot("rail-search");
await key("Escape", "Escape", 27);

// 4 · In a chat on the rail: Chats is the one current row.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
// The rail's Chats icon opens its panel, so its accessible name is "Show Chats panel".
const railChat = await b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label"))`);
b.ok(railChat.length === 1 && /Chats/.test(railChat[0]), "rail chat: Chats is the one current row", railChat);

// 5 · Full sidebar (1440) and phone drawer (390): the same order.
await b.viewport(1440, 900); await b.go("/projects/project-01" + E, 2600);
const fullOrder = await order();
b.ok(JSON.stringify(fullOrder) === JSON.stringify(EXPECTED), "full sidebar: the same order", fullOrder);
await b.viewport(390, 844); await b.go("/projects/project-01" + E, 2600);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
const phoneOrder = await order();
b.ok(JSON.stringify(phoneOrder.filter((k) => k !== "Close navigation")) === JSON.stringify(EXPECTED), "phone drawer: the same order", phoneOrder);
await shot("phone-drawer");
process.exit(b.done() ? 1 : 0);
